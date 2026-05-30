package com.rafalkislowski.realestateplatform.backend.e2e.pages;

import org.openqa.selenium.By;
import org.openqa.selenium.WebDriver;

import com.rafalkislowski.realestateplatform.backend.e2e.SeleniumSettings;

public class PropertyListPage extends BasePage {

	private static final By SEARCH_FORM = By.cssSelector("[data-testid='property-search-form']");
	private static final By LOCATION_FILTER_INPUT = By.cssSelector("[data-testid='property-location-filter-input']");
	private static final By SEARCH_BUTTON = By.cssSelector("[data-testid='search-listings-button']");
	private static final By CLEAR_FILTERS_BUTTON = By.cssSelector("[data-testid='clear-filters-button']");

	public PropertyListPage(WebDriver driver, SeleniumSettings settings) {
		super(driver, settings);
	}

	public void open() {
		open("/properties");
		waitUntilLoaded();
	}

	public void waitUntilLoaded() {
		waitForPageReady(SEARCH_FORM);
	}

	public void searchByLocation(String location) {
		type(LOCATION_FILTER_INPUT, location);
		click(SEARCH_BUTTON);
		waitForUrlContains("location=");
	}

	public void clearFilters() {
		click(CLEAR_FILTERS_BUTTON);
	}

	public void openPropertyByTitle(String title) {
		click(propertyTitleLink(title));
	}

	public boolean isPropertyVisible(String title) {
		return isPresent(propertyTitleLink(title));
	}

	public void waitForPropertyVisibility(String title, boolean expected) {
		waitForCondition(driver -> isPropertyVisible(title) == expected,
				"Expected visibility for property '" + title + "' to be " + expected);
	}

	private By propertyTitleLink(String title) {
		return By.xpath("//a[@data-testid='property-title-link' and normalize-space()='" + title + "']");
	}
}
