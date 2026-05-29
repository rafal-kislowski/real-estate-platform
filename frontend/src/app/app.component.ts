import { DOCUMENT } from '@angular/common';
import { Component, DestroyRef, HostListener, inject } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { AuthService } from './core/auth/auth.service';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './app.component.html',
  styleUrl: './app.component.scss'
})
export class AppComponent {
  private readonly document = inject(DOCUMENT);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  readonly authService = inject(AuthService);
  private lastScrollY = 0;

  title = 'RealEstatePlatform';
  isMobileMenuOpen = false;
  isProfileMenuOpen = false;
  isTopbarHidden = false;
  isTopbarScrolled = false;

  constructor() {
    this.router.events
      .pipe(
        filter((event): event is NavigationEnd => event instanceof NavigationEnd),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe(() => {
        this.lastScrollY = 0;
        this.isTopbarHidden = false;
        this.isTopbarScrolled = false;
        this.isMobileMenuOpen = false;
        this.isProfileMenuOpen = false;
        this.syncBodyScrollLock();
      });

    this.destroyRef.onDestroy(() => {
      this.document.body.style.overflow = '';
    });
  }

  toggleMobileMenu(): void {
    this.isMobileMenuOpen = !this.isMobileMenuOpen;
    this.syncBodyScrollLock();
  }

  toggleProfileMenu(event: MouseEvent): void {
    event.stopPropagation();
    this.isProfileMenuOpen = !this.isProfileMenuOpen;
  }

  closeProfileMenu(): void {
    this.isProfileMenuOpen = false;
  }

  closeMenus(): void {
    this.isMobileMenuOpen = false;
    this.closeProfileMenu();
    this.syncBodyScrollLock();
  }

  avatarInitials(): string {
    const fullName = this.authService.currentUser()?.displayName?.trim();
    if (!fullName) {
      return '--';
    }

    return fullName
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part.charAt(0).toUpperCase())
      .join('');
  }

  roleLabel(role: string | null | undefined): string {
    if (!role) {
      return '-';
    }

    return role.charAt(0) + role.slice(1).toLowerCase();
  }

  logout(): void {
    this.authService.logout().subscribe({
      next: () => {
        this.closeMenus();
        void this.router.navigate(['/properties']);
      },
      error: () => {
        this.authService.clearSession();
        this.closeMenus();
        void this.router.navigate(['/properties']);
      }
    });
  }

  @HostListener('document:click')
  handleDocumentClick(): void {
    this.closeProfileMenu();
  }

  @HostListener('window:scroll')
  handleWindowScroll(): void {
    const currentScrollY = window.scrollY || 0;
    const scrollDelta = currentScrollY - this.lastScrollY;

    this.isTopbarScrolled = currentScrollY > 12;

    if (currentScrollY <= 12) {
      this.isTopbarHidden = false;
    } else if (scrollDelta > 8 && currentScrollY > 96) {
      this.isTopbarHidden = true;
      this.closeMenus();
    } else if (scrollDelta < -8) {
      this.isTopbarHidden = false;
    }

    this.lastScrollY = currentScrollY;
  }

  private syncBodyScrollLock(): void {
    this.document.body.style.overflow = this.isMobileMenuOpen ? 'hidden' : '';
  }
}
