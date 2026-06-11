import {
  Directive,
  ElementRef,
  EventEmitter,
  HostListener,
  Input,
  NgZone,
  OnDestroy,
  OnInit,
  Output,
  Renderer2
} from '@angular/core';

@Directive({
  selector: '[inView]',
  standalone: true
})
export class InViewDirective implements OnInit, OnDestroy {
  @Input() rootMargin = '0px 0px -10% 0px';
  @Input() threshold = 0.2;
  @Input() mode: 'threshold' | 'center' = 'threshold';
  @Input() tolerancePx?: number;
  @Input() toleranceRatio = 0.1;
  @Input() once = true;
  @Output() inViewChange = new EventEmitter<boolean>();

  private io?: IntersectionObserver;
  private hasPlayed = false;
  private lastState = false;
  private destroyed = false;
  private pendingRaf = 0;

  constructor(
    private readonly el: ElementRef<HTMLElement>,
    private readonly zone: NgZone,
    private readonly renderer: Renderer2
  ) {}

  ngOnInit(): void {
    this.renderer.addClass(this.el.nativeElement, 'is-out');

    if (this.mode === 'threshold') {
      if (typeof window === 'undefined' || !('IntersectionObserver' in window)) {
        return;
      }

      this.zone.runOutsideAngular(() => {
        this.io = new IntersectionObserver(
          (entries) => {
            const entry = entries[0];
            const isIn = entry.isIntersecting && entry.intersectionRatio >= this.threshold;

            if (isIn && (!this.once || !this.hasPlayed)) {
              requestAnimationFrame(() =>
                requestAnimationFrame(() => this.zone.run(() => this.enter(true)))
              );
            } else if (!this.once) {
              this.zone.run(() => (isIn ? this.enter(false) : this.leave()));
            }
          },
          { root: null, rootMargin: this.rootMargin, threshold: buildThresholdList() }
        );

        this.io.observe(this.el.nativeElement);
      });

      return;
    }

    this.evaluateCenterImmediate();
  }

  @HostListener('window:scroll')
  @HostListener('window:resize')
  onScrollOrResize(): void {
    if (this.mode !== 'center' || typeof window === 'undefined' || this.pendingRaf) {
      return;
    }

    this.pendingRaf = requestAnimationFrame(() => {
      this.pendingRaf = 0;
      this.evaluateCenter();
    });
  }

  ngOnDestroy(): void {
    this.destroyed = true;
    this.io?.disconnect();

    if (this.pendingRaf) {
      cancelAnimationFrame(this.pendingRaf);
      this.pendingRaf = 0;
    }
  }

  private evaluateCenterImmediate(): void {
    if (typeof window === 'undefined') {
      return;
    }

    this.zone.runOutsideAngular(() => {
      requestAnimationFrame(() =>
        requestAnimationFrame(() => this.evaluateCenter())
      );
    });
  }

  private evaluateCenter(): void {
    if (this.destroyed) {
      return;
    }

    const rect = this.el.nativeElement.getBoundingClientRect();
    const viewportCenter = window.innerHeight / 2;
    const elementCenter = rect.top + rect.height / 2;
    const tolerance = this.tolerancePx ?? Math.max(40, window.innerHeight * this.toleranceRatio);
    const isIn = Math.abs(elementCenter - viewportCenter) <= tolerance;

    if (isIn && (!this.once || !this.hasPlayed)) {
      this.zone.run(() => this.enter(true));
    } else if (!this.once) {
      this.zone.run(() => (isIn ? this.enter(false) : this.leave()));
    }
  }

  private enter(firstTime: boolean): void {
    if (this.lastState && !firstTime) {
      return;
    }

    this.lastState = true;
    this.renderer.removeClass(this.el.nativeElement, 'is-out');
    this.renderer.addClass(this.el.nativeElement, 'is-in');
    this.inViewChange.emit(true);

    if (firstTime) {
      this.hasPlayed = true;
    }

    if (this.once && this.mode === 'threshold') {
      this.io?.unobserve(this.el.nativeElement);
    }
  }

  private leave(): void {
    if (!this.lastState) {
      return;
    }

    this.lastState = false;
    this.renderer.removeClass(this.el.nativeElement, 'is-in');
    this.renderer.addClass(this.el.nativeElement, 'is-out');
    this.inViewChange.emit(false);
  }
}

function buildThresholdList(): number[] {
  const thresholds: number[] = [];

  for (let index = 0; index <= 20; index += 1) {
    thresholds.push(index / 20);
  }

  return thresholds;
}
