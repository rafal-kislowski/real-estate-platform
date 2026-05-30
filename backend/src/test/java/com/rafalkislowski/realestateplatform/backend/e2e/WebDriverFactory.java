package com.rafalkislowski.realestateplatform.backend.e2e;

import java.time.Duration;

import org.openqa.selenium.Dimension;
import org.openqa.selenium.WebDriver;
import org.openqa.selenium.chrome.ChromeDriver;
import org.openqa.selenium.chrome.ChromeOptions;
import org.openqa.selenium.edge.EdgeDriver;
import org.openqa.selenium.edge.EdgeOptions;
import org.openqa.selenium.firefox.FirefoxDriver;
import org.openqa.selenium.firefox.FirefoxOptions;

final class WebDriverFactory {

	private WebDriverFactory() {
	}

	static WebDriver create(SeleniumSettings settings) {
		WebDriver driver = switch (settings.browser()) {
			case "chrome" -> createChromeDriver(settings);
			case "firefox" -> createFirefoxDriver(settings);
			case "edge" -> createEdgeDriver(settings);
			default -> throw new IllegalArgumentException("Unsupported selenium browser: " + settings.browser());
		};

		driver.manage().timeouts().implicitlyWait(Duration.ZERO);
		driver.manage().window().setSize(new Dimension(1600, 1200));
		return driver;
	}

	private static WebDriver createChromeDriver(SeleniumSettings settings) {
		ChromeOptions options = new ChromeOptions();
		options.addArguments("--window-size=1600,1200");

		if (settings.headless()) {
			options.addArguments("--headless=new");
		}

		return new ChromeDriver(options);
	}

	private static WebDriver createEdgeDriver(SeleniumSettings settings) {
		EdgeOptions options = new EdgeOptions();
		options.addArguments("--window-size=1600,1200");

		if (settings.headless()) {
			options.addArguments("--headless=new");
		}

		return new EdgeDriver(options);
	}

	private static WebDriver createFirefoxDriver(SeleniumSettings settings) {
		FirefoxOptions options = new FirefoxOptions();
		options.addArguments("--width=1600");
		options.addArguments("--height=1200");

		if (settings.headless()) {
			options.addArguments("-headless");
		}

		return new FirefoxDriver(options);
	}
}
