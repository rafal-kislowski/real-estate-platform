package com.rafalkislowski.realestateplatform.backend.controller;

import java.net.URI;

import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort.Direction;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.ModelAttribute;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

import com.rafalkislowski.realestateplatform.backend.auth.AppUserPrincipal;
import com.rafalkislowski.realestateplatform.backend.property.PropertyService;
import com.rafalkislowski.realestateplatform.backend.property.dto.CreatePropertyRequest;
import com.rafalkislowski.realestateplatform.backend.property.dto.PagedResponse;
import com.rafalkislowski.realestateplatform.backend.property.dto.PropertyLocationSuggestionResponse;
import com.rafalkislowski.realestateplatform.backend.property.dto.PropertyResponse;
import com.rafalkislowski.realestateplatform.backend.property.dto.PropertySearchCriteria;
import com.rafalkislowski.realestateplatform.backend.property.dto.PropertyStatusCountResponse;
import com.rafalkislowski.realestateplatform.backend.property.dto.UpdatePropertyRequest;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/properties")
@RequiredArgsConstructor
public class PropertyController {

	private final PropertyService propertyService;

	@GetMapping
	PagedResponse<PropertyResponse> findAll(
			@PageableDefault(size = 12, sort = "updatedAt", direction = Direction.DESC) Pageable pageable,
			@ModelAttribute PropertySearchCriteria searchCriteria) {
		return propertyService.findAll(pageable, searchCriteria);
	}

	@GetMapping("/location-suggestions")
	java.util.List<PropertyLocationSuggestionResponse> findLocationSuggestions(
			@RequestParam(name = "q", required = false) String query,
			@RequestParam(name = "limit", defaultValue = "8") int limit) {
		return propertyService.findLocationSuggestions(query, limit);
	}

	@GetMapping("/{id}")
	PropertyResponse findById(@PathVariable Long id) {
		return propertyService.findById(id);
	}

	@GetMapping("/mine")
	PagedResponse<PropertyResponse> findMine(
			@AuthenticationPrincipal AppUserPrincipal principal,
			@PageableDefault(size = 12, sort = "updatedAt", direction = Direction.DESC) Pageable pageable,
			@ModelAttribute PropertySearchCriteria searchCriteria) {
		return propertyService.findMine(principal, pageable, searchCriteria);
	}

	@GetMapping("/mine/status-counts")
	java.util.List<PropertyStatusCountResponse> findMineStatusCounts(
			@AuthenticationPrincipal AppUserPrincipal principal,
			@ModelAttribute PropertySearchCriteria searchCriteria) {
		return propertyService.findMineStatusCounts(principal, searchCriteria);
	}

	@PostMapping
	ResponseEntity<PropertyResponse> create(
			@AuthenticationPrincipal AppUserPrincipal principal,
			@Valid @RequestBody CreatePropertyRequest request) {
		PropertyResponse response = propertyService.create(request, principal);
		URI location = ServletUriComponentsBuilder.fromCurrentRequest()
				.path("/{id}")
				.buildAndExpand(response.id())
				.toUri();
		return ResponseEntity.created(location).body(response);
	}

	@PutMapping("/{id}")
	PropertyResponse update(
			@AuthenticationPrincipal AppUserPrincipal principal,
			@PathVariable Long id,
			@Valid @RequestBody UpdatePropertyRequest request) {
		return propertyService.update(id, request, principal);
	}

	@DeleteMapping("/{id}")
	ResponseEntity<Void> delete(@AuthenticationPrincipal AppUserPrincipal principal, @PathVariable Long id) {
		propertyService.delete(id, principal);
		return ResponseEntity.noContent().build();
	}
}
