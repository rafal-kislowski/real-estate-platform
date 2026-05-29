package com.rafalkislowski.realestateplatform.backend.auth;

import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Date;
import java.util.Map;

import javax.crypto.SecretKey;

import org.springframework.stereotype.Service;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.security.Keys;

@Service
public class JwtService {

	private static final String TOKEN_TYPE_CLAIM = "token_type";
	private static final String ROLE_CLAIM = "role";
	private static final String EMAIL_CLAIM = "email";
	private static final String FIRST_NAME_CLAIM = "first_name";
	private static final String LAST_NAME_CLAIM = "last_name";
	private static final String REFRESH_VERSION_CLAIM = "refresh_version";

	private final AuthProperties authProperties;
	private final SecretKey signingKey;

	public JwtService(AuthProperties authProperties) {
		this.authProperties = authProperties;
		this.signingKey = Keys.hmacShaKeyFor(authProperties.jwtSecret().getBytes(StandardCharsets.UTF_8));
	}

	public String generateAccessToken(AppUserPrincipal principal) {
		return buildToken(principal, authProperties.accessTokenTtl().toSeconds(), "access");
	}

	public String generateRefreshToken(AppUserPrincipal principal) {
		return buildToken(principal, authProperties.refreshTokenTtl().toSeconds(), "refresh");
	}

	public Claims parseAccessToken(String token) {
		Claims claims = parseClaims(token);
		requireTokenType(claims, "access");
		return claims;
	}

	public Claims parseRefreshToken(String token) {
		Claims claims = parseClaims(token);
		requireTokenType(claims, "refresh");
		return claims;
	}

	public Long extractUserId(Claims claims) {
		return Long.parseLong(claims.getSubject());
	}

	public Integer extractRefreshTokenVersion(Claims claims) {
		return claims.get(REFRESH_VERSION_CLAIM, Integer.class);
	}

	private String buildToken(AppUserPrincipal principal, long ttlSeconds, String tokenType) {
		Instant issuedAt = Instant.now();
		Instant expiresAt = issuedAt.plusSeconds(ttlSeconds);

		return Jwts.builder()
				.subject(principal.id().toString())
				.issuedAt(Date.from(issuedAt))
				.expiration(Date.from(expiresAt))
				.claims(Map.of(
						TOKEN_TYPE_CLAIM, tokenType,
						ROLE_CLAIM, principal.role().name(),
						EMAIL_CLAIM, principal.email(),
						FIRST_NAME_CLAIM, principal.firstName(),
						LAST_NAME_CLAIM, principal.lastName(),
						REFRESH_VERSION_CLAIM, principal.refreshTokenVersion()))
				.signWith(signingKey)
				.compact();
	}

	private Claims parseClaims(String token) {
		try {
			return Jwts.parser()
					.verifyWith(signingKey)
					.build()
					.parseSignedClaims(token)
					.getPayload();
		} catch (JwtException | IllegalArgumentException exception) {
			throw new IllegalArgumentException("Invalid authentication token");
		}
	}

	private void requireTokenType(Claims claims, String expectedTokenType) {
		String tokenType = claims.get(TOKEN_TYPE_CLAIM, String.class);
		if (!expectedTokenType.equals(tokenType)) {
			throw new IllegalArgumentException("Invalid authentication token");
		}
	}
}
