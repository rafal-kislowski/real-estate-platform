import { CommonModule, DOCUMENT } from '@angular/common';
import { Component, DestroyRef, ElementRef, HostListener, QueryList, ViewChild, ViewChildren, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, ParamMap, Router, RouterLink } from '@angular/router';
import EmblaCarousel, { type EmblaCarouselType, type EmblaOptionsType } from 'embla-carousel';
import { forkJoin } from 'rxjs';

import { LucideIconComponent } from '../../../shared/components/lucide-icon.component';
import { type UiSelectValue, UiSelectComponent, type UiSelectOption } from '../../../shared/components/ui-select.component';
import {
  PROPERTY_FLOOR_CATEGORIES,
  PROPERTY_FLOOR_CATEGORY_LABELS,
  PROPERTY_PLOT_PURPOSE_LABELS,
  PROPERTY_PLOT_PURPOSES,
  Property,
  type PropertyFormPayload,
  type PropertyFloorCategory,
  type PropertyPlotPurpose
} from '../models/property.model';
import {
  DEFAULT_PROPERTY_LIST_FILTERS,
  type PagedResponse,
  type PropertyListFilters,
  type PropertyListQuery,
  type PropertySortOption
} from '../models/property-pagination.model';
import { PROPERTY_STATUSES, PROPERTY_STATUS_LABELS, PropertyStatus } from '../models/property-status';
import {
  PROPERTY_MARKET_TYPES,
  PROPERTY_MARKET_TYPE_LABELS,
  PROPERTY_TYPES,
  PROPERTY_TYPE_LABELS,
  type PropertyMarketType,
  type PropertyType
} from '../models/property-taxonomy';
import {
  PROPERTY_TRANSACTION_TYPES,
  PROPERTY_TRANSACTION_TYPE_LABELS,
  type PropertyTransactionType
} from '../models/property-transaction-type';
import { buildPropertyPath, formatArea, getPropertyImageUrl, getPropertyImageUrls } from '../models/property-visuals';
import { PropertyApiService } from '../services/property-api.service';

type PropertyStatusRibbon = {
  label: string;
  tone: 'reserved' | 'sold' | 'rented';
};

type PropertyListViewMode = 'cards' | 'list';
type PaginationItem = number | 'ellipsis';
type ActiveFilterChipId =
  | 'propertyType'
  | 'transactionType'
  | 'marketType'
  | 'featured'
  | 'statuses'
  | 'floorCategory'
  | 'plotPurpose'
  | 'location'
  | 'price'
  | 'area'
  | 'rooms'
  | 'buildYear';
type RoomFilterOption = {
  value: number;
  label: string;
};
type ActiveFilterChip = {
  id: ActiveFilterChipId;
  label: string;
};
type ManageActionsPanelPosition = {
  top: number | null;
  bottom: number | null;
  right: number;
};
type BreadcrumbItem = {
  label: string;
  link?: string[];
  queryParams?: Record<string, string | number | readonly string[] | null>;
  isCurrent?: boolean;
};
type ManageBulkActionValue = '' | `status:${PropertyStatus}` | `featured:${'true' | 'false'}` | 'delete';

const DEFAULT_PAGE_SIZE = 12;
const PAGE_SIZE_OPTIONS = [12, 24, 36] as const;
const LIST_VIEW_MIN_WIDTH = 861;
const DESKTOP_FILTERS_MIN_WIDTH = 1080;
const VIEW_MODE_STORAGE_KEY = 'property-list-view-mode';
const RESULTS_SCROLL_OFFSET = 24;
const PLATFORM_BREADCRUMB_LABEL = 'RealEstatePlatform';
const MANAGE_ACTIONS_PANEL_GAP = 8;
const MANAGE_ACTIONS_PANEL_VIEWPORT_MARGIN = 12;
const MANAGE_ACTIONS_PANEL_ESTIMATED_HEIGHT = 220;
const MOBILE_FILTERS_OPEN_BODY_CLASS = 'mobile-filters-open';
const MANAGE_BULK_ACTION_OPTIONS: ReadonlyArray<UiSelectOption<ManageBulkActionValue>> = [
  { value: '', label: 'Bulk actions' },
  { value: 'featured:true', label: 'Mark as featured' },
  { value: 'featured:false', label: 'Remove featured mark' },
  { value: 'status:ACTIVE', label: 'Mark as active' },
  { value: 'status:INACTIVE', label: 'Mark as inactive' },
  { value: 'status:RESERVED', label: 'Mark as reserved' },
  { value: 'status:SOLD', label: 'Mark as sold' },
  { value: 'status:RENTED', label: 'Mark as rented' },
  { value: 'delete', label: 'Delete selected' }
];

const PROPERTY_SORT_OPTION_LABELS: Record<PropertySortOption, string> = {
  default: 'Default',
  'id-asc': 'ID: lowest first',
  'id-desc': 'ID: highest first',
  'name-asc': 'Name: A to Z',
  'name-desc': 'Name: Z to A',
  'status-asc': 'Status: A to Z',
  'status-desc': 'Status: Z to A',
  'date-desc': 'Date added: newest',
  'date-asc': 'Date added: oldest',
  'price-asc': 'Price: lowest first',
  'price-desc': 'Price: highest first',
  'area-asc': 'Area: smallest first',
  'area-desc': 'Area: largest first'
};

const PROPERTY_LIST_QUERY_KEYS = [
  'page',
  'size',
  'sort',
  'propertyType',
  'transactionType',
  'marketType',
  'featured',
  'status',
  'statuses',
  'floorCategory',
  'plotPurpose',
  'location',
  'priceMin',
  'priceMax',
  'areaMin',
  'areaMax',
  'rooms',
  'buildYearMin',
  'buildYearMax'
] as const;

function enumSelectOptions<T extends string>(
  values: readonly T[],
  labels: Record<T, string>
): UiSelectOption<T>[] {
  return values.map((value) => ({
    value,
    label: labels[value]
  }));
}

