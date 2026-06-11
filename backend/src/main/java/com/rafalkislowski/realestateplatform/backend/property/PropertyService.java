package com.rafalkislowski.realestateplatform.backend.property;

import java.math.BigDecimal;
import java.text.Normalizer;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Comparator;
import java.util.EnumMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.rafalkislowski.realestateplatform.backend.auth.AppUserPrincipal;
import com.rafalkislowski.realestateplatform.backend.exception.ResourceNotFoundException;
import com.rafalkislowski.realestateplatform.backend.property.dto.CreatePropertyRequest;
import com.rafalkislowski.realestateplatform.backend.property.dto.PagedResponse;
import com.rafalkislowski.realestateplatform.backend.property.dto.PropertyLocationSource;
import com.rafalkislowski.realestateplatform.backend.property.dto.PropertyLocationSuggestionResponse;
import com.rafalkislowski.realestateplatform.backend.property.dto.PropertyLocationSuggestionType;
import com.rafalkislowski.realestateplatform.backend.property.dto.PropertyResponse;
import com.rafalkislowski.realestateplatform.backend.property.dto.PropertySearchCriteria;
import com.rafalkislowski.realestateplatform.backend.property.dto.PropertyStatusCountResponse;
import com.rafalkislowski.realestateplatform.backend.property.dto.UpdatePropertyRequest;
import com.rafalkislowski.realestateplatform.backend.user.AppUser;
import com.rafalkislowski.realestateplatform.backend.user.AppUserRepository;
import com.rafalkislowski.realestateplatform.backend.user.UserRole;
import lombok.RequiredArgsConstructor;

@Service
@Transactional
@RequiredArgsConstructor
public class PropertyService {

	private static final int DEFAULT_PAGE_SIZE = 9;
	private static final int MAX_PAGE_SIZE = 36;
	private static final int MAX_LOCATION_SUGGESTION_LIMIT = 12;
	private static final Sort DEFAULT_SORT = Sort.by(Sort.Direction.DESC, "updatedAt");
	private static final String STATUS_PRIORITY_SORT_KEY = "statusPriority";

	private final PropertyRepository propertyRepository;
	private final AppUserRepository appUserRepository;

	@Transactional(readOnly = true)
	public PagedResponse<PropertyResponse> findAll(Pageable pageable, PropertySearchCriteria searchCriteria) {
		Sort resolvedSort = resolveSort(pageable);
		return PagedResponse.from(propertyRepository.findAll(
				buildSpecification(searchCriteria, resolvedSort),
				normalizePageable(pageable, resolvedSort)).map(this::toResponse));
	}

	@Transactional(readOnly = true)
	public PropertyResponse findById(Long id) {
		return toResponse(getProperty(id));
	}

	@Transactional(readOnly = true)
	public List<PropertyLocationSuggestionResponse> findLocationSuggestions(String query, int limit) {
		String normalizedQuery = normalizeForSearch(query);
		if (normalizedQuery == null) {
			return List.of();
		}

		int resolvedLimit = Math.max(1, Math.min(limit, MAX_LOCATION_SUGGESTION_LIMIT));
		Map<String, LocationSuggestionCandidate> candidatesByKey = new LinkedHashMap<>();

		for (PropertyLocationSource source : propertyRepository.findDistinctLocationSources()) {
			collectLocationSuggestion(candidatesByKey, source.city(), PropertyLocationSuggestionType.CITY, joinLocationParts(source.region(), source.country()));
			collectLocationSuggestion(candidatesByKey, source.region(), PropertyLocationSuggestionType.REGION, joinLocationParts(source.city(), source.country()));
			collectLocationSuggestion(candidatesByKey, source.street(), PropertyLocationSuggestionType.STREET, joinLocationParts(source.city(), source.region(), source.country()));
			collectLocationSuggestion(candidatesByKey, source.country(), PropertyLocationSuggestionType.COUNTRY, null);
		}

		return candidatesByKey.values().stream()
				.filter((candidate) -> candidate.normalizedValue().contains(normalizedQuery))
				.sorted(locationSuggestionComparator(normalizedQuery))
				.limit(resolvedLimit)
				.map((candidate) -> new PropertyLocationSuggestionResponse(candidate.value(), candidate.type(), candidate.context()))
				.toList();
	}

