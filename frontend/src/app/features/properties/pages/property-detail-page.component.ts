import { CommonModule, DOCUMENT } from '@angular/common';
import { Component, DestroyRef, ElementRef, HostListener, ViewChild, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import EmblaCarousel, { type EmblaCarouselType, type EmblaOptionsType } from 'embla-carousel';

import { LucideIconComponent } from '../../../shared/components/lucide-icon.component';
import { Property } from '../models/property.model';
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

@Component({
  selector: 'app-property-detail-page',
  standalone: true,
  imports: [CommonModule, RouterLink, LucideIconComponent],
  templateUrl: './property-detail-page.component.html',
  styleUrl: './property-detail-page.component.scss'
})
export class PropertyDetailPageComponent {
  private readonly document = inject(DOCUMENT);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly propertyApiService = inject(PropertyApiService);

  private mainEmbla?: EmblaCarouselType;
  private lightboxEmbla?: EmblaCarouselType;
  private mainViewport?: HTMLDivElement;
  private lightboxViewport?: HTMLDivElement;
  private initTimer?: ReturnType<typeof setTimeout>;
  private lightboxInitTimer?: ReturnType<typeof setTimeout>;
  private readonly mainOptions: EmblaOptionsType = {
    align: 'start',
    loop: true
  };

  readonly transactionTypeLabels = PROPERTY_TRANSACTION_TYPE_LABELS;
  readonly propertyTypeLabels = PROPERTY_TYPE_LABELS;
  readonly marketTypeLabels = PROPERTY_MARKET_TYPE_LABELS;

  property?: Property;
  descriptionBlocks: DescriptionBlock[] = [];
  isLoading = true;
  errorMessage = '';
  currentImageIndex = 0;
  isLightboxOpen = false;
  lightboxImageIndex = 0;
  isActionsMenuOpen = false;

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

  constructor() {
    this.destroyRef.onDestroy(() => {
      if (this.initTimer) {
        clearTimeout(this.initTimer);
      }
      if (this.lightboxInitTimer) {
        clearTimeout(this.lightboxInitTimer);
      }
      this.toggleDocumentScroll(false);
      this.destroyCarousels();
    });

    const slug = this.route.snapshot.paramMap.get('slug');
    const id = parsePropertyIdFromSlug(slug);

    if (!Number.isFinite(id)) {
      this.errorMessage = 'Could not load property details.';
      this.isLoading = false;
      return;
    }

    this.loadProperty(id, slug);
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
      currency: 'PLN'
    };
  }

  formattedPricePerSquareMeter(property: Property): string {
    if (property.transactionType !== 'SALE' || property.area <= 0) {
      return '';
    }

    return `${new Intl.NumberFormat('pl-PL', {
      maximumFractionDigits: 0
    }).format(property.price / property.area)} PLN / sq m`;
  }

  locationLabelFor(property: Property): string {
    return formatLocation(property);
  }

  detailValue(value: string | null | undefined): string {
    return value && value.trim() ? value : '-';
  }

  inquiryMessageTemplateFor(property: Property): string {
    return `I am interested in the property "${property.title}" (ID: #${property.id}).`;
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

  private loadProperty(id: number, currentSlug: string | null): void {
    this.isLoading = true;
    this.errorMessage = '';

    this.propertyApiService.getProperty(id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (property) => {
          this.property = property;
          this.descriptionBlocks = this.parseDescription(property.description);
          this.currentImageIndex = 0;
          this.isLoading = false;
          this.scheduleCarouselInit();

          const canonicalSlug = buildPropertyPath(property)[1];
          if (currentSlug !== canonicalSlug) {
            void this.router.navigate(buildPropertyPath(property), { replaceUrl: true });
          }
        },
        error: () => {
          this.errorMessage = 'Could not load property details.';
          this.isLoading = false;
        }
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
}
