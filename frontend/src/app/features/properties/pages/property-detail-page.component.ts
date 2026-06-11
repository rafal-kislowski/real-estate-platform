import { CommonModule, DOCUMENT, Location } from '@angular/common';
import { Component, DestroyRef, ElementRef, HostListener, ViewChild, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import EmblaCarousel, { type EmblaCarouselType, type EmblaOptionsType } from 'embla-carousel';
import { forkJoin } from 'rxjs';

import { AuthService } from '../../../core/auth/auth.service';
import { LucideIconComponent } from '../../../shared/components/lucide-icon.component';
import { PROPERTY_FLOOR_CATEGORY_LABELS, PROPERTY_PLOT_PURPOSE_LABELS, Property, type PropertyFormPayload } from '../models/property.model';
import { PropertyStatus } from '../models/property-status';
import { PROPERTY_MARKET_TYPE_LABELS, PROPERTY_TYPE_LABELS } from '../models/property-taxonomy';
import { PROPERTY_TRANSACTION_TYPE_LABELS } from '../models/property-transaction-type';
import {
  buildPropertyEditPath,
  buildPropertyPath,
  formatArea,
  formatLocation,
  getPropertyImageUrls,
  parsePropertyIdFromSlug
} from '../models/property-visuals';
import { PropertyApiService } from '../services/property-api.service';

type DescriptionBlock =
  | { type: 'paragraph'; lines: string[] }
  | { type: 'list'; ordered: boolean; items: string[] };

type PropertyStatusRibbon = {
  label: string;
  tone: 'reserved' | 'sold' | 'rented';
};

const DETAIL_SIDEBAR_SECTION_SIZE = 4;
const DETAIL_SIDEBAR_FETCH_SIZE = 8;
const DETAIL_MAP_DELTA = 0.01;

@Component({
  selector: 'app-property-detail-page',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink, LucideIconComponent],
  templateUrl: './property-detail-page.component.html',
  styleUrl: './property-detail-page.component.scss'
})
export class PropertyDetailPageComponent {
  private readonly document = inject(DOCUMENT);
  private readonly location = inject(Location);
  private readonly formBuilder = inject(FormBuilder);
  private readonly sanitizer = inject(DomSanitizer);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly propertyApiService = inject(PropertyApiService);
  readonly authService = inject(AuthService);

  private mainEmbla?: EmblaCarouselType;
  private lightboxEmbla?: EmblaCarouselType;
  private mainViewport?: HTMLDivElement;
  private lightboxViewport?: HTMLDivElement;
  private detailHeroCardElement?: HTMLElement;
  private detailAgentCardElement?: HTMLElement;
  private initTimer?: ReturnType<typeof setTimeout>;
  private lightboxInitTimer?: ReturnType<typeof setTimeout>;
  private topPanelHeightSyncTimer?: ReturnType<typeof setTimeout>;
  private shareActionResetTimer?: ReturnType<typeof setTimeout>;
  private topPanelResizeObserver?: ResizeObserver;
  private readonly mainOptions: EmblaOptionsType = {
    align: 'start',
    loop: true
  };

  readonly transactionTypeLabels = PROPERTY_TRANSACTION_TYPE_LABELS;
  readonly propertyTypeLabels = PROPERTY_TYPE_LABELS;
  readonly marketTypeLabels = PROPERTY_MARKET_TYPE_LABELS;
  readonly floorCategoryLabels = PROPERTY_FLOOR_CATEGORY_LABELS;
  readonly plotPurposeLabels = PROPERTY_PLOT_PURPOSE_LABELS;
  readonly buildPropertyPath = buildPropertyPath;
  readonly contactDockClipPathId = 'detailContactDockSquircleClip';

  property?: Property;
  descriptionBlocks: DescriptionBlock[] = [];
  isLoading = true;
  errorMessage = '';
  currentImageIndex = 0;
  isLightboxOpen = false;
  lightboxImageIndex = 0;
  isActionsMenuOpen = false;
  isFeatureActionPending = false;
  featuredSidebarProperties: Property[] = [];
  newestSidebarProperties: Property[] = [];
  locationMapEmbedUrl: SafeResourceUrl | null = null;
  locationMapExternalUrl: string | null = null;
  shareActionLabel = 'Share offer';
  readonly inquiryForm = this.formBuilder.group({
    fullName: this.formBuilder.nonNullable.control(''),
    phoneNumber: this.formBuilder.nonNullable.control(''),
    email: this.formBuilder.nonNullable.control(''),
    message: this.formBuilder.nonNullable.control('')
  });

