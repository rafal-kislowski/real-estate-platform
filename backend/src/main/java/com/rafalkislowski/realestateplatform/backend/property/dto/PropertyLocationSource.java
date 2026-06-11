package com.rafalkislowski.realestateplatform.backend.property.dto;

public record PropertyLocationSource(
		String city,
		String region,
		String street,
		String country) {
}
