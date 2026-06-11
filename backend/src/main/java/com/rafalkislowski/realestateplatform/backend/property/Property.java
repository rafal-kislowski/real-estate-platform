package com.rafalkislowski.realestateplatform.backend.property;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

import com.rafalkislowski.realestateplatform.backend.user.AppUser;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.OneToMany;
import jakarta.persistence.OrderBy;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "properties")
@Getter
@Setter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Property {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@Column(nullable = false, length = 120)
	private String title;

	@Column(nullable = false, length = 80)
	private String city;

	@Column(nullable = false, length = 80)
	private String country;

	@Column(length = 120)
	private String region;

	@Column(length = 160)
	private String street;

	@Column(precision = 9, scale = 6)
	private BigDecimal latitude;

	@Column(precision = 9, scale = 6)
	private BigDecimal longitude;

	@Column(nullable = false, precision = 12, scale = 2)
	private BigDecimal price;

	@Column(nullable = false, precision = 10, scale = 2)
	private BigDecimal area;

	@Column
	private Integer rooms;

	@Column
	private Integer bathrooms;

	@Enumerated(EnumType.STRING)
	@Column(length = 24)
	private PropertyPlotPurpose plotPurpose;

	@Column(precision = 10, scale = 2)
	private BigDecimal plotWidth;

	@Column(precision = 10, scale = 2)
	private BigDecimal plotLength;

	@Column
	private Integer buildYear;

	@Enumerated(EnumType.STRING)
	@Column(length = 24)
	private PropertyFloorCategory floorCategory;

	@Column
	private Integer floorNumber;

	@Column
	private Integer totalFloors;

	@Column(nullable = false, length = 2000)
	private String description;

	@Column(length = 500)
	private String imageUrl;

	@ManyToOne(fetch = FetchType.LAZY)
	@JoinColumn(name = "owner_id")
	private AppUser owner;

	@OneToMany(mappedBy = "property", cascade = CascadeType.ALL, orphanRemoval = true)
	@OrderBy("position ASC, id ASC")
	private List<PropertyImage> images = new ArrayList<>();

	@Enumerated(EnumType.STRING)
	@Column(nullable = false, length = 24)
	private PropertyType propertyType = PropertyType.APARTMENT;

	@Enumerated(EnumType.STRING)
	@Column(nullable = false, length = 24)
	private PropertyMarketType marketType = PropertyMarketType.SECONDARY;

	@Enumerated(EnumType.STRING)
	@Column(nullable = false, length = 24)
	private PropertyTransactionType transactionType = PropertyTransactionType.SALE;

	@Enumerated(EnumType.STRING)
	@Column(length = 20)
	private PropertyStatus status = PropertyStatus.ACTIVE;

	@Column
	private Boolean featured = Boolean.FALSE;

	@Column(nullable = false, updatable = false)
	private LocalDateTime createdAt;

	@Column(nullable = false) 
	private LocalDateTime updatedAt;

	@PrePersist
	void onCreate() {
		LocalDateTime now = LocalDateTime.now();
		if (status == null) {
			status = PropertyStatus.ACTIVE;
		}
		if (propertyType == null) {
			propertyType = PropertyType.APARTMENT;
		}
		if (marketType == null) {
			marketType = PropertyMarketType.SECONDARY;
		}
		if (transactionType == null) {
			transactionType = PropertyTransactionType.SALE;
		}
		if (featured == null) {
			featured = Boolean.FALSE;
		}
		createdAt = now;
		updatedAt = now;
	}

	@PreUpdate
	void onUpdate() {
		updatedAt = LocalDateTime.now();
	}

	public void replaceImages(List<PropertyImage> newImages) {
		images.clear();
		images.addAll(newImages);
	}

}
