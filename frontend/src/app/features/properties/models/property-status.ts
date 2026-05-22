export const PROPERTY_STATUSES = ['ACTIVE', 'INACTIVE', 'RESERVED', 'SOLD', 'RENTED'] as const;

export type PropertyStatus = typeof PROPERTY_STATUSES[number];

export const PROPERTY_STATUS_LABELS: Record<PropertyStatus, string> = {
  ACTIVE: 'Active',
  INACTIVE: 'Inactive',
  RESERVED: 'Reserved',
  SOLD: 'Sold',
  RENTED: 'Rented'
};