	@Transactional(readOnly = true)
	public PagedResponse<PropertyResponse> findMine(AppUserPrincipal principal, Pageable pageable, PropertySearchCriteria searchCriteria) {
		Sort resolvedSort = resolveSort(pageable);
		Pageable normalizedPageable = normalizePageable(pageable, resolvedSort);
		Specification<Property> specification = buildSpecification(searchCriteria, resolvedSort);

		if (principal.role() == UserRole.ADMIN) {
			return PagedResponse.from(propertyRepository.findAll(specification, normalizedPageable).map(this::toResponse));
		}

		return PagedResponse.from(propertyRepository.findAll(specification.and(PropertySpecifications.ownedBy(principal.id())), normalizedPageable).map(this::toResponse));
	}

	@Transactional(readOnly = true)
	public List<PropertyStatusCountResponse> findMineStatusCounts(AppUserPrincipal principal, PropertySearchCriteria searchCriteria) {
		Specification<Property> specification = buildSpecification(clearStatusFilters(searchCriteria), Sort.unsorted());

		if (principal.role() != UserRole.ADMIN) {
			specification = specification.and(PropertySpecifications.ownedBy(principal.id()));
		}

		Map<PropertyStatus, Long> countsByStatus = new EnumMap<>(PropertyStatus.class);
		Arrays.stream(PropertyStatus.values()).forEach((status) -> countsByStatus.put(status, 0L));

		propertyRepository.findAll(specification)
				.forEach((property) -> countsByStatus.merge(
						property.getStatus() == null ? PropertyStatus.ACTIVE : property.getStatus(),
						1L,
						Long::sum));

		return Arrays.stream(PropertyStatus.values())
				.map((status) -> new PropertyStatusCountResponse(status, countsByStatus.getOrDefault(status, 0L)))
				.toList();
	}

	public PropertyResponse create(CreatePropertyRequest request, AppUserPrincipal principal) {
		Property property = new Property();
		property.setOwner(getOwner(principal.id()));
		apply(property, request.title(), request.city(), request.country(), request.region(), request.street(), request.latitude(), request.longitude(),
				request.price(), request.area(), request.rooms(), request.bathrooms(),
				request.plotPurpose(), request.plotWidth(), request.plotLength(),
				request.buildYear(), request.floorCategory(), request.floorNumber(), request.totalFloors(),
				request.description(), request.imageUrl(), request.imageUrls(), request.propertyType(), request.marketType(), request.transactionType(), request.featured(), request.status());
		return toResponse(propertyRepository.save(property));
	}

	public PropertyResponse update(Long id, UpdatePropertyRequest request, AppUserPrincipal principal) {
		Property property = getProperty(id);
		assertCanManage(property, principal);
		apply(property, request.title(), request.city(), request.country(), request.region(), request.street(), request.latitude(), request.longitude(),
				request.price(), request.area(), request.rooms(), request.bathrooms(),
				request.plotPurpose(), request.plotWidth(), request.plotLength(),
				request.buildYear(), request.floorCategory(), request.floorNumber(), request.totalFloors(),
				request.description(), request.imageUrl(), request.imageUrls(), request.propertyType(), request.marketType(), request.transactionType(), request.featured(), request.status());
		return toResponse(propertyRepository.save(property));
	}

	public void delete(Long id, AppUserPrincipal principal) {
		Property property = getProperty(id);
		assertCanManage(property, principal);
		propertyRepository.delete(property);
	}

	private Property getProperty(Long id) {
		return propertyRepository.findById(id)
				.orElseThrow(() -> new ResourceNotFoundException("Property with id " + id + " was not found"));
	}

	private AppUser getOwner(Long ownerId) {
		return appUserRepository.findById(ownerId)
				.orElseThrow(() -> new ResourceNotFoundException("User with id " + ownerId + " was not found"));
	}

	private void assertCanManage(Property property, AppUserPrincipal principal) {
		if (principal.role() == UserRole.ADMIN) {
			return;
		}

		if (property.getOwner() == null || !principal.id().equals(property.getOwner().getId())) {
			throw new AccessDeniedException("You can manage only your own properties");
		}
	}

