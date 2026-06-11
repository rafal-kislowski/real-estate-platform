import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, HostListener, ViewChild, computed, effect, inject, signal } from '@angular/core';
import {
  animate,
  group,
  query,
  stagger,
  style,
  transition,
  trigger
} from '@angular/animations';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import EmblaCarousel, { type EmblaCarouselType, type EmblaOptionsType } from 'embla-carousel';
import { catchError, of } from 'rxjs';

import { AuthService } from '../../../core/auth/auth.service';
import { LucideIconComponent, type LucideIconName } from '../../../shared/components/lucide-icon.component';
import { PROPERTY_TYPE_LABELS, PROPERTY_TYPES, type PropertyType } from '../../properties/models/property-taxonomy';
import {
  PROPERTY_TRANSACTION_TYPE_LABELS,
  type PropertyTransactionType
} from '../../properties/models/property-transaction-type';
import { Property } from '../../properties/models/property.model';
import { buildPropertyPath, formatArea, getPropertyImageUrl, getPropertyImageUrls } from '../../properties/models/property-visuals';
import { PropertyApiService } from '../../properties/services/property-api.service';
import { PropertyLocationAutocompleteComponent } from '../../properties/components/property-location-autocomplete.component';
import { InViewDirective } from '../../../shared/directives/in-view.directive';
import { UiSelectComponent, type UiSelectOption } from '../../../shared/components/ui-select.component';
import { PriceRangeSelectComponent, type PriceRangeSelectValue } from '../../../shared/components/price-range-select.component';

type HeroSecondaryAction = {
  label: string;
  link: string[];
  queryParams?: Record<string, string>;
};

type CompanyService = {
  icon: LucideIconName;
  title: string;
  description: string;
};

const FEATURED_SINGLE_LIST_MIN_WIDTH = 861;
const FEATURED_CAROUSEL_MOBILE_MAX_WIDTH = 860;
const FEATURED_CAROUSEL_TABLET_MAX_WIDTH = 1200;

