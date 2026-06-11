package com.rafalkislowski.realestateplatform.backend.e2e;

import java.util.ArrayDeque;
import java.util.Deque;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.openqa.selenium.WebDriver;

import com.rafalkislowski.realestateplatform.backend.e2e.pages.AppShell;
import com.rafalkislowski.realestateplatform.backend.e2e.pages.LoginPage;
import com.rafalkislowski.realestateplatform.backend.e2e.pages.PropertyDetailPage;
import com.rafalkislowski.realestateplatform.backend.e2e.pages.PropertyFormPage;
import com.rafalkislowski.realestateplatform.backend.e2e.pages.PropertyListPage;
import com.rafalkislowski.realestateplatform.backend.e2e.pages.RegisterPage;

abstract class BaseSeleniumIT {

	private final Deque<CleanupAction> cleanupActions = new ArrayDeque<>();

	protected SeleniumSettings settings;
	protected WebDriver driver;
	protected AppShell appShell;
	protected LoginPage loginPage;
	protected RegisterPage registerPage;
	protected PropertyFormPage propertyFormPage;
	protected PropertyDetailPage propertyDetailPage;
	protected PropertyListPage propertyListPage;

	@BeforeEach
	void setUpDriver() {
		cleanupActions.clear();
		settings = SeleniumSettings.fromSystemProperties();
		driver = WebDriverFactory.create(settings);
		appShell = new AppShell(driver, settings);
		loginPage = new LoginPage(driver, settings);
		registerPage = new RegisterPage(driver, settings);
		propertyFormPage = new PropertyFormPage(driver, settings);
		propertyDetailPage = new PropertyDetailPage(driver, settings);
		propertyListPage = new PropertyListPage(driver, settings);
	}

	@AfterEach
	void tearDownDriver() {
		AssertionError cleanupFailure = null;

		while (!cleanupActions.isEmpty()) {
			try {
				cleanupActions.pop().run();
			} catch (Exception ex) {
				if (cleanupFailure == null) {
					cleanupFailure = new AssertionError("Could not clean up Selenium test data");
				}
				cleanupFailure.addSuppressed(ex);
			}
		}

		if (driver != null) {
			try {
				driver.quit();
			} catch (Exception ex) {
				if (cleanupFailure == null) {
					cleanupFailure = new AssertionError("Could not clean up Selenium test data");
				}
				cleanupFailure.addSuppressed(ex);
			}
		}

		if (cleanupFailure != null) {
			throw cleanupFailure;
		}
	}

	protected void registerCleanup(CleanupAction action) {
		cleanupActions.push(action);
	}

	@FunctionalInterface
	protected interface CleanupAction {
		void run() throws Exception;
	}
}
