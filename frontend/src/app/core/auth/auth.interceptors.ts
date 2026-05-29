import { HttpErrorResponse, HttpEvent, HttpHandlerFn, HttpInterceptorFn, HttpRequest } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, from, Observable, switchMap, throwError } from 'rxjs';

import { AuthService } from './auth.service';

const API_BASE_URL = 'http://localhost:8080';
const CSRF_HEADER_NAME = 'X-XSRF-TOKEN';

function isBackendRequest(url: string): boolean {
  return url.startsWith(API_BASE_URL);
}

function isMutatingRequest(method: string): boolean {
  return ['POST', 'PUT', 'PATCH', 'DELETE'].includes(method.toUpperCase());
}

export const apiCredentialsInterceptor: HttpInterceptorFn = (request, next) => {
  if (!isBackendRequest(request.url)) {
    return next(request);
  }

  const authService = inject(AuthService);

  if (!isMutatingRequest(request.method)) {
    return next(request.clone({ withCredentials: true }));
  }

  return from(authService.ensureCsrfReady()).pipe(
    switchMap(() => {
      const resolvedCsrfToken = authService.csrfToken();
      const requestWithCredentials = request.clone({
        withCredentials: true,
        setHeaders: resolvedCsrfToken
          ? {
              [CSRF_HEADER_NAME]: resolvedCsrfToken
            }
          : undefined
      });

      return next(requestWithCredentials);
    })
  );
};

export const apiRefreshInterceptor: HttpInterceptorFn = (request, next) => {
  if (!isBackendRequest(request.url) || request.url.includes('/api/auth/')) {
    return next(request);
  }

  const authService = inject(AuthService);

  return next(request).pipe(
    catchError((error: unknown) => {
      if (!(error instanceof HttpErrorResponse) || error.status !== 401) {
        return throwError(() => error);
      }

      return authService.refreshSilently().pipe(
        switchMap((refreshed) => {
          if (!refreshed) {
            return throwError(() => error);
          }

          return next(request.clone({ withCredentials: true }));
        }),
        catchError(() => throwError(() => error))
      );
    })
  );
};
