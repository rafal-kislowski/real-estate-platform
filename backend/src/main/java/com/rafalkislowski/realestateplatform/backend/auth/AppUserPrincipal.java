package com.rafalkislowski.realestateplatform.backend.auth;

import java.util.Collection;
import java.util.List;

import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;

import com.rafalkislowski.realestateplatform.backend.user.AppUser;
import com.rafalkislowski.realestateplatform.backend.user.UserRole;

public record AppUserPrincipal(
		Long id,
		String email,
		String passwordHash,
		String firstName,
		String lastName,
		String phoneNumber,
		String whatsAppNumber,
		String linkedInUrl,
		String avatarUrl,
		String position,
		UserRole role,
		boolean enabled,
		Integer refreshTokenVersion) implements UserDetails {

	public static AppUserPrincipal from(AppUser user) {
		return new AppUserPrincipal(
				user.getId(),
				user.getEmail(),
				user.getPasswordHash(),
				user.getFirstName(),
				user.getLastName(),
				user.getPhoneNumber(),
				user.getWhatsAppNumber(),
				user.getLinkedInUrl(),
				user.getAvatarUrl(),
				user.getPosition(),
				user.getRole(),
				user.isEnabled(),
				user.getRefreshTokenVersion());
	}

	public String displayName() {
		return (firstName + " " + lastName).trim();
	}

	@Override
	public Collection<? extends GrantedAuthority> getAuthorities() {
		return List.of(new SimpleGrantedAuthority("ROLE_" + role.name()));
	}

	@Override
	public String getPassword() {
		return passwordHash;
	}

	@Override
	public String getUsername() {
		return email;
	}

	@Override
	public boolean isAccountNonExpired() {
		return true;
	}

	@Override
	public boolean isAccountNonLocked() {
		return true;
	}

	@Override
	public boolean isCredentialsNonExpired() {
		return true;
	}

	@Override
	public boolean isEnabled() {
		return enabled;
	}
}
