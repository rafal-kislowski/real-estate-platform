package com.rafalkislowski.realestateplatform.backend.property.dto;

import java.math.BigDecimal;
import java.util.List;

import com.rafalkislowski.realestateplatform.backend.property.PropertyMarketType;
import com.rafalkislowski.realestateplatform.backend.property.PropertyFloorCategory;
import com.rafalkislowski.realestateplatform.backend.property.PropertyPlotPurpose;
import com.rafalkislowski.realestateplatform.backend.property.PropertyStatus;
import com.rafalkislowski.realestateplatform.backend.property.PropertyTransactionType;
import com.rafalkislowski.realestateplatform.backend.property.PropertyType;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record UpdatePropertyRequest(
		@NotBlank(message = "Title is required")
		@Size(max = 120, message = "Title must be at most 120 characters")
		String title,
		@NotBlank(message = "City is required")
		@Size(max = 80, message = "City must be at most 80 characters")
		String city,
		@NotBlank(message = "Country is required")
		@Size(max = 80, message = "Country must be at most 80 characters")
		String country,
		@Size(max = 120, message = "Region must be at most 120 characters")
		String region,
		@Size(max = 160, message = "Street must be at most 160 characters")
		String street,
		@DecimalMin(value = "-90.0", message = "Latitude must be greater than or equal to -90")
		@DecimalMax(value = "90.0", message = "Latitude must be less than or equal to 90")
		BigDecimal latitude,
		@DecimalMin(value = "-180.0", message = "Longitude must be greater than or equal to -180")
		@DecimalMax(value = "180.0", message = "Longitude must be less than or equal to 180")
		BigDecimal longitude,
		@NotNull(message = "Price is required")
		@DecimalMin(value = "0.0", inclusive = false, message = "Price must be greater than 0")
		BigDecimal price,
		@NotNull(message = "Area is required")
		@DecimalMin(value = "0.0", inclusive = false, message = "Area must be greater than 0")
		BigDecimal area,
		Integer rooms,
		Integer bathrooms,
		PropertyPlotPurpose plotPurpose,
		@DecimalMin(value = "0.0", inclusive = false, message = "Plot width must be greater than 0")
		BigDecimal plotWidth,
		@DecimalMin(value = "0.0", inclusive = false, message = "Plot length must be greater than 0")
		BigDecimal plotLength,
		Integer buildYear,
		PropertyFloorCategory floorCategory,
		Integer floorNumber,
		Integer totalFloors,
		@NotBlank(message = "Description is required")
		@Size(max = 2000, message = "Description must be at most 2000 characters")
		String description,
		@Size(max = 500, message = "Image URL must be at most 500 characters")
		String imageUrl,
		@Size(max = 12, message = "You can provide up to 12 gallery images")
		List<@Size(max = 500, message = "Each image URL must be at most 500 characters") String> imageUrls,
		@NotNull(message = "Property type is required")
		PropertyType propertyType,
		@NotNull(message = "Market type is required")
		PropertyMarketType marketType,
		@NotNull(message = "Transaction type is required")
		PropertyTransactionType transactionType,
		boolean featured,
		@NotNull(message = "Status is required")
		PropertyStatus status) {
}