  @ViewChild('mainEmblaViewport')
  set mainEmblaViewportRef(ref: ElementRef<HTMLDivElement> | undefined) {
    this.mainViewport = ref?.nativeElement;
    this.scheduleCarouselInit();
  }

  @ViewChild('lightboxEmblaViewport')
  set lightboxEmblaViewportRef(ref: ElementRef<HTMLDivElement> | undefined) {
    this.lightboxViewport = ref?.nativeElement;
    this.scheduleLightboxCarouselInit();
  }

  @ViewChild('detailHeroCard')
  set detailHeroCardRef(ref: ElementRef<HTMLElement> | undefined) {
    this.detailHeroCardElement = ref?.nativeElement;
    this.observeTopPanelHeight();
    this.scheduleTopPanelHeightSync();
  }

  @ViewChild('detailAgentCard')
  set detailAgentCardRef(ref: ElementRef<HTMLElement> | undefined) {
    this.detailAgentCardElement = ref?.nativeElement;
    this.observeTopPanelHeight();
    this.scheduleTopPanelHeightSync();
  }

  constructor() {
    this.destroyRef.onDestroy(() => {
      if (this.initTimer) {
        clearTimeout(this.initTimer);
      }
      if (this.lightboxInitTimer) {
        clearTimeout(this.lightboxInitTimer);
      }
      if (this.topPanelHeightSyncTimer) {
        clearTimeout(this.topPanelHeightSyncTimer);
      }
      if (this.shareActionResetTimer) {
        clearTimeout(this.shareActionResetTimer);
      }
      this.topPanelResizeObserver?.disconnect();
      this.resetTopPanelHeight();
      this.toggleDocumentScroll(false);
      this.destroyCarousels();
    });

    this.route.paramMap
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((paramMap) => {
        const slug = paramMap.get('slug');
        const id = parsePropertyIdFromSlug(slug);

        this.closeActionsMenu();
        this.closeLightbox();
        this.currentImageIndex = 0;
        this.lightboxImageIndex = 0;

        if (!Number.isFinite(id)) {
          this.property = undefined;
          this.descriptionBlocks = [];
          this.featuredSidebarProperties = [];
          this.newestSidebarProperties = [];
          this.locationMapEmbedUrl = null;
          this.locationMapExternalUrl = null;
          this.errorMessage = 'Could not load property details.';
          this.isLoading = false;
          return;
        }

        this.loadProperty(id, slug);
      });
  }

  galleryImageUrlsFor(property: Property): string[] {
    const normalizedImageUrls = (property.imageUrls ?? [])
      .map((imageUrl) => imageUrl.trim())
      .filter(Boolean);

    if (normalizedImageUrls.length > 0) {
      return normalizedImageUrls;
    }

    const legacyImageUrl = property.imageUrl?.trim();
    return legacyImageUrl ? [legacyImageUrl] : [];
  }

  hasMultipleImages(property: Property): boolean {
    return this.galleryImageUrlsFor(property).length > 1;
  }

  hasGalleryImages(property: Property): boolean {
    return this.galleryImageUrlsFor(property).length > 0;
  }

  lightboxImageUrl(property: Property): string {
    return this.galleryImageUrlsFor(property)[this.lightboxImageIndex] ?? '';
  }

  selectImage(index: number): void {
    this.mainEmbla?.scrollTo(index);
  }

  showPreviousImage(): void {
    this.mainEmbla?.scrollPrev();
  }

  showNextImage(): void {
    this.mainEmbla?.scrollNext();
  }

  openLightbox(index = this.currentImageIndex): void {
    if (!this.property || !this.hasGalleryImages(this.property)) {
      return;
    }

    this.lightboxImageIndex = index;
    this.isLightboxOpen = true;
    this.toggleDocumentScroll(true);
    this.scheduleLightboxCarouselInit();
  }

  closeLightbox(): void {
    this.isLightboxOpen = false;
    this.toggleDocumentScroll(false);
    this.lightboxEmbla?.destroy();
    this.lightboxEmbla = undefined;
  }

  showPreviousLightbox(): void {
    this.lightboxEmbla?.scrollPrev();
  }

  showNextLightbox(): void {
    this.lightboxEmbla?.scrollNext();
  }

