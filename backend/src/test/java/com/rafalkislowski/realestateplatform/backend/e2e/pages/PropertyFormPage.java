package com.rafalkislowski.realestateplatform.backend.e2e.pages;

import org.openqa.selenium.By;
import org.openqa.selenium.WebDriver;

import com.rafalkislowski.realestateplatform.backend.e2e.SeleniumSettings;
import com.rafalkislowski.realestateplatform.backend.e2e.TestDataFactory.PropertyDraft;

public class PropertyFormPage extends BasePage {

	private static final By FORM = By.cssSelector("[data-testid='property-form']");
	private static final By TITLE_INPUT = By.cssSelector("[data-testid='property-title-input']");
	private static final By PRICE_INPUT = By.cssSelector("[data-testid='property-price-input']");
	private static final By COUNTRY_INPUT = By.cssSelector("[data-testid='property-country-input']");
	private static final By CITY_INPUT = By.cssSelector("[data-testid='property-city-input']");
	private static final By REGION_INPUT = By.cssSelector("[data-testid='property-region-input']");
	private static final By STREET_INPUT = By.cssSelector("[data-testid='property-street-input']");
	private static final By AREA_INPUT = By.cssSelector("[data-testid='property-area-input']");
	private static final By ROOMS_INPUT = By.cssSelector("[data-testid='property-rooms-input']");
	private static final By BATHROOMS_INPUT = By.cssSelector("[data-testid='property-bathrooms-input']");
	private static final By DESCRIPTION_INPUT = By.cssSelector("[data-testid='property-description-input']");
	private static final By SUBMIT_BUTTON = By.cssSelector("[data-testid='property-submit-button']");

	public PropertyFormPage(WebDriver driver, SeleniumSettings settings) {
		super(driver, settings);
	}

	public void waitUntilLoaded() {
		waitForPageReady(FORM);
	}

	public void fill(PropertyDraft draft) {
		type(TITLE_INPUT, draft.title());
		type(PRICE_INPUT, String.valueOf(draft.price()));
		type(COUNTRY_INPUT, draft.country());
		type(CITY_INPUT, draft.city());
		type(REGION_INPUT, draft.region());
		type(STREET_INPUT, draft.street());
		type(AREA_INPUT, String.valueOf(draft.area()));
		type(ROOMS_INPUT, String.valueOf(draft.rooms()));
		type(BATHROOMS_INPUT, String.valueOf(draft.bathrooms()));
		type(DESCRIPTION_INPUT, draft.description());
	}

	public void updateTitle(String updatedTitle) {
		type(TITLE_INPUT, updatedTitle);
	}

	public void submit() {
		click(SUBMIT_BUTTON);
	}
}
