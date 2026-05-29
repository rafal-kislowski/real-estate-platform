import { PropertyFloorCategory, PropertyPlotPurpose, Property } from './property.model';
import { PropertyStatus } from './property-status';
import { PropertyMarketType, PropertyType } from './property-taxonomy';
import { PropertyTransactionType } from './property-transaction-type';

export type PropertySortOption =
  | 'default'
  | 'id-asc'
  | 'id-desc'
  | 'name-asc'
  | 'name-desc'
  | 'status-asc'
  | 'status-desc'
  | 'date-desc'
  | 'date-asc'
  | 'price-asc'
  | 'price-desc'
  | 'area-asc'
  | 'area-desc';

export interface PropertyListFilters {
  propertyType: PropertyType | null;
  transactionType: PropertyTransactionType | null;
  marketType: PropertyMarketType | null;
  featured: boolean;
  statuses: PropertyStatus[];
  floorCategory: PropertyFloorCategory | null;
  plotPurpose: PropertyPlotPurpose | null;
  location: string;
  priceMin: number | null;
  priceMax: number | null;
  areaMin: number | null;
  areaMax: number | null;
  rooms: number | null;
  buildYearMin: number | null;
  buildYearMax: number | null;
}

export interface PropertyListQuery {
  page: number;
  size: number;
  sort: PropertySortOption;
  filters: PropertyListFilters;
}

export interface PagedResponse<T> {
  items: T[];
  page: number;
  size: number;
  totalItems: number;
  totalPages: number;
  hasPrevious: boolean;
  hasNext: boolean;
}

export const DEFAULT_PROPERTY_LIST_FILTERS: PropertyListFilters = {
  propertyType: null,
  transactionType: null,
  marketType: null,
  featured: false,
  statuses: [],
  floorCategory: null,
  plotPurpose: null,
  location: '',
  priceMin: null,
  priceMax: null,
  areaMin: null,
  areaMax: null,
  rooms: null,
  buildYearMin: null,
  buildYearMax: null
};
