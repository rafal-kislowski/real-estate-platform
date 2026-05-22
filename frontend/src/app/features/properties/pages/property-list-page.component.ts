import { CommonModule } from '@angular/common';
import { Component, DestroyRef, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';

import { LucideIconComponent } from '../../../shared/components/lucide-icon.component';
import { Property } from '../models/property.model';
import { buildPropertyEditPath, buildPropertyPath, formatArea, getPropertyImageUrl } from '../models/property-visuals';
import { PropertyApiService } from '../services/property-api.service';

@Component({
  selector: 'app-property-list-page',
  standalone: true,
  imports: [CommonModule, RouterLink, LucideIconComponent],
  templateUrl: './property-list-page.component.html',
  styleUrl: './property-list-page.component.scss'
})
export class PropertyListPageComponent {
  private readonly propertyApiService = inject(PropertyApiService);
  private readonly destroyRef = inject(DestroyRef);

  properties: Property[] = [];
  isLoading = true;
  errorMessage = '';

  imageUrlFor(property: Property): string {
    return getPropertyImageUrl(property);
  }

  hasImage(property: Property): boolean {
    return !!this.imageUrlFor(property);
  }

  propertyPath(property: Property): string[] {
    return buildPropertyPath(property);
  }

  propertyEditPath(property: Property): string[] {
    return buildPropertyEditPath(property);
  }

  areaLabelFor(property: Property): string {
    return formatArea(property.area);
  }

  formattedPriceParts(price: number): { amount: string; currency: string } {
    return {
      amount: new Intl.NumberFormat('pl-PL', {
        maximumFractionDigits: 0
      }).format(price),
      currency: 'PLN'
    };
  }

  isSale(property: Property): boolean {
    return property.transactionType === 'SALE' && property.area > 0;
  }

  formattedPricePerSquareMeter(property: Property): { amount: string; currency: string } {
    return {
      amount: new Intl.NumberFormat('pl-PL', {
        maximumFractionDigits: 0
      }).format(property.price / property.area),
      currency: 'PLN / sq m'
    };
  }

  constructor() {
    this.loadProperties();
  }

  loadProperties(): void {
    this.isLoading = true;
    this.errorMessage = '';

    this.propertyApiService.getProperties()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (properties) => {
          this.properties = properties;
          this.isLoading = false;
        },
        error: () => {
          this.errorMessage = 'Could not load properties. Please try again.';
          this.isLoading = false;
        }
      });
  }

  deleteProperty(id: number): void {
    const shouldDelete = window.confirm('Delete this property?');
    if (!shouldDelete) {
      return;
    }

    this.propertyApiService.deleteProperty(id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.properties = this.properties.filter((property) => property.id !== id);
        },
        error: () => {
          this.errorMessage = 'Could not delete the property.';
        }
      });
  }
}
