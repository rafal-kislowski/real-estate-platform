package com.rafalkislowski.realestateplatform.backend.auth;

import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseCookie;
import org.springframework.stereotype.Service;

@Service
public class AuthCookieService {

	public static final String ACCESS_COOKIE = "access_token";
	public static final String REFRESH_COOKIE = "refresh_token";

	private final AuthProperties authProperties;

	public AuthCookieService(AuthProperties authProperties) {
		this.authProperties = authProperties;
	}

	public void addAuthCookies(HttpHeaders headers, String accessToken, String refreshToken) {
		headers.add(HttpHeaders.SET_COOKIE, buildCookie(ACCESS_COOKIE, accessToken, authProperties.accessTokenTtl().toSeconds()).toString());
		headers.add(HttpHeaders.SET_COOKIE, buildCookie(REFRESH_COOKIE, refreshToken, authProperties.refreshTokenTtl().toSeconds()).toString());
	}

	public void clearAuthCookies(HttpHeaders headers) {
		headers.add(HttpHeaders.SET_COOKIE, buildCookie(ACCESS_COOKIE, "", 0).toString());
		headers.add(HttpHeaders.SET_COOKIE, buildCookie(REFRESH_COOKIE, "", 0).toString());
	}

	private ResponseCookie buildCookie(String name, String value, long maxAgeSeconds) {
		ResponseCookie.ResponseCookieBuilder builder = ResponseCookie.from(name, value)
				.httpOnly(true)
				.secure(authProperties.cookieSecure())
				.path("/")
				.sameSite("Lax")
				.maxAge(maxAgeSeconds);

		if (authProperties.cookieDomain() != null && !authProperties.cookieDomain().isBlank()) {
			builder.domain(authProperties.cookieDomain());
		}

		return builder.build();
	}
}
