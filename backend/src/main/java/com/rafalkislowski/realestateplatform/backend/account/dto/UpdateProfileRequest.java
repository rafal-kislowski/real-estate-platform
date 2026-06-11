package com.rafalkislowski.realestateplatform.backend.account.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record UpdateProfileRequest(
		@NotBlank(message = "First name is required")
		@Size(min = 1, max = 80, message = "First name must be between 1 and 80 characters")
		String firstName,
		@NotBlank(message = "Last name is required")
		@Size(min = 1, max = 80, message = "Last name must be between 1 and 80 characters")
		String lastName,
		@Size(max = 32, message = "Phone number must be at most 32 characters")
		@Pattern(
				regexp = "^[0-9+()\\-\\s]*$",
				message = "Phone number contains unsupported characters")
		String phoneNumber,
		@Size(max = 32, message = "WhatsApp number must be at most 32 characters")
		@Pattern(
				regexp = "^[0-9+()\\-\\s]*$",
				message = "WhatsApp number contains unsupported characters")
		String whatsAppNumber,
		@Size(max = 120, message = "Position must be at most 120 characters")
		String position,
		@Size(max = 500, message = "LinkedIn URL must be at most 500 characters")
		String linkedInUrl,
		@Size(max = 500, message = "Avatar URL must be at most 500 characters")
		String avatarUrl) {
}