@Component({
  selector: 'app-home-page',
  standalone: true,
  imports: [CommonModule, RouterLink, ReactiveFormsModule, InViewDirective, UiSelectComponent, PriceRangeSelectComponent, PropertyLocationAutocompleteComponent, LucideIconComponent],
  templateUrl: './home-page.component.html',
  styleUrl: './home-page.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  animations: [
    trigger('heroEnter', [
      transition('out => in', [
        style({ opacity: 1 }),
        query('.stagger', [
          style({ opacity: 0, transform: 'translateY(150px)' })
        ], { optional: true }),
        group([
          animate('300ms ease-out', style({ opacity: 1 })),
          query('.stagger', [
            stagger(90, [
              animate(
                '950ms cubic-bezier(0.22, 1, 0.36, 1)',
                style({ opacity: 1, transform: 'translateY(0)' })
              )
            ])
          ], { optional: true })
        ])
      ]),
      transition('in => out', [
        query('.stagger', [
          stagger(-60, [
            animate('900ms ease-out', style({ opacity: 0, transform: 'translateY(8px)' }))
          ])
        ], { optional: true })
      ])
    ]),
    trigger('asideEnter', [
      transition('out => in', [
        style({ opacity: 0, transform: 'translate3d(56px, 0, 0)' }),
        animate(
          '820ms cubic-bezier(0.22, 1, 0.36, 1)',
          style({ opacity: 1, transform: 'translate3d(0, 0, 0)' })
        )
      ]),
      transition('in => out', [
        animate('380ms ease-out', style({ opacity: 0, transform: 'translate3d(16px, 0, 0)' }))
      ])
    ]),
    trigger('featuredSectionEnter', [
      transition('out => in', [
        query('.featured-reveal', [
          style({ opacity: 0, transform: 'translateY(56px)' })
        ], { optional: true }),
        query('.featured-card', [
          style({ opacity: 0, transform: 'translateY(72px) scale(0.97)' })
        ], { optional: true }),
        group([
          query('.featured-reveal', [
            stagger(110, [
              animate(
                '900ms cubic-bezier(0.16, 1, 0.3, 1)',
                style({ opacity: 1, transform: 'translateY(0)' })
              )
            ])
          ], { optional: true }),
          query('.featured-card', [
            stagger(140, [
              animate(
                '980ms cubic-bezier(0.16, 1, 0.3, 1)',
                style({ opacity: 1, transform: 'translateY(0) scale(1)' })
              )
            ])
          ], { optional: true })
        ])
      ])
    ]),
    trigger('companySectionEnter', [
      transition('out => in', [
        query('.company-reveal', [
          style({ opacity: 0, transform: 'translateY(48px)' })
        ], { optional: true }),
        query('.company-service', [
          style({ opacity: 0, transform: 'translateY(64px) scale(0.98)' })
        ], { optional: true }),
        group([
          query('.company-reveal', [
            stagger(110, [
              animate(
                '860ms cubic-bezier(0.16, 1, 0.3, 1)',
                style({ opacity: 1, transform: 'translateY(0)' })
              )
            ])
          ], { optional: true }),
          query('.company-service', [
            stagger(100, [
              animate(
                '940ms cubic-bezier(0.16, 1, 0.3, 1)',
                style({ opacity: 1, transform: 'translateY(0) scale(1)' })
              )
            ])
          ], { optional: true })
        ])
      ])
    ])
  ]
})
export class HomePageComponent {
  private readonly authService = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly formBuilder = inject(FormBuilder);
  private readonly propertyApiService = inject(PropertyApiService);
  private readonly router = inject(Router);
  private readonly featuredCarouselEmblaOptions: EmblaOptionsType = {
    align: 'start',
    containScroll: 'trimSnaps',
    loop: false
  };
  private readonly featuredSingleGalleryEmblaOptions: EmblaOptionsType = {
    align: 'start',
    loop: true
  };
  private readonly featuredCarouselAutoplayDelayMs = 4800;
  private readonly featuredCarouselResumeDelayMs = 5600;
  private featuredCarouselViewportRef?: ElementRef<HTMLDivElement>;
  private featuredCarouselEmbla?: EmblaCarouselType;
  private featuredCarouselInitTimer?: ReturnType<typeof setTimeout>;
  private featuredCarouselAutoplayTimer?: ReturnType<typeof setTimeout>;
  private featuredSingleGalleryViewportRef?: ElementRef<HTMLDivElement>;
  private featuredSingleGalleryEmbla?: EmblaCarouselType;
  private featuredSingleGalleryInitTimer?: ReturnType<typeof setTimeout>;
  private isFeaturedCarouselHoverPaused = false;
  private isFeaturedCarouselInteractionPaused = false;
  readonly heroBackgroundImage = 'url("https://biuroprime.com/wp-content/uploads/2026/01/bcg_official.png")';

  readonly inView = signal(false);
  readonly featuredInView = signal(false);
  readonly companyInView = signal(false);
  readonly featuredCarouselSelectedIndex = signal(0);
  readonly featuredCarouselSnapIndexes = signal<number[]>([]);
  readonly featuredSingleGallerySelectedIndex = signal(0);
  readonly isFeaturedSingleListLayout = signal(this.supportsFeaturedSingleListLayout());
  readonly companyServices: readonly CompanyService[] = [
    {
      icon: 'handshake',
      title: 'Property sales',
      description:
        'We position apartments, houses, land plots and commercial listings with pricing strategy, presentation support and negotiation guidance.'
    },
    {
      icon: 'key-round',
      title: 'Home buying support',
      description:
        'We help buyers compare homes for sale, review documentation, plan viewings and move from search to closing with a clearer process.'
    },
    {
      icon: 'calendar-clock',
      title: 'Rental services',
      description:
        'From city apartments to family homes, we prepare rental offers, coordinate tenant communication and support lease paperwork.'
    },
    {
      icon: 'building-2',
      title: 'Commercial real estate',
      description:
        'We work with retail units, offices, service premises and mixed-use properties for growing businesses and private investors.'
    },
    {
      icon: 'hand-coins',
      title: 'Investment advisory',
      description:
        'We surface income-focused apartments, land and commercial opportunities with local market context and long-term potential in mind.'
    },
    {
      icon: 'sparkles',
      title: 'Financing and paperwork',
      description:
        'Mortgage guidance, valuation support and transaction documentation stay aligned so every property step remains organized and transparent.'
    }
  ];
  readonly featuredProperties = toSignal(
    this.propertyApiService.getFeaturedProperties(9).pipe(catchError(() => of([] as Property[]))),
    { initialValue: [] as Property[] }
  );
  readonly propertyTypeOptions: UiSelectOption<PropertyType | ''>[] = [
    { value: '', label: 'Any type' },
    ...PROPERTY_TYPES.map((propertyType) => ({
      label: PROPERTY_TYPE_LABELS[propertyType],
      value: propertyType
    }))
  ];
  readonly searchForm = this.formBuilder.nonNullable.group({
    location: '',
    propertyType: '' as PropertyType | '',
    transactionType: 'SALE' as PropertyTransactionType | '',
    priceRange: { priceMin: null, priceMax: null } as PriceRangeSelectValue
  });

