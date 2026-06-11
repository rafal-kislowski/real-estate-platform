import { PropertyMarketType, PropertyType } from './property-taxonomy';
import { PropertyStatus } from './property-status';
import { PropertyTransactionType } from './property-transaction-type';

export const PROPERTY_FLOOR_CATEGORIES = ['BASEMENT', 'GROUND_FLOOR', 'STANDARD', 'ATTIC'] as const;
export type PropertyFloorCategory = typeof PROPERTY_FLOOR_CATEGORIES[number];
export const PROPERTY_PLOT_PURPOSES = ['BUILDING', 'AGRICULTURAL', 'INVESTMENT', 'RECREATIONAL', 'SERVICE'] as const;
export type PropertyPlotPurpose = typeof PROPERTY_PLOT_PURPOSES[number];

export const PROPERTY_FLOOR_CATEGORY_LABELS: Record<PropertyFloorCategory, string> = {
  BASEMENT: 'Basement',
  GROUND_FLOOR: 'Ground floor',
  STANDARD: 'Numbered floor',
  ATTIC: 'Attic'
};

export const PROPERTY_PLOT_PURPOSE_LABELS: Record<PropertyPlotPurpose, string> = {
  BUILDING: 'Building',
  AGRICULTURAL: 'Agricultural',
  INVESTMENT: 'Investment',
  RECREATIONAL: 'Recreational',
  SERVICE: 'Service'
};

export interface Property {
  id: number;
  ownerId: number | null;
  ownerName: string | null;
  ownerEmail: string | null;
  ownerPhoneNumber: string | null;
  ownerWhatsAppNumber: string | null;
  ownerLinkedInUrl: string | null;
  ownerAvatarUrl: string | null;
  ownerPosition: string | null;
  title: string;
  city: string;
  country: string;
  region: string | null;
  street: string | null;
  latitude: number | null;
  longitude: number | null;
  price: number;
  area: number;
  rooms: number | null;
  bathrooms: number | null;
  plotPurpose: PropertyPlotPurpose | null;
  plotWidth: number | null;
  plotLength: number | null;
  buildYear: number | null;
  floorCategory: PropertyFloorCategory | null;
  floorNumber: number | null;
  totalFloors: number | null;
  description: string;
  imageUrl: string | null;
  imageUrls: string[];
  propertyType: PropertyType;
  marketType: PropertyMarketType;
  transactionType: PropertyTransactionType;
  featured: boolean;
  status: PropertyStatus;
  createdAt: string;
  updatedAt: string;
}

export interface PropertyFormPayload {
  title: string;
  city: string;
  country: string;
  region: string;
  street: string;
  latitude: number | null;
  longitude: number | null;
  price: number;
  area: number;
  rooms: number | null;
  bathrooms: number | null;
  plotPurpose: PropertyPlotPurpose | null;
  plotWidth: number | null;
  plotLength: number | null;
  buildYear: number | null;
  floorCategory: PropertyFloorCategory | null;
  floorNumber: number | null;
  totalFloors: number | null;
  description: string;
  imageUrl: string;
  imageUrls: string[];
  propertyType: PropertyType;
  marketType: PropertyMarketType;
  transactionType: PropertyTransactionType;
  featured: boolean;
  status: PropertyStatus;
}

export interface ApiErrorResponse {
  timestamp: string;
  status: number;
  error: string;
  message: string;
  validationErrors?: Record<string, string>;
}
