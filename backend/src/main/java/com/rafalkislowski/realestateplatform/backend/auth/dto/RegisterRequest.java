package com.rafalkislowski.realestateplatform.backend.auth.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record RegisterRequest(
		@NotBlank(message = "First name is required")
		@Size(max = 80, message = "First name must be at most 80 characters")
		String firstName,
		@NotBlank(message = "Last name is required")
		@Size(max = 80, message = "Last name must be at most 80 characters")
		String lastName,
		@NotBlank(message = "Email is required")
		@Email(message = "Provide a valid email address")
		@Size(max = 190, message = "Email must be at most 190 characters")
		String email,
		@NotBlank(message = "Password is required")
		@Size(min = 8, max = 120, message = "Password must be between 8 and 120 characters")
		@Pattern(
				regexp = "^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d).+$",
				message = "Password must include an uppercase letter, a lowercase letter and a digit")
		String password) {
}
