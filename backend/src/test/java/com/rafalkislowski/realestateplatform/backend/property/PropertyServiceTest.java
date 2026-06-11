package com.rafalkislowski.realestateplatform.backend.property;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import com.rafalkislowski.realestateplatform.backend.auth.AppUserPrincipal;
import com.rafalkislowski.realestateplatform.backend.exception.ResourceNotFoundException;
import com.rafalkislowski.realestateplatform.backend.property.dto.CreatePropertyRequest;
import com.rafalkislowski.realestateplatform.backend.property.dto.PropertyLocationSource;
import com.rafalkislowski.realestateplatform.backend.property.dto.PropertyLocationSuggestionType;
import com.rafalkislowski.realestateplatform.backend.property.dto.PropertySearchCriteria;
import com.rafalkislowski.realestateplatform.backend.property.dto.UpdatePropertyRequest;
import com.rafalkislowski.realestateplatform.backend.user.AppUser;
import com.rafalkislowski.realestateplatform.backend.user.AppUserRepository;
import com.rafalkislowski.realestateplatform.backend.user.UserRole;

@ExtendWith(MockitoExtension.class)
class PropertyServiceTest {

	@Mock
	private PropertyRepository propertyRepository;

	@Mock
	private AppUserRepository appUserRepository;

	@InjectMocks
	private PropertyService propertyService;

	private AppUserPrincipal agentPrincipal;

	@BeforeEach
	void setUp() {
		agentPrincipal = new AppUserPrincipal(
				10L,
				"agent@example.com",
				"hashed-password",
				"Anna",
				"Agent",
				"+48 500 600 700",
				"+48 500 600 701",
				"https://www.linkedin.com/in/anna-agent",
				null,
				"Senior Property Advisor",
				UserRole.AGENT,
				true,
				0);
	}

	@Test
	void shouldReturnAllProperties() {
		Property property = property(1L, "City apartment");
		when(propertyRepository.findAll(any(Specification.class), any(Pageable.class))).thenReturn(new PageImpl<>(List.of(property)));

		var result = propertyService.findAll(PageRequest.of(0, 9), new PropertySearchCriteria());

		assertThat(result.items()).hasSize(1);
		assertThat(result.items().getFirst().title()).isEqualTo("City apartment");
		assertThat(result.totalItems()).isEqualTo(1);
	}

	@Test
	void shouldUseCustomStatusPrioritySortingForDefaultPublicOrder() {
		Property property = property(1L, "City apartment");
		when(propertyRepository.findAll(any(Specification.class), any(Pageable.class))).thenReturn(new PageImpl<>(List.of(property)));

		propertyService.findAll(
				PageRequest.of(
						0,
						9,
						Sort.by(
								Sort.Order.asc("statusPriority"),
								Sort.Order.desc("updatedAt"),
								Sort.Order.desc("id"))),
				new PropertySearchCriteria());

		ArgumentCaptor<Pageable> pageableCaptor = ArgumentCaptor.forClass(Pageable.class);
		verify(propertyRepository).findAll(any(Specification.class), pageableCaptor.capture());

		Pageable pageable = pageableCaptor.getValue();
		assertThat(pageable.getSort().isSorted()).isFalse();
	}

	@Test
	void shouldFilterPropertiesByOwnerForNonAdminManageView() {
		Property property = property(1L, "Managed property");
		when(propertyRepository.findAll(any(Specification.class), any(Pageable.class))).thenReturn(new PageImpl<>(List.of(property)));

		var result = propertyService.findMine(agentPrincipal, PageRequest.of(0, 9), new PropertySearchCriteria());

		assertThat(result.items()).hasSize(1);
		assertThat(result.items().getFirst().ownerId()).isEqualTo(agentPrincipal.id());
	}

	@Test
	void shouldReturnPropertyById() {
		Property property = property(1L, "City apartment");
		when(propertyRepository.findById(1L)).thenReturn(Optional.of(property));

		var result = propertyService.findById(1L);

		assertThat(result.id()).isEqualTo(1L);
		assertThat(result.city()).isEqualTo("Warsaw");
	}

	@Test
	void shouldReturnDiacriticAwareLocationSuggestions() {
		when(propertyRepository.findDistinctLocationSources()).thenReturn(List.of(
				new PropertyLocationSource("Białystok", "Podlaskie", "ul. Lipowa 12", "Poland"),
				new PropertyLocationSource("Warsaw", "Białołęka", "ul. Mehoffera 8", "Poland"),
				new PropertyLocationSource("Gdansk", "Pomorskie", "ul. Dluga 7", "Poland")));

		var result = propertyService.findLocationSuggestions("bial", 5);

		assertThat(result).extracting((suggestion) -> suggestion.value())
				.containsExactly("Białystok", "Białołęka");
		assertThat(result).extracting((suggestion) -> suggestion.type())
				.containsExactly(PropertyLocationSuggestionType.CITY, PropertyLocationSuggestionType.REGION);
	}

