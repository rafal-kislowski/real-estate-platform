import { CommonModule } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  EventEmitter,
  HostBinding,
  HostListener,
  Input,
  OnChanges,
  Output,
  SimpleChanges,
  forwardRef,
  inject
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

import { LucideIconComponent } from './lucide-icon.component';

export type UiSelectValue = string | number | null;

export type UiSelectOption<T extends UiSelectValue = UiSelectValue> = {
  label: string;
  value: T;
};

@Component({
  selector: 'app-ui-select',
  standalone: true,
  imports: [CommonModule, LucideIconComponent],
  template: `
    <div
      class="ui-select"
      [class.ui-select--compact]="appearance === 'compact'"
      [class.ui-select--inline]="!fullWidth"
      [class.ui-select--open]="isOpen"
      [class.ui-select--opens-upward]="opensUpward"
      [class.ui-select--disabled]="isDisabled"
    >
      <button
        type="button"
        class="ui-select__trigger"
        [disabled]="isDisabled"
        [attr.aria-expanded]="isOpen"
        [attr.aria-label]="ariaLabel || null"
        aria-haspopup="listbox"
        (click)="toggleOpen()"
      >
        <span class="ui-select__label" [class.ui-select__label--placeholder]="!selectedOption">
          {{ selectedOption?.label ?? placeholder }}
        </span>
        <app-lucide-icon [name]="isOpen ? 'chevron-up' : 'chevron-down'" />
      </button>

      @if (isOpen) {
        <div class="ui-select__panel" role="listbox" [style.max-height]="panelMaxHeight">
          @for (option of options; track option.label + '-' + option.value) {
            <button
              type="button"
              class="ui-select__option"
              [class.ui-select__option--selected]="isSelected(option.value)"
              (click)="selectOption(option.value)"
            >
              <span class="ui-select__option-label">{{ option.label }}</span>
              @if (isSelected(option.value)) {
                <app-lucide-icon name="check" />
              }
            </button>
          }
        </div>
      }
    </div>
  `,
  styles: [`
    :host {
      display: block;
      min-width: 0;
    }

    .ui-select {
      position: relative;
      width: 100%;
    }

    .ui-select--open {
      z-index: 60;
    }

    .ui-select--inline {
      width: auto;
    }

    .ui-select__trigger {
      display: inline-flex;
      align-items: center;
      justify-content: space-between;
      gap: 1rem;
      width: 100%;
      min-height: 3.1rem;
      padding: 0.8rem 1.1rem 0.8rem 1rem;
      border: 1px solid var(--ui-select-border-color, rgba(148, 163, 184, 0.28));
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

    .ui-select__trigger:hover,
    .ui-select--open .ui-select__trigger {
      border-color: var(--ui-select-border-active-color, rgba(197, 154, 107, 0.44));
      box-shadow: 0 12px 28px rgba(15, 23, 42, 0.07);
    }

    .ui-select__trigger:disabled {
      cursor: not-allowed;
      opacity: 0.7;
      box-shadow: none;
    }

    .ui-select__label {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .ui-select__label--placeholder {
      color: #64748b;
    }

    .ui-select__panel {
      position: absolute;
      top: calc(100% + 0.5rem);
      left: 0;
      z-index: 40;
      display: grid;
      box-sizing: border-box;
      width: max-content;
      min-width: 100%;
      max-width: min(26rem, calc(100vw - 2rem));
      overflow-y: auto;
      overscroll-behavior: contain;
      padding: 0.35rem 0;
      border: 1px solid var(--ui-select-panel-border-color, rgba(226, 232, 240, 0.94));
      border-radius: 18px;
      background: #ffffff;
      box-shadow: 0 16px 36px rgba(15, 23, 42, 0.1);
      animation: ui-select-panel-in 220ms cubic-bezier(0.22, 1, 0.36, 1);
    }

    :host(.sort-control__select) .ui-select__panel {
      left: auto;
      right: 0;
      transform-origin: top right;
    }

    .ui-select--opens-upward .ui-select__panel {
      top: auto;
      bottom: calc(100% + 0.5rem);
    }

    .ui-select__option {
      display: inline-flex;
      align-items: center;
      justify-content: space-between;
      gap: 1rem;
      width: 100%;
      min-height: 3rem;
      padding: 0.75rem 1rem 0.75rem 1.1rem;
      border: 0;
      background: transparent;
      color: #172033;
      font: inherit;
      font-size: 0.95rem;
      font-weight: 500;
      text-align: left;
      cursor: pointer;
      transition: background-color 0.18s ease, color 0.18s ease;
    }

    .ui-select__option-label {
      min-width: 0;
      white-space: nowrap;
    }

    .ui-select__option:hover,
    .ui-select__option--selected {
      background: var(--color-surface-muted, #f3f7f5);
    }

    .ui-select__option--selected {
      color: #172033;
    }

    .ui-select--compact .ui-select__trigger {
      min-height: 2.85rem;
      padding: 0.7rem 0.95rem;
      border-radius: 999px;
      font-size: 0.92rem;
      font-weight: 700;
    }

    .ui-select--compact .ui-select__panel {
      min-width: 100%;
    }

    .ui-select :where(.lucide-icon) {
      width: 1rem;
      height: 1rem;
    }

    .ui-select__option :where(.lucide-icon) {
      color: #047857;
      flex: 0 0 auto;
    }

    @keyframes ui-select-panel-in {
      from {
        opacity: 0;
        transform: translateY(-8px) scale(0.985);
      }

      to {
        opacity: 1;
        transform: translateY(0) scale(1);
      }
    }

    @media (max-width: 640px) {
      :host(.sort-control__select--mobile) .ui-select {
        position: static;
      }

      :host(.sort-control__select--mobile) .ui-select__panel {
        left: auto;
        right: 0;
        width: min(22rem, calc(100vw - 2rem));
        min-width: min(16rem, calc(100vw - 2rem));
        max-width: calc(100vw - 2rem);
      }
    }

  `],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => UiSelectComponent),
      multi: true
    }
  ],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class UiSelectComponent implements ControlValueAccessor, OnChanges {
  private readonly elementRef = inject(ElementRef<HTMLElement>);
  private static readonly OPTION_HEIGHT_ESTIMATE = 48;
  private static readonly PANEL_PADDING_ESTIMATE = 12;

  @HostBinding('style.display') readonly hostDisplay = 'block';
  @HostBinding('style.minWidth') readonly hostMinWidth = '0';
  @HostBinding('style.width') get hostWidth(): string | null {
    return this.fullWidth ? '100%' : null;
  }

  @Input() options: ReadonlyArray<UiSelectOption> = [];
  @Input() placeholder = 'Select option';
  @Input() ariaLabel = '';
  @Input() panelMaxHeight = '18rem';
  @Input() appearance: 'field' | 'compact' = 'field';
  @Input() openDirection: 'auto' | 'up' | 'down' = 'auto';
  @Input() fullWidth = true;
  @Input() value: UiSelectValue = null;
  @Output() readonly valueChange = new EventEmitter<UiSelectValue>();

  isOpen = false;
  isDisabled = false;
  opensUpward = false;
  private innerValue: UiSelectValue = null;
  private onChange: (value: UiSelectValue) => void = () => undefined;
  private onTouched: () => void = () => undefined;

  get selectedOption(): UiSelectOption | undefined {
    const currentValue = this.resolvedValue();
    return this.options.find((option) => this.areValuesEqual(option.value, currentValue));
  }

  ngOnChanges(changes: SimpleChanges): void {
    if ('value' in changes) {
      this.innerValue = this.value;
    }
  }

  writeValue(value: UiSelectValue): void {
    this.innerValue = value;
  }

  registerOnChange(fn: (value: UiSelectValue) => void): void {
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

    if (!this.isOpen) {
      this.opensUpward = this.resolveOpenUpward();
      this.isOpen = true;
      return;
    }

    this.isOpen = false;
    if (!this.isOpen) {
      this.onTouched();
    }
  }

  selectOption(value: UiSelectValue): void {
    this.innerValue = value;
    this.value = value;
    this.valueChange.emit(value);
    this.onChange(value);
    this.onTouched();
    this.isOpen = false;
  }

  isSelected(value: UiSelectValue): boolean {
    return this.areValuesEqual(value, this.resolvedValue());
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

  @HostListener('window:resize')
  handleResize(): void {
    if (this.isOpen) {
      this.opensUpward = this.resolveOpenUpward();
    }
  }

  @HostListener('window:scroll')
  handleWindowScroll(): void {
    if (!this.isOpen) {
      return;
    }

    this.isOpen = false;
    this.onTouched();
  }

  private resolvedValue(): UiSelectValue {
    return this.innerValue ?? this.value;
  }

  private resolveOpenUpward(): boolean {
    if (this.openDirection === 'up') {
      return true;
    }

    if (this.openDirection === 'down') {
      return false;
    }

    return this.shouldOpenUpward();
  }

  private shouldOpenUpward(): boolean {
    const host = this.elementRef.nativeElement;
    const trigger = host.querySelector('.ui-select__trigger');

    if (!(trigger instanceof HTMLElement)) {
      return false;
    }

    const triggerRect = trigger.getBoundingClientRect();
    const viewportHeight = window.innerHeight;
    const panelHeight = Math.min(
      this.options.length * UiSelectComponent.OPTION_HEIGHT_ESTIMATE + UiSelectComponent.PANEL_PADDING_ESTIMATE,
      this.resolvePanelMaxHeightPx()
    );
    const spaceBelow = viewportHeight - triggerRect.bottom;
    const spaceAbove = triggerRect.top;

    return spaceBelow < panelHeight && spaceAbove > spaceBelow;
  }

  private resolvePanelMaxHeightPx(): number {
    const trimmedValue = this.panelMaxHeight.trim();

    if (trimmedValue.endsWith('rem')) {
      const remValue = Number.parseFloat(trimmedValue.slice(0, -3));
      if (Number.isFinite(remValue)) {
        return remValue * 16;
      }
    }

    if (trimmedValue.endsWith('px')) {
      const pxValue = Number.parseFloat(trimmedValue.slice(0, -2));
      if (Number.isFinite(pxValue)) {
        return pxValue;
      }
    }

    return 288;
  }

  private areValuesEqual(left: UiSelectValue, right: UiSelectValue): boolean {
    if (left === right) {
      return true;
    }

    if (left === null || right === null) {
      return false;
    }

    return String(left) === String(right);
  }
}