	private void apply(Property property, String title, String city, String country, String region, String street, BigDecimal latitude, BigDecimal longitude,
			BigDecimal price, BigDecimal area, Integer rooms, Integer bathrooms, PropertyPlotPurpose plotPurpose, BigDecimal plotWidth, BigDecimal plotLength,
			Integer buildYear, PropertyFloorCategory floorCategory, Integer floorNumber,
			Integer totalFloors, String description, String imageUrl, List<String> imageUrls, PropertyType propertyType,
			PropertyMarketType marketType, PropertyTransactionType transactionType, boolean featured, PropertyStatus status) {
		validatePropertyDetails(propertyType, rooms, bathrooms, plotPurpose, plotWidth, plotLength, buildYear, floorCategory, floorNumber, totalFloors);
		validateCoordinates(latitude, longitude);
		List<String> normalizedImageUrls = normalizeImageUrls(imageUrls, imageUrl);

		property.setTitle(title.trim());
		property.setCity(city.trim());
		property.setCountry(country.trim());
		property.setRegion(normalizeOptionalText(region));
		property.setStreet(normalizeOptionalText(street));
		property.setLatitude(latitude);
		property.setLongitude(longitude);
		property.setPrice(price);
		property.setArea(area);
		property.setRooms(propertyType == PropertyType.PLOT ? null : rooms);
		property.setBathrooms(propertyType == PropertyType.PLOT ? null : bathrooms);
		property.setPlotPurpose(propertyType == PropertyType.PLOT ? plotPurpose : null);
		property.setPlotWidth(propertyType == PropertyType.PLOT ? plotWidth : null);
		property.setPlotLength(propertyType == PropertyType.PLOT ? plotLength : null);
		property.setBuildYear(propertyType == PropertyType.PLOT ? null : buildYear);
		property.setFloorCategory(hasFloorDetails(propertyType) ? floorCategory : null);
		property.setFloorNumber(hasFloorDetails(propertyType) && floorCategory == PropertyFloorCategory.STANDARD ? floorNumber : null);
		property.setTotalFloors(hasFloorDetails(propertyType) ? totalFloors : null);
		property.setDescription(description.trim());
		property.setImageUrl(normalizedImageUrls.isEmpty() ? null : normalizedImageUrls.get(0));
		property.replaceImages(buildPropertyImages(property, normalizedImageUrls));
		property.setPropertyType(propertyType);
		property.setMarketType(marketType);
		property.setTransactionType(transactionType);
		property.setFeatured(featured);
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

	private void validatePropertyDetails(PropertyType propertyType, Integer rooms, Integer bathrooms, PropertyPlotPurpose plotPurpose, BigDecimal plotWidth, BigDecimal plotLength, Integer buildYear,
			PropertyFloorCategory floorCategory, Integer floorNumber, Integer totalFloors) {
		if (propertyType == PropertyType.PLOT) {
			if (plotWidth != null && plotWidth.signum() <= 0) {
				throw new IllegalArgumentException("Plot width must be greater than 0");
			}

			if (plotLength != null && plotLength.signum() <= 0) {
				throw new IllegalArgumentException("Plot length must be greater than 0");
			}

			return;
		}

		if (rooms == null || rooms < 1) {
			throw new IllegalArgumentException("Rooms must be greater than 0 for this property type");
		}

		if (bathrooms == null || bathrooms < 1) {
			throw new IllegalArgumentException("Bathrooms must be greater than 0 for this property type");
		}

		if (buildYear != null) {
			int maxBuildYear = java.time.Year.now().getValue() + 1;
			if (buildYear < 1800 || buildYear > maxBuildYear) {
				throw new IllegalArgumentException("Build year must be between 1800 and " + maxBuildYear);
			}
		}

		if (!hasFloorDetails(propertyType)) {
			return;
		}

		if (floorCategory == null && floorNumber == null && totalFloors == null) {
			return;
		}

		if (floorCategory == null) {
			throw new IllegalArgumentException("Floor category is required when floor details are provided");
		}

		if (totalFloors == null || totalFloors < 1) {
			throw new IllegalArgumentException("Total floors must be greater than 0 when floor details are provided");
		}

		if (floorCategory == PropertyFloorCategory.STANDARD) {
			if (floorNumber == null || floorNumber < 1) {
				throw new IllegalArgumentException("Floor number must be greater than 0 for numbered floors");
			}

			if (floorNumber > totalFloors) {
				throw new IllegalArgumentException("Floor number cannot be greater than total floors");
			}
			return;
		}

		if (floorNumber != null) {
			throw new IllegalArgumentException("Floor number should be empty for basement, ground floor, and attic");
		}
	}

	private boolean hasFloorDetails(PropertyType propertyType) {
		return propertyType == PropertyType.APARTMENT || propertyType == PropertyType.COMMERCIAL;
	}

	private void validateCoordinates(BigDecimal latitude, BigDecimal longitude) {
		if (latitude == null && longitude == null) {
			return;
		}

		if (latitude == null || longitude == null) {
			throw new IllegalArgumentException("Latitude and longitude must be provided together");
		}

		if (latitude.compareTo(BigDecimal.valueOf(-90)) < 0 || latitude.compareTo(BigDecimal.valueOf(90)) > 0) {
			throw new IllegalArgumentException("Latitude must be between -90 and 90");
		}

		if (longitude.compareTo(BigDecimal.valueOf(-180)) < 0 || longitude.compareTo(BigDecimal.valueOf(180)) > 0) {
			throw new IllegalArgumentException("Longitude must be between -180 and 180");
		}
	}

	private Sort resolveSort(Pageable pageable) {
		return pageable.getSort().isSorted() ? pageable.getSort() : DEFAULT_SORT;
	}

	private Pageable normalizePageable(Pageable pageable, Sort sort) {
		int page = Math.max(pageable.getPageNumber(), 0);
		int size = pageable.getPageSize() > 0 ? Math.min(pageable.getPageSize(), MAX_PAGE_SIZE) : DEFAULT_PAGE_SIZE;
		return PageRequest.of(page, size, usesCustomStatusPriority(sort) ? Sort.unsorted() : sort);
	}

	private Specification<Property> buildSpecification(PropertySearchCriteria searchCriteria, Sort sort) {
		return PropertySpecifications.matches(searchCriteria == null ? new PropertySearchCriteria() : searchCriteria, sort);
	}

	private boolean usesCustomStatusPriority(Sort sort) {
		return sort.stream().anyMatch((order) -> STATUS_PRIORITY_SORT_KEY.equals(order.getProperty()));
	}

	private void collectLocationSuggestion(
			Map<String, LocationSuggestionCandidate> candidatesByKey,
			String value,
			PropertyLocationSuggestionType type,
			String context) {
		String normalizedValue = normalizeForSearch(value);
		if (normalizedValue == null) {
			return;
		}

		String normalizedContext = normalizeOptionalText(context);
		String key = type.name() + ":" + normalizedValue;
		LocationSuggestionCandidate nextCandidate = new LocationSuggestionCandidate(normalizeOptionalText(value), type, normalizedContext, normalizedValue);

		candidatesByKey.merge(
				key,
				nextCandidate,
				(current, incoming) -> shouldPreferIncomingCandidate(current, incoming) ? incoming : current);
	}

	private boolean shouldPreferIncomingCandidate(LocationSuggestionCandidate current, LocationSuggestionCandidate incoming) {
		if (current.context() == null) {
			return incoming.context() != null;
		}

		if (incoming.context() == null) {
			return false;
		}

		return incoming.context().length() > current.context().length();
	}

	private Comparator<LocationSuggestionCandidate> locationSuggestionComparator(String normalizedQuery) {
		return Comparator
				.comparingInt((LocationSuggestionCandidate candidate) -> matchRank(candidate.normalizedValue(), normalizedQuery))
				.thenComparingInt((candidate) -> typeRank(candidate.type()))
				.thenComparingInt((candidate) -> candidate.value().length())
				.thenComparing((candidate) -> candidate.normalizedValue(), String.CASE_INSENSITIVE_ORDER);
	}

	private int matchRank(String normalizedValue, String normalizedQuery) {
		if (normalizedValue.equals(normalizedQuery)) {
			return 0;
		}

		if (normalizedValue.startsWith(normalizedQuery)) {
			return 1;
		}

		return Arrays.stream(normalizedValue.split("\\s+"))
				.anyMatch((part) -> part.startsWith(normalizedQuery)) ? 2 : 3;
	}

	private int typeRank(PropertyLocationSuggestionType type) {
		return switch (type) {
			case CITY -> 0;
			case REGION -> 1;
			case COUNTRY -> 2;
			case STREET -> 3;
		};
	}

	private String joinLocationParts(String... values) {
		List<String> parts = Arrays.stream(values)
				.map(this::normalizeOptionalText)
				.filter(java.util.Objects::nonNull)
				.distinct()
				.toList();

		return parts.isEmpty() ? null : String.join(", ", parts);
	}

	private PropertySearchCriteria clearStatusFilters(PropertySearchCriteria searchCriteria) {
		PropertySearchCriteria source = searchCriteria == null ? new PropertySearchCriteria() : searchCriteria;
		PropertySearchCriteria cleared = new PropertySearchCriteria();
		cleared.setPropertyType(source.getPropertyType());
		cleared.setTransactionType(source.getTransactionType());
		cleared.setMarketType(source.getMarketType());
		cleared.setFeatured(source.getFeatured());
		cleared.setFloorCategory(source.getFloorCategory());
		cleared.setPlotPurpose(source.getPlotPurpose());
		cleared.setLocation(source.getLocation());
		cleared.setPriceMin(source.getPriceMin());
		cleared.setPriceMax(source.getPriceMax());
		cleared.setAreaMin(source.getAreaMin());
		cleared.setAreaMax(source.getAreaMax());
		cleared.setRooms(source.getRooms());
		cleared.setBuildYearMin(source.getBuildYearMin());
		cleared.setBuildYearMax(source.getBuildYearMax());
		return cleared;
	}

	private PropertyResponse toResponse(Property property) {
		return new PropertyResponse(
				property.getId(),
				property.getOwner() != null ? property.getOwner().getId() : null,
				property.getOwner() != null ? property.getOwner().getDisplayName() : null,
				property.getOwner() != null ? property.getOwner().getEmail() : null,
				property.getOwner() != null ? property.getOwner().getPhoneNumber() : null,
				property.getOwner() != null ? property.getOwner().getWhatsAppNumber() : null,
				property.getOwner() != null ? property.getOwner().getLinkedInUrl() : null,
				property.getOwner() != null ? property.getOwner().getAvatarUrl() : null,
				property.getOwner() != null ? property.getOwner().getPosition() : null,
				property.getTitle(),
				property.getCity(),
				property.getCountry(),
				property.getRegion(),
				property.getStreet(),
				property.getLatitude(),
				property.getLongitude(),
				property.getPrice(),
				property.getArea(),
				property.getRooms(),
				property.getBathrooms(),
				property.getPlotPurpose(),
				property.getPlotWidth(),
				property.getPlotLength(),
				property.getBuildYear(),
				property.getFloorCategory(),
				property.getFloorNumber(),
				property.getTotalFloors(),
				property.getDescription(),
				property.getImageUrl(),
				property.getImages().stream().map(PropertyImage::getUrl).toList(),
				property.getPropertyType(),
				property.getMarketType(),
				property.getTransactionType(),
				Boolean.TRUE.equals(property.getFeatured()),
				property.getStatus() == null ? PropertyStatus.ACTIVE : property.getStatus(),
				property.getCreatedAt(),
				property.getUpdatedAt());
	}

	private String normalizeForSearch(String value) {
		String normalizedValue = normalizeOptionalText(value);
		if (normalizedValue == null) {
			return null;
		}

		String diacriticReadyValue = normalizedValue
				.replace('\u0141', 'L')
				.replace('\u0142', 'l');

		String asciiValue = Normalizer.normalize(diacriticReadyValue, Normalizer.Form.NFD)
				.replaceAll("\\p{M}+", "");
		String collapsedWhitespace = asciiValue.replaceAll("\\s+", " ").trim().toLowerCase(Locale.ROOT);
		return collapsedWhitespace.isEmpty() ? null : collapsedWhitespace;
	}

	private record LocationSuggestionCandidate(
			String value,
			PropertyLocationSuggestionType type,
			String context,
			String normalizedValue) {
	}
}
