export type PropertyLocationSuggestionType = 'CITY' | 'REGION' | 'STREET' | 'COUNTRY';

export interface PropertyLocationSuggestion {
  value: string;
  type: PropertyLocationSuggestionType;
  context: string | null;
}
