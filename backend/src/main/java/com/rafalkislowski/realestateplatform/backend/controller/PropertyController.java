package com.rafalkislowski.realestateplatform.backend.controller;

import java.net.URI;
import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

import com.rafalkislowski.realestateplatform.backend.property.PropertyService;
import com.rafalkislowski.realestateplatform.backend.property.dto.CreatePropertyRequest;
import com.rafalkislowski.realestateplatform.backend.property.dto.PropertyResponse;
import com.rafalkislowski.realestateplatform.backend.property.dto.UpdatePropertyRequest;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/properties")
@RequiredArgsConstructor
public class PropertyController {

	private final PropertyService propertyService;

	@GetMapping
	List<PropertyResponse> findAll() {
		return propertyService.findAll();
	}

	@GetMapping("/{id}")
	PropertyResponse findById(@PathVariable Long id) {
		return propertyService.findById(id);
	}

	@PostMapping
	ResponseEntity<PropertyResponse> create(@Valid @RequestBody CreatePropertyRequest request) {
		PropertyResponse response = propertyService.create(request);
		URI location = ServletUriComponentsBuilder.fromCurrentRequest()
				.path("/{id}")
				.buildAndExpand(response.id())
				.toUri();
		return ResponseEntity.created(location).body(response);
	}

	@PutMapping("/{id}")
	PropertyResponse update(@PathVariable Long id, @Valid @RequestBody UpdatePropertyRequest request) {
		return propertyService.update(id, request);
	}

	@DeleteMapping("/{id}")
	ResponseEntity<Void> delete(@PathVariable Long id) {
		propertyService.delete(id);
		return ResponseEntity.noContent().build();
	}
}
