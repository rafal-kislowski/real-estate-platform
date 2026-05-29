package com.rafalkislowski.realestateplatform.backend.auth.dto;

public record CsrfTokenResponse(
		String headerName,
		String parameterName,
		String token) {
}
