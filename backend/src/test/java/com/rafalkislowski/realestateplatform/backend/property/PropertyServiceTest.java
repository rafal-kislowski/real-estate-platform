package com.rafalkislowski.realestateplatform.backend.property;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import com.rafalkislowski.realestateplatform.backend.exception.ResourceNotFoundException;
import com.rafalkislowski.realestateplatform.backend.property.dto.CreatePropertyRequest;
import com.rafalkislowski.realestateplatform.backend.property.dto.UpdatePropertyRequest;

@ExtendWith(MockitoExtension.class)
class PropertyServiceTest {

	@Mock
	private PropertyRepository propertyRepository;

	@InjectMocks
	private PropertyService propertyService;

	@Test
	void shouldReturnAllProperties() {
		Property property = property(1L, "City apartment");
		when(propertyRepository.findAll()).thenReturn(List.of(property));

		var result = propertyService.findAll();

		assertThat(result).hasSize(1);
		assertThat(result.getFirst().title()).isEqualTo("City apartment");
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
	void shouldCreateProperty() {
		CreatePropertyRequest request = new CreatePropertyRequest(
				"Modern loft",
				"Krakow",
				"Poland",
				"Malopolskie",
				"ul. Starowislna 10",
				new BigDecimal("720000.00"),
				new BigDecimal("68.50"),
				4,
				2,
				"Bright loft in city center",
				"https://images.example.com/loft.jpg",
				List.of(
						"https://images.example.com/loft.jpg",
						"https://images.example.com/loft-living.jpg"),
				PropertyType.APARTMENT,
				PropertyMarketType.PRIMARY,
				PropertyTransactionType.SALE,
				PropertyStatus.ACTIVE);
		when(propertyRepository.save(any(Property.class))).thenAnswer(invocation -> {
			Property property = invocation.getArgument(0);
			property.setId(2L);
			return property;
		});

		var result = propertyService.create(request);

		assertThat(result.id()).isEqualTo(2L);
		assertThat(result.title()).isEqualTo("Modern loft");
		assertThat(result.country()).isEqualTo("Poland");
		assertThat(result.rooms()).isEqualTo(4);
		assertThat(result.imageUrl()).isEqualTo("https://images.example.com/loft.jpg");
		assertThat(result.imageUrls()).containsExactly(
				"https://images.example.com/loft.jpg",
				"https://images.example.com/loft-living.jpg");
		assertThat(result.propertyType()).isEqualTo(PropertyType.APARTMENT);
		assertThat(result.transactionType()).isEqualTo(PropertyTransactionType.SALE);
		assertThat(result.status()).isEqualTo(PropertyStatus.ACTIVE);
		verify(propertyRepository).save(any(Property.class));
	}

	@Test
	void shouldUpdateProperty() {
		Property property = property(1L, "Old title");
		when(propertyRepository.findById(1L)).thenReturn(Optional.of(property));
		when(propertyRepository.save(property)).thenReturn(property);

		var result = propertyService.update(1L, new UpdatePropertyRequest(
				"Updated title",
				"Gdansk",
				"Poland",
				"Pomorskie",
				"ul. Dluga 14",
				new BigDecimal("810000.00"),
				new BigDecimal("74.25"),
				5,
				2,
				"Updated description",
				"https://images.example.com/gdansk.jpg",
				List.of(
						"https://images.example.com/gdansk.jpg",
						"https://images.example.com/gdansk-garden.jpg"),
				PropertyType.HOUSE,
				PropertyMarketType.SECONDARY,
				PropertyTransactionType.RENT,
				PropertyStatus.RESERVED));

		assertThat(result.title()).isEqualTo("Updated title");
		assertThat(result.city()).isEqualTo("Gdansk");
		assertThat(result.street()).isEqualTo("ul. Dluga 14");
		assertThat(result.imageUrl()).isEqualTo("https://images.example.com/gdansk.jpg");
		assertThat(result.imageUrls()).containsExactly(
				"https://images.example.com/gdansk.jpg",
				"https://images.example.com/gdansk-garden.jpg");
		assertThat(result.marketType()).isEqualTo(PropertyMarketType.SECONDARY);
		assertThat(result.transactionType()).isEqualTo(PropertyTransactionType.RENT);
		assertThat(result.status()).isEqualTo(PropertyStatus.RESERVED);
	}

	@Test
	void shouldDeleteProperty() {
		Property property = property(1L, "To delete");
		when(propertyRepository.findById(1L)).thenReturn(Optional.of(property));

		propertyService.delete(1L);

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
		property.setPrice(new BigDecimal("650000.00"));
		property.setArea(new BigDecimal("57.25"));
		property.setRooms(3);
		property.setBathrooms(2);
		property.setDescription("Comfortable apartment");
		property.setImageUrl("https://images.example.com/property.jpg");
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
}
