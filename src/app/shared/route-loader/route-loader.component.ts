import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationCancel, NavigationEnd, NavigationError, NavigationStart, Router } from '@angular/router';

const MIN_VISIBLE_MS = 1000;

@Component({
  selector: 'app-route-loader',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="loader" [class.is-visible]="visible()" role="status" aria-live="polite" [attr.aria-hidden]="!visible()">
      <div class="loader__inner">
        <img src="anjani-logo-nav.png" alt="Anjani Detailing Studio" />
        <span class="loader__line" aria-hidden="true"></span>
        <span class="sr-only">Loading</span>
      </div>
    </div>
  `,
  styles: `
    .loader {
      position: fixed;
      inset: 0;
      z-index: 1000;
      display: grid;
      place-items: center;
      background: radial-gradient(circle at 50% 45%, rgba(24, 24, 27, 0.96), rgba(7, 7, 8, 0.98) 70%);
      backdrop-filter: blur(8px);
      opacity: 0;
      visibility: hidden;
      pointer-events: none;
      transition: opacity 0.25s ease, visibility 0s linear 0.25s;
    }

    .loader.is-visible {
      opacity: 1;
      visibility: visible;
      pointer-events: auto;
      transition: opacity 0.2s ease;
    }

    .loader__inner {
      display: grid;
      justify-items: center;
      gap: 1.4rem;
    }

    img {
      display: block;
      width: 10.5rem;
      height: auto;
      animation: breathe 2.2s ease-in-out infinite;
    }

    .loader__line {
      position: relative;
      width: 9rem;
      height: 2px;
      overflow: hidden;
      background: rgba(212, 166, 60, 0.2);
      border-radius: 2px;
    }

    .loader__line::after {
      content: '';
      position: absolute;
      inset: 0;
      width: 45%;
      background: linear-gradient(90deg, transparent, #f1c966, var(--gold, #d4a63c), transparent);
      animation: sweep 1.2s ease-in-out infinite;
    }

    .sr-only {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip: rect(0 0 0 0);
      white-space: nowrap;
    }

    @keyframes sweep {
      from { transform: translateX(-100%); }
      to { transform: translateX(230%); }
    }

    @keyframes breathe {
      0%, 100% { opacity: 0.85; }
      50% { opacity: 1; }
    }

    @media (prefers-reduced-motion: reduce) {
      img, .loader__line::after { animation: none; }
      .loader__line::after { width: 100%; }
    }
  `,
})
export class RouteLoaderComponent {
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  readonly visible = signal(true);
  private shownAt = Date.now();
  private hideTimer: ReturnType<typeof setTimeout> | null = null;

  constructor() {
    this.router.events.pipe(takeUntilDestroyed()).subscribe((event) => {
      if (event instanceof NavigationStart) {
        this.show();
      } else if (
        event instanceof NavigationEnd ||
        event instanceof NavigationCancel ||
        event instanceof NavigationError
      ) {
        this.hide();
      }
    });
    if (this.router.navigated) this.hide();
    this.destroyRef.onDestroy(() => this.clearTimer());
  }

  private show(): void {
    this.clearTimer();
    this.shownAt = Date.now();
    this.visible.set(true);
  }

  private hide(): void {
    this.clearTimer();
    const wait = Math.max(0, MIN_VISIBLE_MS - (Date.now() - this.shownAt));
    this.hideTimer = setTimeout(() => this.visible.set(false), wait);
  }

  private clearTimer(): void {
    if (this.hideTimer) clearTimeout(this.hideTimer);
    this.hideTimer = null;
  }
}