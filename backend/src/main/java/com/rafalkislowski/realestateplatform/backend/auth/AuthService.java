package com.rafalkislowski.realestateplatform.backend.auth;

import java.util.Optional;

import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.rafalkislowski.realestateplatform.backend.account.dto.UpdatePasswordRequest;
import com.rafalkislowski.realestateplatform.backend.account.dto.UpdateProfileRequest;
import com.rafalkislowski.realestateplatform.backend.auth.dto.AuthResponse;
import com.rafalkislowski.realestateplatform.backend.auth.dto.CurrentUserResponse;
import com.rafalkislowski.realestateplatform.backend.auth.dto.LoginRequest;
import com.rafalkislowski.realestateplatform.backend.auth.dto.RegisterRequest;
import com.rafalkislowski.realestateplatform.backend.exception.ResourceNotFoundException;
import com.rafalkislowski.realestateplatform.backend.user.AppUser;
import com.rafalkislowski.realestateplatform.backend.user.AppUserRepository;
import com.rafalkislowski.realestateplatform.backend.user.UserRole;

import io.jsonwebtoken.Claims;
import lombok.RequiredArgsConstructor;

@Service
@Transactional
@RequiredArgsConstructor
public class AuthService {

	private final AppUserRepository appUserRepository;
	private final PasswordEncoder passwordEncoder;
	private final JwtService jwtService;

	public AuthTokens register(RegisterRequest request) {
		String normalizedEmail = normalizeEmail(request.email());
		if (appUserRepository.existsByEmailIgnoreCase(normalizedEmail)) {
			throw new IllegalArgumentException("An account with this email already exists");
		}

		AppUser user = new AppUser();
		user.setFirstName(request.firstName().trim());
		user.setLastName(request.lastName().trim());
		user.setEmail(normalizedEmail);
		user.setPasswordHash(passwordEncoder.encode(request.password()));
		user.setRole(UserRole.USER);

		AppUser savedUser = appUserRepository.save(user);
		return issueTokens(savedUser);
	}

	@Transactional(readOnly = true)
	public AuthTokens login(LoginRequest request) {
		AppUser user = appUserRepository.findByEmailIgnoreCase(normalizeEmail(request.email()))
				.orElseThrow(() -> new BadCredentialsException("Invalid email or password"));

		if (!passwordEncoder.matches(request.password(), user.getPasswordHash())) {
			throw new BadCredentialsException("Invalid email or password");
		}

		return issueTokens(user);
	}

	@Transactional(readOnly = true)
	public AuthTokens refresh(String refreshToken) {
		Claims claims = jwtService.parseRefreshToken(refreshToken);
		AppUser user = appUserRepository.findById(jwtService.extractUserId(claims))
				.orElseThrow(() -> new BadCredentialsException("Session has expired"));

		if (!user.isEnabled() || !Optional.ofNullable(user.getRefreshTokenVersion()).orElse(0)
				.equals(jwtService.extractRefreshTokenVersion(claims))) {
			throw new BadCredentialsException("Session has expired");
		}

		return issueTokens(user);
	}

	public void logout(AppUserPrincipal principal, String refreshToken) {
		Long userId = principal != null ? principal.id() : extractUserIdFromRefreshToken(refreshToken);
		if (userId == null) {
			return;
		}

		appUserRepository.findById(userId).ifPresent(user -> {
			user.setRefreshTokenVersion(Optional.ofNullable(user.getRefreshTokenVersion()).orElse(0) + 1);
			appUserRepository.save(user);
		});
	}

	@Transactional(readOnly = true)
	public AppUserPrincipal loadPrincipalById(Long userId) {
		return appUserRepository.findById(userId)
				.map(AppUserPrincipal::from)
				.orElseThrow(() -> new ResourceNotFoundException("User with id " + userId + " was not found"));
	}

	public CurrentUserResponse toCurrentUserResponse(AppUserPrincipal principal) {
		return new CurrentUserResponse(
				principal.id(),
				principal.email(),
				principal.firstName(),
				principal.lastName(),
				principal.phoneNumber(),
				principal.whatsAppNumber(),
				principal.linkedInUrl(),
				principal.avatarUrl(),
				principal.position(),
				principal.displayName(),
				principal.role());
	}

	public AuthResponse toAuthResponse(AppUserPrincipal principal) {
		return new AuthResponse(toCurrentUserResponse(principal));
	}

	public AuthResponse updateProfile(AppUserPrincipal principal, UpdateProfileRequest request) {
		AppUser user = appUserRepository.findById(principal.id())
				.orElseThrow(() -> new ResourceNotFoundException("User with id " + principal.id() + " was not found"));

		user.setFirstName(request.firstName().trim());
		user.setLastName(request.lastName().trim());
		user.setPhoneNumber(normalizePhoneNumber(request.phoneNumber()));
		user.setWhatsAppNumber(normalizePhoneNumber(request.whatsAppNumber()));
		user.setPosition(normalizePosition(request.position()));
		user.setLinkedInUrl(normalizeUrl(request.linkedInUrl()));
		user.setAvatarUrl(normalizeAvatarUrl(request.avatarUrl()));

		AppUser savedUser = appUserRepository.save(user);
		return toAuthResponse(AppUserPrincipal.from(savedUser));
	}

	public void updatePassword(AppUserPrincipal principal, UpdatePasswordRequest request) {
		AppUser user = appUserRepository.findById(principal.id())
				.orElseThrow(() -> new ResourceNotFoundException("User with id " + principal.id() + " was not found"));

		if (!passwordEncoder.matches(request.currentPassword(), user.getPasswordHash())) {
			throw new BadCredentialsException("Current password is incorrect");
		}

		if (passwordEncoder.matches(request.newPassword(), user.getPasswordHash())) {
			throw new IllegalArgumentException("New password must be different from the current password");
		}

		user.setPasswordHash(passwordEncoder.encode(request.newPassword()));
		appUserRepository.save(user);
	}

	private AuthTokens issueTokens(AppUser user) {
		AppUserPrincipal principal = AppUserPrincipal.from(user);
		return new AuthTokens(
				jwtService.generateAccessToken(principal),
				jwtService.generateRefreshToken(principal),
				toCurrentUserResponse(principal));
	}

	private Long extractUserIdFromRefreshToken(String refreshToken) {
		if (refreshToken == null || refreshToken.isBlank()) {
			return null;
		}

		try {
			return jwtService.extractUserId(jwtService.parseRefreshToken(refreshToken));
		} catch (IllegalArgumentException exception) {
			return null;
		}
	}

	private String normalizeEmail(String email) {
		return email.trim().toLowerCase();
	}

	private String normalizePhoneNumber(String phoneNumber) {
		if (phoneNumber == null) {
			return null;
		}

		String normalizedPhoneNumber = phoneNumber.trim();
		return normalizedPhoneNumber.isEmpty() ? null : normalizedPhoneNumber;
	}

	private String normalizePosition(String position) {
		if (position == null) {
			return null;
		}

		String normalizedPosition = position.trim();
		return normalizedPosition.isEmpty() ? null : normalizedPosition;
	}

	private String normalizeAvatarUrl(String avatarUrl) {
		return normalizeUrl(avatarUrl);
	}

	private String normalizeUrl(String url) {
		if (url == null) {
			return null;
		}

		String normalizedUrl = url.trim();
		return normalizedUrl.isEmpty() ? null : normalizedUrl;
	}

	public record AuthTokens(
			String accessToken,
			String refreshToken,
			CurrentUserResponse user) {
	}
}
