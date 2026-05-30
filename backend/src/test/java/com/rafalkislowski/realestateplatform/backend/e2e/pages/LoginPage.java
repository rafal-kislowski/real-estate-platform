package com.rafalkislowski.realestateplatform.backend.e2e.pages;

import org.openqa.selenium.By;
import org.openqa.selenium.WebDriver;

import com.rafalkislowski.realestateplatform.backend.e2e.SeleniumSettings;

public class LoginPage extends BasePage {

	private static final By FORM = By.cssSelector("[data-testid='login-form']");
	private static final By EMAIL_INPUT = By.cssSelector("[data-testid='login-email-input']");
	private static final By PASSWORD_INPUT = By.cssSelector("[data-testid='login-password-input']");
	private static final By SUBMIT_BUTTON = By.cssSelector("[data-testid='login-submit-button']");

	public LoginPage(WebDriver driver, SeleniumSettings settings) {
		super(driver, settings);
	}

	public void open() {
		open("/login");
		waitForPageReady(FORM);
	}

	public void signIn(String email, String password) {
		type(EMAIL_INPUT, email);
		type(PASSWORD_INPUT, password);
		click(SUBMIT_BUTTON);
	}

	public void signInAsAdmin() {
		signIn(settings.adminEmail(), settings.adminPassword());
	}
}
