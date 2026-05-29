package com.rafalkislowski.realestateplatform.backend.account.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record UpdatePasswordRequest(
		@NotBlank(message = "Current password is required")
		String currentPassword,
		@NotBlank(message = "New password is required")
		@Size(min = 8, max = 120, message = "New password must be between 8 and 120 characters")
		@Pattern(
				regexp = "^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d).+$",
				message = "New password must include an uppercase letter, a lowercase letter and a digit")
		String newPassword) {
}