  readonly secondaryAction = computed<HeroSecondaryAction>(() => {
    if (this.authService.canManageListings()) {
      return {
        label: 'Open your portfolio',
        link: ['/properties/manage']
      };
    }

    if (this.authService.isAuthenticated()) {
      return {
        label: 'See featured homes',
        link: ['/properties'],
        queryParams: { featured: 'true' }
      };
    }

    return {
      label: 'Create an account',
      link: ['/register']
    };
  });

  @ViewChild('featuredCarouselViewport')
  set featuredCarouselViewportElement(ref: ElementRef<HTMLDivElement> | undefined) {
    this.featuredCarouselViewportRef = ref;
    this.scheduleFeaturedCarouselInit();
  }

  @ViewChild('featuredSingleGalleryViewport')
  set featuredSingleGalleryViewportElement(ref: ElementRef<HTMLDivElement> | undefined) {
    this.featuredSingleGalleryViewportRef = ref;
    this.scheduleFeaturedSingleGalleryInit();
  }

  constructor() {
    this.destroyRef.onDestroy(() => {
      if (this.featuredCarouselInitTimer) {
        clearTimeout(this.featuredCarouselInitTimer);
      }

      if (this.featuredSingleGalleryInitTimer) {
        clearTimeout(this.featuredSingleGalleryInitTimer);
      }

      this.destroyFeaturedCarousel();
      this.destroyFeaturedSingleGallery();
    });

    effect(() => {
      this.featuredProperties();
      this.scheduleFeaturedCarouselInit();
      this.scheduleFeaturedSingleGalleryInit();
    });
  }

  submitHeroSearch(): void {
    const { location, propertyType, transactionType, priceRange } = this.searchForm.getRawValue();
    void this.router.navigate(['/properties'], {
      queryParams: {
        location: location.trim() || null,
        propertyType: propertyType || null,
        transactionType: transactionType || null,
        priceMin: priceRange.priceMin,
        priceMax: priceRange.priceMax
      }
    });
  }

  toggleHeroTransaction(transactionType: PropertyTransactionType): void {
    this.searchForm.controls.transactionType.setValue(transactionType);
  }

  featuredPropertyPath(property: Property): string[] {
    return buildPropertyPath(property);
  }

  featuredPropertyImage(property: Property): string {
    return getPropertyImageUrl(property);
  }

  featuredPropertyImageUrls(property: Property): string[] {
    return getPropertyImageUrls(property);
  }

  hasFeaturedPropertyImage(property: Property): boolean {
    return !!this.featuredPropertyImage(property);
  }

  hasMultipleFeaturedPropertyImages(property: Property): boolean {
    return this.featuredPropertyImageUrls(property).length > 1;
  }

  featuredPropertyImageCount(property: Property): number {
    return this.featuredPropertyImageUrls(property).length;
  }

  featuredPropertyImageCountLabel(property: Property): string {
    const imageCount = this.featuredPropertyImageCount(property);
    return `${imageCount} photo${imageCount === 1 ? '' : 's'}`;
  }

  featuredPropertyTypeLabel(property: Property): string {
    return PROPERTY_TYPE_LABELS[property.propertyType];
  }

  featuredPropertyPrice(property: Property): string {
    return new Intl.NumberFormat('pl-PL', {
      maximumFractionDigits: 0
    }).format(property.price);
  }

  featuredPropertyPriceParts(price: number): { amount: string; currency: string } {
    return {
      amount: new Intl.NumberFormat('pl-PL', {
        maximumFractionDigits: 0
      }).format(price),
      currency: 'zł'
    };
  }

  featuredPropertyPricePerSquareMeter(property: Property): { amount: string; currency: string } {
    return {
      amount: new Intl.NumberFormat('pl-PL', {
        maximumFractionDigits: 0
      }).format(property.price / property.area),
      currency: 'zł/m²'
    };
  }

  featuredPropertyArea(property: Property): string {
    return formatArea(property.area);
  }

