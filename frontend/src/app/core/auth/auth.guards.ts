import { inject } from '@angular/core';
import { CanActivateFn, Router, UrlTree } from '@angular/router';
import { from, map } from 'rxjs';

import { AuthService } from './auth.service';
import { UserRole } from './auth.models';

function requireAuth(roles?: UserRole[]): Promise<boolean | UrlTree> {
  const authService = inject(AuthService);
  const router = inject(Router);

  return authService.initialize().then(() => {
    const user = authService.currentUser();
    if (!user) {
      return router.createUrlTree(['/login']);
    }

    if (roles?.length && !roles.includes(user.role)) {
      return router.createUrlTree(['/properties']);
    }

    return true;
  });
}

export const authenticatedGuard: CanActivateFn = () => from(requireAuth());

export function roleGuard(...roles: UserRole[]): CanActivateFn {
  return () => from(requireAuth(roles));
}

export const guestOnlyGuard: CanActivateFn = () => {
  const authService = inject(AuthService);
  const router = inject(Router);

  return from(authService.initialize()).pipe(
    map(() => (authService.isAuthenticated() ? router.createUrlTree(['/properties']) : true))
  );
};
