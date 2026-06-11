import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { tap } from 'rxjs';

import { AuthResponse } from '../auth/auth.models';
import { AuthService } from '../auth/auth.service';

const ACCOUNT_API_BASE_URL = 'http://localhost:8080/api/account';

export interface UpdateProfilePayload {
  firstName: string;
  lastName: string;
  phoneNumber: string;
  whatsAppNumber: string;
  position: string;
  linkedInUrl: string;
  avatarUrl: string;
}

export interface UpdatePasswordPayload {
  currentPassword: string;
  newPassword: string;
}

@Injectable({ providedIn: 'root' })
export class AccountService {
  private readonly http = inject(HttpClient);
  private readonly authService = inject(AuthService);

  updateProfile(payload: UpdateProfilePayload) {
    return this.http.put<AuthResponse>(`${ACCOUNT_API_BASE_URL}/profile`, payload).pipe(
      tap((response) => this.authService.setCurrentUser(response.user))
    );
  }

  updatePassword(payload: UpdatePasswordPayload) {
    return this.http.put<void>(`${ACCOUNT_API_BASE_URL}/settings/password`, payload);
  }
}
