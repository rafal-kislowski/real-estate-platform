package com.rafalkislowski.realestateplatform.backend.property.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

import com.rafalkislowski.realestateplatform.backend.property.PropertyMarketType;
import com.rafalkislowski.realestateplatform.backend.property.PropertyFloorCategory;
import com.rafalkislowski.realestateplatform.backend.property.PropertyPlotPurpose;
import com.rafalkislowski.realestateplatform.backend.property.PropertyStatus;
import com.rafalkislowski.realestateplatform.backend.property.PropertyTransactionType;
import com.rafalkislowski.realestateplatform.backend.property.PropertyType;

public record PropertyResponse(
		Long id,
		Long ownerId,
		String ownerName,
		String ownerEmail,
		String ownerPhoneNumber,
		String ownerWhatsAppNumber,
		String ownerLinkedInUrl,
		String ownerAvatarUrl,
		String ownerPosition,
		String title,
		String city,
		String country,
		String region,
		String street,
		BigDecimal latitude,
		BigDecimal longitude,
		BigDecimal price,
		BigDecimal area,
		Integer rooms,
		Integer bathrooms,
		PropertyPlotPurpose plotPurpose,
		BigDecimal plotWidth,
		BigDecimal plotLength,
		Integer buildYear,
		PropertyFloorCategory floorCategory,
		Integer floorNumber,
		Integer totalFloors,
		String description,
		String imageUrl,
		List<String> imageUrls,
		PropertyType propertyType,
		PropertyMarketType marketType,
		PropertyTransactionType transactionType,
		boolean featured,
		PropertyStatus status,
		LocalDateTime createdAt,
		LocalDateTime updatedAt) {
}
