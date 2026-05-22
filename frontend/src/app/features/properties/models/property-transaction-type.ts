export const PROPERTY_TRANSACTION_TYPES = ['SALE', 'RENT'] as const;
export type PropertyTransactionType = typeof PROPERTY_TRANSACTION_TYPES[number];

export const PROPERTY_TRANSACTION_TYPE_LABELS: Record<PropertyTransactionType, string> = {
  SALE: 'Sale',
  RENT: 'Rent'
};
