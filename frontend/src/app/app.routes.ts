import { Routes } from '@angular/router';
import { PropertyDetailPageComponent } from './features/properties/pages/property-detail-page.component';
import { PropertyFormPageComponent } from './features/properties/pages/property-form-page.component';
import { PropertyListPageComponent } from './features/properties/pages/property-list-page.component';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'properties' },
  { path: 'properties', component: PropertyListPageComponent },
  { path: 'properties/new', component: PropertyFormPageComponent },
  { path: 'properties/:slug', component: PropertyDetailPageComponent },
  { path: 'properties/:slug/edit', component: PropertyFormPageComponent },
];
