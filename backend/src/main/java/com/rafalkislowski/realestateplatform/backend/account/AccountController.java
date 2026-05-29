package com.rafalkislowski.realestateplatform.backend.account;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.rafalkislowski.realestateplatform.backend.account.dto.UpdatePasswordRequest;
import com.rafalkislowski.realestateplatform.backend.account.dto.UpdateProfileRequest;
import com.rafalkislowski.realestateplatform.backend.auth.AppUserPrincipal;
import com.rafalkislowski.realestateplatform.backend.auth.AuthService;
import com.rafalkislowski.realestateplatform.backend.auth.dto.AuthResponse;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/account")
@RequiredArgsConstructor
public class AccountController {

	private final AuthService authService;

	@PutMapping("/profile")
	AuthResponse updateProfile(
			@AuthenticationPrincipal AppUserPrincipal principal,
			@Valid @RequestBody UpdateProfileRequest request) {
		return authService.updateProfile(principal, request);
	}

	@PutMapping("/settings/password")
	ResponseEntity<Void> updatePassword(
			@AuthenticationPrincipal AppUserPrincipal principal,
			@Valid @RequestBody UpdatePasswordRequest request) {
		authService.updatePassword(principal, request);
		return ResponseEntity.noContent().build();
	}
}
