package com.rafalkislowski.realestateplatform.backend.config;

import java.util.List;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.AuthenticationEntryPoint;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.access.AccessDeniedHandler;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.security.web.csrf.CookieCsrfTokenRepository;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.rafalkislowski.realestateplatform.backend.auth.AdminBootstrapProperties;
import com.rafalkislowski.realestateplatform.backend.auth.AuthProperties;
import com.rafalkislowski.realestateplatform.backend.auth.JwtAuthenticationFilter;
import com.rafalkislowski.realestateplatform.backend.auth.SpaCsrfCookieFilter;
import com.rafalkislowski.realestateplatform.backend.auth.SpaCsrfTokenRequestHandler;
import com.rafalkislowski.realestateplatform.backend.exception.ApiErrorResponse;

import jakarta.servlet.http.HttpServletResponse;

@Configuration
@EnableMethodSecurity
@EnableConfigurationProperties({ AuthProperties.class, AdminBootstrapProperties.class })
public class SecurityConfig {

	private final ObjectMapper objectMapper;
	private final AuthProperties authProperties;

	public SecurityConfig(
			ObjectMapper objectMapper,
			AuthProperties authProperties) {
		this.objectMapper = objectMapper;
		this.authProperties = authProperties;
	}

	@Bean
	SecurityFilterChain securityFilterChain(
			HttpSecurity http,
			JwtAuthenticationFilter jwtAuthenticationFilter,
			SpaCsrfCookieFilter spaCsrfCookieFilter) throws Exception {
		return http
				.cors(Customizer.withDefaults())
				.csrf(csrf -> csrf
						.csrfTokenRepository(csrfTokenRepository())
						.csrfTokenRequestHandler(new SpaCsrfTokenRequestHandler()))
				.formLogin(formLogin -> formLogin.disable())
				.httpBasic(httpBasic -> httpBasic.disable())
				.sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
				.exceptionHandling(exceptionHandling -> exceptionHandling
						.authenticationEntryPoint(authenticationEntryPoint())
						.accessDeniedHandler(accessDeniedHandler()))
				.authorizeHttpRequests(authorize -> authorize
						.requestMatchers("/", "/api/health").permitAll()
						.requestMatchers(HttpMethod.GET, "/api/auth/me", "/api/properties/mine").authenticated()
						.requestMatchers(HttpMethod.GET, "/api/properties", "/api/properties/*", "/api/auth/csrf").permitAll()
						.requestMatchers(HttpMethod.POST, "/api/auth/register", "/api/auth/login", "/api/auth/refresh", "/api/auth/logout").permitAll()
						.requestMatchers(HttpMethod.POST, "/api/properties").hasAnyRole("AGENT", "ADMIN")
						.requestMatchers(HttpMethod.PUT, "/api/properties/*").hasAnyRole("AGENT", "ADMIN")
						.requestMatchers(HttpMethod.DELETE, "/api/properties/*").hasAnyRole("AGENT", "ADMIN")
						.anyRequest().authenticated())
				.logout(Customizer.withDefaults())
				.addFilterBefore(jwtAuthenticationFilter, UsernamePasswordAuthenticationFilter.class)
				.addFilterAfter(spaCsrfCookieFilter, UsernamePasswordAuthenticationFilter.class)
				.build();
	}

	@Bean
	CookieCsrfTokenRepository csrfTokenRepository() {
		CookieCsrfTokenRepository repository = CookieCsrfTokenRepository.withHttpOnlyFalse();
		repository.setCookieCustomizer(cookie -> cookie
				.path("/")
				.sameSite("Lax")
				.secure(authProperties.cookieSecure()));
		return repository;
	}

	@Bean
	CorsConfigurationSource corsConfigurationSource() {
		CorsConfiguration configuration = new CorsConfiguration();
		configuration.setAllowedOrigins(List.of(authProperties.allowedOrigin()));
		configuration.setAllowedMethods(List.of("GET", "POST", "PUT", "DELETE", "OPTIONS"));
		configuration.setAllowedHeaders(List.of("*"));
		configuration.setAllowCredentials(true);

		UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
		source.registerCorsConfiguration("/**", configuration);
		return source;
	}

	@Bean
	PasswordEncoder passwordEncoder() {
		return new BCryptPasswordEncoder();
	}

	@Bean
	AuthenticationEntryPoint authenticationEntryPoint() {
		return (request, response, exception) -> writeErrorResponse(
				response,
				HttpStatus.UNAUTHORIZED,
				"Authentication is required");
	}

	@Bean
	AccessDeniedHandler accessDeniedHandler() {
		return (request, response, exception) -> writeErrorResponse(
				response,
				HttpStatus.FORBIDDEN,
				exception.getMessage() == null || exception.getMessage().isBlank()
						? "You do not have permission to perform this action"
						: exception.getMessage());
	}

	private void writeErrorResponse(HttpServletResponse response, HttpStatus status, String message) throws java.io.IOException {
		response.setStatus(status.value());
		response.setContentType("application/json");
		objectMapper.writeValue(response.getOutputStream(), new ApiErrorResponse(
				java.time.LocalDateTime.now(),
				status.value(),
				status.getReasonPhrase(),
				message,
				java.util.Map.of()));
	}
}
