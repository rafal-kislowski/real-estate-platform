import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map, of } from 'rxjs';

import { PropertyLocationSuggestion } from '../models/property-location-suggestion.model';
import { Property, PropertyFormPayload } from '../models/property.model';
import { PagedResponse, PropertyListQuery, PropertySortOption } from '../models/property-pagination.model';

@Injectable({ providedIn: 'root' })
export class PropertyApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = 'http://localhost:8080/api/properties';

  getProperties(query: PropertyListQuery): Observable<PagedResponse<Property>> {
    return this.http.get<PagedResponse<Property>>(this.baseUrl, {
      params: this.buildListParams(query)
    });
  }

  getMyProperties(query: PropertyListQuery): Observable<PagedResponse<Property>> {
    return this.http.get<PagedResponse<Property>>(`${this.baseUrl}/mine`, {
      params: this.buildListParams(query)
    });
  }

  getProperty(id: number): Observable<Property> {
    return this.http.get<Property>(`${this.baseUrl}/${id}`);
  }

  getFeaturedProperties(limit: number): Observable<Property[]> {
    return this.http.get<PagedResponse<Property>>(this.baseUrl, {
      params: this.buildSidebarParams(limit, true)
    }).pipe(map((response) => response.items));
  }

  getNewestProperties(limit: number): Observable<Property[]> {
    return this.http.get<PagedResponse<Property>>(this.baseUrl, {
      params: this.buildSidebarParams(limit)
    }).pipe(map((response) => response.items));
  }

  getLocationSuggestions(query: string, limit = 8): Observable<PropertyLocationSuggestion[]> {
    const trimmedQuery = query.trim();
    if (!trimmedQuery) {
      return of([]);
    }

    return this.http.get<PropertyLocationSuggestion[]>(`${this.baseUrl}/location-suggestions`, {
      params: new HttpParams()
        .set('q', trimmedQuery)
        .set('limit', String(Math.max(limit, 1)))
    });
  }

  createProperty(payload: PropertyFormPayload): Observable<Property> {
    return this.http.post<Property>(this.baseUrl, payload);
  }

  updateProperty(id: number, payload: PropertyFormPayload): Observable<Property> {
    return this.http.put<Property>(`${this.baseUrl}/${id}`, payload);
  }

  deleteProperty(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }

  private buildListParams(query: PropertyListQuery): HttpParams {
    let params = new HttpParams()
      .set('page', String(Math.max(query.page, 0)))
      .set('size', String(Math.max(query.size, 1)));

    for (const sort of this.sortParamsFor(query.sort)) {
      params = params.append('sort', sort);
    }

    const { filters } = query;
    params = this.appendParam(params, 'propertyType', filters.propertyType);
    params = this.appendParam(params, 'transactionType', filters.transactionType);
    params = this.appendParam(params, 'marketType', filters.marketType);
    params = this.appendParam(params, 'featured', filters.featured ? true : null);
    params = this.appendArrayParam(params, 'statuses', filters.statuses);
    params = this.appendParam(params, 'floorCategory', filters.floorCategory);
    params = this.appendParam(params, 'plotPurpose', filters.plotPurpose);
    params = this.appendParam(params, 'location', filters.location.trim() || null);
    params = this.appendParam(params, 'priceMin', filters.priceMin);
    params = this.appendParam(params, 'priceMax', filters.priceMax);
    params = this.appendParam(params, 'areaMin', filters.areaMin);
    params = this.appendParam(params, 'areaMax', filters.areaMax);
    params = this.appendParam(params, 'rooms', filters.rooms);
    params = this.appendParam(params, 'buildYearMin', filters.buildYearMin);
    params = this.appendParam(params, 'buildYearMax', filters.buildYearMax);

    return params;
  }

  private sortParamsFor(sortOption: PropertySortOption): string[] {
    switch (sortOption) {
      case 'id-asc':
        return ['id,asc'];
      case 'id-desc':
        return ['id,desc'];
      case 'name-asc':
        return ['title,asc', 'id,desc'];
      case 'name-desc':
        return ['title,desc', 'id,desc'];
      case 'status-asc':
        return ['status,asc', 'updatedAt,desc', 'id,desc'];
      case 'status-desc':
        return ['status,desc', 'updatedAt,desc', 'id,desc'];
      case 'date-asc':
        return ['updatedAt,asc', 'id,asc'];
      case 'date-desc':
        return ['updatedAt,desc', 'id,desc'];
      case 'default':
        return ['statusPriority,asc', 'updatedAt,desc', 'id,desc'];
      case 'price-asc':
        return ['price,asc', 'id,desc'];
      case 'price-desc':
        return ['price,desc', 'id,desc'];
      case 'area-asc':
        return ['area,asc', 'id,desc'];
      case 'area-desc':
        return ['area,desc', 'id,desc'];
    }

    return ['updatedAt,desc', 'id,desc'];
  }

  private buildSidebarParams(limit: number, featured: boolean | null = null): HttpParams {
    let params = new HttpParams()
      .set('page', '0')
      .set('size', String(Math.max(limit, 1)))
      .append('sort', 'updatedAt,desc')
      .append('sort', 'id,desc');

    if (featured !== null) {
      params = params.set('featured', String(featured));
    }

    return params;
  }

  private appendParam(params: HttpParams, key: string, value: number | string | boolean | null): HttpParams {
    if (value === null || value === '') {
      return params;
    }

    return params.set(key, String(value));
  }

  private appendArrayParam(params: HttpParams, key: string, values: readonly string[]): HttpParams {
    if (!values.length) {
      return params;
    }

    return values.reduce((nextParams, value) => nextParams.append(key, value), params);
  }
}
