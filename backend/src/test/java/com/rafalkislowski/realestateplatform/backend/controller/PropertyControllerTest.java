package com.rafalkislowski.realestateplatform.backend.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.data.domain.Pageable;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.rafalkislowski.realestateplatform.backend.auth.JwtAuthenticationFilter;
import com.rafalkislowski.realestateplatform.backend.auth.SpaCsrfCookieFilter;
import com.rafalkislowski.realestateplatform.backend.exception.GlobalExceptionHandler;
import com.rafalkislowski.realestateplatform.backend.exception.ResourceNotFoundException;
import com.rafalkislowski.realestateplatform.backend.property.PropertyMarketType;
import com.rafalkislowski.realestateplatform.backend.property.PropertyFloorCategory;
import com.rafalkislowski.realestateplatform.backend.property.PropertyStatus;
import com.rafalkislowski.realestateplatform.backend.property.PropertyTransactionType;
import com.rafalkislowski.realestateplatform.backend.property.PropertyType;
import com.rafalkislowski.realestateplatform.backend.property.PropertyService;
import com.rafalkislowski.realestateplatform.backend.property.dto.PagedResponse;
import com.rafalkislowski.realestateplatform.backend.property.dto.PropertyLocationSuggestionResponse;
import com.rafalkislowski.realestateplatform.backend.property.dto.PropertyLocationSuggestionType;
import com.rafalkislowski.realestateplatform.backend.property.dto.PropertyResponse;
import com.rafalkislowski.realestateplatform.backend.property.dto.PropertySearchCriteria;
import org.mockito.ArgumentMatchers;

@WebMvcTest(PropertyController.class)
@AutoConfigureMockMvc(addFilters = false)
@Import(GlobalExceptionHandler.class)
class PropertyControllerTest {

	@Autowired
	private MockMvc mockMvc;

	@Autowired
	private ObjectMapper objectMapper;

	@MockitoBean
	private PropertyService propertyService;

	@MockitoBean
	private JwtAuthenticationFilter jwtAuthenticationFilter;

	@MockitoBean
	private SpaCsrfCookieFilter spaCsrfCookieFilter;

