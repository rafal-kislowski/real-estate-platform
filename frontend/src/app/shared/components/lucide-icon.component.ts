import { ChangeDetectionStrategy, Component, input } from '@angular/core';

export type LucideIconName =
  | 'arrow-down'
  | 'arrow-up'
  | 'arrow-up-down'
  | 'bath'
  | 'badge-dollar-sign'
  | 'bed-double'
  | 'camera'
  | 'check'
  | 'chevron-down'
  | 'chevron-up'
  | 'circle-dot'
  | 'ruler'
  | 'ruler-dimension-line'
  | 'settings'
  | 'sliders-horizontal'
  | 'sparkles'
  | 'star'
  | 'trash'
  | 'map-pin'
  | 'hash'
  | 'user'
  | 'calendar-days'
  | 'calendar-range'
  | 'building-2';

@Component({
  selector: 'app-lucide-icon',
  standalone: true,
  template: `
    <svg
      class="lucide-icon"
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="2"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      @switch (name()) {
        @case ('arrow-down') {
          <path d="M12 5v14"></path>
          <path d="m19 12-7 7-7-7"></path>
        }
        @case ('arrow-up') {
          <path d="M12 19V5"></path>
          <path d="m5 12 7-7 7 7"></path>
        }
        @case ('arrow-up-down') {
          <path d="m8 7 4-4 4 4"></path>
          <path d="M12 3v18"></path>
          <path d="m16 17-4 4-4-4"></path>
        }
        @case ('bed-double') {
          <path d="M2 20v-8a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v8"></path>
          <path d="M4 10V6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v4"></path>
          <path d="M12 4v6"></path>
          <path d="M2 18h20"></path>
        }
        @case ('bath') {
          <path d="M10 4 8 6"></path>
          <path d="M17 19v2"></path>
          <path d="M2 12h20"></path>
          <path d="M7 19v2"></path>
          <path d="M9 5 7.621 3.621A2.121 2.121 0 0 0 4 5v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-5"></path>
        }
        @case ('badge-dollar-sign') {
          <path d="M16.7 3H7.3A4.3 4.3 0 0 0 3 7.3v9.4A4.3 4.3 0 0 0 7.3 21h9.4a4.3 4.3 0 0 0 4.3-4.3V7.3A4.3 4.3 0 0 0 16.7 3z"></path>
          <path d="M12 7.5v9"></path>
          <path d="M15 9.5c0-1.1-1.34-2-3-2s-3 .9-3 2 1.34 2 3 2 3 .9 3 2-1.34 2-3 2-3-.9-3-2"></path>
        }
        @case ('camera') {
          <path d="M13.997 4a2 2 0 0 1 1.76 1.05l.486.9A2 2 0 0 0 18.003 7H20a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2h1.997a2 2 0 0 0 1.759-1.048l.489-.904A2 2 0 0 1 10.004 4z"></path>
          <circle cx="12" cy="13" r="3"></circle>
        }
        @case ('check') {
          <path d="m5 12 4.5 4.5L19 7"></path>
        }
        @case ('chevron-down') {
          <path d="m6 9 6 6 6-6"></path>
        }
        @case ('chevron-up') {
          <path d="m18 15-6-6-6 6"></path>
        }
        @case ('circle-dot') {
          <circle cx="12" cy="12" r="9"></circle>
          <circle cx="12" cy="12" r="1.8" fill="currentColor" stroke="none"></circle>
        }
        @case ('ruler') {
          <path d="M3 7V5a2 2 0 0 1 2-2h2"></path>
          <path d="M17 3h2a2 2 0 0 1 2 2v2"></path>
          <path d="M21 17v2a2 2 0 0 1-2 2h-2"></path>
          <path d="M7 21H5a2 2 0 0 1-2-2v-2"></path>
        }
        @case ('ruler-dimension-line') {
          <path d="M10 15v-3"></path>
          <path d="M14 15v-3"></path>
          <path d="M18 15v-3"></path>
          <path d="M2 8V4"></path>
          <path d="M22 6H2"></path>
          <path d="M22 8V4"></path>
          <path d="M6 15v-3"></path>
          <rect x="2" y="12" width="20" height="8" rx="2"></rect>
        }
        @case ('trash') {
          <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"></path>
          <path d="M3 6h18"></path>
          <path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
        }
        @case ('settings') {
          <path d="M9.671 4.136a2.34 2.34 0 0 1 4.659 0 2.34 2.34 0 0 0 3.319 1.915 2.34 2.34 0 0 1 2.33 4.033 2.34 2.34 0 0 0 0 3.831 2.34 2.34 0 0 1-2.33 4.033 2.34 2.34 0 0 0-3.319 1.915 2.34 2.34 0 0 1-4.659 0 2.34 2.34 0 0 0-3.32-1.915 2.34 2.34 0 0 1-2.33-4.033 2.34 2.34 0 0 0 0-3.831A2.34 2.34 0 0 1 6.35 6.051a2.34 2.34 0 0 0 3.319-1.915"></path>
          <circle cx="12" cy="12" r="3"></circle>
        }
        @case ('sliders-horizontal') {
          <line x1="4" x2="20" y1="6" y2="6"></line>
          <line x1="4" x2="20" y1="12" y2="12"></line>
          <line x1="4" x2="20" y1="18" y2="18"></line>
          <circle cx="9" cy="6" r="2"></circle>
          <circle cx="15" cy="12" r="2"></circle>
          <circle cx="11" cy="18" r="2"></circle>
        }
        @case ('sparkles') {
          <path d="M12 3 13.6 7.4 18 9l-4.4 1.6L12 15l-1.6-4.4L6 9l4.4-1.6L12 3z"></path>
          <path d="m19 14 .8 2.2L22 17l-2.2.8L19 20l-.8-2.2L16 17l2.2-.8L19 14z"></path>
          <path d="m5 14 .8 2.2L8 17l-2.2.8L5 20l-.8-2.2L2 17l2.2-.8L5 14z"></path>
        }
        @case ('star') {
          <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon>
        }
        @case ('map-pin') {
          <path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0"></path>
          <circle cx="12" cy="10" r="3"></circle>
        }
        @case ('hash') {
          <line x1="4" x2="20" y1="9" y2="9"></line>
          <line x1="4" x2="20" y1="15" y2="15"></line>
          <line x1="10" x2="8" y1="3" y2="21"></line>
          <line x1="16" x2="14" y1="3" y2="21"></line>
        }
        @case ('user') {
          <path d="M19 21a7 7 0 0 0-14 0"></path>
          <circle cx="12" cy="8" r="4"></circle>
        }
        @case ('calendar-days') {
          <path d="M8 2v4"></path>
          <path d="M16 2v4"></path>
          <rect x="3" y="4" width="18" height="18" rx="2"></rect>
          <path d="M3 10h18"></path>
          <path d="M8 14h.01"></path>
          <path d="M12 14h.01"></path>
          <path d="M16 14h.01"></path>
          <path d="M8 18h.01"></path>
          <path d="M12 18h.01"></path>
          <path d="M16 18h.01"></path>
        }
        @case ('calendar-range') {
          <path d="M8 2v4"></path>
          <path d="M16 2v4"></path>
          <rect x="3" y="4" width="18" height="18" rx="2"></rect>
          <path d="M3 10h18"></path>
          <path d="M8 14h8"></path>
          <path d="M8 18h5"></path>
        }
        @case ('building-2') {
          <path d="M6 22V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v18"></path>
          <path d="M6 12H4a1 1 0 0 0-1 1v9"></path>
          <path d="M18 9h2a1 1 0 0 1 1 1v12"></path>
          <path d="M10 6h4"></path>
          <path d="M10 10h4"></path>
          <path d="M10 14h4"></path>
          <path d="M10 18h4"></path>
        }
      }
    </svg>
  `,
  styles: [`
    .lucide-icon {
      width: 1.05rem;
      height: 1.05rem;
      display: block;
      flex: 0 0 auto;
    }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class LucideIconComponent {
  readonly name = input.required<LucideIconName>();
}
