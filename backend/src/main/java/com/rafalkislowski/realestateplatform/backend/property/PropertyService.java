package com.rafalkislowski.realestateplatform.backend.property;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.rafalkislowski.realestateplatform.backend.exception.ResourceNotFoundException;
import com.rafalkislowski.realestateplatform.backend.property.dto.CreatePropertyRequest;
import com.rafalkislowski.realestateplatform.backend.property.dto.PropertyResponse;
import com.rafalkislowski.realestateplatform.backend.property.dto.UpdatePropertyRequest;
import lombok.RequiredArgsConstructor;

@Service
@Transactional
@RequiredArgsConstructor
public class PropertyService {

	private final PropertyRepository propertyRepository;

	@Transactional(readOnly = true)
	public List<PropertyResponse> findAll() {
		return propertyRepository.findAll()
				.stream()
				.map(this::toResponse)
				.toList();
	}

	@Transactional(readOnly = true)
	public PropertyResponse findById(Long id) {
		return toResponse(getProperty(id));
	}

	public PropertyResponse create(CreatePropertyRequest request) {
		Property property = new Property();
		apply(property, request.title(), request.city(), request.country(), request.region(), request.street(),
				request.price(), request.area(), request.rooms(), request.bathrooms(),
				request.description(), request.imageUrl(), request.imageUrls(), request.propertyType(), request.marketType(), request.transactionType(), request.status());
		return toResponse(propertyRepository.save(property));
	}

	public PropertyResponse update(Long id, UpdatePropertyRequest request) {
		Property property = getProperty(id);
		apply(property, request.title(), request.city(), request.country(), request.region(), request.street(),
				request.price(), request.area(), request.rooms(), request.bathrooms(),
				request.description(), request.imageUrl(), request.imageUrls(), request.propertyType(), request.marketType(), request.transactionType(), request.status());
		return toResponse(propertyRepository.save(property));
	}

	public void delete(Long id) {
		Property property = getProperty(id);
		propertyRepository.delete(property);
	}

	private Property getProperty(Long id) {
		return propertyRepository.findById(id)
				.orElseThrow(() -> new ResourceNotFoundException("Property with id " + id + " was not found"));
	}

	private void apply(Property property, String title, String city, String country, String region, String street,
			BigDecimal price, BigDecimal area, Integer rooms, Integer bathrooms, String description, String imageUrl, List<String> imageUrls, PropertyType propertyType,
			PropertyMarketType marketType, PropertyTransactionType transactionType, PropertyStatus status) {
		validatePropertyDetails(propertyType, rooms, bathrooms);
		List<String> normalizedImageUrls = normalizeImageUrls(imageUrls, imageUrl);

		property.setTitle(title.trim());
		property.setCity(city.trim());
		property.setCountry(country.trim());
		property.setRegion(normalizeOptionalText(region));
		property.setStreet(normalizeOptionalText(street));
		property.setPrice(price);
		property.setArea(area);
		property.setRooms(propertyType == PropertyType.PLOT ? null : rooms);
		property.setBathrooms(propertyType == PropertyType.PLOT ? null : bathrooms);
		property.setDescription(description.trim());
		property.setImageUrl(normalizedImageUrls.isEmpty() ? null : normalizedImageUrls.get(0));
		property.replaceImages(buildPropertyImages(property, normalizedImageUrls));
		property.setPropertyType(propertyType);
		property.setMarketType(marketType);
		property.setTransactionType(transactionType);
		property.setStatus(status);
	}

	private String normalizeOptionalText(String value) {
		if (value == null) {
			return null;
		}

		String normalizedValue = value.trim();
		return normalizedValue.isEmpty() ? null : normalizedValue;
	}

	private List<String> normalizeImageUrls(List<String> imageUrls, String fallbackImageUrl) {
		List<String> normalizedImageUrls = new ArrayList<>();

		if (imageUrls != null) {
			for (String imageUrl : imageUrls) {
				String normalizedImageUrl = normalizeOptionalText(imageUrl);
				if (normalizedImageUrl != null && !normalizedImageUrls.contains(normalizedImageUrl)) {
					normalizedImageUrls.add(normalizedImageUrl);
				}
			}
		}

		if (normalizedImageUrls.isEmpty()) {
			String normalizedFallbackImageUrl = normalizeOptionalText(fallbackImageUrl);
			if (normalizedFallbackImageUrl != null) {
				normalizedImageUrls.add(normalizedFallbackImageUrl);
			}
		}

		return normalizedImageUrls;
	}

	private List<PropertyImage> buildPropertyImages(Property property, List<String> imageUrls) {
		List<PropertyImage> images = new ArrayList<>();

		for (int index = 0; index < imageUrls.size(); index++) {
			PropertyImage image = new PropertyImage();
			image.setProperty(property);
			image.setUrl(imageUrls.get(index));
			image.setPosition(index);
			images.add(image);
		}

		return images;
	}

	private void validatePropertyDetails(PropertyType propertyType, Integer rooms, Integer bathrooms) {
		if (propertyType == PropertyType.PLOT) {
			return;
		}

		if (rooms == null || rooms < 1) {
			throw new IllegalArgumentException("Rooms must be greater than 0 for this property type");
		}

		if (bathrooms == null || bathrooms < 1) {
			throw new IllegalArgumentException("Bathrooms must be greater than 0 for this property type");
		}
	}

	private PropertyResponse toResponse(Property property) {
		return new PropertyResponse(
				property.getId(),
				property.getTitle(),
				property.getCity(),
				property.getCountry(),
				property.getRegion(),
				property.getStreet(),
				property.getPrice(),
				property.getArea(),
				property.getRooms(),
				property.getBathrooms(),
				property.getDescription(),
				property.getImageUrl(),
				property.getImages().stream().map(PropertyImage::getUrl).toList(),
				property.getPropertyType(),
				property.getMarketType(),
				property.getTransactionType(),
				property.getStatus() == null ? PropertyStatus.ACTIVE : property.getStatus(),
				property.getCreatedAt(),
				property.getUpdatedAt());
	}
}
