package com.rafalkislowski.realestateplatform.backend.property.dto;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

import com.rafalkislowski.realestateplatform.backend.property.PropertyFloorCategory;
import com.rafalkislowski.realestateplatform.backend.property.PropertyMarketType;
import com.rafalkislowski.realestateplatform.backend.property.PropertyPlotPurpose;
import com.rafalkislowski.realestateplatform.backend.property.PropertyStatus;
import com.rafalkislowski.realestateplatform.backend.property.PropertyTransactionType;
import com.rafalkislowski.realestateplatform.backend.property.PropertyType;

public class PropertySearchCriteria {

	private PropertyType propertyType;
	private PropertyTransactionType transactionType;
	private PropertyMarketType marketType;
	private PropertyStatus status;
	private List<PropertyStatus> statuses = new ArrayList<>();
	private Boolean featured;
	private PropertyFloorCategory floorCategory;
	private PropertyPlotPurpose plotPurpose;
	private String location;
	private BigDecimal priceMin;
	private BigDecimal priceMax;
	private BigDecimal areaMin;
	private BigDecimal areaMax;
	private Integer rooms;
	private Integer buildYearMin;
	private Integer buildYearMax;

	public PropertyType getPropertyType() {
		return propertyType;
	}

	public void setPropertyType(PropertyType propertyType) {
		this.propertyType = propertyType;
	}

	public PropertyTransactionType getTransactionType() {
		return transactionType;
	}

	public void setTransactionType(PropertyTransactionType transactionType) {
		this.transactionType = transactionType;
	}

	public PropertyMarketType getMarketType() {
		return marketType;
	}

	public void setMarketType(PropertyMarketType marketType) {
		this.marketType = marketType;
	}

	public PropertyStatus getStatus() {
		return status;
	}

	public void setStatus(PropertyStatus status) {
		this.status = status;
	}

	public List<PropertyStatus> getStatuses() {
		return statuses;
	}

	public void setStatuses(List<PropertyStatus> statuses) {
		this.statuses = statuses == null ? new ArrayList<>() : new ArrayList<>(statuses);
	}

	public Boolean getFeatured() {
		return featured;
	}

	public void setFeatured(Boolean featured) {
		this.featured = featured;
	}

	public PropertyFloorCategory getFloorCategory() {
		return floorCategory;
	}

	public void setFloorCategory(PropertyFloorCategory floorCategory) {
		this.floorCategory = floorCategory;
	}

	public PropertyPlotPurpose getPlotPurpose() {
		return plotPurpose;
	}

	public void setPlotPurpose(PropertyPlotPurpose plotPurpose) {
		this.plotPurpose = plotPurpose;
	}

	public String getLocation() {
		return location;
	}

	public void setLocation(String location) {
		this.location = location;
	}

	public BigDecimal getPriceMin() {
		return priceMin;
	}

	public void setPriceMin(BigDecimal priceMin) {
		this.priceMin = priceMin;
	}

	public BigDecimal getPriceMax() {
		return priceMax;
	}

	public void setPriceMax(BigDecimal priceMax) {
		this.priceMax = priceMax;
	}

	public BigDecimal getAreaMin() {
		return areaMin;
	}

	public void setAreaMin(BigDecimal areaMin) {
		this.areaMin = areaMin;
	}

	public BigDecimal getAreaMax() {
		return areaMax;
	}

	public void setAreaMax(BigDecimal areaMax) {
		this.areaMax = areaMax;
	}

	public Integer getRooms() {
		return rooms;
	}

	public void setRooms(Integer rooms) {
		this.rooms = rooms;
	}

	public Integer getBuildYearMin() {
		return buildYearMin;
	}

	public void setBuildYearMin(Integer buildYearMin) {
		this.buildYearMin = buildYearMin;
	}

	public Integer getBuildYearMax() {
		return buildYearMax;
	}

	public void setBuildYearMax(Integer buildYearMax) {
		this.buildYearMax = buildYearMax;
	}
}