@Component({
  selector: 'app-property-list-page',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink, LucideIconComponent, UiSelectComponent],
  templateUrl: './property-list-page.component.html',
  styleUrl: './property-list-page.component.scss'
})
export class PropertyListPageComponent {
  private readonly document = inject(DOCUMENT);
  private readonly formBuilder = inject(FormBuilder);
  private readonly propertyApiService = inject(PropertyApiService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly cardEmblaOptions: EmblaOptionsType = {
    align: 'start',
    loop: true
  };
  private currentQuery: PropertyListQuery = {
    page: 1,
    size: DEFAULT_PAGE_SIZE,
    sort: 'default',
    filters: { ...DEFAULT_PROPERTY_LIST_FILTERS }
  };
  private loadRequestId = 0;
  private cardViewportRefs?: QueryList<ElementRef<HTMLDivElement>>;
  private cardEmblaInitTimer?: ReturnType<typeof setTimeout>;
  private readonly cardEmblaByPropertyId = new Map<number, EmblaCarouselType>();
  private readonly cardImageIndexByPropertyId = new Map<number, number>();

  readonly propertyTypeLabels = PROPERTY_TYPE_LABELS;
  readonly propertyTypes = PROPERTY_TYPES;
  readonly transactionTypeLabels = PROPERTY_TRANSACTION_TYPE_LABELS;
  readonly transactionTypes = PROPERTY_TRANSACTION_TYPES;
  readonly marketTypeLabels = PROPERTY_MARKET_TYPE_LABELS;
  readonly marketTypes = PROPERTY_MARKET_TYPES;
  readonly floorCategoryLabels = PROPERTY_FLOOR_CATEGORY_LABELS;
  readonly floorCategories = PROPERTY_FLOOR_CATEGORIES;
  readonly plotPurposeLabels = PROPERTY_PLOT_PURPOSE_LABELS;
  readonly plotPurposes = PROPERTY_PLOT_PURPOSES;
  readonly statusLabels = PROPERTY_STATUS_LABELS;
  readonly statuses = PROPERTY_STATUSES;
  readonly sortOptionLabels = PROPERTY_SORT_OPTION_LABELS;
  readonly sortOptions = Object.keys(PROPERTY_SORT_OPTION_LABELS) as PropertySortOption[];
  readonly publicSortOptions: PropertySortOption[] = ['default', 'date-desc', 'date-asc', 'price-asc', 'price-desc', 'area-asc', 'area-desc'];
  readonly manageSortOptions: PropertySortOption[] = [
    'default',
    'id-asc',
    'id-desc',
    'name-asc',
    'name-desc',
    'status-asc',
    'status-desc',
    'price-asc',
    'price-desc',
    'date-desc',
    'date-asc'
  ];
  readonly propertyTypeOptions: UiSelectOption[] = [
    { value: '', label: 'Any type' },
    ...enumSelectOptions(this.propertyTypes, this.propertyTypeLabels)
  ];
  readonly transactionTypeOptions: UiSelectOption[] = [
    { value: '', label: 'Any transaction' },
    ...enumSelectOptions(this.transactionTypes, this.transactionTypeLabels)
  ];
  readonly marketTypeOptions: UiSelectOption[] = [
    { value: '', label: 'Any market' },
    ...enumSelectOptions(this.marketTypes, this.marketTypeLabels)
  ];
  readonly floorCategoryOptions: UiSelectOption[] = [
    { value: '', label: 'Any floor' },
    ...enumSelectOptions(this.floorCategories, this.floorCategoryLabels)
  ];
  readonly plotPurposeOptions: UiSelectOption[] = [
    { value: '', label: 'Any purpose' },
    ...enumSelectOptions(this.plotPurposes, this.plotPurposeLabels)
  ];
  readonly manageBulkActionOptions = MANAGE_BULK_ACTION_OPTIONS;
  readonly pageSizeOptions = PAGE_SIZE_OPTIONS;
  readonly pageSizeSelectOptions: UiSelectOption<number>[] = this.pageSizeOptions.map((option) => ({
    value: option,
    label: `${option}`
  }));
  readonly roomFilterOptions: RoomFilterOption[] = [
    { value: 1, label: '1' },
    { value: 2, label: '2' },
    { value: 3, label: '3' },
    { value: 4, label: '4' },
    { value: 5, label: '5+' }
  ];
  readonly scope = this.route.snapshot.data['scope'] as 'all' | 'mine' | undefined;

  readonly filterForm = this.formBuilder.group({
    propertyType: this.formBuilder.control<PropertyType | ''>(''),
    transactionType: this.formBuilder.control<PropertyTransactionType | ''>(''),
    marketType: this.formBuilder.control<PropertyMarketType | ''>(''),
    featured: this.formBuilder.nonNullable.control(false),
    floorCategory: this.formBuilder.control<PropertyFloorCategory | ''>(''),
    plotPurpose: this.formBuilder.control<PropertyPlotPurpose | ''>(''),
    location: this.formBuilder.nonNullable.control(''),
    priceMin: this.formBuilder.control<number | null>(null),
    priceMax: this.formBuilder.control<number | null>(null),
    areaMin: this.formBuilder.control<number | null>(null),
    areaMax: this.formBuilder.control<number | null>(null),
    rooms: this.formBuilder.control<number | null>(null),
    buildYearMin: this.formBuilder.control<number | null>(null),
    buildYearMax: this.formBuilder.control<number | null>(null)
  });

  properties: Property[] = [];
  totalItems = 0;
  totalPages = 0;
  currentPage = 1;
  pageSize = DEFAULT_PAGE_SIZE;
  hasPreviousPage = false;
  hasNextPage = false;
  isLoading = true;
  errorMessage = '';
  viewMode: PropertyListViewMode = this.restoreViewMode();
  sortOption: PropertySortOption = 'default';
  isAdvancedFiltersOpen = false;
  isMobileFiltersOpen = false;
  isWideViewport = this.supportsListLayout();
  isDesktopFilterLayout = this.supportsDesktopFilters();
  pendingManageStatuses: PropertyStatus[] = [];
  bulkActionValue: ManageBulkActionValue = '';
  activeManageActionsPropertyId: number | null = null;
  activeManageActionsOpenUpward = false;
  activeManageActionsPanelPosition: ManageActionsPanelPosition | null = null;
  isBulkActionPending = false;
  readonly selectedPropertyIds = new Set<number>();
  readonly pendingStatusPropertyIds = new Set<number>();
  readonly pendingFeaturePropertyIds = new Set<number>();
  readonly pendingDeletePropertyIds = new Set<number>();

  @ViewChildren('cardEmblaViewport')
  set cardEmblaViewportElements(refs: QueryList<ElementRef<HTMLDivElement>>) {
    this.cardViewportRefs = refs;
    this.scheduleCardCarouselInit();
  }

  @ViewChild('resultsAnchor')
  private resultsAnchorRef?: ElementRef<HTMLElement>;

  @ViewChild('manageTableShell')
  private manageTableShellRef?: ElementRef<HTMLElement>;

  constructor() {
    this.destroyRef.onDestroy(() => {
      if (this.cardEmblaInitTimer) {
        clearTimeout(this.cardEmblaInitTimer);
      }

      this.toggleDocumentScroll(false);
      this.toggleMobileFiltersTopbarVisibility(false);
      this.destroyCardCarousels();
    });

    this.filterForm.controls.propertyType.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.syncFilterCompatibility());

    this.route.queryParamMap
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((queryParams) => this.handleQueryParams(queryParams));
  }

  get isManageView(): boolean {
    return this.scope === 'mine';
  }

  get canShowViewToggle(): boolean {
    return this.isWideViewport;
  }

  get visibleSortOptions(): PropertySortOption[] {
    return this.isManageView ? this.manageSortOptions : this.publicSortOptions;
  }

  get sortSelectOptions(): UiSelectOption<PropertySortOption>[] {
    return this.visibleSortOptions.map((option) => ({
      value: option,
      label: this.sortOptionLabels[option]
    }));
  }

  get effectiveViewMode(): PropertyListViewMode {
    return this.canShowViewToggle ? this.viewMode : 'cards';
  }

  get hasPagination(): boolean {
    return this.totalPages > 1;
  }

  get hasActiveFilters(): boolean {
    return this.activeFilterCount > 0;
  }

  get isManageTableView(): boolean {
    return this.isManageView;
  }

  get activeFilterCount(): number {
    return this.countActiveFilters(this.currentQuery.filters);
  }

  get selectedCount(): number {
    return this.selectedPropertyIds.size;
  }

  get activeManageActionsProperty(): Property | null {
    if (this.activeManageActionsPropertyId === null) {
      return null;
    }

    return this.properties.find((property) => property.id === this.activeManageActionsPropertyId) ?? null;
  }

  get hasSelectedProperties(): boolean {
    return this.selectedCount > 0;
  }

  get hasBulkSelection(): boolean {
    return this.selectedCount > 1;
  }

  get areAllVisiblePropertiesSelected(): boolean {
    return !!this.properties.length && this.properties.every((property) => this.selectedPropertyIds.has(property.id));
  }

  get isVisibleSelectionPartial(): boolean {
    return this.selectedCount > 0 && !this.areAllVisiblePropertiesSelected;
  }

  get manageClosedCount(): number {
    return this.properties.filter((property) => property.status === 'SOLD' || property.status === 'RENTED').length;
  }

  get manageActiveCount(): number {
    return this.properties.filter((property) => property.status === 'ACTIVE').length;
  }

