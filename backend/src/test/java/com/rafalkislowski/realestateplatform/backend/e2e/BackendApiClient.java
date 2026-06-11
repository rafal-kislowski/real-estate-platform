package com.rafalkislowski.realestateplatform.backend.e2e;

import java.io.IOException;
import java.net.CookieManager;
import java.net.CookiePolicy;
import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.rafalkislowski.realestateplatform.backend.e2e.TestDataFactory.PropertyDraft;

final class BackendApiClient {

	private static final String CSRF_COOKIE_NAME = "XSRF-TOKEN";
	private static final String CSRF_HEADER_NAME = "X-XSRF-TOKEN";

	private final ObjectMapper objectMapper = new ObjectMapper();
	private final CookieManager cookieManager = new CookieManager(null, CookiePolicy.ACCEPT_ALL);
	private final HttpClient httpClient = HttpClient.newBuilder()
			.cookieHandler(cookieManager)
			.connectTimeout(Duration.ofSeconds(15))
			.build();
	private final String authBaseUrl;
	private final String propertiesBaseUrl;

	BackendApiClient(SeleniumSettings settings) {
		this.authBaseUrl = settings.apiBaseUrl() + "/api/auth";
		this.propertiesBaseUrl = settings.apiBaseUrl() + "/api/properties";
	}

	void loginAsAdmin(SeleniumSettings settings) throws IOException, InterruptedException {
		ensureCsrfCookie();

		HttpRequest request = HttpRequest.newBuilder(URI.create(authBaseUrl + "/login"))
				.header("Content-Type", "application/json")
				.header(CSRF_HEADER_NAME, csrfToken())
				.POST(HttpRequest.BodyPublishers.ofString(objectMapper.writeValueAsString(Map.of(
						"email", settings.adminEmail(),
						"password", settings.adminPassword()))))
				.build();

		HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
		assertSuccessful(response, "admin login");
	}

	CreatedProperty createProperty(PropertyDraft draft) throws IOException, InterruptedException {
		Map<String, Object> payload = new LinkedHashMap<>();
		payload.put("title", draft.title());
		payload.put("country", draft.country());
		payload.put("city", draft.city());
		payload.put("region", draft.region());
		payload.put("street", draft.street());
		payload.put("price", draft.price());
		payload.put("area", draft.area());
		payload.put("rooms", draft.rooms());
		payload.put("bathrooms", draft.bathrooms());
		payload.put("plotPurpose", null);
		payload.put("plotWidth", null);
		payload.put("plotLength", null);
		payload.put("buildYear", 2021);
		payload.put("floorCategory", "STANDARD");
		payload.put("floorNumber", 2);
		payload.put("totalFloors", 4);
		payload.put("description", draft.description());
		payload.put("imageUrl", "");
		payload.put("imageUrls", List.of());
		payload.put("propertyType", "APARTMENT");
		payload.put("marketType", "SECONDARY");
		payload.put("transactionType", "SALE");
		payload.put("featured", false);
		payload.put("status", "ACTIVE");

		HttpRequest request = HttpRequest.newBuilder(URI.create(propertiesBaseUrl))
				.header("Content-Type", "application/json")
				.header(CSRF_HEADER_NAME, csrfToken())
				.POST(HttpRequest.BodyPublishers.ofString(objectMapper.writeValueAsString(payload)))
				.build();

		HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
		assertSuccessful(response, "property creation");

		JsonNode body = objectMapper.readTree(response.body());
		return new CreatedProperty(
				body.get("id").asLong(),
				body.get("title").asText(),
				body.get("city").asText(),
				propertyPath(body));
	}

	void deletePropertyIfPresent(long propertyId) throws IOException, InterruptedException {
		ensureCsrfCookie();

		HttpRequest request = HttpRequest.newBuilder(URI.create(propertiesBaseUrl + "/" + propertyId))
				.header(CSRF_HEADER_NAME, csrfToken())
				.DELETE()
				.build();

		HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
		if (response.statusCode() == 404) {
			return;
		}

		assertSuccessful(response, "property deletion");
	}

	private void ensureCsrfCookie() throws IOException, InterruptedException {
		HttpRequest request = HttpRequest.newBuilder(URI.create(authBaseUrl + "/csrf"))
				.GET()
				.build();

		HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
		assertSuccessful(response, "csrf bootstrap");
	}

	private String csrfToken() {
		return cookieManager.getCookieStore().getCookies().stream()
				.filter(cookie -> CSRF_COOKIE_NAME.equals(cookie.getName()))
				.map(cookie -> cookie.getValue())
				.findFirst()
				.orElseThrow(() -> new IllegalStateException("Missing CSRF cookie for Selenium API client"));
	}

	private String propertyPath(JsonNode body) {
		long id = body.get("id").asLong();
		String title = body.get("title").asText();
		String slug = title.toLowerCase()
				.replaceAll("[^a-z0-9]+", "-")
				.replaceAll("^-+|-+$", "");

		return "/properties/" + id + "-" + URLEncoder.encode(slug, StandardCharsets.UTF_8);
	}

	private void assertSuccessful(HttpResponse<String> response, String action) {
		if (response.statusCode() >= 200 && response.statusCode() < 300) {
			return;
		}

		throw new IllegalStateException("Could not complete " + action + ": HTTP " + response.statusCode() + " " + response.body());
	}

	record CreatedProperty(
			long id,
			String title,
			String city,
			String path) {
	}
}
