package com.rafalkislowski.realestateplatform.backend.e2e;

public record SeleniumSettings(
		String baseUrl,
		String apiBaseUrl,
		String browser,
		boolean headless,
		String adminEmail,
		String adminPassword,
		String dbUrl,
		String dbUsername,
		String dbPassword) {

	static SeleniumSettings fromSystemProperties() {
		return new SeleniumSettings(
				normalizeBaseUrl(readString("selenium.base-url", "http://localhost:4200")),
				normalizeBaseUrl(readString("selenium.api-base-url", "http://localhost:8080")),
				readString("selenium.browser", "chrome").toLowerCase(),
				readBoolean("selenium.headless", true),
				readString("selenium.admin.email", "admin@realestateplatform.local"),
				readString("selenium.admin.password", "Admin123!"),
				readString("selenium.db-url", "jdbc:mysql://localhost:3306/realestate"),
				readString("selenium.db-username", "app_user"),
				readString("selenium.db-password", "app_password"));
	}

	private static String readString(String key, String defaultValue) {
		String value = System.getProperty(key);
		if (value == null || value.isBlank()) {
			return defaultValue;
		}

		return value.trim();
	}

	private static boolean readBoolean(String key, boolean defaultValue) {
		String value = System.getProperty(key);
		if (value == null || value.isBlank()) {
			return defaultValue;
		}

		return Boolean.parseBoolean(value);
	}

	private static String normalizeBaseUrl(String baseUrl) {
		String normalized = baseUrl.trim();
		return normalized.endsWith("/") ? normalized.substring(0, normalized.length() - 1) : normalized;
	}
}
