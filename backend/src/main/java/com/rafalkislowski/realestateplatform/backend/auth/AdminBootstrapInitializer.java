package com.rafalkislowski.realestateplatform.backend.auth;

import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Profile;
import org.springframework.security.crypto.password.PasswordEncoder;

import com.rafalkislowski.realestateplatform.backend.user.AppUser;
import com.rafalkislowski.realestateplatform.backend.user.AppUserRepository;
import com.rafalkislowski.realestateplatform.backend.user.UserRole;

@Configuration
@Profile("dev")
public class AdminBootstrapInitializer {

	@Bean
	ApplicationRunner createDefaultAdmin(
			AppUserRepository appUserRepository,
			AdminBootstrapProperties bootstrapProperties,
			PasswordEncoder passwordEncoder) {
		return args -> {
			String adminEmail = bootstrapProperties.adminEmail().trim().toLowerCase();
			if (appUserRepository.existsByRole(UserRole.ADMIN)
					|| appUserRepository.existsByEmailIgnoreCase(adminEmail)) {
				return;
			}

			AppUser admin = new AppUser();
			admin.setEmail(adminEmail);
			admin.setPasswordHash(passwordEncoder.encode(bootstrapProperties.adminPassword()));
			admin.setFirstName(bootstrapProperties.adminFirstName().trim());
			admin.setLastName(bootstrapProperties.adminLastName().trim());
			admin.setRole(UserRole.ADMIN);
			appUserRepository.save(admin);
		};
	}
}
