export const PROPERTY_TYPES = ['APARTMENT', 'HOUSE', 'PLOT', 'COMMERCIAL'] as const;
export type PropertyType = typeof PROPERTY_TYPES[number];

export const PROPERTY_TYPE_LABELS: Record<PropertyType, string> = {
  APARTMENT: 'Apartment',
  HOUSE: 'House',
  PLOT: 'Plot',
  COMMERCIAL: 'Commercial'
};

export const PROPERTY_MARKET_TYPES = ['PRIMARY', 'SECONDARY'] as const;
export type PropertyMarketType = typeof PROPERTY_MARKET_TYPES[number];

export const PROPERTY_MARKET_TYPE_LABELS: Record<PropertyMarketType, string> = {
  PRIMARY: 'Primary market',
  SECONDARY: 'Secondary market'
};