  selectLightboxImage(index: number): void {
    this.lightboxEmbla?.scrollTo(index);
  }

  areaLabelFor(property: Property): string {
    return formatArea(property.area);
  }

  formattedPriceParts(price: number): { amount: string; currency: string } {
    return {
      amount: new Intl.NumberFormat('pl-PL', {
        maximumFractionDigits: 0
      }).format(price),
      currency: 'zł'
    };
  }

  formattedPricePerSquareMeter(property: Property): string {
    if (property.transactionType !== 'SALE' || property.area <= 0) {
      return '';
    }

    return `${new Intl.NumberFormat('pl-PL', {
      maximumFractionDigits: 0
    }).format(property.price / property.area)} zł/m²`;
  }

  locationLabelFor(property: Property): string {
    return formatLocation(property);
  }

  updatedAtLabelFor(property: Property): string {
    const date = new Date(property.updatedAt);

    if (Number.isNaN(date.getTime())) {
      return '-';
    }

    return new Intl.DateTimeFormat('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    }).format(date);
  }

  detailValue(value: string | null | undefined): string {
    return value && value.trim() ? value : '-';
  }

  hasCoordinates(property: Property): boolean {
    return property.latitude !== null && property.longitude !== null;
  }

  buildYearLabelFor(property: Property): string {
    return property.buildYear !== null ? String(property.buildYear) : '-';
  }

  goBack(): void {
    if (window.history.length > 1) {
      this.location.back();
      return;
    }

    void this.router.navigate(['/properties']);
  }

  async shareProperty(): Promise<void> {
    if (!this.property) {
      return;
    }

    const shareUrl = this.currentPropertyUrl();
    const shareData = {
      title: this.property.title,
      text: `${this.property.title} • ${this.locationLabelFor(this.property)}`,
      url: shareUrl
    };

    if (navigator.share) {
      try {
        await navigator.share(shareData);
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') {
          return;
        }
      }

      return;
    }

    if (navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(shareUrl);
        this.setShareActionLabel('Link copied');
        return;
      } catch {
        // Fall back to a browser prompt when clipboard access is unavailable.
      }
    }