  featuredPropertyExcerpt(property: Property): string {
    const normalizedDescription = property.description.replace(/\s+/g, ' ').trim();

    if (normalizedDescription.length <= 160) {
      return normalizedDescription;
    }

    return `${normalizedDescription.slice(0, 157).trimEnd()}...`;
  }

  featuredPropertyOwnerName(property: Property): string {
    return property.ownerName?.trim() || 'Platform Admin';
  }

  featuredPropertyOwnerInitials(property: Property): string {
    return this.featuredPropertyOwnerName(property)
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part.charAt(0).toUpperCase())
      .join('');
  }

  featuredPropertyOwnerAvatar(property: Property): string {
    return property.ownerAvatarUrl?.trim() || '';
  }

  hasFeaturedPropertyOwnerAvatar(property: Property): boolean {
    return !!this.featuredPropertyOwnerAvatar(property);
  }

  featuredPropertyStatusRibbon(property: Property): { label: string; tone: 'sold' | 'reserved' | 'rented' } | null {
    switch (property.status) {
      case 'SOLD':
        return { label: 'Sold', tone: 'sold' };
      case 'RESERVED':
        return { label: 'Reserved', tone: 'reserved' };
      case 'RENTED':
        return { label: 'Rented', tone: 'rented' };
      default:
        return null;
    }
  }

  featuredPropertyIntentLabel(property: Property): string {
    return PROPERTY_TRANSACTION_TYPE_LABELS[property.transactionType];
  }

  featuredSingleGalleryImageLabel(property: Property): string {
    const imageCount = this.featuredPropertyImageCount(property);

    if (imageCount <= 0) {
      return '0/0';
    }

    return `${Math.min(this.featuredSingleGallerySelectedIndex() + 1, imageCount)}/${imageCount}`;
  }

  isFeaturedPropertySale(property: Property): boolean {
    return property.transactionType === 'SALE' && property.area > 0;
  }

  goToFeaturedCarouselSlide(index: number): void {
    const embla = this.featuredCarouselEmbla;

    if (!embla) {
      return;
    }

    this.pauseFeaturedCarouselAutoplayForInteraction();
    embla.scrollTo(index);
    this.resumeFeaturedCarouselAutoplayAfterInteraction();
  }

  pauseFeaturedCarouselAutoplay(): void {
    this.isFeaturedCarouselHoverPaused = true;
    this.clearFeaturedCarouselAutoplayTimer();
  }

  resumeFeaturedCarouselAutoplay(): void {
    this.isFeaturedCarouselHoverPaused = false;
    this.queueFeaturedCarouselAutoplay();
  }

  showPreviousFeaturedSingleImage(event: Event): void {
    event.preventDefault();
    event.stopPropagation();
    this.featuredSingleGalleryEmbla?.scrollPrev();
  }

  showNextFeaturedSingleImage(event: Event): void {
    event.preventDefault();
    event.stopPropagation();
    this.featuredSingleGalleryEmbla?.scrollNext();
  }

  @HostListener('window:resize')
  onWindowResize(): void {
    this.isFeaturedSingleListLayout.set(this.supportsFeaturedSingleListLayout());
    this.scheduleFeaturedCarouselInit();
    this.scheduleFeaturedSingleGalleryInit();
  }

  private scheduleFeaturedCarouselInit(): void {
    if (this.featuredCarouselInitTimer) {
      clearTimeout(this.featuredCarouselInitTimer);
    }

    this.featuredCarouselInitTimer = setTimeout(() => this.initFeaturedCarousel());
  }

  private scheduleFeaturedSingleGalleryInit(): void {
    if (this.featuredSingleGalleryInitTimer) {
      clearTimeout(this.featuredSingleGalleryInitTimer);
    }

    this.featuredSingleGalleryInitTimer = setTimeout(() => this.initFeaturedSingleGallery());
  }

  private initFeaturedCarousel(): void {
    this.destroyFeaturedCarousel();

    const viewport = this.featuredCarouselViewportRef?.nativeElement;
    const slidesPerView = this.getFeaturedCarouselSlidesPerView();

    if (!viewport || !this.featuredProperties().length) {
      this.featuredCarouselSelectedIndex.set(0);
      this.featuredCarouselSnapIndexes.set([]);
      return;
    }

    const embla = EmblaCarousel(viewport, {
      ...this.featuredCarouselEmblaOptions,
      loop: false,
      slidesToScroll: slidesPerView
    });

    const syncFeaturedCarouselState = (): void => {
      this.featuredCarouselSelectedIndex.set(embla.selectedScrollSnap());
      this.featuredCarouselSnapIndexes.set(embla.scrollSnapList().map((_, index) => index));
    };

    embla.on('select', syncFeaturedCarouselState);
    embla.on('reInit', syncFeaturedCarouselState);
    embla.on('pointerDown', () => this.pauseFeaturedCarouselAutoplayForInteraction());
    embla.on('settle', () => this.resumeFeaturedCarouselAutoplayAfterInteraction());

    syncFeaturedCarouselState();
    this.featuredCarouselEmbla = embla;
    this.queueFeaturedCarouselAutoplay();
  }

  private initFeaturedSingleGallery(): void {
    this.destroyFeaturedSingleGallery();

    const viewport = this.featuredSingleGalleryViewportRef?.nativeElement;
    const property = this.featuredProperties().length === 1 ? this.featuredProperties()[0] : undefined;

    if (!viewport || !property || !this.hasFeaturedPropertyImage(property)) {
      this.featuredSingleGallerySelectedIndex.set(0);
      return;
    }

    const imageUrls = this.featuredPropertyImageUrls(property);
    const embla = EmblaCarousel(viewport, {
      ...this.featuredSingleGalleryEmblaOptions,
      loop: imageUrls.length > 1
    });

    const syncFeaturedSingleGalleryState = (): void => {
      this.featuredSingleGallerySelectedIndex.set(embla.selectedScrollSnap());
    };

    embla.on('select', syncFeaturedSingleGalleryState);
    embla.on('reInit', syncFeaturedSingleGalleryState);
    syncFeaturedSingleGalleryState();
    this.featuredSingleGalleryEmbla = embla;
  }

  private destroyFeaturedCarousel(): void {
    this.clearFeaturedCarouselAutoplayTimer();
    this.featuredCarouselEmbla?.destroy();
    this.featuredCarouselEmbla = undefined;
  }

  private destroyFeaturedSingleGallery(): void {
    this.featuredSingleGalleryEmbla?.destroy();
    this.featuredSingleGalleryEmbla = undefined;
  }

  private clearFeaturedCarouselAutoplayTimer(): void {
    if (this.featuredCarouselAutoplayTimer) {
      clearTimeout(this.featuredCarouselAutoplayTimer);
      this.featuredCarouselAutoplayTimer = undefined;
    }
  }

  private queueFeaturedCarouselAutoplay(delay = this.featuredCarouselAutoplayDelayMs): void {
    this.clearFeaturedCarouselAutoplayTimer();

    if (
      !this.featuredCarouselEmbla
      || this.featuredCarouselSnapIndexes().length <= 1
      || this.isFeaturedCarouselHoverPaused
      || this.isFeaturedCarouselInteractionPaused
    ) {
      return;
    }

    this.featuredCarouselAutoplayTimer = setTimeout(() => {
      const embla = this.featuredCarouselEmbla;

      if (!embla) {
        return;
      }

      if (embla.canScrollNext()) {
        embla.scrollNext();
      } else {
        embla.scrollTo(0);
      }

      this.queueFeaturedCarouselAutoplay();
    }, delay);
  }

  private pauseFeaturedCarouselAutoplayForInteraction(): void {
    this.isFeaturedCarouselInteractionPaused = true;
    this.clearFeaturedCarouselAutoplayTimer();
  }

  private resumeFeaturedCarouselAutoplayAfterInteraction(delay = this.featuredCarouselResumeDelayMs): void {
    if (!this.isFeaturedCarouselInteractionPaused) {
      return;
    }

    this.isFeaturedCarouselInteractionPaused = false;
    this.queueFeaturedCarouselAutoplay(delay);
  }

  private supportsFeaturedSingleListLayout(): boolean {
    try {
      return window.innerWidth >= FEATURED_SINGLE_LIST_MIN_WIDTH;
    } catch {
      return true;
    }
  }

  private getFeaturedCarouselSlidesPerView(): number {
    try {
      if (window.innerWidth <= FEATURED_CAROUSEL_MOBILE_MAX_WIDTH) {
        return 1;
      }

      if (window.innerWidth <= FEATURED_CAROUSEL_TABLET_MAX_WIDTH) {
        return 2;
      }

      return 3;
    } catch {
      return 3;
    }
  }
}
