import { Routes } from '@angular/router';
import { AccountProfilePageComponent } from './features/account/pages/account-profile-page.component';
import { AccountSettingsPageComponent } from './features/account/pages/account-settings-page.component';
import { LoginPageComponent } from './features/auth/pages/login-page.component';
import { RegisterPageComponent } from './features/auth/pages/register-page.component';
import { HomePageComponent } from './features/home/pages/home-page.component';
import { PropertyDetailPageComponent } from './features/properties/pages/property-detail-page.component';
import { PropertyFormPageComponent } from './features/properties/pages/property-form-page.component';
import { PropertyListPageComponent } from './features/properties/pages/property-list-page.component';
import { authenticatedGuard, guestOnlyGuard, roleGuard } from './core/auth/auth.guards';

export const routes: Routes = [
  { path: '', component: HomePageComponent, data: { scrollToTop: true } },
  { path: 'login', component: LoginPageComponent, canActivate: [guestOnlyGuard] },
  { path: 'register', component: RegisterPageComponent, canActivate: [guestOnlyGuard] },
  { path: 'account/profile', component: AccountProfilePageComponent, canActivate: [authenticatedGuard] },
  { path: 'account/settings', component: AccountSettingsPageComponent, canActivate: [authenticatedGuard] },
  { path: 'properties', component: PropertyListPageComponent, data: { scope: 'all' } },
  { path: 'properties/manage', component: PropertyListPageComponent, canActivate: [roleGuard('AGENT', 'ADMIN')], data: { scope: 'mine' } },
  { path: 'properties/new', component: PropertyFormPageComponent, canActivate: [roleGuard('AGENT', 'ADMIN')] },
  { path: 'properties/:slug', component: PropertyDetailPageComponent, data: { scrollToTop: true } },
  { path: 'properties/:slug/edit', component: PropertyFormPageComponent, canActivate: [roleGuard('AGENT', 'ADMIN')] }
];
