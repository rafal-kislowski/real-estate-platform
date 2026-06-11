package com.rafalkislowski.realestateplatform.backend.e2e;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import org.junit.jupiter.api.Test;

class AuthenticationSeleniumIT extends BaseSeleniumIT {

	@Test
	void adminCanSignInAndSignOut() {
		loginPage.open();
		loginPage.signInAsAdmin();

		appShell.waitUntilAuthenticated();
		assertTrue(appShell.hasCreatePropertyLink(), "Admin should see the create property action");

		appShell.signOut();
		appShell.waitUntilAnonymous();
	}

	@Test
	void registeredUserDoesNotSeeManagementLinks() {
		TestDataFactory.RegisteredUser user = TestDataFactory.newUser();
		TestDatabaseCleaner databaseCleaner = new TestDatabaseCleaner(settings);

		registerCleanup(() -> databaseCleaner.deleteUserByEmail(user.email()));

		registerPage.open();
		registerPage.register(user);

		appShell.waitUntilAuthenticated();
		assertFalse(appShell.hasCreatePropertyLink(), "Standard user should not see management actions");

		appShell.signOut();
		appShell.waitUntilAnonymous();
	}
}