    window.prompt('Copy this property link:', shareUrl);
    this.setShareActionLabel('Link ready');
  }

  printProperty(): void {
    this.closeActionsMenu();
    window.print();
  }

  overviewItemCount(property: Property): number {
    let count = 2;

    if (property.plotPurpose?.trim()) {
      count += 1;
    }

    if (property.plotWidth !== null && property.plotLength !== null) {
      count += 1;
    }

    if (property.rooms !== null) {
      count += 1;
    }

    if (property.bathrooms !== null) {
      count += 1;
    }

    if (this.hasFloorDetails(property)) {
      count += 1;
    }

    if (property.buildYear !== null) {
      count += 1;
    }

    return count;
  }

  overviewGridTemplate(property: Property): string | null {
    const count = this.overviewItemCount(property);
    return count >= 4 ? `repeat(${count}, minmax(0, 1fr))` : null;
  }

  hasPlotPurpose(property: Property): boolean {
    return !!property.plotPurpose?.trim();
  }

  hasPlotDimensions(property: Property): boolean {
    return property.plotWidth !== null && property.plotLength !== null;
  }

  plotPurposeLabelFor(property: Property): string {
    const plotPurpose = property.plotPurpose?.trim();
    if (!plotPurpose) {
      return '-';
    }

    return this.plotPurposeLabels[plotPurpose as keyof typeof PROPERTY_PLOT_PURPOSE_LABELS] ?? plotPurpose;
  }

  plotDimensionsLabelFor(property: Property): string {
    if (!this.hasPlotDimensions(property)) {
      return '-';
    }

    return `${property.plotWidth?.toFixed(2)} x ${property.plotLength?.toFixed(2)} m`;
  }

  hasFloorDetails(property: Property): boolean {
    return property.floorCategory !== null && property.totalFloors !== null;
  }

  floorLabelFor(property: Property): string {
    if (!this.hasFloorDetails(property) || property.floorCategory === null || property.totalFloors === null) {
      return '-';
    }

    if (property.floorCategory === 'STANDARD' && property.floorNumber !== null) {
      return `${property.floorNumber} / ${property.totalFloors}`;
    }

    return `${this.floorCategoryLabels[property.floorCategory]} / ${property.totalFloors}`;
  }

  inquiryMessageTemplateFor(property: Property): string {
    return `I am interested in the property "${property.title}" (ID: #${property.id}).`;
  }

  statusRibbonFor(property: Property): PropertyStatusRibbon | null {
    const ribbons: Partial<Record<PropertyStatus, PropertyStatusRibbon>> = {
      RESERVED: { label: 'Reserved', tone: 'reserved' },
      SOLD: { label: 'Sold', tone: 'sold' },
      RENTED: { label: 'Rented', tone: 'rented' }
    };

    return ribbons[property.status] ?? null;
  }

  ownerDisplayName(property: Property): string {
    return property.ownerName?.trim() || 'Platform team';
  }

  ownerPosition(property: Property): string {
    return property.ownerPosition?.trim() || 'Listing Agent';
  }

  ownerPhoneNumber(property: Property): string {
    return property.ownerPhoneNumber?.trim() || '-';
  }

  ownerEmail(property: Property): string {
    return property.ownerEmail?.trim() || '-';
  }

  ownerWhatsAppNumber(property: Property): string {
    return property.ownerWhatsAppNumber?.trim() || '-';
  }

  ownerAvatarUrl(property: Property): string {
    return property.ownerAvatarUrl?.trim() || '';
  }

  hasOwnerAvatar(property: Property): boolean {
    return !!this.ownerAvatarUrl(property);
  }

  ownerPhoneHref(property: Property): string | null {
    const phoneNumber = property.ownerPhoneNumber?.trim();
    return phoneNumber ? `tel:${phoneNumber.replace(/\s+/g, '')}` : null;
  }

  ownerEmailHref(property: Property): string | null {
    const email = property.ownerEmail?.trim();
    return email ? `mailto:${email}` : null;
  }

  ownerWhatsAppHref(property: Property): string | null {
    const whatsAppNumber = property.ownerWhatsAppNumber?.trim();
    if (!whatsAppNumber) {
      return null;
    }

    const normalizedPhoneNumber = whatsAppNumber.replace(/[^\d+]/g, '').replace(/^\+/, '');
    return normalizedPhoneNumber ? `https://wa.me/${normalizedPhoneNumber}` : null;
  }

  ownerLinkedInHref(property: Property): string | null {
    const linkedInUrl = property.ownerLinkedInUrl?.trim();
    if (!linkedInUrl) {
      return null;
    }

    return /^https?:\/\//i.test(linkedInUrl) ? linkedInUrl : `https://${linkedInUrl}`;
  }

  hasContactDockItems(property: Property): boolean {
    return !!(
      this.ownerPhoneHref(property) ||
      this.ownerWhatsAppHref(property) ||
      this.ownerEmailHref(property) ||
      this.ownerLinkedInHref(property)
    );
  }

  ownerInitials(property: Property): string {
    return this.ownerDisplayName(property)
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part.charAt(0).toUpperCase())
      .join('');
  }

  canManage(property: Property): boolean {
    return this.authService.canManageProperty(property);
  }

  isFeatured(property: Property): boolean {
    return property.featured;
  }

  featuredBadgeLabel(property: Property): string {
    return property.featured ? 'Featured' : '';
  }

  propertyEditPath(property: Property): string[] {
    return buildPropertyEditPath(property);
  }

  toggleActionsMenu(): void {
    this.isActionsMenuOpen = !this.isActionsMenuOpen;
  }

  closeActionsMenu(): void {
    this.isActionsMenuOpen = false;
  }

  deleteProperty(): void {
    if (!this.property) {
      return;
    }

    this.closeActionsMenu();

    const shouldDelete = window.confirm('Delete this property?');
    if (!shouldDelete) {
      return;
    }

    this.propertyApiService.deleteProperty(this.property.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          void this.router.navigate(['/properties']);
        },
        error: () => {
          this.errorMessage = 'Could not delete the property.';
        }
      });
  }

  toggleFeatured(): void {
    if (!this.property || this.isFeatureActionPending) {
      return;
    }

    const nextFeatured = !this.property.featured;
    this.closeActionsMenu();
    this.isFeatureActionPending = true;
    this.errorMessage = '';

    this.propertyApiService.updateProperty(this.property.id, this.toPropertyFormPayload(this.property, { featured: nextFeatured }))
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (property) => {
          this.property = property;
          this.locationMapEmbedUrl = this.buildLocationMapEmbedUrl(property);
          this.locationMapExternalUrl = this.buildLocationMapExternalUrl(property);
          this.isFeatureActionPending = false;
          this.loadSidebarListings(property.id);
        },
        error: () => {
          this.isFeatureActionPending = false;
          this.errorMessage = `Could not ${nextFeatured ? 'mark this property as featured' : 'remove the featured mark from this property'}.`;
        }
      });
  }

  sidebarPriceLabelFor(property: Property): string {
    const price = this.formattedPriceParts(property.price);
    return `${price.amount} ${price.currency}`;
  }

  sidebarLocationLabelFor(property: Property): string {
    return property.city.trim();
  }

  @HostListener('document:keydown', ['$event'])
  handleDocumentKeydown(event: KeyboardEvent): void {
    if (event.key === 'Escape' && this.isActionsMenuOpen) {
      this.closeActionsMenu();

      if (!this.isLightboxOpen) {
        return;
      }
    }

    if (!this.isLightboxOpen) {
      return;
    }

    if (event.key === 'Escape') {
      this.closeLightbox();
      return;
    }

    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      this.showPreviousLightbox();
      return;
    }

    if (event.key === 'ArrowRight') {
      event.preventDefault();
      this.showNextLightbox();
    }
  }

  @HostListener('window:resize')
  handleWindowResize(): void {
    this.scheduleTopPanelHeightSync();
  }

  private loadProperty(id: number, currentSlug: string | null): void {
    this.isLoading = true;
    this.errorMessage = '';
    this.featuredSidebarProperties = [];
    this.newestSidebarProperties = [];

    this.propertyApiService.getProperty(id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (property) => {
          this.property = property;
          this.descriptionBlocks = this.parseDescription(property.description);
          this.locationMapEmbedUrl = this.buildLocationMapEmbedUrl(property);
          this.locationMapExternalUrl = this.buildLocationMapExternalUrl(property);
          this.prefillInquiryForm(property);
          this.loadSidebarListings(property.id);
          this.currentImageIndex = 0;
          this.isLoading = false;
          this.scheduleCarouselInit();
          this.scheduleTopPanelHeightSync();

          const canonicalSlug = buildPropertyPath(property)[1];
          if (currentSlug !== canonicalSlug) {
            void this.router.navigate(buildPropertyPath(property), { replaceUrl: true });
          }
        },
        error: () => {
          this.locationMapEmbedUrl = null;
          this.locationMapExternalUrl = null;
          this.errorMessage = 'Could not load property details.';
          this.isLoading = false;
        }
      });
  }

  private loadSidebarListings(currentPropertyId: number): void {
    forkJoin({
      featured: this.propertyApiService.getFeaturedProperties(DETAIL_SIDEBAR_FETCH_SIZE),
      newest: this.propertyApiService.getNewestProperties(DETAIL_SIDEBAR_FETCH_SIZE)
    })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ featured, newest }) => {
          const featuredSidebarCandidates = featured
            .filter((property) => property.id !== currentPropertyId)
            .slice(0, DETAIL_SIDEBAR_SECTION_SIZE);
          const featuredSidebarProperties = featuredSidebarCandidates.length >= DETAIL_SIDEBAR_SECTION_SIZE
            ? featuredSidebarCandidates
            : [];
          const featuredIds = new Set(featuredSidebarProperties.map((property) => property.id));

          this.featuredSidebarProperties = featuredSidebarProperties;
          this.newestSidebarProperties = newest
            .filter((property) => property.id !== currentPropertyId && !featuredIds.has(property.id))
            .slice(0, DETAIL_SIDEBAR_SECTION_SIZE);
        },
        error: () => {
          this.featuredSidebarProperties = [];
          this.newestSidebarProperties = [];
        }
      });
  }

  private prefillInquiryForm(property: Property): void {
    const currentUser = this.authService.currentUser();

    this.inquiryForm.patchValue({
      message: this.inquiryMessageTemplateFor(property)
    });

    if (!currentUser || currentUser.id === property.ownerId) {
      return;
    }

    this.inquiryForm.patchValue({
      fullName: currentUser.displayName,
      phoneNumber: currentUser.phoneNumber?.trim() || '',
      email: currentUser.email
    });
  }

  private scheduleCarouselInit(): void {
    if (!this.property || !this.mainViewport) {
      return;
    }

    if (this.initTimer) {
      clearTimeout(this.initTimer);
    }

    this.initTimer = setTimeout(() => this.initCarousels());
  }

  private observeTopPanelHeight(): void {
    if (typeof ResizeObserver === 'undefined' || !this.detailHeroCardElement) {
      return;
    }

    this.topPanelResizeObserver?.disconnect();
    this.topPanelResizeObserver = new ResizeObserver(() => this.syncTopPanelHeight());
    this.topPanelResizeObserver.observe(this.detailHeroCardElement);

    if (this.detailAgentCardElement) {
      this.topPanelResizeObserver.observe(this.detailAgentCardElement);
    }
  }

  private scheduleTopPanelHeightSync(): void {
    if (this.topPanelHeightSyncTimer) {
      clearTimeout(this.topPanelHeightSyncTimer);
    }

    this.topPanelHeightSyncTimer = setTimeout(() => this.syncTopPanelHeight());
  }

  private syncTopPanelHeight(): void {
    if (!this.detailAgentCardElement || !this.detailHeroCardElement) {
      return;
    }

    if (window.innerWidth <= 1100) {
      this.resetTopPanelHeight();
      return;
    }

    this.detailHeroCardElement.style.removeProperty('height');
    this.detailAgentCardElement.style.removeProperty('height');

    const heroHeight = Math.ceil(this.detailHeroCardElement.getBoundingClientRect().height);
    const agentContentHeight = Math.ceil(this.detailAgentCardElement.scrollHeight);
    const targetHeight = Math.max(heroHeight, agentContentHeight);

    if (targetHeight <= 0) {
      return;
    }

    const targetHeightValue = `${targetHeight}px`;
    this.detailHeroCardElement.style.height = targetHeightValue;
    this.detailAgentCardElement.style.height = targetHeightValue;
  }

  private resetTopPanelHeight(): void {
    this.detailHeroCardElement?.style.removeProperty('height');
    this.detailAgentCardElement?.style.removeProperty('height');
    this.detailAgentCardElement?.style.removeProperty('min-height');
  }

  private initCarousels(): void {
    if (!this.property || !this.mainViewport) {
      return;
    }

    this.destroyCarousels();

    this.mainEmbla = EmblaCarousel(this.mainViewport, {
      ...this.mainOptions,
      loop: this.hasMultipleImages(this.property)
    });

    this.mainEmbla.on('select', this.onMainSelect);
    this.mainEmbla.on('reInit', this.onMainSelect);

    this.mainEmbla.scrollTo(this.currentImageIndex, true);
  }

  private scheduleLightboxCarouselInit(): void {
    if (!this.isLightboxOpen || !this.property || !this.lightboxViewport) {
      return;
    }

    if (this.lightboxInitTimer) {
      clearTimeout(this.lightboxInitTimer);
    }

    this.lightboxInitTimer = setTimeout(() => this.initLightboxCarousel());
  }

  private initLightboxCarousel(): void {
    if (!this.isLightboxOpen || !this.property || !this.lightboxViewport) {
      return;
    }

    this.lightboxEmbla?.destroy();
    this.lightboxEmbla = EmblaCarousel(this.lightboxViewport, {
      ...this.mainOptions,
      loop: this.hasMultipleImages(this.property)
    });

    this.lightboxEmbla.on('select', this.onLightboxSelect);
    this.lightboxEmbla.on('reInit', this.onLightboxSelect);
    this.lightboxEmbla.scrollTo(this.lightboxImageIndex, true);
  }

  private readonly onMainSelect = (): void => {
    if (!this.mainEmbla) {
      return;
    }

    this.currentImageIndex = this.mainEmbla.selectedScrollSnap();
  };

  private readonly onLightboxSelect = (): void => {
    if (!this.lightboxEmbla) {
      return;
    }

    this.lightboxImageIndex = this.lightboxEmbla.selectedScrollSnap();
    this.currentImageIndex = this.lightboxImageIndex;
    this.mainEmbla?.scrollTo(this.currentImageIndex);
  };

  private toggleDocumentScroll(shouldLock: boolean): void {
    this.document.body.style.overflow = shouldLock ? 'hidden' : '';
  }

  private destroyCarousels(): void {
    this.mainEmbla?.destroy();
    this.lightboxEmbla?.destroy();
    this.mainEmbla = undefined;
    this.lightboxEmbla = undefined;
  }

  private parseDescription(description: string): DescriptionBlock[] {
    const lines = description
      .replace(/\r\n/g, '\n')
      .split('\n');

    const blocks: DescriptionBlock[] = [];
    let paragraphLines: string[] = [];
    let listItems: string[] = [];
    let listOrdered = false;

    const flushParagraph = (): void => {
      if (!paragraphLines.length) {
        return;
      }

      blocks.push({
        type: 'paragraph',
        lines: [...paragraphLines]
      });
      paragraphLines = [];
    };

    const flushList = (): void => {
      if (!listItems.length) {
        return;
      }

      blocks.push({
        type: 'list',
        ordered: listOrdered,
        items: [...listItems]
      });
      listItems = [];
    };

    for (const rawLine of lines) {
      const line = rawLine.trim();

      if (!line) {
        flushParagraph();
        flushList();
        continue;
      }

      const unorderedMatch = /^[-*\u2022]\s+(.+)$/.exec(line);
      const orderedMatch = /^\d+\.\s+(.+)$/.exec(line);

      if (unorderedMatch || orderedMatch) {
        const ordered = !!orderedMatch;
        const content = unorderedMatch?.[1] ?? orderedMatch?.[1] ?? '';

        flushParagraph();

        if (listItems.length && listOrdered !== ordered) {
          flushList();
        }

        listOrdered = ordered;
        listItems.push(content);
        continue;
      }

      flushList();
      paragraphLines.push(line);
    }

    flushParagraph();
    flushList();

    return blocks;
  }

  private toPropertyFormPayload(property: Property, patch: Partial<Property> = {}): PropertyFormPayload {
    const nextProperty: Property = { ...property, ...patch };

    return {
      title: nextProperty.title,
      city: nextProperty.city,
      country: nextProperty.country,
      region: nextProperty.region ?? '',
      street: nextProperty.street ?? '',
      latitude: nextProperty.latitude,
      longitude: nextProperty.longitude,
      price: nextProperty.price,
      area: nextProperty.area,
      rooms: nextProperty.rooms,
      bathrooms: nextProperty.bathrooms,
      plotPurpose: nextProperty.plotPurpose,
      plotWidth: nextProperty.plotWidth,
      plotLength: nextProperty.plotLength,
      buildYear: nextProperty.buildYear,
      floorCategory: nextProperty.floorCategory,
      floorNumber: nextProperty.floorNumber,
      totalFloors: nextProperty.totalFloors,
      description: nextProperty.description,
      imageUrl: nextProperty.imageUrl?.trim() || '',
      imageUrls: (nextProperty.imageUrls ?? []).map((imageUrl) => imageUrl.trim()).filter(Boolean),
      propertyType: nextProperty.propertyType,
      marketType: nextProperty.marketType,
      transactionType: nextProperty.transactionType,
      featured: nextProperty.featured,
      status: nextProperty.status
    };
  }

  private buildLocationMapEmbedUrl(property: Property): SafeResourceUrl | null {
    if (!this.hasCoordinates(property)) {
      return null;
    }

    const latitude = property.latitude ?? 0;
    const longitude = property.longitude ?? 0;
    const bbox = [
      longitude - DETAIL_MAP_DELTA,
      latitude - DETAIL_MAP_DELTA,
      longitude + DETAIL_MAP_DELTA,
      latitude + DETAIL_MAP_DELTA
    ]
      .map((value) => value.toFixed(6))
      .join('%2C');
    const marker = `${latitude.toFixed(6)}%2C${longitude.toFixed(6)}`;

    return this.sanitizer.bypassSecurityTrustResourceUrl(
      `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${marker}`
    );
  }

  private buildLocationMapExternalUrl(property: Property): string | null {
    if (!this.hasCoordinates(property)) {
      return null;
    }

    const latitude = property.latitude ?? 0;
    const longitude = property.longitude ?? 0;
    return `https://www.google.com/maps/search/?api=1&query=${latitude.toFixed(6)},${longitude.toFixed(6)}`;
  }

  private currentPropertyUrl(): string {
    return window.location.href;
  }

  private setShareActionLabel(label: string): void {
    this.shareActionLabel = label;

    if (this.shareActionResetTimer) {
      clearTimeout(this.shareActionResetTimer);
    }

    this.shareActionResetTimer = setTimeout(() => {
      this.shareActionLabel = 'Share offer';
    }, 2200);
  }
}
