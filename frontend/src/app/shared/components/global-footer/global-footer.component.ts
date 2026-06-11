import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, Input, computed, inject, signal } from '@angular/core';
import {
  animate,
  group,
  query,
  style,
  transition,
  trigger
} from '@angular/animations';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { catchError, of } from 'rxjs';

import { AuthService } from '../../../core/auth/auth.service';
import { Property } from '../../../features/properties/models/property.model';
import { buildPropertyPath, getPropertyImageUrl } from '../../../features/properties/models/property-visuals';
import { PropertyApiService } from '../../../features/properties/services/property-api.service';
import { InViewDirective } from '../../directives/in-view.directive';

type FooterLink = {
  label: string;
  link: string | string[];
  queryParams?: Record<string, string | number | boolean | undefined>;
};

@Component({
  selector: 'app-global-footer',
  standalone: true,
  imports: [CommonModule, RouterLink, InViewDirective],
  templateUrl: './global-footer.component.html',
  styleUrl: './global-footer.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'footer-host' },
  animations: [
    trigger('footerSequence', [
      transition('out => in', [
        query('.col--info', style({ opacity: 0, transform: 'translateX(-60px)' }), { optional: true }),
        query('.col--offer', style({ opacity: 0, transform: 'translateX(60px)' }), { optional: true }),
        query('.col--about', style({ opacity: 0, transform: 'translateX(-60px)' }), { optional: true }),
        query('.col--news', style({ opacity: 0, transform: 'translateX(60px)' }), { optional: true }),
        query('.footer__bottom-inner', style({ opacity: 0, transform: 'translateY(40px)' }), { optional: true }),
        group([
          query(
            '.col--info',
            animate(
              '950ms 80ms cubic-bezier(0.16, 1, 0.3, 1)',
              style({ opacity: 1, transform: 'translateX(0)' })
            ),
            { optional: true }
          ),
          query(
            '.col--offer',
            animate(
              '950ms 140ms cubic-bezier(0.16, 1, 0.3, 1)',
              style({ opacity: 1, transform: 'translateX(0)' })
            ),
            { optional: true }
          ),
          query(
            '.col--about',
            animate(
              '1000ms 260ms cubic-bezier(0.16, 1, 0.3, 1)',
              style({ opacity: 1, transform: 'translateX(0)' })
            ),
            { optional: true }
          ),
          query(
            '.col--news',
            animate(
              '1000ms 320ms cubic-bezier(0.16, 1, 0.3, 1)',
              style({ opacity: 1, transform: 'translateX(0)' })
            ),
            { optional: true }
          ),
          query(
            '.footer__bottom-inner',
            animate(
              '900ms 520ms cubic-bezier(0.16, 1, 0.3, 1)',
              style({ opacity: 1, transform: 'translateY(0)' })
            ),
            { optional: true }
          )
        ])
      ]),
      transition('in => out', [
        group([
          query('.col--info', animate('320ms ease-out', style({ opacity: 0, transform: 'translateX(-14px)' })), { optional: true }),
          query('.col--offer', animate('320ms ease-out', style({ opacity: 0, transform: 'translateX(14px)' })), { optional: true }),
          query('.col--about', animate('320ms ease-out', style({ opacity: 0, transform: 'translateX(-14px)' })), { optional: true }),
          query('.col--news', animate('320ms ease-out', style({ opacity: 0, transform: 'translateX(14px)' })), { optional: true }),
          query('.footer__bottom-inner', animate('300ms ease-out', style({ opacity: 0, transform: 'translateY(12px)' })), { optional: true })
        ])
      ])
    ])
  ]
})
export class GlobalFooterComponent {
  private readonly authService = inject(AuthService);
  private readonly propertyApiService = inject(PropertyApiService);

  @Input() brandName = 'RealEstatePlatform';
  @Input() brandTagline = 'Move Smarter';
  @Input() claim =
    'A modern real estate experience for browsing listings, showcasing offers, and managing property portfolios across every screen.';

  readonly inView = signal(false);
  readonly year = new Date().getFullYear();
  readonly auth = this.authService;
  readonly latestOffers = toSignal(
    this.propertyApiService.getNewestProperties(3).pipe(catchError(() => of([]))),
    { initialValue: [] as Property[] }
  );

  readonly quickLinks = computed<FooterLink[]>(() => {
    if (this.authService.canManageListings()) {
      return [
        { label: 'Home', link: ['/'] },
        { label: 'Featured listings', link: ['/properties'], queryParams: { featured: 'true' } },
        { label: 'My portfolio', link: ['/properties/manage'] },
        { label: 'Create property', link: ['/properties/new'] },
        { label: 'Account settings', link: ['/account/settings'] }
      ];
    }

    if (this.authService.isAuthenticated()) {
      return [
        { label: 'Home', link: ['/'] },
        { label: 'Featured listings', link: ['/properties'], queryParams: { featured: 'true' } },
        { label: 'Latest offers', link: ['/properties'], queryParams: { sort: 'date-desc' } },
        { label: 'My profile', link: ['/account/profile'] },
        { label: 'Account settings', link: ['/account/settings'] }
      ];
    }

    return [
      { label: 'Home', link: ['/'] },
      { label: 'Featured listings', link: ['/properties'], queryParams: { featured: 'true' } },
      { label: 'Latest offers', link: ['/properties'], queryParams: { sort: 'date-desc' } },
      { label: 'Sign in', link: ['/login'] },
      { label: 'Register', link: ['/register'] }
    ];
  });

  readonly browseLinks: FooterLink[] = [
    { label: 'Apartments', link: ['/properties'], queryParams: { propertyType: 'APARTMENT' } },
    { label: 'Houses', link: ['/properties'], queryParams: { propertyType: 'HOUSE' } },
    { label: 'Plots', link: ['/properties'], queryParams: { propertyType: 'PLOT' } },
    { label: 'Commercial', link: ['/properties'], queryParams: { propertyType: 'COMMERCIAL' } },
    { label: 'For rent', link: ['/properties'], queryParams: { transactionType: 'RENT' } }
  ];

  latestOfferPath(property: Property): string[] {
    return buildPropertyPath(property);
  }

  latestOfferImage(property: Property): string {
    return getPropertyImageUrl(property);
  }

  latestOfferPrice(property: Property): string {
    return new Intl.NumberFormat('pl-PL', {
      maximumFractionDigits: 0
    }).format(property.price);
  }
}
