package com.rafalkislowski.realestateplatform.backend.auth;

import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.rafalkislowski.realestateplatform.backend.auth.dto.AuthResponse;
import com.rafalkislowski.realestateplatform.backend.auth.dto.CsrfTokenResponse;
import com.rafalkislowski.realestateplatform.backend.auth.dto.LoginRequest;
import com.rafalkislowski.realestateplatform.backend.auth.dto.RegisterRequest;

import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {

	private final AuthService authService;
	private final AuthCookieService authCookieService;

	@GetMapping("/csrf")
	CsrfTokenResponse csrf(CsrfToken csrfToken) {
		return new CsrfTokenResponse(csrfToken.getHeaderName(), csrfToken.getParameterName(), csrfToken.getToken());
	}

	@PostMapping("/register")
	ResponseEntity<AuthResponse> register(@Valid @RequestBody RegisterRequest request) {
		AuthService.AuthTokens tokens = authService.register(request);
		return withAuthCookies(tokens);
	}

	@PostMapping("/login")
	ResponseEntity<AuthResponse> login(@Valid @RequestBody LoginRequest request) {
		AuthService.AuthTokens tokens = authService.login(request);
		return withAuthCookies(tokens);
	}

	@GetMapping("/me")
	AuthResponse me(@AuthenticationPrincipal AppUserPrincipal principal) {
		if (principal == null) {
			throw new org.springframework.security.authentication.InsufficientAuthenticationException("Authentication is required");
		}
		return authService.toAuthResponse(principal);
	}

	@PostMapping("/refresh")
	ResponseEntity<AuthResponse> refresh(HttpServletRequest request) {
		AuthService.AuthTokens tokens = authService.refresh(readCookie(request, AuthCookieService.REFRESH_COOKIE));
		return withAuthCookies(tokens);
	}

	@PostMapping("/logout")
	ResponseEntity<Void> logout(@AuthenticationPrincipal AppUserPrincipal principal, HttpServletRequest request) {
		authService.logout(principal, readCookie(request, AuthCookieService.REFRESH_COOKIE));
		HttpHeaders headers = new HttpHeaders();
		authCookieService.clearAuthCookies(headers);
		return ResponseEntity.noContent().headers(headers).build();
	}

	private ResponseEntity<AuthResponse> withAuthCookies(AuthService.AuthTokens tokens) {
		HttpHeaders headers = new HttpHeaders();
		authCookieService.addAuthCookies(headers, tokens.accessToken(), tokens.refreshToken());
		return ResponseEntity.ok()
				.headers(headers)
				.body(new AuthResponse(tokens.user()));
	}

	private String readCookie(HttpServletRequest request, String cookieName) {
		Cookie[] cookies = request.getCookies();
		if (cookies == null) {
			return null;
		}

		for (Cookie cookie : cookies) {
			if (cookieName.equals(cookie.getName())) {
				return cookie.getValue();
			}
		}

		return null;
	}
}