  get filterToggleLabel(): string {
    return this.isAdvancedFiltersOpen ? 'Fewer filters' : 'More filters';
  }

  get mobileFilterButtonLabel(): string {
    return this.activeFilterCount > 0 ? `Filters (${this.activeFilterCount})` : 'Filters';
  }

  get manageTableSummary(): string {
    if (!this.properties.length) {
      return 'No managed listings on this page';
    }

    return `${this.properties.length} of ${this.totalItems} listings shown, ${this.selectedCount} selected`;
  }

  get manageToolbarSummary(): string {
    return this.selectedCount > 0
      ? `${this.selectedCount} selected`
      : `${this.properties.length} on this page`;
  }

  get hasManageStatusFilter(): boolean {
    return this.pendingManageStatuses.length > 0;
  }

  isManageHeaderSorted(column: 'id' | 'name' | 'updated' | 'price' | 'status'): boolean {
    return this.manageSortStateFor(column).active;
  }

  manageHeaderSortDirection(column: 'id' | 'name' | 'updated' | 'price' | 'status'): 'asc' | 'desc' | null {
    return this.manageSortStateFor(column).direction;
  }

  get resultsSummary(): string {
    if (!this.totalItems || !this.properties.length) {
      return 'No listings to display';
    }

    const start = (this.currentPage - 1) * this.pageSize + 1;
    const end = start + this.properties.length - 1;
    return `Showing ${start}-${end} of ${this.totalItems} listings`;
  }

  get activeFilterChips(): ActiveFilterChip[] {
    return this.buildActiveFilterChips(this.currentQuery.filters);
  }

  get hasVisibleFilterChips(): boolean {
    return this.activeFilterChips.length > 0;
  }

  get resultsHeading(): string {
    const { propertyType, transactionType, location } = this.currentQuery.filters;
    const trimmedLocation = location.trim();
    const propertyTypeLabel = propertyType ? this.propertyTypeLabels[propertyType] : 'Property';
    let heading = 'Property listings';

    if (propertyType && transactionType) {
      heading = `${propertyTypeLabel} ${this.transactionHeadingLabel(transactionType)}`;
    } else if (propertyType) {
      heading = `${propertyTypeLabel} listings`;
    } else if (transactionType) {
      heading = `Properties ${this.transactionHeadingLabel(transactionType)}`;
    }

    if (trimmedLocation) {
      heading = `${heading} in ${trimmedLocation}`;
    }

    return heading;
  }

  get breadcrumbItems(): BreadcrumbItem[] {
    const { propertyType, transactionType, location } = this.currentQuery.filters;
    const trimmedLocation = location.trim();
    const scopeLink = this.scopeRouteLink();
    const items: BreadcrumbItem[] = [
      {
        label: PLATFORM_BREADCRUMB_LABEL,
        link: ['/']
      }
    ];

    const hasScopedCrumbs = !!propertyType || !!transactionType || !!trimmedLocation;
    items.push({
      label: this.isManageView ? 'My portfolio' : 'Listings',
      ...(hasScopedCrumbs ? { link: scopeLink } : { isCurrent: true })
    });

    if (propertyType) {
      const isCurrent = !transactionType && !trimmedLocation;
      items.push({
        label: this.propertyTypeLabels[propertyType],
        ...(isCurrent
          ? { isCurrent: true }
          : { link: scopeLink, queryParams: this.breadcrumbQueryParams({ propertyType }) })
      });
    }

    if (transactionType) {
      const isCurrent = !trimmedLocation;
      items.push({
        label: this.transactionBreadcrumbLabel(transactionType),
        ...(isCurrent
          ? { isCurrent: true }
          : {
              link: scopeLink,
              queryParams: this.breadcrumbQueryParams({
                propertyType,
                transactionType
              })
            })
      });
    }

    if (trimmedLocation) {
      items.push({
        label: trimmedLocation,
        isCurrent: true
      });
    }

    return items;
  }

  get paginationItems(): PaginationItem[] {
    if (this.totalPages <= 1) {
      return [];
    }

    const items = new Set<number>();
    items.add(1);
    items.add(this.totalPages);

    for (let page = this.currentPage - 1; page <= this.currentPage + 1; page += 1) {
      if (page >= 1 && page <= this.totalPages) {
        items.add(page);
      }
    }

    const orderedPages = [...items].sort((left, right) => left - right);
    const pagination: PaginationItem[] = [];

    for (let index = 0; index < orderedPages.length; index += 1) {
      const page = orderedPages[index];
      const previousPage = orderedPages[index - 1];

      if (previousPage && page - previousPage > 1) {
        pagination.push('ellipsis');
      }

      pagination.push(page);
    }

    return pagination;
  }

  imageUrlFor(property: Property): string {
    return getPropertyImageUrl(property);
  }

  galleryImageUrlsFor(property: Property): string[] {
    return getPropertyImageUrls(property);
  }

  hasImage(property: Property): boolean {
    return !!this.imageUrlFor(property);
  }

  hasMultipleImages(property: Property): boolean {
    return this.galleryImageUrlsFor(property).length > 1;
  }

  currentGalleryImageLabel(property: Property): string {
    return `${this.currentGalleryImageIndex(property) + 1}/${this.galleryImageUrlsFor(property).length}`;
  }

  propertyPath(property: Property): string[] {
    return buildPropertyPath(property);
  }

  propertyEditPath(property: Property): string[] {
    return [...buildPropertyPath(property), 'edit'];
  }

  areaLabelFor(property: Property): string {
    return formatArea(property.area);
  }

  hasPlotPurpose(property: Property): boolean {
    return property.propertyType === 'PLOT' && property.plotPurpose !== null;
  }

  plotPurposeLabelFor(property: Property): string {
    if (!property.plotPurpose) {
      return '-';
    }

    return PROPERTY_PLOT_PURPOSE_LABELS[property.plotPurpose];
  }

  updatedAtLabelFor(property: Property): string {
    return this.manageDateLabel(property.updatedAt);
  }

  createdAtLabelFor(property: Property): string {
    return this.manageDateLabel(property.createdAt);
  }

  private manageDateLabel(value: string): string {
    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
      return '-';
    }

    return new Intl.DateTimeFormat('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    }).format(date);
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
    const ownerName = property.ownerName?.trim();
    return ownerName?.length ? ownerName : '-';
  }

  ownerInitials(property: Property): string {
    const nameParts = this.ownerDisplayName(property)
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2);

    if (!nameParts.length || nameParts[0] === '-') {
      return '--';
    }

