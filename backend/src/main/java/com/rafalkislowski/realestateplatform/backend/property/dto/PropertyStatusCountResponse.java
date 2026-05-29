package com.rafalkislowski.realestateplatform.backend.property.dto;

import com.rafalkislowski.realestateplatform.backend.property.PropertyStatus;

public record PropertyStatusCountResponse(
		PropertyStatus status,
		long count) {
}
