import { PropertyMarketType, PropertyType } from './property-taxonomy';
import { PropertyStatus } from './property-status';
import { PropertyTransactionType } from './property-transaction-type';

export interface Property {
  id: number;
  title: string;
  city: string;
  country: string;
  region: string | null;
  street: string | null;
  price: number;
  area: number;
  rooms: number | null;
  bathrooms: number | null;
  description: string;
  imageUrl: string | null;
  imageUrls: string[];
  propertyType: PropertyType;
  marketType: PropertyMarketType;
  transactionType: PropertyTransactionType;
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
  price: number;
  area: number;
  rooms: number | null;
  bathrooms: number | null;
  description: string;
  imageUrl: string;
  imageUrls: string[];
  propertyType: PropertyType;
  marketType: PropertyMarketType;
  transactionType: PropertyTransactionType;
  status: PropertyStatus;
}

export interface ApiErrorResponse {
  timestamp: string;
  status: number;
  error: string;
  message: string;
  validationErrors: Record<string, string>;
}