	@Test
	void shouldReturnPropertyList() throws Exception {
		when(propertyService.findAll(ArgumentMatchers.any(Pageable.class), ArgumentMatchers.any(PropertySearchCriteria.class)))
				.thenReturn(new PagedResponse<>(List.of(propertyResponse(1L, "City apartment")), 0, 9, 1, 1, false, false));

		mockMvc.perform(get("/api/properties"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.items[0].id").value(1))
				.andExpect(jsonPath("$.items[0].title").value("City apartment"))
				.andExpect(jsonPath("$.items[0].status").value("ACTIVE"))
				.andExpect(jsonPath("$.page").value(0))
				.andExpect(jsonPath("$.totalPages").value(1));
	}

	@Test
	void shouldForwardPaginationAndFiltersToService() throws Exception {
		when(propertyService.findAll(ArgumentMatchers.any(Pageable.class), ArgumentMatchers.any(PropertySearchCriteria.class)))
				.thenReturn(new PagedResponse<>(List.of(), 1, 9, 0, 0, true, false));

		mockMvc.perform(get("/api/properties")
						.param("page", "1")
						.param("size", "9")
						.param("propertyType", "APARTMENT")
						.param("transactionType", "SALE")
						.param("location", "Bialystok")
						.param("priceMin", "500000")
						.param("rooms", "3"))
				.andExpect(status().isOk());

		ArgumentCaptor<Pageable> pageableCaptor = ArgumentCaptor.forClass(Pageable.class);
		ArgumentCaptor<PropertySearchCriteria> criteriaCaptor = ArgumentCaptor.forClass(PropertySearchCriteria.class);
		verify(propertyService).findAll(pageableCaptor.capture(), criteriaCaptor.capture());

		Pageable pageable = pageableCaptor.getValue();
		PropertySearchCriteria criteria = criteriaCaptor.getValue();

		assertThat(pageable.getPageNumber()).isEqualTo(1);
		assertThat(pageable.getPageSize()).isEqualTo(9);
		assertThat(criteria.getPropertyType()).isEqualTo(PropertyType.APARTMENT);
		assertThat(criteria.getTransactionType()).isEqualTo(PropertyTransactionType.SALE);
		assertThat(criteria.getLocation()).isEqualTo("Bialystok");
		assertThat(criteria.getPriceMin()).isEqualByComparingTo("500000");
		assertThat(criteria.getRooms()).isEqualTo(3);
	}

	@Test
	void shouldReturnLocationSuggestions() throws Exception {
		when(propertyService.findLocationSuggestions("bia", 6)).thenReturn(List.of(
				new PropertyLocationSuggestionResponse("Bia\u0142ystok", PropertyLocationSuggestionType.CITY, "Podlaskie, Poland"),
				new PropertyLocationSuggestionResponse("Bia\u0142o\u0142\u0119ka", PropertyLocationSuggestionType.REGION, "Warsaw, Poland")));

		mockMvc.perform(get("/api/properties/location-suggestions")
						.param("q", "bia")
						.param("limit", "6"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$[0].value").value("Bia\u0142ystok"))
				.andExpect(jsonPath("$[0].type").value("CITY"))
				.andExpect(jsonPath("$[0].context").value("Podlaskie, Poland"));
	}

	@Test
	void shouldReturnNotFoundWhenPropertyDoesNotExist() throws Exception {
		when(propertyService.findById(99L)).thenThrow(new ResourceNotFoundException("Property with id 99 was not found"));

		mockMvc.perform(get("/api/properties/99"))
				.andExpect(status().isNotFound())
				.andExpect(jsonPath("$.message").value("Property with id 99 was not found"));
	}

	@Test
	void shouldValidateCreateRequest() throws Exception {
		String invalidPayload = objectMapper.writeValueAsString(new java.util.LinkedHashMap<String, Object>() {
			{
				put("title", "");
				put("city", "");
				put("country", "");
				put("price", 0);
				put("area", 0);
				put("rooms", 0);
				put("bathrooms", 0);
				put("description", "");
				put("propertyType", null);
				put("marketType", null);
				put("transactionType", null);
				put("status", null);
			}
		});

		mockMvc.perform(post("/api/properties")
						.contentType(MediaType.APPLICATION_JSON)
						.content(invalidPayload))
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.message").value("Validation failed"))
				.andExpect(jsonPath("$.validationErrors.title").exists())
				.andExpect(jsonPath("$.validationErrors.city").exists())
				.andExpect(jsonPath("$.validationErrors.country").exists())
				.andExpect(jsonPath("$.validationErrors.propertyType").exists())
				.andExpect(jsonPath("$.validationErrors.transactionType").exists())
				.andExpect(jsonPath("$.validationErrors.status").exists());
	}

	@Test
	void shouldReturnBadRequestWhenNonPlotMissesRooms() throws Exception {
		String payload = """
				{
				  "title": "Apartment listing",
				  "city": "Bialystok",
				  "country": "Poland",
				  "price": 500000,
				  "area": 58.5,
				  "rooms": null,
				  "bathrooms": 1,
				  "description": "Nice apartment",
				  "propertyType": "APARTMENT",
				  "marketType": "SECONDARY",
				  "transactionType": "SALE",
				  "status": "ACTIVE"
				}
				""";

		when(propertyService.create(ArgumentMatchers.any(), ArgumentMatchers.any()))
				.thenThrow(new IllegalArgumentException("Rooms must be greater than 0 for this property type"));

		mockMvc.perform(post("/api/properties")
						.contentType(MediaType.APPLICATION_JSON)
						.content(payload))
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.message").value("Rooms must be greater than 0 for this property type"));
	}

	private PropertyResponse propertyResponse(Long id, String title) {
		return new PropertyResponse(
				id,
				10L,
				"Anna Agent",
				"agent@example.com",
				"+48 500 600 700",
				null,
				null,
				null,
				"Senior Property Advisor",
				title,
				"Warsaw",
				"Poland",
				"Podlaskie",
				"ul. Lipowa 12",
				new BigDecimal("52.229770"),
				new BigDecimal("21.011780"),
				new BigDecimal("650000.00"),
				new BigDecimal("57.25"),
				3,
				2,
				null,
				null,
				null,
				2018,
				PropertyFloorCategory.STANDARD,
				2,
				5,
				"Comfortable apartment",
				"https://images.example.com/property.jpg",
				List.of(
						"https://images.example.com/property.jpg",
						"https://images.example.com/property-2.jpg"),
				PropertyType.APARTMENT,
				PropertyMarketType.SECONDARY,
				PropertyTransactionType.SALE,
				true,
				PropertyStatus.ACTIVE,
				LocalDateTime.now(),
				LocalDateTime.now());
	}
}