	@Test
	void shouldCreateProperty() {
		CreatePropertyRequest request = new CreatePropertyRequest(
				"Modern loft",
				"Krakow",
				"Poland",
				"Malopolskie",
				"ul. Starowislna 10",
				new BigDecimal("50.061947"),
				new BigDecimal("19.936856"),
				new BigDecimal("720000.00"),
				new BigDecimal("68.50"),
				4,
				2,
				null,
				null,
				null,
				2019,
				PropertyFloorCategory.STANDARD,
				3,
				5,
				"Bright loft in city center",
				"https://images.example.com/loft.jpg",
				List.of(
						"https://images.example.com/loft.jpg",
						"https://images.example.com/loft-living.jpg"),
				PropertyType.APARTMENT,
				PropertyMarketType.PRIMARY,
				PropertyTransactionType.SALE,
				true,
				PropertyStatus.ACTIVE);
		when(propertyRepository.save(any(Property.class))).thenAnswer(invocation -> {
			Property property = invocation.getArgument(0);
			property.setId(2L);
			return property;
		});
		when(appUserRepository.findById(agentPrincipal.id())).thenReturn(Optional.of(owner()));

		var result = propertyService.create(request, agentPrincipal);

		assertThat(result.id()).isEqualTo(2L);
		assertThat(result.ownerId()).isEqualTo(agentPrincipal.id());
		assertThat(result.ownerName()).isEqualTo("Anna Agent");
		assertThat(result.ownerEmail()).isEqualTo("agent@example.com");
		assertThat(result.ownerPhoneNumber()).isEqualTo("+48 500 600 700");
		assertThat(result.ownerWhatsAppNumber()).isEqualTo("+48 500 600 701");
		assertThat(result.ownerLinkedInUrl()).isEqualTo("https://www.linkedin.com/in/anna-agent");
		assertThat(result.ownerAvatarUrl()).isNull();
		assertThat(result.ownerPosition()).isEqualTo("Senior Property Advisor");
		assertThat(result.title()).isEqualTo("Modern loft");
		assertThat(result.country()).isEqualTo("Poland");
		assertThat(result.latitude()).isEqualByComparingTo("50.061947");
		assertThat(result.longitude()).isEqualByComparingTo("19.936856");
		assertThat(result.rooms()).isEqualTo(4);
		assertThat(result.buildYear()).isEqualTo(2019);
		assertThat(result.floorCategory()).isEqualTo(PropertyFloorCategory.STANDARD);
		assertThat(result.floorNumber()).isEqualTo(3);
		assertThat(result.totalFloors()).isEqualTo(5);
		assertThat(result.imageUrl()).isEqualTo("https://images.example.com/loft.jpg");
		assertThat(result.imageUrls()).containsExactly(
				"https://images.example.com/loft.jpg",
				"https://images.example.com/loft-living.jpg");
		assertThat(result.propertyType()).isEqualTo(PropertyType.APARTMENT);
		assertThat(result.transactionType()).isEqualTo(PropertyTransactionType.SALE);
		assertThat(result.featured()).isTrue();
		assertThat(result.status()).isEqualTo(PropertyStatus.ACTIVE);
		verify(propertyRepository).save(any(Property.class));
	}

