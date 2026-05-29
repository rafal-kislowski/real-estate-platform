package com.rafalkislowski.realestateplatform.backend.property;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;

import com.rafalkislowski.realestateplatform.backend.property.dto.PropertySearchCriteria;

import jakarta.persistence.criteria.Expression;
import jakarta.persistence.criteria.Order;
import jakarta.persistence.criteria.Predicate;

public final class PropertySpecifications {

	private static final String STATUS_PRIORITY_SORT_KEY = "statusPriority";

	private PropertySpecifications() {
	}

	public static Specification<Property> matches(PropertySearchCriteria criteria) {
		return matches(criteria, Sort.unsorted());
	}

	public static Specification<Property> matches(PropertySearchCriteria criteria, Sort sort) {
		return (root, query, criteriaBuilder) -> {
			List<Predicate> predicates = new ArrayList<>();

			if (criteria.getPropertyType() != null) {
				predicates.add(criteriaBuilder.equal(root.get("propertyType"), criteria.getPropertyType()));
			}

			if (criteria.getTransactionType() != null) {
				predicates.add(criteriaBuilder.equal(root.get("transactionType"), criteria.getTransactionType()));
			}

			if (criteria.getMarketType() != null) {
				predicates.add(criteriaBuilder.equal(root.get("marketType"), criteria.getMarketType()));
			}

			if (criteria.getStatuses() != null && !criteria.getStatuses().isEmpty()) {
				predicates.add(root.get("status").in(criteria.getStatuses()));
			} else if (criteria.getStatus() != null) {
				predicates.add(criteriaBuilder.equal(root.get("status"), criteria.getStatus()));
			}

			if (criteria.getFeatured() != null) {
				predicates.add(criteriaBuilder.equal(root.get("featured"), criteria.getFeatured()));
			}

			if (criteria.getFloorCategory() != null) {
				predicates.add(criteriaBuilder.equal(root.get("floorCategory"), criteria.getFloorCategory()));
			}

			if (criteria.getPlotPurpose() != null) {
				predicates.add(criteriaBuilder.equal(root.get("plotPurpose"), criteria.getPlotPurpose()));
			}

			addLowerBound(predicates, root.get("price"), criteriaBuilder, criteria.getPriceMin());
			addUpperBound(predicates, root.get("price"), criteriaBuilder, criteria.getPriceMax());
			addLowerBound(predicates, root.get("area"), criteriaBuilder, criteria.getAreaMin());
			addUpperBound(predicates, root.get("area"), criteriaBuilder, criteria.getAreaMax());
			addLowerBound(predicates, root.get("buildYear"), criteriaBuilder, criteria.getBuildYearMin());
			addUpperBound(predicates, root.get("buildYear"), criteriaBuilder, criteria.getBuildYearMax());

			if (criteria.getRooms() != null) {
				if (criteria.getRooms() >= 6) {
					predicates.add(criteriaBuilder.greaterThanOrEqualTo(root.get("rooms"), criteria.getRooms()));
				} else {
					predicates.add(criteriaBuilder.equal(root.get("rooms"), criteria.getRooms()));
				}
			}

			String normalizedLocation = normalize(criteria.getLocation());
			if (normalizedLocation != null) {
				String likePattern = "%" + normalizedLocation + "%";
				predicates.add(criteriaBuilder.or(
						criteriaBuilder.like(criteriaBuilder.lower(root.get("title")), likePattern),
						criteriaBuilder.like(criteriaBuilder.lower(root.get("city")), likePattern),
						criteriaBuilder.like(criteriaBuilder.lower(root.get("country")), likePattern),
						criteriaBuilder.like(criteriaBuilder.lower(criteriaBuilder.coalesce(root.get("region"), "")), likePattern),
						criteriaBuilder.like(criteriaBuilder.lower(criteriaBuilder.coalesce(root.get("street"), "")), likePattern),
						criteriaBuilder.like(criteriaBuilder.lower(root.get("description")), likePattern)));
			}

			applySortOrder(query, root, criteriaBuilder, sort);

			return criteriaBuilder.and(predicates.toArray(Predicate[]::new));
		};
	}

	public static Specification<Property> ownedBy(Long ownerId) {
		return (root, query, criteriaBuilder) -> criteriaBuilder.equal(root.get("owner").get("id"), ownerId);
	}

	private static void applySortOrder(
			jakarta.persistence.criteria.CriteriaQuery<?> query,
			jakarta.persistence.criteria.Root<Property> root,
			jakarta.persistence.criteria.CriteriaBuilder criteriaBuilder,
			Sort sort) {
		if (sort == null || !sort.isSorted()) {
			return;
		}

		boolean usesStatusPriority = sort.stream().anyMatch((order) -> STATUS_PRIORITY_SORT_KEY.equals(order.getProperty()));
		if (!usesStatusPriority) {
			return;
		}

		List<Order> orders = new ArrayList<>();
		Expression<Integer> statusPriority = criteriaBuilder.<Integer>selectCase()
				.when(criteriaBuilder.equal(root.get("status"), PropertyStatus.ACTIVE), 0)
				.when(criteriaBuilder.equal(root.get("status"), PropertyStatus.RESERVED), 1)
				.when(criteriaBuilder.equal(root.get("status"), PropertyStatus.RENTED), 2)
				.when(criteriaBuilder.equal(root.get("status"), PropertyStatus.SOLD), 3)
				.when(criteriaBuilder.equal(root.get("status"), PropertyStatus.INACTIVE), 4)
				.otherwise(5);

		orders.add(criteriaBuilder.asc(statusPriority));

		sort.stream()
				.filter((order) -> !STATUS_PRIORITY_SORT_KEY.equals(order.getProperty()))
				.forEach((order) -> orders.add(order.isAscending()
						? criteriaBuilder.asc(root.get(order.getProperty()))
						: criteriaBuilder.desc(root.get(order.getProperty()))));

		query.orderBy(orders);
	}

	private static String normalize(String value) {
		if (value == null) {
			return null;
		}

		String normalized = value.trim().toLowerCase(Locale.ROOT);
		return normalized.isEmpty() ? null : normalized;
	}

	private static <T extends Comparable<? super T>> void addLowerBound(
			List<Predicate> predicates,
			jakarta.persistence.criteria.Path<T> path,
			jakarta.persistence.criteria.CriteriaBuilder criteriaBuilder,
			T value) {
		if (value != null) {
			predicates.add(criteriaBuilder.greaterThanOrEqualTo(path, value));
		}
	}

	private static <T extends Comparable<? super T>> void addUpperBound(
			List<Predicate> predicates,
			jakarta.persistence.criteria.Path<T> path,
			jakarta.persistence.criteria.CriteriaBuilder criteriaBuilder,
			T value) {
		if (value != null) {
			predicates.add(criteriaBuilder.lessThanOrEqualTo(path, value));
		}
	}
}
