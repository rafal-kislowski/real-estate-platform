import { CommonModule, DOCUMENT, Location } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, HostListener, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { AbstractControl, FormArray, FormBuilder, FormControl, ReactiveFormsModule, ValidationErrors, ValidatorFn, Validators } from '@angular/forms';
import type { PropertyType } from '../models/property-taxonomy';
import { UiSelectComponent, type UiSelectOption } from '../../../shared/components/ui-select.component';

import {
  ApiErrorResponse,
  PROPERTY_FLOOR_CATEGORIES,
  PROPERTY_FLOOR_CATEGORY_LABELS,
  PROPERTY_PLOT_PURPOSES,
  PROPERTY_PLOT_PURPOSE_LABELS,
  type PropertyFloorCategory,
  type PropertyPlotPurpose,
  PropertyFormPayload
} from '../models/property.model';
import { PROPERTY_STATUSES, PROPERTY_STATUS_LABELS, PropertyStatus } from '../models/property-status';
import {
  PROPERTY_TRANSACTION_TYPES,
  PROPERTY_TRANSACTION_TYPE_LABELS,
  PropertyTransactionType
} from '../models/property-transaction-type';
import {
  PROPERTY_MARKET_TYPES,
  PROPERTY_MARKET_TYPE_LABELS,
  PROPERTY_TYPES,
  PROPERTY_TYPE_LABELS,
  PropertyMarketType
} from '../models/property-taxonomy';
import {
  buildPropertyPath,
  formatLocation,
  getPropertyImageUrl,
  getPropertyImageUrls,
  parsePropertyIdFromSlug
} from '../models/property-visuals';
import { PropertyApiService } from '../services/property-api.service';

type ImageAssetMeta = {
  name: string;
  sizeLabel: string;
};

function enumSelectOptions<T extends string>(
  values: readonly T[],
  labels: Record<T, string>
): UiSelectOption<T>[] {
  return values.map((value) => ({
    value,
    label: labels[value]
  }));
}

function coordinatesPairValidator(): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const latitude = control.get('latitude')?.value;
    const longitude = control.get('longitude')?.value;
    const hasLatitude = latitude !== null && latitude !== '';
    const hasLongitude = longitude !== null && longitude !== '';

    return hasLatitude === hasLongitude ? null : { coordinatePair: true };
  };
}

