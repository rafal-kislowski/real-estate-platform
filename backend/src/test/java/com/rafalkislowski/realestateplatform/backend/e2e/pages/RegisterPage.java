package com.rafalkislowski.realestateplatform.backend.e2e.pages;

import org.openqa.selenium.By;
import org.openqa.selenium.WebDriver;

import com.rafalkislowski.realestateplatform.backend.e2e.SeleniumSettings;
import com.rafalkislowski.realestateplatform.backend.e2e.TestDataFactory.RegisteredUser;

public class RegisterPage extends BasePage {

	private static final By FORM = By.cssSelector("[data-testid='register-form']");
	private static final By FIRST_NAME_INPUT = By.cssSelector("[data-testid='register-first-name-input']");
	private static final By LAST_NAME_INPUT = By.cssSelector("[data-testid='register-last-name-input']");
	private static final By EMAIL_INPUT = By.cssSelector("[data-testid='register-email-input']");
	private static final By PASSWORD_INPUT = By.cssSelector("[data-testid='register-password-input']");
	private static final By CONFIRM_PASSWORD_INPUT = By.cssSelector("[data-testid='register-confirm-password-input']");
	private static final By SUBMIT_BUTTON = By.cssSelector("[data-testid='register-submit-button']");

	public RegisterPage(WebDriver driver, SeleniumSettings settings) {
		super(driver, settings);
	}

	public void open() {
		open("/register");
		waitForPageReady(FORM);
	}

	public void register(RegisteredUser user) {
		type(FIRST_NAME_INPUT, user.firstName());
		type(LAST_NAME_INPUT, user.lastName());
		type(EMAIL_INPUT, user.email());
		type(PASSWORD_INPUT, user.password());
		type(CONFIRM_PASSWORD_INPUT, user.password());
		click(SUBMIT_BUTTON);
	}
}
