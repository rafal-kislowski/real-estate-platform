package com.rafalkislowski.realestateplatform.backend.property;

import java.util.List;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;

import com.rafalkislowski.realestateplatform.backend.property.dto.PropertyLocationSource;

public interface PropertyRepository extends JpaRepository<Property, Long>, JpaSpecificationExecutor<Property> {

	Page<Property> findAllByOwnerId(Long ownerId, Pageable pageable);

	@Query("""
			select distinct new com.rafalkislowski.realestateplatform.backend.property.dto.PropertyLocationSource(
				p.city,
				p.region,
				p.street,
				p.country
			)
			from Property p
			""")
	List<PropertyLocationSource> findDistinctLocationSources();
}
