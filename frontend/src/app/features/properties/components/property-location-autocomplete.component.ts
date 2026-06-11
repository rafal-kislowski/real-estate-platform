import { CommonModule } from '@angular/common';
import {
  ChangeDetectorRef,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  HostBinding,
  HostListener,
  Input,
  forwardRef,
  inject
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { catchError, of, take } from 'rxjs';

import { PropertyLocationSuggestion, PropertyLocationSuggestionType } from '../models/property-location-suggestion.model';
import { PropertyApiService } from '../services/property-api.service';

@Component({
  selector: 'app-property-location-autocomplete',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="property-location-autocomplete" [class.property-location-autocomplete--open]="isOpen">
      <input
        type="text"
        class="property-location-autocomplete__input"
        [value]="inputValue"
        [disabled]="isDisabled"
        [placeholder]="placeholder"
        [attr.aria-label]="ariaLabel || null"
        [attr.aria-expanded]="showPanel()"
        [attr.aria-controls]="showPanel() ? panelId : null"
        [attr.aria-activedescendant]="activeDescendantId()"
        aria-autocomplete="list"
        aria-haspopup="listbox"
        autocomplete="off"
        role="combobox"
        (focus)="handleFocus()"
        (input)="handleInput($event)"
        (keydown)="handleKeydown($event)"
      />

      @if (showPanel()) {
        <div class="property-location-autocomplete__panel" [id]="panelId" role="listbox">
          @if (isLoading) {
            <div class="property-location-autocomplete__state">Searching locations...</div>
          } @else if (suggestions.length) {
            @for (suggestion of suggestions; track suggestion.type + '-' + suggestion.value; let index = $index) {
              <button
                type="button"
                class="property-location-autocomplete__option"
                [id]="optionId(index)"
                role="option"
                [class.property-location-autocomplete__option--active]="index === activeIndex"
                [attr.aria-selected]="index === activeIndex"
                (mousemove)="setActiveIndex(index)"
                (click)="selectSuggestion(suggestion)"
              >
                <span class="property-location-autocomplete__option-copy">
                  <span class="property-location-autocomplete__option-head">
                    <span class="property-location-autocomplete__option-label">{{ suggestion.value }}</span>
                  </span>
                  @if (suggestion.context) {
                    <span class="property-location-autocomplete__option-context">{{ suggestion.context }}</span>
                  }
                </span>
                <span class="property-location-autocomplete__option-type">{{ typeLabelFor(suggestion.type) }}</span>
              </button>
            }
          } @else {
            <div class="property-location-autocomplete__state">No matching locations found.</div>
          }
        </div>
      }
    </div>
  `,
  styles: [`
    :host {
      display: block;
      min-width: 0;
      width: 100%;
    }

    .property-location-autocomplete {
      position: relative;
      width: 100%;
    }

    .property-location-autocomplete--open {
      z-index: 75;
    }

    .property-location-autocomplete__input {
      width: 100%;
      min-height: 3.3rem;
      padding: 0.9rem 1rem;
      border: 1px solid var(--property-location-autocomplete-border-color, rgba(255, 255, 255, 0.14));
      border-radius: 1rem;
      background: rgba(255, 255, 255, 0.96);
      color: #172033;
      font: inherit;
      font-size: 0.97rem;
      font-weight: 500;
      box-shadow: 0 10px 24px rgba(2, 12, 20, 0.1);
      transition: border-color 0.2s ease, box-shadow 0.2s ease;
    }

    .property-location-autocomplete__input::placeholder {
      color: #64748b;
    }

    .property-location-autocomplete__input:focus {
      outline: none;
      border-color: var(--property-location-autocomplete-border-active-color, rgba(197, 154, 107, 0.5));
      box-shadow: 0 12px 28px rgba(2, 12, 20, 0.16);
    }

    .property-location-autocomplete__input:disabled {
      cursor: not-allowed;
      opacity: 0.75;
    }

    .property-location-autocomplete__panel {
      position: absolute;
      top: calc(100% + 0.5rem);
      left: 0;
      z-index: 85;
      width: 100%;
      max-height: 18rem;
      overflow-y: auto;
      overscroll-behavior: contain;
      padding: 0.4rem;
      border: 1px solid rgba(197, 154, 107, 0.18);
      border-radius: 1.15rem;
      background: #ffffff;
      box-shadow:
        inset 0 1px 0 rgba(255, 255, 255, 0.96),
        0 18px 36px rgba(15, 23, 42, 0.12);
      animation: property-location-autocomplete-panel-in 180ms cubic-bezier(0.22, 1, 0.36, 1);
    }

    .property-location-autocomplete__option {
      display: grid;
      grid-template-columns: minmax(0, 1fr) auto;
      align-items: center;
      gap: 0.85rem;
      width: 100%;
      padding: 0.82rem 0.9rem;
      border: 0;
      border-radius: 0;
      background: transparent;
      color: #172033;
      font: inherit;
      text-align: left;
      cursor: pointer;
      transition: background-color 0.18s ease, transform 0.18s ease;
    }

    .property-location-autocomplete__option + .property-location-autocomplete__option {
      border-top: 1px solid rgba(148, 163, 184, 0.2);
    }

    .property-location-autocomplete__option:hover,
    .property-location-autocomplete__option--active {
      background: var(--color-surface-muted, #f3f7f5);
    }

    .property-location-autocomplete__option-copy {
      display: grid;
      gap: 0.3rem;
      min-width: 0;
    }

    .property-location-autocomplete__option-head {
      display: flex;
      align-items: center;
      min-width: 0;
    }

    .property-location-autocomplete__option-label {
      min-width: 0;
      overflow: hidden;
      font-size: 0.94rem;
      font-weight: 650;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .property-location-autocomplete__option-type {
      align-self: center;
      justify-self: end;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex: 0 0 auto;
      min-height: 1.65rem;
      padding: 0.22rem 0.5rem;
      border-radius: 999px;
      background: rgba(197, 154, 107, 0.12);
      color: #9a6e3c;
      font-size: 0.7rem;
      font-weight: 700;
      letter-spacing: 0.08em;
      line-height: 1;
      text-transform: uppercase;
    }

    .property-location-autocomplete__option-context,
    .property-location-autocomplete__state {
      color: #64748b;
      font-size: 0.82rem;
      line-height: 1.45;
    }

    .property-location-autocomplete__state {
      padding: 0.95rem 0.95rem 0.9rem;
    }

    @keyframes property-location-autocomplete-panel-in {
      from {
        opacity: 0;
        transform: translateY(-6px) scale(0.988);
      }

      to {
        opacity: 1;
        transform: translateY(0) scale(1);
      }
    }
  `],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => PropertyLocationAutocompleteComponent),
      multi: true
    }
  ],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class PropertyLocationAutocompleteComponent implements ControlValueAccessor {
  private static nextPanelId = 0;

  private readonly changeDetectorRef = inject(ChangeDetectorRef);
  private readonly destroyRef = inject(DestroyRef);
  private readonly elementRef = inject(ElementRef<HTMLElement>);
  private readonly propertyApiService = inject(PropertyApiService);

  @HostBinding('style.display') readonly hostDisplay = 'block';
  @HostBinding('style.minWidth') readonly hostMinWidth = '0';
  @HostBinding('style.width') readonly hostWidth = '100%';

  @Input() placeholder = 'City, district or street';
  @Input() ariaLabel = '';
  @Input() minQueryLength = 2;
  @Input() limit = 8;

  readonly panelId = `property-location-autocomplete-panel-${++PropertyLocationAutocompleteComponent.nextPanelId}`;

  inputValue = '';
  suggestions: PropertyLocationSuggestion[] = [];
  isOpen = false;
  isDisabled = false;
  isLoading = false;
  activeIndex = -1;
  private hasCompletedSearch = false;
  private fetchDebounceTimer?: ReturnType<typeof setTimeout>;
  private requestSequence = 0;
  private onChange: (value: string) => void = () => undefined;
  private onTouched: () => void = () => undefined;

  constructor() {
    this.destroyRef.onDestroy(() => {
      this.requestSequence += 1;
      this.clearFetchDebounceTimer();
    });
  }

  writeValue(value: string | null): void {
    this.inputValue = value ?? '';
    this.changeDetectorRef.markForCheck();
  }

  registerOnChange(fn: (value: string) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.isDisabled = isDisabled;
    if (isDisabled) {
      this.closePanel(false);
      return;
    }

    this.changeDetectorRef.markForCheck();
  }

  handleFocus(): void {
    if (this.isDisabled || !this.canRequestSuggestions(this.inputValue)) {
      return;
    }

    if (this.isLoading || this.suggestions.length || this.hasCompletedSearch) {
      this.isOpen = true;
      return;
    }

    this.scheduleSuggestionsFetch(this.inputValue, true);
  }

  handleInput(event: Event): void {
    const target = event.target;
    if (!(target instanceof HTMLInputElement)) {
      return;
    }

    this.inputValue = target.value;
    this.onChange(this.inputValue);
    this.activeIndex = -1;
    this.scheduleSuggestionsFetch(this.inputValue);
  }

  handleKeydown(event: KeyboardEvent): void {
    if (event.key === 'Escape') {
      this.closePanel();
      return;
    }

    if (!this.showPanel() || !this.suggestions.length) {
      if ((event.key === 'ArrowDown' || event.key === 'ArrowUp') && this.canRequestSuggestions(this.inputValue)) {
        this.handleFocus();
        event.preventDefault();
      }
      return;
    }

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      this.activeIndex = this.activeIndex < this.suggestions.length - 1 ? this.activeIndex + 1 : 0;
      return;
    }

    if (event.key === 'ArrowUp') {
      event.preventDefault();
      this.activeIndex = this.activeIndex > 0 ? this.activeIndex - 1 : this.suggestions.length - 1;
      return;
    }

    if (event.key === 'Enter' && this.activeIndex >= 0) {
      event.preventDefault();
      this.selectSuggestion(this.suggestions[this.activeIndex]);
    }
  }

  selectSuggestion(suggestion: PropertyLocationSuggestion): void {
    this.inputValue = suggestion.value;
    this.onChange(this.inputValue);
    this.onTouched();
    this.closePanel(false);
  }

  setActiveIndex(index: number): void {
    this.activeIndex = index;
  }

  typeLabelFor(type: PropertyLocationSuggestionType): string {
    switch (type) {
      case 'CITY':
        return 'City';
      case 'REGION':
        return 'Region';
      case 'STREET':
        return 'Street';
      case 'COUNTRY':
        return 'Country';
    }
  }

  showPanel(): boolean {
    return this.isOpen && (this.isLoading || this.suggestions.length > 0 || this.showEmptyState());
  }

  activeDescendantId(): string | null {
    return this.activeIndex >= 0 && this.activeIndex < this.suggestions.length
      ? this.optionId(this.activeIndex)
      : null;
  }

  optionId(index: number): string {
    return `${this.panelId}-option-${index}`;
  }

  @HostListener('document:click', ['$event'])
  handleDocumentClick(event: MouseEvent): void {
    const target = event.target;
    if (!(target instanceof Node)) {
      return;
    }

    if (!this.elementRef.nativeElement.contains(target)) {
      this.closePanel();
    }
  }

  @HostListener('document:keydown.escape')
  handleEscape(): void {
    this.closePanel();
  }

  private scheduleSuggestionsFetch(query: string, immediate = false): void {
    this.clearFetchDebounceTimer();

    if (!this.canRequestSuggestions(query)) {
      this.requestSequence += 1;
      this.isLoading = false;
      this.hasCompletedSearch = false;
      this.suggestions = [];
      this.isOpen = false;
      return;
    }

    this.isOpen = true;
    this.isLoading = true;
    this.hasCompletedSearch = false;

    if (immediate) {
      this.fetchSuggestions(query);
      return;
    }

    this.fetchDebounceTimer = setTimeout(() => this.fetchSuggestions(query), 180);
  }

  private fetchSuggestions(query: string): void {
    const trimmedQuery = query.trim();
    const currentSequence = ++this.requestSequence;

    this.isLoading = true;
    this.hasCompletedSearch = false;

    this.propertyApiService.getLocationSuggestions(trimmedQuery, this.limit)
      .pipe(
        take(1),
        catchError(() => of([] as PropertyLocationSuggestion[])),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe((suggestions) => {
        if (currentSequence !== this.requestSequence) {
          return;
        }

        this.isLoading = false;
        this.hasCompletedSearch = true;
        this.suggestions = suggestions;
        this.activeIndex = -1;
        this.isOpen = true;
        this.changeDetectorRef.markForCheck();
      });
  }

  private canRequestSuggestions(query: string): boolean {
    return query.trim().length >= this.minQueryLength;
  }

  private showEmptyState(): boolean {
    return this.hasCompletedSearch && !this.isLoading && !this.suggestions.length && this.canRequestSuggestions(this.inputValue);
  }

  private clearFetchDebounceTimer(): void {
    if (this.fetchDebounceTimer) {
      clearTimeout(this.fetchDebounceTimer);
      this.fetchDebounceTimer = undefined;
    }
  }

  private closePanel(markTouched = true): void {
    this.clearFetchDebounceTimer();
    this.requestSequence += 1;
    this.isLoading = false;
    this.isOpen = false;
    this.activeIndex = -1;
    this.changeDetectorRef.markForCheck();

    if (markTouched) {
      this.onTouched();
    }
  }
}
