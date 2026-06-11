package com.rafalkislowski.realestateplatform.backend.auth.dto;

import com.rafalkislowski.realestateplatform.backend.user.UserRole;

public record CurrentUserResponse(
		Long id,
		String email,
		String firstName,
		String lastName,
		String phoneNumber,
		String whatsAppNumber,
		String linkedInUrl,
		String avatarUrl,
		String position,
		String displayName,
		UserRole role) {
}