@Component({
  selector: 'app-property-form-page',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, UiSelectComponent],
  templateUrl: './property-form-page.component.html',
  styleUrl: './property-form-page.component.scss'
})
export class PropertyFormPageComponent {
  private readonly document = inject(DOCUMENT);
  private readonly location = inject(Location);
  private readonly formBuilder = inject(FormBuilder);
  private readonly propertyApiService = inject(PropertyApiService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  readonly propertySlug = this.route.snapshot.paramMap.get('slug');
  readonly propertyId = parsePropertyIdFromSlug(this.propertySlug);
  readonly isEditMode = Number.isFinite(this.propertyId);
  readonly statuses = PROPERTY_STATUSES;
  readonly statusLabels = PROPERTY_STATUS_LABELS;
  readonly propertyTypes = PROPERTY_TYPES;
  readonly propertyTypeLabels = PROPERTY_TYPE_LABELS;
  readonly marketTypes = PROPERTY_MARKET_TYPES;
  readonly marketTypeLabels = PROPERTY_MARKET_TYPE_LABELS;
  readonly transactionTypes = PROPERTY_TRANSACTION_TYPES;
  readonly transactionTypeLabels = PROPERTY_TRANSACTION_TYPE_LABELS;
  readonly floorCategories = PROPERTY_FLOOR_CATEGORIES;
  readonly floorCategoryLabels = PROPERTY_FLOOR_CATEGORY_LABELS;
  readonly plotPurposes = PROPERTY_PLOT_PURPOSES;
  readonly plotPurposeLabels = PROPERTY_PLOT_PURPOSE_LABELS;
  readonly currentYear = new Date().getFullYear();
  readonly propertyTypeOptions = enumSelectOptions(this.propertyTypes, this.propertyTypeLabels);
  readonly marketTypeOptions = enumSelectOptions(this.marketTypes, this.marketTypeLabels);
  readonly transactionTypeOptions = enumSelectOptions(this.transactionTypes, this.transactionTypeLabels);
  readonly statusOptions = enumSelectOptions(this.statuses, this.statusLabels);
  readonly plotPurposeOptions: UiSelectOption[] = [
    { value: '', label: 'Select purpose' },
    ...enumSelectOptions(this.plotPurposes, this.plotPurposeLabels)
  ];
  readonly floorCategoryOptions = enumSelectOptions(this.floorCategories, this.floorCategoryLabels);

  readonly form = this.formBuilder.group({
    title: this.formBuilder.nonNullable.control('', [Validators.required, Validators.maxLength(120)]),
    country: this.formBuilder.nonNullable.control('', [Validators.required, Validators.maxLength(80)]),
    city: this.formBuilder.nonNullable.control('', [Validators.required, Validators.maxLength(80)]),
    region: this.formBuilder.nonNullable.control('', [Validators.maxLength(120)]),
    street: this.formBuilder.nonNullable.control('', [Validators.maxLength(160)]),
    latitude: this.formBuilder.control<number | null>(null, [Validators.min(-90), Validators.max(90)]),
    longitude: this.formBuilder.control<number | null>(null, [Validators.min(-180), Validators.max(180)]),
    price: this.formBuilder.nonNullable.control(0, [Validators.required, Validators.min(1)]),
    area: this.formBuilder.nonNullable.control(0, [Validators.required, Validators.min(1)]),
    rooms: this.formBuilder.control<number | null>(1, [Validators.required, Validators.min(1)]),
    bathrooms: this.formBuilder.control<number | null>(1, [Validators.required, Validators.min(1)]),
    plotPurpose: this.formBuilder.control<PropertyPlotPurpose | ''>(''),
    plotWidth: this.formBuilder.control<number | null>(null),
    plotLength: this.formBuilder.control<number | null>(null),
    buildYear: this.formBuilder.control<number | null>(null, [Validators.min(1800), Validators.max(this.currentYear + 1)]),
    floorCategory: this.formBuilder.control<PropertyFloorCategory | null>(null),
    floorNumber: this.formBuilder.control<number | null>(null),
    totalFloors: this.formBuilder.control<number | null>(null),
    description: this.formBuilder.nonNullable.control('', [Validators.required, Validators.maxLength(2000)]),
    imageUrls: this.formBuilder.array([]),
    propertyType: this.formBuilder.nonNullable.control('APARTMENT' as PropertyType, [Validators.required]),
    marketType: this.formBuilder.nonNullable.control('SECONDARY' as PropertyMarketType, [Validators.required]),
    transactionType: this.formBuilder.nonNullable.control('SALE' as PropertyTransactionType, [Validators.required]),
    featured: this.formBuilder.nonNullable.control(false),
    status: this.formBuilder.nonNullable.control('ACTIVE' as PropertyStatus, [Validators.required])
  }, {
    validators: [coordinatesPairValidator()]
  });

  isSaving = false;
  isLoading = this.isEditMode;
  errorMessage = '';
  validationErrors: Record<string, string> = {};
  draggedImageIndex: number | null = null;
  dragOverImageIndex: number | null = null;
  activeImageEditorIndex: number | null = null;
  readonly imageAssetMeta: Array<ImageAssetMeta | null> = [null];

  get imageUrlsArray(): FormArray {
    return this.form.controls.imageUrls;
  }

  constructor() {
    this.destroyRef.onDestroy(() => {
      this.toggleDocumentScroll(false);
    });

    this.form.controls.propertyType.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((propertyType) => {
        this.applyPropertyTypeRules(propertyType);
      });

    this.form.controls.floorCategory.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        this.applyPropertyTypeRules(this.form.controls.propertyType.value);
      });

