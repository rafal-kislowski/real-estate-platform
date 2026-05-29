import { DOCUMENT } from '@angular/common';
import { HttpBackend, HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { catchError, finalize, firstValueFrom, from, map, Observable, of, switchMap, tap } from 'rxjs';

import { AuthResponse, AuthUser, CsrfTokenResponse, LoginPayload, RegisterPayload, UserRole } from './auth.models';

const AUTH_API_BASE_URL = 'http://localhost:8080/api/auth';
const CSRF_COOKIE_NAME = 'XSRF-TOKEN';
const CSRF_HEADER_NAME = 'X-XSRF-TOKEN';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly document = inject(DOCUMENT);
  private readonly rawHttp = new HttpClient(inject(HttpBackend));

  private readonly initializedState = signal(false);
  private readonly currentUserState = signal<AuthUser | null>(null);
  private readonly refreshingState = signal(false);

  readonly initialized = this.initializedState.asReadonly();
  readonly currentUser = this.currentUserState.asReadonly();
  readonly isAuthenticated = computed(() => this.currentUserState() !== null);
  readonly currentRole = computed<UserRole | null>(() => this.currentUserState()?.role ?? null);
  readonly isAdmin = computed(() => this.currentRole() === 'ADMIN');
  readonly canManageListings = computed(() => {
    const role = this.currentRole();
    return role === 'AGENT' || role === 'ADMIN';
  });

  async initialize(): Promise<void> {
    if (this.initializedState()) {
      return;
    }

    await this.ensureCsrfReady();

    try {
      await this.loadCurrentUser();
    } catch {
      try {
        const refreshed = await firstValueFrom(this.refreshSilently());
        if (refreshed) {
          await this.loadCurrentUser();
        }
      } catch {
        this.clearSession();
      }
    } finally {
      this.initializedState.set(true);
    }
  }

  login(payload: LoginPayload): Observable<AuthUser> {
    return this.postAuth<AuthResponse>('/login', payload).pipe(
      map((response) => response.user),
      tap((user) => this.currentUserState.set(user))
    );
  }

  register(payload: RegisterPayload): Observable<AuthUser> {
    return this.postAuth<AuthResponse>('/register', payload).pipe(
      map((response) => response.user),
      tap((user) => this.currentUserState.set(user))
    );
  }

  logout(): Observable<void> {
    return this.postAuth<void>('/logout', {}).pipe(
      tap(() => this.clearSession())
    );
  }

  refreshSilently(): Observable<boolean> {
    if (this.refreshingState()) {
      return of(false);
    }

    this.refreshingState.set(true);

    return this.postAuth<AuthResponse>('/refresh', {}).pipe(
      tap((response) => this.currentUserState.set(response.user)),
      map(() => true),
      catchError(() => {
        this.clearSession();
        return of(false);
      }),
      finalize(() => this.refreshingState.set(false))
    );
  }

  clearSession(): void {
    this.currentUserState.set(null);
  }

  setCurrentUser(user: AuthUser | null): void {
    this.currentUserState.set(user);
  }

  canManageProperty(property: { ownerId: number | null }): boolean {
    const user = this.currentUserState();
    if (!user) {
      return false;
    }

    return user.role === 'ADMIN' || (property.ownerId !== null && property.ownerId === user.id);
  }

  hasRole(...roles: UserRole[]): boolean {
    const role = this.currentRole();
    return role !== null && roles.includes(role);
  }

  csrfToken(): string {
    return this.readCookie(CSRF_COOKIE_NAME);
  }

  async ensureCsrfReady(forceRefresh = false): Promise<string> {
    const currentToken = this.csrfToken();
    if (!forceRefresh && currentToken) {
      return currentToken;
    }

    await firstValueFrom(
      this.rawHttp.get<CsrfTokenResponse>(`${AUTH_API_BASE_URL}/csrf`, {
        withCredentials: true
      })
    );

    const resolvedToken = this.csrfToken();
    if (!resolvedToken) {
      throw new Error('CSRF cookie was not stored by the browser');
    }

    return resolvedToken;
  }

  private async loadCurrentUser(): Promise<void> {
    const response = await firstValueFrom(
      this.rawHttp.get<AuthResponse>(`${AUTH_API_BASE_URL}/me`, {
        withCredentials: true
      })
    );

    this.currentUserState.set(response.user);
  }

  private postAuth<T>(path: string, body: object): Observable<T> {
    return from(this.ensureCsrfReady()).pipe(
      switchMap(() => {
        const csrfToken = this.csrfToken();

        return this.rawHttp.post<T>(`${AUTH_API_BASE_URL}${path}`, body, {
          withCredentials: true,
          headers: csrfToken
            ? new HttpHeaders({
                [CSRF_HEADER_NAME]: csrfToken
              })
            : undefined
        });
      })
    );
  }

  private readCookie(name: string): string {
    const cookies = this.document.cookie.split(';');

    for (const cookie of cookies) {
      const [cookieName, ...rest] = cookie.trim().split('=');
      if (cookieName === name) {
        return decodeURIComponent(rest.join('='));
      }
    }

    return '';
  }
}
