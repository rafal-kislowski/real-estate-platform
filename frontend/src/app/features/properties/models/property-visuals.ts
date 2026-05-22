import { Property } from './property.model';
import { PropertyStatus } from './property-status';

function normalizeImageUrls(property: Pick<Property, 'id' | 'imageUrl' | 'imageUrls'>): string[] {
  const normalizedImageUrls = (property.imageUrls ?? [])
    .map((imageUrl) => imageUrl.trim())
    .filter(Boolean);

  if (normalizedImageUrls.length > 0) {
    return normalizedImageUrls;
  }

  const legacyImageUrl = property.imageUrl?.trim();
  if (legacyImageUrl) {
    return [legacyImageUrl];
  }

  return [];
}

export function getPropertyImageUrls(property: Pick<Property, 'id' | 'imageUrl' | 'imageUrls'>): string[] {
  return normalizeImageUrls(property);
}

export function getPropertyImageUrl(property: Pick<Property, 'id' | 'imageUrl' | 'imageUrls'>): string {
  return normalizeImageUrls(property)[0] ?? '';
}

export function getListingIntentLabel(status: PropertyStatus): string {
  switch (status) {
    case 'RENTED':
      return 'Leased';
    case 'SOLD':
      return 'Sold';
    case 'RESERVED':
      return 'Reserved';
    case 'INACTIVE':
      return 'Off market';
    case 'ACTIVE':
    default:
      return 'Available now';
  }
}

export function formatArea(area: number): string {
  return `${area.toFixed(2)} sq m`;
}

export function formatLocation(
  property: Pick<Property, 'country' | 'city' | 'region' | 'street'>
): string {
  return [property.country, property.city, property.region, property.street]
    .filter((value): value is string => Boolean(value?.trim()))
    .join(', ');
}

export function slugifyPropertyTitle(title: string): string {
  return title
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .replace(/-{2,}/g, '-');
}

export function buildPropertySlug(property: Pick<Property, 'id' | 'title'>): string {
  const titleSlug = slugifyPropertyTitle(property.title) || 'property';
  return `${titleSlug}-${property.id}`;
}

export function buildPropertyPath(property: Pick<Property, 'id' | 'title'>): string[] {
  return ['/properties', buildPropertySlug(property)];
}

export function buildPropertyEditPath(property: Pick<Property, 'id' | 'title'>): string[] {
  return ['/properties', buildPropertySlug(property), 'edit'];
}

export function parsePropertyIdFromSlug(slug: string | null): number {
  if (!slug) {
    return Number.NaN;
  }

  if (/^\d+$/.test(slug)) {
    return Number(slug);
  }

  const match = slug.match(/-(\d+)$/);
  return match ? Number(match[1]) : Number.NaN;
}