    this.applyPropertyTypeRules(this.form.controls.propertyType.value);

    if (this.isEditMode) {
      this.loadProperty(this.propertyId);
    }
  }

  isPlotSelected(): boolean {
    return this.form.controls.propertyType.value === 'PLOT';
  }

  hasBuildYearField(): boolean {
    return this.form.controls.propertyType.value !== 'PLOT';
  }

  hasPlotFields(): boolean {
    return this.form.controls.propertyType.value === 'PLOT';
  }

  hasFloorFields(): boolean {
    const propertyType = this.form.controls.propertyType.value;
    return propertyType === 'APARTMENT' || propertyType === 'COMMERCIAL';
  }

  usesNumberedFloor(): boolean {
    return this.form.controls.floorCategory.value === 'STANDARD';
  }

  addImageField(initialValue = ''): void {
    if (this.imageUrlsArray.length >= 12) {
      return;
    }

    this.imageUrlsArray.push(this.createImageControl(initialValue));
    this.imageAssetMeta.push(this.createRemoteMeta(initialValue));
  }

  removeImageField(index: number): void {
    this.imageUrlsArray.removeAt(index);
    this.imageAssetMeta.splice(index, 1);

    if (this.activeImageEditorIndex === index) {
      this.closeImageEditor();
    } else if (this.activeImageEditorIndex !== null && this.activeImageEditorIndex > index) {
      this.activeImageEditorIndex -= 1;
    }
  }

  handleImageDragStart(index: number): void {
    this.draggedImageIndex = index;
    this.dragOverImageIndex = null;
  }

  handleImageDragOver(index: number): void {
    this.dragOverImageIndex = index;
  }

  handleImageDrop(targetIndex: number): void {
    if (this.draggedImageIndex === null || this.draggedImageIndex === targetIndex) {
      this.draggedImageIndex = null;
      this.dragOverImageIndex = null;
      return;
    }

    this.moveImage(this.draggedImageIndex, targetIndex);
    this.draggedImageIndex = null;
    this.dragOverImageIndex = null;
  }

  handleImageDragEnd(): void {
    this.draggedImageIndex = null;
    this.dragOverImageIndex = null;
  }

  previewImageAt(index: number): string {
    const imageUrl = this.imageUrlsArray.at(index)?.value?.trim();
    return imageUrl || this.previewPrimaryImageUrl();
  }

  galleryFieldError(index: number): string {
    const control = this.imageUrlsArray.at(index);
    if (!control.touched || !control.errors) {
      return '';
    }

    if (control.errors['maxlength']) {
      return 'This value is too long.';
    }

    if (control.errors['imageLoad']) {
      return 'Image could not be loaded from this URL.';
    }

    return '';
  }

  hasImageAt(index: number): boolean {
    return !!this.imageUrlsArray.at(index)?.value?.trim();
  }

  openImageEditor(index: number): void {
    this.activeImageEditorIndex = index;
    this.toggleDocumentScroll(true);
  }

  closeImageEditor(): void {
    this.activeImageEditorIndex = null;
    this.toggleDocumentScroll(false);
  }

  addImageFieldAndOpenEditor(): void {
    if (this.imageUrlsArray.length >= 12) {
      return;
    }

    this.addImageField();
    this.openImageEditor(this.imageUrlsArray.length - 1);
  }

  editorImageControl(): FormControl<string> | null {
    if (this.activeImageEditorIndex === null) {
      return null;
    }

    return this.imageUrlsArray.at(this.activeImageEditorIndex) as FormControl<string>;
  }

  editorImagePreviewUrl(): string {
    if (this.activeImageEditorIndex === null) {
      return this.previewPrimaryImageUrl();
    }

    return this.previewImageAt(this.activeImageEditorIndex);
  }

  editorImageMeta(): ImageAssetMeta | null {
    if (this.activeImageEditorIndex === null) {
      return null;
    }

    return this.imageAssetMeta[this.activeImageEditorIndex] ?? this.createRemoteMeta(this.getImageControl(this.activeImageEditorIndex).value);
  }

  async refreshImageMeta(index: number): Promise<void> {
    const imageUrl = this.getImageControl(index).value.trim();

    if (!imageUrl) {
      this.imageAssetMeta[index] = null;
      this.clearImageLoadError(this.getImageControl(index));
      return;
    }

    this.imageAssetMeta[index] = this.createRemoteMeta(imageUrl);
    await this.validateImageControl(index);
  }

  async submit(): Promise<void> {
    this.errorMessage = '';
    this.validationErrors = {};

    const areImagesValid = await this.validateAllImageControls();

    if (this.form.invalid || !areImagesValid) {
      this.form.markAllAsTouched();
      return;
    }

    this.isSaving = true;
    const payload = this.buildPayload();
    const request$ = this.isEditMode
      ? this.propertyApiService.updateProperty(Number(this.propertyId), payload)
      : this.propertyApiService.createProperty(payload);

    request$
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (property) => {
          void this.router.navigate(buildPropertyPath(property));
        },
        error: (error: HttpErrorResponse) => {
          this.isSaving = false;
          this.handleHttpError(error);
        }
      });
  }

  goBack(): void {
    if (window.history.length > 1) {
      this.location.back();
      return;
    }

    if (this.isEditMode && this.propertySlug) {
      void this.router.navigate(['/properties', this.propertySlug]);
      return;
    }

    void this.router.navigate(['/properties']);
  }

  fieldError(fieldName: Exclude<keyof typeof this.form.controls, 'imageUrls'>): string {
    const control = this.form.controls[fieldName];

    if (this.validationErrors[fieldName]) {
      return this.validationErrors[fieldName];
    }

    if (!control.touched || !control.errors) {
      if ((fieldName === 'latitude' || fieldName === 'longitude') && this.hasCoordinatePairError()) {
        return 'Provide both latitude and longitude to enable the map.';
      }

      return '';
    }

    if (control.errors['required']) {
      return 'This field is required.';
    }

    if (control.errors['maxlength']) {
      return 'This value is too long.';
    }

    if (control.errors['min']) {
      if (fieldName === 'buildYear') {
        return 'Build year is too low.';
      }

      if (fieldName === 'latitude') {
        return 'Latitude must be between -90 and 90.';
      }

      if (fieldName === 'longitude') {
        return 'Longitude must be between -180 and 180.';
      }

      return 'Value must be greater than 0.';
    }

    if (control.errors['max']) {
      if (fieldName === 'buildYear') {
        return 'Build year is too high.';
      }

      if (fieldName === 'latitude') {
        return 'Latitude must be between -90 and 90.';
      }

      if (fieldName === 'longitude') {
        return 'Longitude must be between -180 and 180.';
      }

      return 'Value is too high.';
    }

    return '';
  }

  previewImageUrls(): string[] {
    const propertyId = Number.isFinite(this.propertyId) ? this.propertyId : 0;
    const imageUrls = this.normalizedImageUrls();

    return getPropertyImageUrls({
      id: propertyId,
      imageUrl: imageUrls[0] ?? '',
      imageUrls
    });
  }

  previewPrimaryImageUrl(): string {
    const propertyId = Number.isFinite(this.propertyId) ? this.propertyId : 0;
    const imageUrls = this.normalizedImageUrls();

    return getPropertyImageUrl({
      id: propertyId,
      imageUrl: imageUrls[0] ?? '',
      imageUrls
    });
  }

  previewLocation(): string {
    return formatLocation({
      country: this.form.controls.country.value || 'Country',
      city: this.form.controls.city.value || 'City',
      region: this.form.controls.region.value || null,
      street: this.form.controls.street.value || null
    });
  }

  @HostListener('document:keydown.escape')
  handleEscape(): void {
    if (this.activeImageEditorIndex !== null) {
      this.closeImageEditor();
    }
  }

  private createImageControl(initialValue = '') {
    return this.formBuilder.nonNullable.control(initialValue, [Validators.maxLength(500)]);
  }

  private async validateAllImageControls(): Promise<boolean> {
    const validationResults = await Promise.all(
      this.imageUrlsArray.controls.map((_, index) => this.validateImageControl(index))
    );

    return validationResults.every(Boolean);
  }

  private async validateImageControl(index: number): Promise<boolean> {
    const control = this.getImageControl(index);
    const imageUrl = control.value.trim();

    if (!imageUrl) {
      this.clearImageLoadError(control);
      return true;
    }

    const isLoadable = await this.canLoadImage(imageUrl);

    if (isLoadable) {
      this.clearImageLoadError(control);
      return true;
    }

    this.setImageLoadError(control);
    return false;
  }

  private normalizedImageUrls(): string[] {
    return this.imageUrlsArray.getRawValue()
      .map((imageUrl) => imageUrl.trim())
      .filter(Boolean);
  }

  private buildPayload(): PropertyFormPayload {
    const imageUrls = this.normalizedImageUrls();

    return {
      title: this.form.controls.title.value,
      country: this.form.controls.country.value,
      city: this.form.controls.city.value,
      region: this.form.controls.region.value,
      street: this.form.controls.street.value,
      latitude: this.form.controls.latitude.value,
      longitude: this.form.controls.longitude.value,
      price: this.form.controls.price.value,
      area: this.form.controls.area.value,
      rooms: this.form.controls.rooms.value,
      bathrooms: this.form.controls.bathrooms.value,
      plotPurpose: this.form.controls.plotPurpose.value || null,
      plotWidth: this.form.controls.plotWidth.value,
      plotLength: this.form.controls.plotLength.value,
      buildYear: this.form.controls.buildYear.value,
      floorCategory: this.form.controls.floorCategory.value,
      floorNumber: this.form.controls.floorNumber.value,
      totalFloors: this.form.controls.totalFloors.value,
      description: this.form.controls.description.value,
      imageUrl: imageUrls[0] ?? '',
      imageUrls,
      propertyType: this.form.controls.propertyType.value,
      marketType: this.form.controls.marketType.value,
      transactionType: this.form.controls.transactionType.value,
      featured: this.form.controls.featured.value,
      status: this.form.controls.status.value
    };
  }

  private moveImage(sourceIndex: number, targetIndex: number): void {
    const sourceControl = this.imageUrlsArray.at(sourceIndex);
    const targetControl = this.imageUrlsArray.at(targetIndex);
    const sourceMeta = this.imageAssetMeta[sourceIndex] ?? null;
    const targetMeta = this.imageAssetMeta[targetIndex] ?? null;

    this.imageUrlsArray.setControl(sourceIndex, targetControl);
    this.imageUrlsArray.setControl(targetIndex, sourceControl);
    this.imageAssetMeta[sourceIndex] = targetMeta;
    this.imageAssetMeta[targetIndex] = sourceMeta;
    this.imageUrlsArray.markAsDirty();

    if (this.activeImageEditorIndex === sourceIndex) {
      this.activeImageEditorIndex = targetIndex;
      return;
    }

    if (this.activeImageEditorIndex === targetIndex) {
      this.activeImageEditorIndex = sourceIndex;
    }
  }

  private loadProperty(id: number): void {
    this.propertyApiService.getProperty(id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (property) => {
          const imageUrls = property.imageUrls?.length ? property.imageUrls : (property.imageUrl ? [property.imageUrl] : []);

          this.form.patchValue({
            title: property.title,
            country: property.country,
            city: property.city,
            region: property.region ?? '',
            street: property.street ?? '',
            latitude: property.latitude ?? null,
            longitude: property.longitude ?? null,
            price: property.price,
            area: property.area,
            rooms: property.rooms ?? null,
            bathrooms: property.bathrooms ?? null,
            plotPurpose: this.normalizePlotPurpose(property.plotPurpose),
            plotWidth: property.plotWidth ?? null,
            plotLength: property.plotLength ?? null,
            buildYear: property.buildYear ?? null,
            floorCategory: property.floorCategory ?? null,
            floorNumber: property.floorNumber ?? null,
            totalFloors: property.totalFloors ?? null,
            description: property.description,
            propertyType: property.propertyType,
            marketType: property.marketType,
            transactionType: property.transactionType,
            featured: property.featured,
            status: property.status
          });

          this.imageUrlsArray.clear();
          this.imageAssetMeta.length = 0;
          imageUrls.forEach((imageUrl) => this.imageUrlsArray.push(this.createImageControl(imageUrl)));
          imageUrls.forEach((imageUrl) => this.imageAssetMeta.push(this.createRemoteMeta(imageUrl)));

          this.isLoading = false;
        },
        error: () => {
          this.errorMessage = 'Could not load the property for editing.';
          this.isLoading = false;
        }
      });
  }

  private handleHttpError(error: HttpErrorResponse): void {
    const apiError = error.error as ApiErrorResponse | undefined;
    this.errorMessage = apiError?.message ?? 'Could not save the property.';
    this.validationErrors = apiError?.validationErrors ?? {};
  }

  private applyPropertyTypeRules(propertyType: PropertyType): void {
    const roomsControl = this.form.controls.rooms;
    const bathroomsControl = this.form.controls.bathrooms;
    const plotPurposeControl = this.form.controls.plotPurpose;
    const plotWidthControl = this.form.controls.plotWidth;
    const plotLengthControl = this.form.controls.plotLength;
    const buildYearControl = this.form.controls.buildYear;
    const floorCategoryControl = this.form.controls.floorCategory;
    const floorNumberControl = this.form.controls.floorNumber;
    const totalFloorsControl = this.form.controls.totalFloors;

    if (propertyType === 'PLOT') {
      roomsControl.setValue(null, { emitEvent: false });
      bathroomsControl.setValue(null, { emitEvent: false });
      plotPurposeControl.setValidators([Validators.maxLength(120)]);
      plotWidthControl.setValidators([Validators.min(0.01)]);
      plotLengthControl.setValidators([Validators.min(0.01)]);
      buildYearControl.setValue(null, { emitEvent: false });
      roomsControl.clearValidators();
      bathroomsControl.clearValidators();
    } else {
      plotPurposeControl.setValue('', { emitEvent: false });
      plotWidthControl.setValue(null, { emitEvent: false });
      plotLengthControl.setValue(null, { emitEvent: false });
      plotPurposeControl.clearValidators();
      plotWidthControl.clearValidators();
      plotLengthControl.clearValidators();
      roomsControl.setValidators([Validators.required, Validators.min(1)]);
      bathroomsControl.setValidators([Validators.required, Validators.min(1)]);

      if (roomsControl.value === null || roomsControl.value < 1) {
        roomsControl.setValue(1, { emitEvent: false });
      }

      if (bathroomsControl.value === null || bathroomsControl.value < 1) {
        bathroomsControl.setValue(1, { emitEvent: false });
      }
    }

    if (propertyType === 'APARTMENT' || propertyType === 'COMMERCIAL') {
      floorCategoryControl.setValidators([Validators.required]);
      totalFloorsControl.setValidators([Validators.required, Validators.min(1)]);

      if (!floorCategoryControl.value) {
        floorCategoryControl.setValue('STANDARD', { emitEvent: false });
      }

      if (totalFloorsControl.value === null || totalFloorsControl.value < 1) {
        totalFloorsControl.setValue(1, { emitEvent: false });
      }

      if (floorCategoryControl.value === 'STANDARD') {
        floorNumberControl.setValidators([Validators.required, Validators.min(1)]);
        if (floorNumberControl.value === null || floorNumberControl.value < 1) {
          floorNumberControl.setValue(1, { emitEvent: false });
        }
      } else {
        floorNumberControl.setValue(null, { emitEvent: false });
        floorNumberControl.clearValidators();
      }
    } else {
      floorCategoryControl.setValue(null, { emitEvent: false });
      floorNumberControl.setValue(null, { emitEvent: false });
      totalFloorsControl.setValue(null, { emitEvent: false });
      floorCategoryControl.clearValidators();
      floorNumberControl.clearValidators();
      totalFloorsControl.clearValidators();
    }

    roomsControl.updateValueAndValidity({ emitEvent: false });
    bathroomsControl.updateValueAndValidity({ emitEvent: false });
    plotPurposeControl.updateValueAndValidity({ emitEvent: false });
    plotWidthControl.updateValueAndValidity({ emitEvent: false });
    plotLengthControl.updateValueAndValidity({ emitEvent: false });
    buildYearControl.updateValueAndValidity({ emitEvent: false });
    floorCategoryControl.updateValueAndValidity({ emitEvent: false });
    floorNumberControl.updateValueAndValidity({ emitEvent: false });
    totalFloorsControl.updateValueAndValidity({ emitEvent: false });
  }

  private getImageControl(index: number): FormControl<string> {
    return this.imageUrlsArray.at(index) as FormControl<string>;
  }

  private hasCoordinatePairError(): boolean {
    return !!this.form.errors?.['coordinatePair'] && (
      this.form.controls.latitude.touched ||
      this.form.controls.longitude.touched
    );
  }

  private setImageLoadError(control: FormControl<string>): void {
    control.setErrors({
      ...(control.errors ?? {}),
      imageLoad: true
    });
  }

  private clearImageLoadError(control: FormControl<string>): void {
    if (!control.errors?.['imageLoad']) {
      return;
    }

    const { imageLoad, ...remainingErrors } = control.errors;
    void imageLoad;
    control.setErrors(Object.keys(remainingErrors).length ? remainingErrors : null);
  }

  private createRemoteMeta(imageUrl: string): ImageAssetMeta | null {
    const normalizedUrl = imageUrl.trim();
    if (!normalizedUrl) {
      return null;
    }

    try {
      const parsedUrl = new URL(normalizedUrl);
      const fileName = parsedUrl.pathname.split('/').filter(Boolean).pop() || parsedUrl.hostname;
      return {
        name: decodeURIComponent(fileName),
        sizeLabel: '-'
      };
    } catch {
      return {
        name: 'Manual URL',
        sizeLabel: '-'
      };
    }
  }

  private canLoadImage(imageUrl: string): Promise<boolean> {
    return new Promise((resolve) => {
      const image = new Image();
      let settled = false;

      const finalize = (result: boolean) => {
        if (settled) {
          return;
        }

        settled = true;
        window.clearTimeout(timeoutId);
        image.onload = null;
        image.onerror = null;
        resolve(result);
      };

      const timeoutId = window.setTimeout(() => finalize(false), 5000);

      image.onload = () => finalize(true);
      image.onerror = () => finalize(false);
      image.src = imageUrl;
    });
  }

  private toggleDocumentScroll(shouldLock: boolean): void {
    this.document.body.style.overflow = shouldLock ? 'hidden' : '';
  }

  private normalizePlotPurpose(plotPurpose: string | null): PropertyPlotPurpose | '' {
    if (!plotPurpose) {
      return '';
    }

    return this.plotPurposes.includes(plotPurpose as PropertyPlotPurpose)
      ? (plotPurpose as PropertyPlotPurpose)
      : '';
  }
}
