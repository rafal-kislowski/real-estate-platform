import { CommonModule } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  HostBinding,
  HostListener,
  Input,
  forwardRef,
  inject
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

import { LucideIconComponent } from './lucide-icon.component';

export type PriceRangeSelectValue = {
  priceMin: number | null;
  priceMax: number | null;
};

@Component({
  selector: 'app-price-range-select',
  standalone: true,
  imports: [CommonModule, LucideIconComponent],
  template: `
    <div class="price-range-select" [class.price-range-select--open]="isOpen" [class.price-range-select--disabled]="isDisabled">
      <button
        type="button"
        class="price-range-select__trigger"
        [disabled]="isDisabled"
        [attr.aria-expanded]="isOpen"
        [attr.aria-label]="ariaLabel || null"
        aria-haspopup="dialog"
        (click)="toggleOpen()"
      >
        <span class="price-range-select__label" [class.price-range-select__label--placeholder]="isEmptyValue()">
          {{ triggerLabel() }}
        </span>
        <app-lucide-icon [name]="isOpen ? 'chevron-up' : 'chevron-down'" />
      </button>

      @if (isOpen) {
        <div class="price-range-select__panel" role="dialog" aria-label="Budget selector">
          <div class="price-range-select__panel-head">
            <span class="price-range-select__panel-title">Price selector</span>
          </div>

          <div class="price-range-select__slider-shell">
            <div class="price-range-select__value-row">
              <span class="price-range-select__value-chip">{{ formatCurrency(draftMin) }}</span>
              <span class="price-range-select__value-chip">{{ formatCurrency(draftMax) }}</span>
            </div>

            <div
              class="price-range-select__track"
              [style.--price-range-start]="sliderStart()"
              [style.--price-range-end]="sliderEnd()"
              (click)="handleTrackClick($event)"
            >
              <input
                type="range"
                class="price-range-select__slider price-range-select__slider--min"
                [min]="min"
                [max]="max"
                [step]="step"
                [value]="draftMin"
                (input)="handleMinInput($event)"
              />
              <input
                type="range"
                class="price-range-select__slider price-range-select__slider--max"
                [min]="min"
                [max]="max"
                [step]="step"
                [value]="draftMax"
                (input)="handleMaxInput($event)"
              />
            </div>
          </div>

          <div class="price-range-select__actions">
            <button type="button" class="price-range-select__action price-range-select__action--secondary" (click)="resetValue()">
              Reset
            </button>
            <button type="button" class="price-range-select__action price-range-select__action--primary" (click)="applyDraftValue()">
              Done
            </button>
          </div>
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

    .price-range-select {
      position: relative;
      width: 100%;
    }

    .price-range-select--open {
      z-index: 70;
    }

    .price-range-select__trigger {
      display: inline-flex;
      align-items: center;
      justify-content: space-between;
      gap: 1rem;
      width: 100%;
      min-height: 3.1rem;
      padding: 0.8rem 1.1rem 0.8rem 1rem;
      border: 1px solid var(--price-range-select-border-color, rgba(148, 163, 184, 0.28));
      border-radius: 16px;
      background: #ffffff;
      color: #172033;
      font: inherit;
      font-size: 0.95rem;
      font-weight: 500;
      text-align: left;
      cursor: pointer;
      box-shadow: 0 10px 24px rgba(15, 23, 42, 0.05);
      transition: border-color 0.22s ease, box-shadow 0.22s ease, transform 0.22s ease;
    }

    .price-range-select__trigger:hover,
    .price-range-select--open .price-range-select__trigger {
      border-color: var(--price-range-select-border-active-color, rgba(197, 154, 107, 0.44));
      box-shadow: 0 12px 28px rgba(15, 23, 42, 0.07);
    }

    .price-range-select__trigger:disabled {
      cursor: not-allowed;
      opacity: 0.7;
      box-shadow: none;
    }

    .price-range-select__label {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .price-range-select__label--placeholder {
      color: #64748b;
    }

    .price-range-select__panel {
      position: absolute;
      top: calc(100% + 0.5rem);
      left: 0;
      z-index: 80;
      display: grid;
      gap: 1rem;
      box-sizing: border-box;
      width: 100%;
      min-width: 100%;
      max-width: min(100%, calc(100vw - 2rem));
      padding: 1.1rem;
      border: 1px solid rgba(197, 154, 107, 0.18);
      border-radius: 18px;
      background: #ffffff;
      box-shadow:
        inset 0 1px 0 rgba(255, 255, 255, 0.96),
        0 16px 36px rgba(15, 23, 42, 0.1);
      animation: price-range-select-panel-in 220ms cubic-bezier(0.22, 1, 0.36, 1);
    }

    .price-range-select__panel-head {
      display: grid;
      gap: 0.1rem;
    }

    .price-range-select__panel-title {
      color: #203042;
      font-size: 0.98rem;
      font-weight: 650;
    }

    .price-range-select__slider-shell {
      display: grid;
      gap: 0.75rem;
      padding: 0.15rem 0 0.1rem;
    }

    .price-range-select__track {
      --price-range-start: 0%;
      --price-range-end: 100%;
      position: relative;
      height: 1.25rem;
    }

    .price-range-select__track::before {
      content: '';
      position: absolute;
      top: 50%;
      left: 0;
      right: 0;
      height: 0.38rem;
      border-radius: 999px;
      background:
        linear-gradient(
          90deg,
          rgba(213, 204, 191, 0.72) 0%,
          rgba(213, 204, 191, 0.72) var(--price-range-start),
          #c59a6b var(--price-range-start),
          #d8b082 var(--price-range-end),
          rgba(213, 204, 191, 0.72) var(--price-range-end),
          rgba(213, 204, 191, 0.72) 100%
        );
      transform: translateY(-50%);
    }

    .price-range-select__slider {
      position: absolute;
      top: 50%;
      left: 0;
      width: 100%;
      height: 1.15rem;
      transform: translateY(-50%);
      appearance: none;
      margin: 0;
      background: transparent;
      pointer-events: none;
    }

    .price-range-select__slider::-webkit-slider-thumb {
      appearance: none;
      width: 1.15rem;
      height: 1.15rem;
      border: 2px solid rgba(255, 248, 240, 0.95);
      border-radius: 999px;
      background: linear-gradient(180deg, #fffdfa 0%, #f1e3d1 100%);
      box-shadow:
        0 8px 18px rgba(2, 12, 20, 0.28),
        0 0 0 1px rgba(197, 154, 107, 0.28);
      cursor: pointer;
      pointer-events: auto;
    }

    .price-range-select__slider::-moz-range-thumb {
      width: 1.15rem;
      height: 1.15rem;
      border: 2px solid rgba(255, 248, 240, 0.95);
      border-radius: 999px;
      background: linear-gradient(180deg, #fffdfa 0%, #f1e3d1 100%);
      box-shadow:
        0 8px 18px rgba(2, 12, 20, 0.28),
        0 0 0 1px rgba(197, 154, 107, 0.28);
      cursor: pointer;
      pointer-events: auto;
    }

    .price-range-select__slider::-webkit-slider-runnable-track {
      height: 1.15rem;
      background: transparent;
    }

    .price-range-select__slider::-moz-range-track {
      height: 1.15rem;
      background: transparent;
    }

    .price-range-select__value-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 0.75rem;
    }

    .price-range-select__value-chip {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-height: 2rem;
      padding: 0.38rem 0.7rem;
      border-radius: 999px;
      border: 1px solid rgba(197, 154, 107, 0.14);
      background: rgba(248, 241, 231, 0.92);
      color: #76614a;
      font-size: 0.86rem;
      font-weight: 650;
      box-shadow:
        inset 0 1px 0 rgba(255, 255, 255, 0.92),
        0 1px 2px rgba(15, 23, 42, 0.03);
      line-height: 1;
      white-space: nowrap;
    }

    .price-range-select__actions {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 0.7rem;
    }

    .price-range-select__action {
      width: 100%;
      min-height: 2.55rem;
      padding: 0.7rem 1rem;
      border: 0;
      border-radius: 0.55rem;
      font: inherit;
      font-size: 0.95rem;
      font-weight: 700;
      cursor: pointer;
      transition: transform 0.18s ease, box-shadow 0.18s ease, background-color 0.18s ease;
    }

    .price-range-select__action:hover {
      transform: translateY(-1px);
    }

    .price-range-select__action--primary {
      background: linear-gradient(135deg, #d7ae7c 0%, #c59a6b 55%, #b17f4c 100%);
      color: #102233;
      box-shadow:
        inset 0 1px 0 rgba(255, 255, 255, 0.28),
        0 10px 18px rgba(197, 154, 107, 0.24);
    }

    .price-range-select__action--secondary {
      border: 1px solid rgba(197, 154, 107, 0.22);
      background: linear-gradient(180deg, rgba(255, 252, 247, 0.98) 0%, rgba(247, 238, 227, 0.96) 100%);
      color: #8b6a47;
      box-shadow:
        inset 0 1px 0 rgba(255, 255, 255, 0.94),
        0 8px 16px rgba(15, 23, 42, 0.04);
    }

    .price-range-select :where(.lucide-icon) {
      width: 1rem;
      height: 1rem;
      flex: 0 0 auto;
    }

    @keyframes price-range-select-panel-in {
      from {
        opacity: 0;
        transform: translateY(-8px) scale(0.985);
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
      useExisting: forwardRef(() => PriceRangeSelectComponent),
      multi: true
    }
  ],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class PriceRangeSelectComponent implements ControlValueAccessor {
  private readonly elementRef = inject(ElementRef<HTMLElement>);

  @HostBinding('style.display') readonly hostDisplay = 'block';
  @HostBinding('style.minWidth') readonly hostMinWidth = '0';
  @HostBinding('style.width') readonly hostWidth = '100%';

  @Input() ariaLabel = '';
  @Input() placeholder = 'Any budget';
  @Input() min = 0;
  @Input() max = 2_000_000;
  @Input() step = 50_000;

  isOpen = false;
  isDisabled = false;
  draftMin = this.min;
  draftMax = this.max;

  private value: PriceRangeSelectValue = { priceMin: null, priceMax: null };
  private onChange: (value: PriceRangeSelectValue) => void = () => undefined;
  private onTouched: () => void = () => undefined;

  writeValue(value: PriceRangeSelectValue | null): void {
    this.value = value ?? { priceMin: null, priceMax: null };
    this.syncDraftWithValue();
  }

  registerOnChange(fn: (value: PriceRangeSelectValue) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.isDisabled = isDisabled;
  }

  toggleOpen(): void {
    if (this.isDisabled) {
      return;
    }

    this.isOpen = !this.isOpen;
    if (this.isOpen) {
      this.syncDraftWithValue();
      return;
    }

    this.onTouched();
  }

  handleMinInput(event: Event): void {
    const target = event.target;
    if (!(target instanceof HTMLInputElement)) {
      return;
    }

    const parsedValue = Number.parseInt(target.value, 10);
    if (!Number.isFinite(parsedValue)) {
      return;
    }

    this.draftMin = Math.min(Math.max(parsedValue, this.min), this.draftMax);
  }

  handleMaxInput(event: Event): void {
    const target = event.target;
    if (!(target instanceof HTMLInputElement)) {
      return;
    }

    const parsedValue = Number.parseInt(target.value, 10);
    if (!Number.isFinite(parsedValue)) {
      return;
    }

    this.draftMax = Math.max(Math.min(parsedValue, this.max), this.draftMin);
  }

  handleTrackClick(event: MouseEvent): void {
    const target = event.currentTarget;
    if (!(target instanceof HTMLElement)) {
      return;
    }

    const rect = target.getBoundingClientRect();
    if (rect.width <= 0) {
      return;
    }

    const relativeX = Math.min(Math.max(event.clientX - rect.left, 0), rect.width);
    const ratio = relativeX / rect.width;
    const rawValue = this.min + ratio * this.range();
    const snappedValue = this.snapToStep(rawValue);
    const distanceToMin = Math.abs(snappedValue - this.draftMin);
    const distanceToMax = Math.abs(snappedValue - this.draftMax);

    if (distanceToMin <= distanceToMax) {
      this.draftMin = Math.min(Math.max(snappedValue, this.min), this.draftMax);
      return;
    }

    this.draftMax = Math.max(Math.min(snappedValue, this.max), this.draftMin);
  }

  applyDraftValue(): void {
    this.value = {
      priceMin: this.draftMin <= this.min ? null : this.draftMin,
      priceMax: this.draftMax >= this.max ? null : this.draftMax
    };
    this.onChange(this.value);
    this.onTouched();
    this.isOpen = false;
  }

  resetValue(): void {
    this.value = { priceMin: null, priceMax: null };
    this.onChange(this.value);
    this.onTouched();
    this.syncDraftWithValue();
    this.isOpen = false;
  }

  triggerLabel(): string {
    if (this.isEmptyValue()) {
      return this.placeholder;
    }

    if (this.value.priceMin !== null && this.value.priceMax !== null) {
      return `${this.formatCurrency(this.value.priceMin)} - ${this.formatCurrency(this.value.priceMax)}`;
    }

    if (this.value.priceMin !== null) {
      return `From ${this.formatCurrency(this.value.priceMin)}`;
    }

    if (this.value.priceMax !== null) {
      return `Up to ${this.formatCurrency(this.value.priceMax)}`;
    }

    return this.placeholder;
  }

  sliderStart(): string {
    return `${((this.draftMin - this.min) / this.range()) * 100}%`;
  }

  sliderEnd(): string {
    return `${((this.draftMax - this.min) / this.range()) * 100}%`;
  }

  formatCurrency(value: number): string {
    return `${new Intl.NumberFormat('pl-PL').format(value)} zl`;
  }

  isEmptyValue(): boolean {
    return this.value.priceMin === null && this.value.priceMax === null;
  }

  @HostListener('document:click', ['$event'])
  handleDocumentClick(event: MouseEvent): void {
    const target = event.target;
    if (!(target instanceof Node)) {
      return;
    }

    if (!this.elementRef.nativeElement.contains(target)) {
      this.isOpen = false;
    }
  }

  @HostListener('document:keydown.escape')
  handleEscape(): void {
    this.isOpen = false;
  }

  private syncDraftWithValue(): void {
    this.draftMin = this.value.priceMin ?? this.min;
    this.draftMax = this.value.priceMax ?? this.max;
  }

  private range(): number {
    const range = this.max - this.min;
    return range > 0 ? range : 1;
  }

  private snapToStep(value: number): number {
    const step = this.step > 0 ? this.step : 1;
    const snappedValue = this.min + Math.round((value - this.min) / step) * step;
    return Math.min(this.max, Math.max(this.min, snappedValue));
  }
}