    return nameParts
      .map((part) => part.charAt(0).toUpperCase())
      .join('');
  }

  ownerAvatarUrl(property: Property): string {
    return property.ownerAvatarUrl?.trim() || '';
  }

  hasOwnerAvatar(property: Property): boolean {
    return !!this.ownerAvatarUrl(property);
  }

  propertyTypeLabelFor(property: Property): string {
    return this.propertyTypeLabels[property.propertyType];
  }

  transactionTypeLabelFor(property: Property): string {
    return this.transactionTypeLabels[property.transactionType];
  }

  marketTypeLabelFor(property: Property): string {
    return this.marketTypeLabels[property.marketType];
  }

  statusLabelFor(property: Property): string {
    return this.statusLabels[property.status];
  }

  statusLabel(status: PropertyStatus): string {
    return this.statusLabels[status];
  }

  isFeatured(property: Property): boolean {
    return property.featured;
  }

  featuredBadgeLabel(property: Property): string {
    return property.featured ? 'Featured' : '';
  }

  locationSummaryFor(property: Property): string {
    return [property.city, property.region, property.street]
      .filter((value) => !!value?.trim())
      .join(', ');
  }

  isPropertySelected(propertyId: number): boolean {
    return this.selectedPropertyIds.has(propertyId);
  }

  isPropertyStatusPending(propertyId: number): boolean {
    return this.pendingStatusPropertyIds.has(propertyId);
  }

  isPropertyFeaturePending(propertyId: number): boolean {
    return this.pendingFeaturePropertyIds.has(propertyId);
  }

  isPropertyDeletePending(propertyId: number): boolean {
    return this.pendingDeletePropertyIds.has(propertyId);
  }

  manageActionsLabelFor(property: Property): string {
    if (this.isPropertyDeletePending(property.id)) {
      return 'Deleting property';
    }

    if (this.isPropertyFeaturePending(property.id)) {
      return 'Updating property';
    }

    return `Open actions for ${property.title}`;
  }

  formattedPriceParts(price: number): { amount: string; currency: string } {
    return {
      amount: new Intl.NumberFormat('pl-PL', {
        maximumFractionDigits: 0
      }).format(price),
      currency: 'zł'
    };
  }

  isSale(property: Property): boolean {
    return property.transactionType === 'SALE' && property.area > 0;
  }

  formattedPricePerSquareMeter(property: Property): { amount: string; currency: string } {
    return {
      amount: new Intl.NumberFormat('pl-PL', {
        maximumFractionDigits: 0
      }).format(property.price / property.area),
      currency: 'zł/m²'
    };
  }

  setViewMode(viewMode: PropertyListViewMode): void {
    if (this.viewMode === viewMode) {
      return;
    }

    this.viewMode = viewMode;

    try {
      window.localStorage.setItem(VIEW_MODE_STORAGE_KEY, viewMode);
    } catch {
      // Ignore storage errors and keep the current view mode in memory.
    }
  }

  selectSortOption(option: PropertySortOption): void {
    if (this.sortOption === option) {
      return;
    }

    this.updateQuery({ sort: option, page: 1 });
    this.scrollToListTop();
  }

  toggleManageSort(column: 'id' | 'name' | 'updated' | 'price' | 'status'): void {
    const state = this.manageSortStateFor(column);
    const nextSort = !state.active || state.direction === 'desc'
      ? this.manageSortOptionFor(column, 'asc')
      : this.manageSortOptionFor(column, 'desc');

    this.selectSortOption(nextSort);
  }

  isManageStatusSelected(status: PropertyStatus): boolean {
    return this.pendingManageStatuses.includes(status);
  }

  toggleManageStatusFilter(status: PropertyStatus): void {
    const nextStatuses = this.pendingManageStatuses.includes(status)
      ? this.pendingManageStatuses.filter((value) => value !== status)
      : [...this.pendingManageStatuses, status];

    this.pendingManageStatuses = this.normalizeStatuses(nextStatuses);
  }

  clearManageStatusFilters(): void {
    if (!this.hasManageStatusFilter) {
      return;
    }

    this.pendingManageStatuses = [];
  }

  toggleAdvancedFilters(): void {
    this.isAdvancedFiltersOpen = !this.isAdvancedFiltersOpen;
  }

  openMobileFilters(): void {
    this.isMobileFiltersOpen = true;
    this.toggleDocumentScroll(true);
    this.toggleMobileFiltersTopbarVisibility(true);
  }

  closeMobileFilters(): void {
    this.isMobileFiltersOpen = false;
    this.toggleDocumentScroll(false);
    this.toggleMobileFiltersTopbarVisibility(false);
    this.filterForm.patchValue(this.formValueFromFilters(this.currentQuery.filters), { emitEvent: false });
    this.pendingManageStatuses = [...this.currentQuery.filters.statuses];
    this.syncFilterCompatibility();
  }

  submitFilters(closeMobileAfterSubmit = false): void {
    const nextFilters = this.filtersFromForm();

    if (closeMobileAfterSubmit) {
      this.isMobileFiltersOpen = false;
      this.toggleDocumentScroll(false);
      this.toggleMobileFiltersTopbarVisibility(false);
    }

    this.updateQuery({
      page: 1,
      filters: nextFilters
    });
    this.scrollToListTop();
  }

  clearFilters(): void {
    const clearedFilters = { ...DEFAULT_PROPERTY_LIST_FILTERS };
    this.filterForm.patchValue(this.formValueFromFilters(clearedFilters), { emitEvent: false });
    this.pendingManageStatuses = [];
    this.syncFilterCompatibility();
    this.submitFilters(this.isMobileFiltersOpen);
  }

  removeFilter(chipId: ActiveFilterChipId): void {
    const nextFilters = this.clearFilter(this.currentQuery.filters, chipId);
    this.filterForm.patchValue(this.formValueFromFilters(nextFilters), { emitEvent: false });
    this.pendingManageStatuses = [...nextFilters.statuses];
    this.syncFilterCompatibility();
    this.updateQuery({
      page: 1,
      filters: nextFilters
    });
    this.scrollToListTop();
  }

  setPageSize(size: number): void {
    if (!this.pageSizeOptions.includes(size as (typeof PAGE_SIZE_OPTIONS)[number]) || size === this.currentQuery.size) {
      return;
    }

    this.updateQuery({
      page: 1,
      size
    });
    this.scrollToListTop();
  }

  selectRooms(value: number): void {
    const nextValue = this.filterForm.controls.rooms.value === value ? null : value;
    this.filterForm.controls.rooms.setValue(nextValue);
  }

  isRoomsSelected(value: number): boolean {
    return this.filterForm.controls.rooms.value === value;
  }

  shouldShowPlotPurposeFilter(): boolean {
    const propertyType = this.filterForm.controls.propertyType.value;
    return propertyType === '' || propertyType === 'PLOT';
  }

  shouldShowFloorCategoryFilter(): boolean {
    const propertyType = this.filterForm.controls.propertyType.value;
    return propertyType === '' || propertyType === 'APARTMENT' || propertyType === 'COMMERCIAL';
  }

  loadProperties(): void {
    this.fetchProperties(this.currentQuery);
  }

  toggleSelectAllVisibleProperties(checked: boolean): void {
    if (checked) {
      for (const property of this.properties) {
        this.selectedPropertyIds.add(property.id);
      }
      return;
    }

    for (const property of this.properties) {
      this.selectedPropertyIds.delete(property.id);
    }
  }

  togglePropertySelection(propertyId: number, checked: boolean): void {
    if (checked) {
      this.selectedPropertyIds.add(propertyId);
      return;
    }

    this.selectedPropertyIds.delete(propertyId);
  }

  clearSelection(): void {
    this.selectedPropertyIds.clear();
  }

  onBulkActionValueChange(value: UiSelectValue): void {
    this.bulkActionValue = (value ?? '') as ManageBulkActionValue;
  }

  executeBulkAction(): void {
    if (!this.bulkActionValue || !this.selectedCount || this.isBulkActionPending) {
      return;
    }

    if (this.bulkActionValue === 'delete') {
      this.deleteSelectedProperties();
      return;
    }

    if (this.bulkActionValue.startsWith('status:')) {
      const [, nextStatus] = this.bulkActionValue.split(':') as ['status', PropertyStatus];
      this.updateSelectedPropertiesStatus(nextStatus);
      return;
    }

    if (this.bulkActionValue.startsWith('featured:')) {
      const [, nextFeatured] = this.bulkActionValue.split(':') as ['featured', 'true' | 'false'];
      this.updateSelectedPropertiesFeatured(nextFeatured === 'true');
    }
  }

  isManageActionsOpen(propertyId: number): boolean {
    return this.activeManageActionsPropertyId === propertyId;
  }

  toggleManageActions(propertyId: number, event?: MouseEvent): void {
    if (this.activeManageActionsPropertyId === propertyId) {
      this.closeManageActionsMenu();
      return;
    }

    this.activeManageActionsPropertyId = propertyId;
    this.activeManageActionsPanelPosition = this.resolveManageActionsPanelPosition(event?.currentTarget);
  }

  handleManageRowAction(action: 'view' | 'edit' | 'delete' | 'feature' | 'unfeature', property: Property): void {
    this.closeManageActionsMenu();

    if (action === 'view') {
      void this.router.navigate(this.propertyPath(property));
      return;
    }

    if (action === 'edit') {
      void this.router.navigate(this.propertyEditPath(property));
      return;
    }

    if (action === 'feature' || action === 'unfeature') {
      this.togglePropertyFeaturedFromManage(property, action === 'feature');
      return;
    }

    this.deletePropertyFromManage(property);
  }

  deletePropertyFromManage(property: Property): void {
    if (this.isPropertyDeletePending(property.id)) {
      return;
    }

    const shouldDelete = window.confirm(`Delete "${property.title}"?`);
    if (!shouldDelete) {
      return;
    }

    this.pendingDeletePropertyIds.add(property.id);
    this.errorMessage = '';

    this.propertyApiService.deleteProperty(property.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.pendingDeletePropertyIds.delete(property.id);
          this.selectedPropertyIds.delete(property.id);
          this.loadProperties();
        },
        error: () => {
          this.pendingDeletePropertyIds.delete(property.id);
          this.errorMessage = 'Could not delete the property. Please try again.';
        }
      });
  }

  togglePropertyFeaturedFromManage(property: Property, featured: boolean): void {
    if (this.isPropertyFeaturePending(property.id) || this.isPropertyDeletePending(property.id)) {
      return;
    }

    this.pendingFeaturePropertyIds.add(property.id);
    this.errorMessage = '';

    this.propertyApiService.updateProperty(property.id, this.toPropertyFormPayload(property, { featured }))
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (updatedProperty) => {
          this.pendingFeaturePropertyIds.delete(property.id);
          this.replaceProperty(updatedProperty);
        },
        error: () => {
          this.pendingFeaturePropertyIds.delete(property.id);
          this.errorMessage = `Could not ${featured ? 'feature' : 'remove the featured mark from'} the property. Please try again.`;
        }
      });
  }

  showPreviousCardImage(propertyId: number, event: Event): void {
    event.preventDefault();
    event.stopPropagation();
    this.cardEmblaByPropertyId.get(propertyId)?.scrollPrev();
  }

  showNextCardImage(propertyId: number, event: Event): void {
    event.preventDefault();
    event.stopPropagation();
    this.cardEmblaByPropertyId.get(propertyId)?.scrollNext();
  }

  goToPage(page: number): void {
    const targetPage = this.clampPage(page);

    if (targetPage === this.currentPage) {
      return;
    }

    this.updateQuery({ page: targetPage });
    this.scrollToListTop();
  }

  isPageNumber(item: PaginationItem): item is number {
    return typeof item === 'number';
  }

  @HostListener('window:resize')
  onWindowResize(): void {
    this.isWideViewport = this.supportsListLayout();
    this.isDesktopFilterLayout = this.supportsDesktopFilters();
    this.closeManageActionsMenu();

    if (this.isDesktopFilterLayout && this.isMobileFiltersOpen) {
      this.closeMobileFilters();
    }
  }

  @HostListener('window:scroll')
  onWindowScroll(): void {
    this.closeManageActionsMenu();
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    const target = event.target;

    if (!(target instanceof HTMLElement)) {
      return;
    }

    if (!target.closest('.manage-actions-menu')) {
      this.closeManageActionsMenu();
    }
  }

  @HostListener('document:keydown.escape')
  onEscapeKey(): void {
    this.closeManageActionsMenu();

    if (this.isMobileFiltersOpen) {
      this.closeMobileFilters();
    }
  }

  closeManageActionsMenu(): void {
    this.activeManageActionsPropertyId = null;
    this.activeManageActionsOpenUpward = false;
    this.activeManageActionsPanelPosition = null;
  }

  private handleQueryParams(queryParams: ParamMap): void {
    const nextQuery = this.readQueryParams(queryParams);
    this.currentQuery = nextQuery;
    this.sortOption = nextQuery.sort;
    this.isAdvancedFiltersOpen = this.hasAdvancedFilters(nextQuery.filters);
    this.pendingManageStatuses = [...nextQuery.filters.statuses];
    this.filterForm.patchValue(this.formValueFromFilters(nextQuery.filters), { emitEvent: false });
    this.syncFilterCompatibility();

    if (this.shouldNormalizeQueryParams(queryParams, nextQuery)) {
      this.updateQuery({}, true);
      return;
    }

    this.fetchProperties(nextQuery);
  }

  private resolveManageActionsPanelPosition(trigger: EventTarget | null | undefined): ManageActionsPanelPosition | null {
    const shell = this.manageTableShellRef?.nativeElement;

    if (!(trigger instanceof HTMLElement) || !shell) {
      this.activeManageActionsOpenUpward = false;
      return null;
    }

    const rect = trigger.getBoundingClientRect();
    const shellRect = shell.getBoundingClientRect();
    const view = this.document.defaultView;
    const viewportHeight = view?.innerHeight ?? globalThis.innerHeight;
    const spaceBelow = viewportHeight - rect.bottom;
    const shouldOpenUpward = spaceBelow < MANAGE_ACTIONS_PANEL_ESTIMATED_HEIGHT + MANAGE_ACTIONS_PANEL_VIEWPORT_MARGIN;

    this.activeManageActionsOpenUpward = shouldOpenUpward;

    return {
      top: shouldOpenUpward ? null : rect.bottom - shellRect.top + MANAGE_ACTIONS_PANEL_GAP,
      bottom: shouldOpenUpward
        ? Math.max(MANAGE_ACTIONS_PANEL_VIEWPORT_MARGIN, shellRect.bottom - rect.top + MANAGE_ACTIONS_PANEL_GAP)
        : null,
      right: Math.max(
        MANAGE_ACTIONS_PANEL_VIEWPORT_MARGIN,
        Math.min(shellRect.width - MANAGE_ACTIONS_PANEL_VIEWPORT_MARGIN, shellRect.right - rect.right)
      )
    };
  }

  private fetchProperties(query: PropertyListQuery): void {
    const requestId = ++this.loadRequestId;
    this.isLoading = true;
    this.errorMessage = '';
    const apiQuery = this.toApiQuery(query);
    const request$ = this.isManageView
      ? this.propertyApiService.getMyProperties(apiQuery)
      : this.propertyApiService.getProperties(apiQuery);

    request$
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response) => {
          if (requestId !== this.loadRequestId) {
            return;
          }

          this.applyPage(response);
        },
        error: () => {
          if (requestId !== this.loadRequestId) {
            return;
          }

          this.errorMessage = 'Could not load properties. Please try again.';
          this.resetListingState();
        }
      });
  }

  private applyPage(response: PagedResponse<Property>): void {
    const resolvedPage = response.page + 1;

    if (response.totalPages === 0 && this.currentQuery.page !== 1) {
      this.updateQuery({ page: 1 }, true);
      return;
    }

    if (response.totalPages > 0 && this.currentQuery.page > response.totalPages) {
      this.updateQuery({ page: response.totalPages }, true);
      return;
    }

    this.properties = response.items;
    this.syncSelectionWithVisibleProperties();
    this.totalItems = response.totalItems;
    this.totalPages = response.totalPages;
    this.currentPage = resolvedPage;
    this.pageSize = response.size;
    this.hasPreviousPage = response.hasPrevious;
    this.hasNextPage = response.hasNext;
    this.isLoading = false;
    this.scheduleCardCarouselInit();
  }

  private readQueryParams(queryParams: ParamMap): PropertyListQuery {
    const sort = this.parseSort(queryParams.get('sort'));
    const resolvedSort = this.isManageView && !this.manageSortOptions.includes(sort)
      ? 'default'
      : sort;

    return {
      page: this.parsePage(queryParams.get('page')),
      size: this.parsePageSize(queryParams.get('size')),
      sort: resolvedSort,
      filters: {
        propertyType: this.parseEnum(queryParams.get('propertyType'), this.propertyTypes),
        transactionType: this.parseEnum(queryParams.get('transactionType'), this.transactionTypes),
        marketType: this.parseEnum(queryParams.get('marketType'), this.marketTypes),
        featured: this.parseBoolean(queryParams.get('featured')),
        statuses: this.parseStatuses(queryParams),
        floorCategory: this.parseEnum(queryParams.get('floorCategory'), this.floorCategories),
        plotPurpose: this.parseEnum(queryParams.get('plotPurpose'), this.plotPurposes),
        location: queryParams.get('location')?.trim() ?? '',
        priceMin: this.parseNumber(queryParams.get('priceMin')),
        priceMax: this.parseNumber(queryParams.get('priceMax')),
        areaMin: this.parseNumber(queryParams.get('areaMin')),
        areaMax: this.parseNumber(queryParams.get('areaMax')),
        rooms: this.parseInteger(queryParams.get('rooms')),
        buildYearMin: this.parseInteger(queryParams.get('buildYearMin')),
        buildYearMax: this.parseInteger(queryParams.get('buildYearMax'))
      }
    };
  }

  private parsePage(rawPage: string | null): number {
    const parsedPage = Number(rawPage);

    if (!Number.isInteger(parsedPage) || parsedPage < 1) {
      return 1;
    }

    return parsedPage;
  }

  private parseSort(rawSort: string | null): PropertySortOption {
    if (rawSort && this.sortOptions.includes(rawSort as PropertySortOption)) {
      return rawSort as PropertySortOption;
    }

    return 'default';
  }

  private parsePageSize(rawSize: string | null): number {
    const parsedSize = Number(rawSize);

    if (this.pageSizeOptions.includes(parsedSize as (typeof PAGE_SIZE_OPTIONS)[number])) {
      return parsedSize;
    }

    return DEFAULT_PAGE_SIZE;
  }

  private parseNumber(rawValue: string | null): number | null {
    if (!rawValue) {
      return null;
    }

    const parsedValue = Number(rawValue);
    return Number.isFinite(parsedValue) ? parsedValue : null;
  }

  private parseInteger(rawValue: string | null): number | null {
    if (!rawValue) {
      return null;
    }

    const parsedValue = Number(rawValue);
    return Number.isInteger(parsedValue) ? parsedValue : null;
  }

  private parseBoolean(rawValue: string | null): boolean {
    return rawValue === 'true';
  }

  private parseStatuses(queryParams: ParamMap): PropertyStatus[] {
    const rawStatuses = queryParams.getAll('statuses');

    if (rawStatuses.length) {
      return this.normalizeStatuses(rawStatuses.filter((value): value is PropertyStatus => this.statuses.includes(value as PropertyStatus)));
    }

    const legacyStatus = this.parseEnum(queryParams.get('status'), this.statuses);
    return legacyStatus ? [legacyStatus] : [];
  }

  private parseEnum<T extends string>(rawValue: string | null, allowedValues: readonly T[]): T | null {
    if (rawValue && allowedValues.includes(rawValue as T)) {
      return rawValue as T;
    }

    return null;
  }

  private shouldNormalizeQueryParams(queryParams: ParamMap, query: PropertyListQuery): boolean {
    const normalizedQueryParams = this.queryParamsFromQuery(query);

    for (const key of PROPERTY_LIST_QUERY_KEYS) {
      const expectedValue = normalizedQueryParams[key];
      const currentValue = key === 'statuses'
        ? queryParams.getAll(key).join('|') || null
        : queryParams.get(key);
      const normalizedExpectedValue = Array.isArray(expectedValue)
        ? expectedValue.join('|') || null
        : expectedValue === null || expectedValue === undefined
          ? null
          : String(expectedValue);

      if (normalizedExpectedValue !== currentValue) {
        return true;
      }
    }

    return false;
  }

  private updateQuery(
    queryPatch: Partial<Omit<PropertyListQuery, 'filters'>> & { filters?: Partial<PropertyListFilters> },
    replaceUrl = false
  ): void {
    const nextQuery: PropertyListQuery = {
      ...this.currentQuery,
      ...queryPatch,
      filters: {
        ...this.currentQuery.filters,
        ...(queryPatch.filters ?? {})
      }
    };

    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: this.queryParamsFromQuery(nextQuery),
      replaceUrl
    });
  }

  private queryParamsFromQuery(query: PropertyListQuery): Record<string, string | number | readonly string[] | null> {
    const { filters } = query;

    return {
      page: query.page > 1 ? query.page : null,
      size: query.size !== DEFAULT_PAGE_SIZE ? query.size : null,
      sort: query.sort !== 'default' ? query.sort : null,
      propertyType: filters.propertyType,
      transactionType: filters.transactionType,
      marketType: filters.marketType,
      featured: filters.featured ? 'true' : null,
      status: null,
      statuses: filters.statuses.length ? filters.statuses : null,
      floorCategory: filters.floorCategory,
      plotPurpose: filters.plotPurpose,
      location: filters.location.trim() || null,
      priceMin: filters.priceMin,
      priceMax: filters.priceMax,
      areaMin: filters.areaMin,
      areaMax: filters.areaMax,
      rooms: filters.rooms,
      buildYearMin: filters.buildYearMin,
      buildYearMax: filters.buildYearMax
    };
  }

  private breadcrumbQueryParams(filters: Partial<PropertyListFilters>): Record<string, string | number | readonly string[] | null> {
    return this.queryParamsFromQuery({
      page: 1,
      size: DEFAULT_PAGE_SIZE,
      sort: 'default',
      filters: {
        ...DEFAULT_PROPERTY_LIST_FILTERS,
        ...filters
      }
    });
  }

  private toApiQuery(query: PropertyListQuery): PropertyListQuery {
    return {
      ...query,
      page: query.page - 1,
      filters: {
        ...query.filters
      }
    };
  }

  private filtersFromForm(): PropertyListFilters {
    const value = this.filterForm.getRawValue();

    return {
      propertyType: value.propertyType || null,
      transactionType: value.transactionType || null,
      marketType: value.marketType || null,
      featured: value.featured,
      statuses: this.normalizeStatuses(this.pendingManageStatuses),
      floorCategory: value.floorCategory || null,
      plotPurpose: value.plotPurpose || null,
      location: value.location.trim(),
      priceMin: value.priceMin,
      priceMax: value.priceMax,
      areaMin: value.areaMin,
      areaMax: value.areaMax,
      rooms: value.rooms,
      buildYearMin: value.buildYearMin,
      buildYearMax: value.buildYearMax
    };
  }

  private formValueFromFilters(filters: PropertyListFilters) {
    return {
      propertyType: (filters.propertyType ?? '') as PropertyType | '',
      transactionType: (filters.transactionType ?? '') as PropertyTransactionType | '',
      marketType: (filters.marketType ?? '') as PropertyMarketType | '',
      featured: filters.featured,
      floorCategory: (filters.floorCategory ?? '') as PropertyFloorCategory | '',
      plotPurpose: (filters.plotPurpose ?? '') as PropertyPlotPurpose | '',
      location: filters.location,
      priceMin: filters.priceMin,
      priceMax: filters.priceMax,
      areaMin: filters.areaMin,
      areaMax: filters.areaMax,
      rooms: filters.rooms,
      buildYearMin: filters.buildYearMin,
      buildYearMax: filters.buildYearMax
    };
  }

  private hasAdvancedFilters(filters: PropertyListFilters): boolean {
    return filters.marketType !== null
      || filters.featured
      || filters.floorCategory !== null
      || filters.plotPurpose !== null
      || filters.buildYearMin !== null
      || filters.buildYearMax !== null;
  }

  private countActiveFilters(filters: PropertyListFilters): number {
    let count = 0;

    if (filters.propertyType) {
      count += 1;
    }
    if (filters.transactionType) {
      count += 1;
    }
    if (filters.marketType) {
      count += 1;
    }
    if (filters.featured) {
      count += 1;
    }
    if (filters.statuses.length) {
      count += 1;
    }
    if (filters.floorCategory) {
      count += 1;
    }
    if (filters.plotPurpose) {
      count += 1;
    }
    if (filters.location.trim()) {
      count += 1;
    }
    if (filters.priceMin !== null || filters.priceMax !== null) {
      count += 1;
    }
    if (filters.areaMin !== null || filters.areaMax !== null) {
      count += 1;
    }
    if (filters.rooms !== null) {
      count += 1;
    }
    if (filters.buildYearMin !== null || filters.buildYearMax !== null) {
      count += 1;
    }

    return count;
  }

  private syncFilterCompatibility(): void {
    const propertyType = this.filterForm.controls.propertyType.value;

    if (propertyType !== '' && propertyType !== 'PLOT' && this.filterForm.controls.plotPurpose.value) {
      this.filterForm.controls.plotPurpose.setValue('');
    }

    if (
      propertyType !== ''
      && propertyType !== 'APARTMENT'
      && propertyType !== 'COMMERCIAL'
      && this.filterForm.controls.floorCategory.value
    ) {
      this.filterForm.controls.floorCategory.setValue('');
    }
  }

  private clampPage(page: number): number {
    if (!this.totalPages) {
      return 1;
    }

    return Math.min(Math.max(page, 1), this.totalPages);
  }

  private scrollToListTop(): void {
    try {
      const resultsAnchor = this.resultsAnchorRef?.nativeElement;

      if (resultsAnchor) {
        const anchorTop = resultsAnchor.getBoundingClientRect().top + window.scrollY - RESULTS_SCROLL_OFFSET;
        window.scrollTo({
          top: Math.max(anchorTop, 0),
          behavior: 'smooth'
        });
        return;
      }

      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch {
      // Ignore environments without window scrolling support.
    }
  }

  private buildActiveFilterChips(filters: PropertyListFilters): ActiveFilterChip[] {
    const chips: ActiveFilterChip[] = [];

    if (filters.propertyType) {
      chips.push({ id: 'propertyType', label: this.propertyTypeLabels[filters.propertyType] });
    }

    if (filters.transactionType) {
      chips.push({ id: 'transactionType', label: this.transactionTypeLabels[filters.transactionType] });
    }

    if (filters.marketType) {
      chips.push({ id: 'marketType', label: this.marketTypeLabels[filters.marketType] });
    }

    if (filters.featured) {
      chips.push({ id: 'featured', label: 'Featured only' });
    }

    if (filters.statuses.length) {
      chips.push({
        id: 'statuses',
        label: `Statuses: ${filters.statuses.map((status) => this.statusLabels[status]).join(', ')}`
      });
    }

    if (filters.floorCategory) {
      chips.push({ id: 'floorCategory', label: this.floorCategoryLabels[filters.floorCategory] });
    }

    if (filters.plotPurpose) {
      chips.push({ id: 'plotPurpose', label: this.plotPurposeLabels[filters.plotPurpose] });
    }

    if (filters.location.trim()) {
      chips.push({ id: 'location', label: `Location: ${filters.location.trim()}` });
    }

    if (filters.priceMin !== null || filters.priceMax !== null) {
      chips.push({
        id: 'price',
        label: `Price: ${this.formatFilterRange(filters.priceMin, filters.priceMax)}`
      });
    }

    if (filters.areaMin !== null || filters.areaMax !== null) {
      chips.push({
        id: 'area',
        label: `Area: ${this.formatFilterRange(filters.areaMin, filters.areaMax, 'm²')}`
      });
    }

    if (filters.rooms !== null) {
      chips.push({
        id: 'rooms',
        label: filters.rooms >= 6 ? 'Rooms: 6+' : `Rooms: ${filters.rooms}`
      });
    }

    if (filters.buildYearMin !== null || filters.buildYearMax !== null) {
      chips.push({
        id: 'buildYear',
        label: `Build year: ${this.formatFilterRange(filters.buildYearMin, filters.buildYearMax)}`
      });
    }

    return chips;
  }

  private clearFilter(filters: PropertyListFilters, chipId: ActiveFilterChipId): PropertyListFilters {
    switch (chipId) {
      case 'propertyType':
        return { ...filters, propertyType: null, floorCategory: null, plotPurpose: null };
      case 'transactionType':
        return { ...filters, transactionType: null };
      case 'marketType':
        return { ...filters, marketType: null };
      case 'featured':
        return { ...filters, featured: false };
      case 'statuses':
        return { ...filters, statuses: [] };
      case 'floorCategory':
        return { ...filters, floorCategory: null };
      case 'plotPurpose':
        return { ...filters, plotPurpose: null };
      case 'location':
        return { ...filters, location: '' };
      case 'price':
        return { ...filters, priceMin: null, priceMax: null };
      case 'area':
        return { ...filters, areaMin: null, areaMax: null };
      case 'rooms':
        return { ...filters, rooms: null };
      case 'buildYear':
        return { ...filters, buildYearMin: null, buildYearMax: null };
    }

    return filters;
  }

  private formatFilterRange(minValue: number | null, maxValue: number | null, unit = ''): string {
    const formattedMin = this.formatFilterValue(minValue, unit);
    const formattedMax = this.formatFilterValue(maxValue, unit);

    if (formattedMin && formattedMax) {
      return `${formattedMin} - ${formattedMax}`;
    }

    if (formattedMin) {
      return `from ${formattedMin}`;
    }

    if (formattedMax) {
      return `up to ${formattedMax}`;
    }

    return '-';
  }

  private formatFilterValue(value: number | null, unit = ''): string {
    if (value === null) {
      return '';
    }

    const formattedNumber = new Intl.NumberFormat('pl-PL', {
      maximumFractionDigits: 0
    }).format(value);

    return unit ? `${formattedNumber} ${unit}` : formattedNumber;
  }

  private transactionHeadingLabel(transactionType: PropertyTransactionType): string {
    return transactionType === 'SALE' ? 'for sale' : 'for rent';
  }

  private transactionBreadcrumbLabel(transactionType: PropertyTransactionType): string {
    return transactionType === 'SALE' ? 'For sale' : 'For rent';
  }

  private scopeRouteLink(): string[] {
    return this.isManageView ? ['/properties/manage'] : ['/properties'];
  }

  private manageSortStateFor(column: 'id' | 'name' | 'updated' | 'price' | 'status'): { active: boolean; direction: 'asc' | 'desc' | null } {
    const ascOption = this.manageSortOptionFor(column, 'asc');
    const descOption = this.manageSortOptionFor(column, 'desc');

    if (this.sortOption === ascOption) {
      return { active: true, direction: 'asc' };
    }

    if (this.sortOption === descOption) {
      return { active: true, direction: 'desc' };
    }

    return { active: false, direction: null };
  }

  private manageSortOptionFor(column: 'id' | 'name' | 'updated' | 'price' | 'status', direction: 'asc' | 'desc'): PropertySortOption {
    switch (column) {
      case 'id':
        return direction === 'asc' ? 'id-asc' : 'id-desc';
      case 'name':
        return direction === 'asc' ? 'name-asc' : 'name-desc';
      case 'updated':
        return direction === 'asc' ? 'date-asc' : 'date-desc';
      case 'price':
        return direction === 'asc' ? 'price-asc' : 'price-desc';
      case 'status':
        return direction === 'asc' ? 'status-asc' : 'status-desc';
    }
  }

  private normalizeStatuses(statuses: readonly PropertyStatus[]): PropertyStatus[] {
    const uniqueStatuses = this.statuses.filter((status) => statuses.includes(status));
    return uniqueStatuses.length === this.statuses.length ? [] : uniqueStatuses;
  }

  private shouldOpenManageActionsUpward(event?: MouseEvent): boolean {
    const currentTarget = event?.currentTarget;

    if (!(currentTarget instanceof HTMLElement)) {
      return false;
    }

    const triggerRect = currentTarget.getBoundingClientRect();
    const estimatedPanelHeight = 148;
    const spaceBelow = window.innerHeight - triggerRect.bottom;
    const spaceAbove = triggerRect.top;

    return spaceBelow < estimatedPanelHeight && spaceAbove > spaceBelow;
  }

  private resetListingState(): void {
    this.properties = [];
    this.totalItems = 0;
    this.totalPages = 0;
    this.hasPreviousPage = false;
    this.hasNextPage = false;
    this.isLoading = false;
  }

  private updateSelectedPropertiesStatus(nextStatus: PropertyStatus): void {
    const selectedProperties = this.properties.filter((property) => this.selectedPropertyIds.has(property.id));

    if (!selectedProperties.length) {
      return;
    }

    this.isBulkActionPending = true;
    this.errorMessage = '';
    selectedProperties.forEach((property) => this.pendingStatusPropertyIds.add(property.id));

    forkJoin(
      selectedProperties.map((property) =>
        this.propertyApiService.updateProperty(property.id, this.toPropertyFormPayload(property, { status: nextStatus }))
      )
    )
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (updatedProperties) => {
          updatedProperties.forEach((property) => this.replaceProperty(property));
          selectedProperties.forEach((property) => this.pendingStatusPropertyIds.delete(property.id));
          this.bulkActionValue = '';
          this.isBulkActionPending = false;
          this.clearSelection();
        },
        error: () => {
          selectedProperties.forEach((property) => this.pendingStatusPropertyIds.delete(property.id));
          this.isBulkActionPending = false;
          this.errorMessage = 'Could not update selected listings. Please try again.';
        }
      });
  }

  private updateSelectedPropertiesFeatured(featured: boolean): void {
    const selectedProperties = this.properties.filter((property) => this.selectedPropertyIds.has(property.id));

    if (!selectedProperties.length) {
      return;
    }

    this.isBulkActionPending = true;
    this.errorMessage = '';
    selectedProperties.forEach((property) => this.pendingFeaturePropertyIds.add(property.id));

    forkJoin(
      selectedProperties.map((property) =>
        this.propertyApiService.updateProperty(property.id, this.toPropertyFormPayload(property, { featured }))
      )
    )
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (updatedProperties) => {
          updatedProperties.forEach((property) => this.replaceProperty(property));
          selectedProperties.forEach((property) => this.pendingFeaturePropertyIds.delete(property.id));
          this.bulkActionValue = '';
          this.isBulkActionPending = false;
          this.clearSelection();
        },
        error: () => {
          selectedProperties.forEach((property) => this.pendingFeaturePropertyIds.delete(property.id));
          this.isBulkActionPending = false;
          this.errorMessage = 'Could not update featured listings. Please try again.';
        }
      });
  }

  private deleteSelectedProperties(): void {
    const selectedProperties = this.properties.filter((property) => this.selectedPropertyIds.has(property.id));

    if (!selectedProperties.length) {
      return;
    }

    const shouldDelete = window.confirm(`Delete ${selectedProperties.length} selected listing(s)?`);
    if (!shouldDelete) {
      return;
    }

    this.isBulkActionPending = true;
    this.errorMessage = '';
    selectedProperties.forEach((property) => this.pendingDeletePropertyIds.add(property.id));

    forkJoin(selectedProperties.map((property) => this.propertyApiService.deleteProperty(property.id)))
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          selectedProperties.forEach((property) => this.pendingDeletePropertyIds.delete(property.id));
          this.bulkActionValue = '';
          this.isBulkActionPending = false;
          this.clearSelection();
          this.loadProperties();
        },
        error: () => {
          selectedProperties.forEach((property) => this.pendingDeletePropertyIds.delete(property.id));
          this.isBulkActionPending = false;
          this.errorMessage = 'Could not delete selected listings. Please try again.';
        }
      });
  }

  private syncSelectionWithVisibleProperties(): void {
    const visiblePropertyIds = new Set(this.properties.map((property) => property.id));

    for (const selectedId of [...this.selectedPropertyIds]) {
      if (!visiblePropertyIds.has(selectedId)) {
        this.selectedPropertyIds.delete(selectedId);
      }
    }
  }

  private replaceProperty(updatedProperty: Property): void {
    this.properties = this.properties.map((property) => property.id === updatedProperty.id ? updatedProperty : property);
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

  private restoreViewMode(): PropertyListViewMode {
    try {
      return window.localStorage.getItem(VIEW_MODE_STORAGE_KEY) === 'list' ? 'list' : 'cards';
    } catch {
      return 'cards';
    }
  }

  private supportsListLayout(): boolean {
    try {
      return window.innerWidth >= LIST_VIEW_MIN_WIDTH;
    } catch {
      return true;
    }
  }

  private supportsDesktopFilters(): boolean {
    try {
      return window.innerWidth >= DESKTOP_FILTERS_MIN_WIDTH;
    } catch {
      return true;
    }
  }

  private currentGalleryImageIndex(property: Property): number {
    return this.cardImageIndexByPropertyId.get(property.id) ?? 0;
  }

  private scheduleCardCarouselInit(): void {
    if (this.cardEmblaInitTimer) {
      clearTimeout(this.cardEmblaInitTimer);
    }

    this.cardEmblaInitTimer = setTimeout(() => this.initCardCarousels());
  }

  private initCardCarousels(): void {
    this.destroyCardCarousels();

    if (!this.cardViewportRefs?.length) {
      return;
    }

    for (const viewportRef of this.cardViewportRefs.toArray()) {
      const viewport = viewportRef.nativeElement;
      const propertyId = Number(viewport.dataset['propertyId']);

      if (!Number.isFinite(propertyId)) {
        continue;
      }

      const property = this.properties.find((candidate) => candidate.id === propertyId);

      if (!property || !this.hasMultipleImages(property)) {
        this.cardImageIndexByPropertyId.set(propertyId, 0);
        continue;
      }

      const embla = EmblaCarousel(viewport, {
        ...this.cardEmblaOptions,
        loop: this.hasMultipleImages(property)
      });

      const syncSelectedImage = (): void => {
        this.cardImageIndexByPropertyId.set(propertyId, embla.selectedScrollSnap());
      };

      embla.on('select', syncSelectedImage);
      embla.on('reInit', syncSelectedImage);
      embla.scrollTo(this.currentGalleryImageIndex(property), true);
      syncSelectedImage();

      this.cardEmblaByPropertyId.set(propertyId, embla);
    }
  }

  private destroyCardCarousels(): void {
    for (const embla of this.cardEmblaByPropertyId.values()) {
      embla.destroy();
    }

    this.cardEmblaByPropertyId.clear();
  }

  private toggleDocumentScroll(shouldLock: boolean): void {
    this.document.body.style.overflow = shouldLock ? 'hidden' : '';
  }

  private toggleMobileFiltersTopbarVisibility(isHidden: boolean): void {
    this.document.body.classList.toggle(MOBILE_FILTERS_OPEN_BODY_CLASS, isHidden);
  }
}
