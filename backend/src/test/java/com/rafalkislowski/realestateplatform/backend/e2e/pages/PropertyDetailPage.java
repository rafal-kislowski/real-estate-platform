package com.rafalkislowski.realestateplatform.backend.e2e.pages;

import org.openqa.selenium.Alert;
import org.openqa.selenium.By;
import org.openqa.selenium.WebDriver;
import org.openqa.selenium.support.ui.ExpectedConditions;

import com.rafalkislowski.realestateplatform.backend.e2e.SeleniumSettings;

public class PropertyDetailPage extends BasePage {

	private static final By PAGE = By.cssSelector("[data-testid='property-detail-page']");
	private static final By TITLE = By.cssSelector("[data-testid='property-detail-title']");
	private static final By ACTIONS_TRIGGER = By.cssSelector("[data-testid='property-actions-trigger']");
	private static final By EDIT_LINK = By.cssSelector("[data-testid='property-edit-link']");
	private static final By DELETE_BUTTON = By.cssSelector("[data-testid='property-delete-button']");

	public PropertyDetailPage(WebDriver driver, SeleniumSettings settings) {
		super(driver, settings);
	}

	public void waitUntilLoaded() {
		waitForPageReady(PAGE);
		waitForVisible(TITLE);
	}

	public String title() {
		return text(TITLE);
	}

	public void openEditForm() {
		openActionsMenu();
		click(EDIT_LINK);
	}

	public void deleteProperty() {
		openActionsMenu();
		click(DELETE_BUTTON);

		Alert alert = wait.until(ExpectedConditions.alertIsPresent());
		alert.accept();
	}

	private void openActionsMenu() {
		click(ACTIONS_TRIGGER);
		waitForVisible(DELETE_BUTTON);
	}
}
