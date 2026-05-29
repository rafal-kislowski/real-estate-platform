package com.rafalkislowski.realestateplatform.backend.auth;

import java.time.Duration;

import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "app.auth")
public record AuthProperties(
		String jwtSecret,
		long accessTokenMinutes,
		long refreshTokenDays,
		boolean cookieSecure,
		String cookieDomain,
		String allowedOrigin) {

	public Duration accessTokenTtl() {
		return Duration.ofMinutes(accessTokenMinutes);
	}

	public Duration refreshTokenTtl() {
		return Duration.ofDays(refreshTokenDays);
	}
}
