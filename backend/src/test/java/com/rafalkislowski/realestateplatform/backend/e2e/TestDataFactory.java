package com.rafalkislowski.realestateplatform.backend.e2e;

import java.time.Instant;

public final class TestDataFactory {

	private TestDataFactory() {
	}

	static RegisteredUser newUser() {
		String uniqueToken = String.valueOf(Instant.now().toEpochMilli());

		return new RegisteredUser(
				"Sel",
				"User" + uniqueToken,
				"selenium.user." + uniqueToken + "@realestateplatform.local",
				"UserPass123!");
	}

	static PropertyDraft newPropertyDraft() {
		String uniqueToken = String.valueOf(Instant.now().toEpochMilli());

		return new PropertyDraft(
				"Selenium Apartment " + uniqueToken,
				"Warsaw Selenium " + uniqueToken,
				"Poland",
				"Masovian",
				"Automation Street " + uniqueToken,
				875000,
				74,
				3,
				2,
				"""
				Selenium-generated property description.

				- close to transport
				- renovated interior
				- suitable for end-to-end coverage
				""");
	}

	public record RegisteredUser(
			String firstName,
			String lastName,
			String email,
			String password) {
	}

	public record PropertyDraft(
			String title,
			String city,
			String country,
			String region,
			String street,
			int price,
			int area,
			int rooms,
			int bathrooms,
			String description) {

		PropertyDraft withTitle(String updatedTitle) {
			return new PropertyDraft(
					updatedTitle,
					city,
					country,
					region,
					street,
					price,
					area,
					rooms,
					bathrooms,
					description);
		}
	}
}
