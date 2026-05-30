package com.rafalkislowski.realestateplatform.backend.e2e.pages;

import org.openqa.selenium.By;
import org.openqa.selenium.WebDriver;
import org.openqa.selenium.support.ui.ExpectedConditions;

import com.rafalkislowski.realestateplatform.backend.e2e.SeleniumSettings;

public class AppShell extends BasePage {

	private static final By SIGN_IN_LINK = By.cssSelector("[data-testid='nav-sign-in-link']");
	private static final By REGISTER_LINK = By.cssSelector("[data-testid='nav-register-link']");
	private static final By PROFILE_TRIGGER = By.cssSelector("[data-testid='profile-menu-trigger']");
	private static final By CREATE_PROPERTY_LINK = By.cssSelector("[data-testid='profile-menu-create-property-link']");
	private static final By SIGN_OUT_BUTTON = By.cssSelector("[data-testid='profile-menu-sign-out-button']");

	public AppShell(WebDriver driver, SeleniumSettings settings) {
		super(driver, settings);
	}

	public void openListings() {
		open("/properties");
	}

	public void openLogin() {
		open("/login");
	}

	public void openRegister() {
		open("/register");
	}

	public void openCreateProperty() {
		open("/properties/new");
	}

	public void waitUntilAuthenticated() {
		wait.until(ExpectedConditions.visibilityOfElementLocated(PROFILE_TRIGGER));
	}

	public void waitUntilAnonymous() {
		wait.until(ExpectedConditions.visibilityOfElementLocated(SIGN_IN_LINK));
		wait.until(ExpectedConditions.visibilityOfElementLocated(REGISTER_LINK));
	}

	public boolean hasCreatePropertyLink() {
		openProfileMenu();
		return isPresent(CREATE_PROPERTY_LINK);
	}

	public void signOut() {
		openProfileMenu();
		click(SIGN_OUT_BUTTON);
		waitUntilAnonymous();
	}

	private void openProfileMenu() {
		waitUntilAuthenticated();
		if (isVisible(SIGN_OUT_BUTTON)) {
			return;
		}

		click(PROFILE_TRIGGER);
		wait.until(ExpectedConditions.visibilityOfElementLocated(SIGN_OUT_BUTTON));
	}
}
