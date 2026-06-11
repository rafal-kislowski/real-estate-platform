package com.rafalkislowski.realestateplatform.backend.property.dto;

public record PropertyLocationSuggestionResponse(
		String value,
		PropertyLocationSuggestionType type,
		String context) {
}