	@Test
	void shouldUpdateProperty() {
		Property property = property(1L, "Old title");
		when(propertyRepository.findById(1L)).thenReturn(Optional.of(property));
		when(propertyRepository.save(eq(property))).thenReturn(property);

		var result = propertyService.update(1L, new UpdatePropertyRequest(
				"Updated title",
				"Gdansk",
				"Poland",
				"Pomorskie",
				"ul. Dluga 14",
				new BigDecimal("54.352025"),
				new BigDecimal("18.646638"),
				new BigDecimal("810000.00"),
				new BigDecimal("74.25"),
				5,
				2,
				null,
				null,
				null,
				2014,
				null,
				null,
				null,
				"Updated description",
				"https://images.example.com/gdansk.jpg",
				List.of(
						"https://images.example.com/gdansk.jpg",
						"https://images.example.com/gdansk-garden.jpg"),
				PropertyType.HOUSE,
				PropertyMarketType.SECONDARY,
				PropertyTransactionType.RENT,
				true,
				PropertyStatus.RESERVED), agentPrincipal);

		assertThat(result.title()).isEqualTo("Updated title");
		assertThat(result.city()).isEqualTo("Gdansk");
		assertThat(result.street()).isEqualTo("ul. Dluga 14");
		assertThat(result.latitude()).isEqualByComparingTo("54.352025");
		assertThat(result.longitude()).isEqualByComparingTo("18.646638");
		assertThat(result.imageUrl()).isEqualTo("https://images.example.com/gdansk.jpg");
		assertThat(result.buildYear()).isEqualTo(2014);
		assertThat(result.imageUrls()).containsExactly(
				"https://images.example.com/gdansk.jpg",
				"https://images.example.com/gdansk-garden.jpg");
		assertThat(result.marketType()).isEqualTo(PropertyMarketType.SECONDARY);
		assertThat(result.transactionType()).isEqualTo(PropertyTransactionType.RENT);
		assertThat(result.featured()).isTrue();
		assertThat(result.status()).isEqualTo(PropertyStatus.RESERVED);
	}

	@Test
	void shouldDeleteProperty() {
		Property property = property(1L, "To delete");
		when(propertyRepository.findById(1L)).thenReturn(Optional.of(property));

		propertyService.delete(1L, agentPrincipal);

		verify(propertyRepository).delete(property);
	}

	@Test
	void shouldThrowWhenPropertyNotFound() {
		when(propertyRepository.findById(99L)).thenReturn(Optional.empty());

		assertThatThrownBy(() -> propertyService.findById(99L))
				.isInstanceOf(ResourceNotFoundException.class)
				.hasMessage("Property with id 99 was not found");
	}

	private Property property(Long id, String title) {
		Property property = new Property();
		property.setId(id);
		property.setTitle(title);
		property.setCity("Warsaw");
		property.setCountry("Poland");
		property.setRegion("Mazowieckie");
		property.setStreet("ul. Marszalkowska 1");
		property.setLatitude(new BigDecimal("52.229770"));
		property.setLongitude(new BigDecimal("21.011780"));
		property.setPrice(new BigDecimal("650000.00"));
		property.setArea(new BigDecimal("57.25"));
		property.setRooms(3);
		property.setBathrooms(2);
		property.setBuildYear(2018);
		property.setFloorCategory(PropertyFloorCategory.STANDARD);
		property.setFloorNumber(2);
		property.setTotalFloors(5);
		property.setDescription("Comfortable apartment");
		property.setImageUrl("https://images.example.com/property.jpg");
		property.setOwner(owner());
		PropertyImage primaryImage = new PropertyImage();
		primaryImage.setProperty(property);
		primaryImage.setUrl("https://images.example.com/property.jpg");
		primaryImage.setPosition(0);
		PropertyImage secondaryImage = new PropertyImage();
		secondaryImage.setProperty(property);
		secondaryImage.setUrl("https://images.example.com/property-2.jpg");
		secondaryImage.setPosition(1);
		property.replaceImages(List.of(primaryImage, secondaryImage));
		property.setPropertyType(PropertyType.APARTMENT);
		property.setMarketType(PropertyMarketType.SECONDARY);
		property.setTransactionType(PropertyTransactionType.SALE);
		property.setStatus(PropertyStatus.ACTIVE);

		try {
			var createdAtField = Property.class.getDeclaredField("createdAt");
			createdAtField.setAccessible(true);
			createdAtField.set(property, LocalDateTime.now());

			var updatedAtField = Property.class.getDeclaredField("updatedAt");
			updatedAtField.setAccessible(true);
			updatedAtField.set(property, LocalDateTime.now());
		} catch (ReflectiveOperationException exception) {
			throw new IllegalStateException(exception);
		}

		return property;
	}

	private AppUser owner() {
		AppUser owner = new AppUser();
		owner.setId(agentPrincipal.id());
		owner.setEmail(agentPrincipal.email());
		owner.setPasswordHash(agentPrincipal.passwordHash());
		owner.setFirstName(agentPrincipal.firstName());
		owner.setLastName(agentPrincipal.lastName());
		owner.setPhoneNumber("+48 500 600 700");
		owner.setWhatsAppNumber(agentPrincipal.whatsAppNumber());
		owner.setLinkedInUrl(agentPrincipal.linkedInUrl());
		owner.setAvatarUrl(agentPrincipal.avatarUrl());
		owner.setPosition(agentPrincipal.position());
		owner.setRole(agentPrincipal.role());
		owner.setRefreshTokenVersion(agentPrincipal.refreshTokenVersion());
		return owner;
	}
}
