package com.rafalkislowski.realestateplatform.backend.controller;

import java.util.Map;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class HomeController {

	@GetMapping("/")
	Map<String, String> home() {
		return Map.of(
				"application", "RealEstatePlatform",
				"status", "running");
	}

	@GetMapping("/api/health")
	Map<String, String> health() {
		return Map.of("status", "UP");
	}
}
