package com.rafalkislowski.realestateplatform.backend.e2e.pages;

import java.time.Duration;

import org.openqa.selenium.By;
import org.openqa.selenium.ElementClickInterceptedException;
import org.openqa.selenium.JavascriptExecutor;
import org.openqa.selenium.Keys;
import org.openqa.selenium.NoSuchElementException;
import org.openqa.selenium.StaleElementReferenceException;
import org.openqa.selenium.TimeoutException;
import org.openqa.selenium.WebDriver;
import org.openqa.selenium.WebElement;
import org.openqa.selenium.support.ui.ExpectedConditions;
import org.openqa.selenium.support.ui.WebDriverWait;

import com.rafalkislowski.realestateplatform.backend.e2e.SeleniumSettings;

public abstract class BasePage {

	protected final WebDriver driver;
	protected final SeleniumSettings settings;
	protected final WebDriverWait wait;

	protected BasePage(WebDriver driver, SeleniumSettings settings) {
		this.driver = driver;
		this.settings = settings;
		this.wait = new WebDriverWait(driver, Duration.ofSeconds(15));
	}

	protected void open(String path) {
		driver.get(settings.baseUrl() + path);
	}

	protected WebElement waitForVisible(By locator) {
		return wait.until(ExpectedConditions.visibilityOfElementLocated(locator));
	}

	protected void click(By locator) {
		StaleElementReferenceException lastStaleElementException = null;

		for (int attempt = 0; attempt < 3; attempt += 1) {
			try {
				WebElement element = wait.until(ExpectedConditions.elementToBeClickable(locator));
				click(element);
				return;
			} catch (StaleElementReferenceException ex) {
				lastStaleElementException = ex;
			}
		}

		if (lastStaleElementException != null) {
			throw lastStaleElementException;
		}
	}

	protected void click(WebElement element) {
		try {
			element.click();
		} catch (ElementClickInterceptedException ex) {
			((JavascriptExecutor) driver).executeScript("arguments[0].click();", element);
		}
	}

	protected void type(By locator, String value) {
		WebElement element = waitForVisible(locator);
		element.sendKeys(Keys.chord(Keys.CONTROL, "a"), Keys.DELETE);
		element.sendKeys(value);
	}

	protected void setCheckbox(By locator, boolean checked) {
		WebElement element = waitForVisible(locator);
		if (element.isSelected() != checked) {
			click(element);
		}
	}

	protected String text(By locator) {
		return waitForVisible(locator).getText().trim();
	}

	protected boolean isPresent(By locator) {
		return !driver.findElements(locator).isEmpty();
	}

	protected boolean isVisible(By locator) {
		try {
			return waitForVisible(locator).isDisplayed();
		} catch (TimeoutException ex) {
			return false;
		}
	}

	protected void waitForUrlContains(String fragment) {
		wait.until(driver -> driver.getCurrentUrl().contains(fragment));
	}

	protected void waitForCondition(java.util.function.Function<WebDriver, Boolean> condition, String failureMessage) {
		wait.until(driver -> Boolean.TRUE.equals(condition.apply(driver)));
	}

	protected void selectOption(By selectHostLocator, String optionLabel) {
		click(waitForVisible(selectHostLocator).findElement(By.cssSelector(".ui-select__trigger")));

		By optionLocator = By.xpath("//button[contains(@class,'ui-select__option')][.//span[normalize-space()='" + optionLabel + "']]");
		click(optionLocator);
	}

	protected void waitForPageReady(By anchor) {
		wait.until(driver -> {
			try {
				if ("complete".equals(((JavascriptExecutor) driver).executeScript("return document.readyState"))) {
					return isPresent(anchor);
				}
				return false;
			} catch (StaleElementReferenceException | NoSuchElementException ex) {
				return false;
			}
		});
	}
}
