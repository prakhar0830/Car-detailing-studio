import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService, NO_ACCOUNT } from '../../../core/auth.service';

type Step = 'phone' | 'otp';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './login.component.html',
  styleUrl: './login.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LoginComponent {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);

  readonly step = signal<Step>('phone');
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly noAccount = signal(false);
  readonly resendIn = signal(0);
  readonly sentTo = signal('');
  private timer?: ReturnType<typeof setInterval>;

  readonly phoneForm = this.fb.nonNullable.group({
    phone: ['', [Validators.required, Validators.pattern(/^[6-9]\d{9}$/)]],
  });

  readonly otpForm = this.fb.nonNullable.group({
    otp: ['', [Validators.required, Validators.pattern(/^\d{6}$/)]],
  });

  readonly maskedPhone = computed(() => {
    const p = this.sentTo();
    return p ? `+91 ${p.slice(0, 2)}••••••${p.slice(-2)}` : '';
  });

  constructor() {
    this.destroyRef.onDestroy(() => clearInterval(this.timer));
    // Already logged in: nothing to do here.
    if (this.auth.user()) this.router.navigateByUrl(this.target());
  }

  showPhoneError(): boolean {
    const c = this.phoneForm.controls.phone;
    return c.invalid && (c.touched || c.dirty);
  }

  sendOtp(): void {
    if (this.phoneForm.invalid) {
      this.phoneForm.markAllAsTouched();
      return;
    }
    const phone = this.phoneForm.controls.phone.value;
    this.loading.set(true);
    this.error.set(null);
    this.noAccount.set(false);

    this.auth
      .requestLoginOtp(phone)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.loading.set(false);
          this.sentTo.set(phone);
          this.step.set('otp');
          this.startResendTimer();
        },
        error: (e: Error) => {
          this.loading.set(false);
          if (e.message === NO_ACCOUNT) {
            this.noAccount.set(true);
            this.error.set('We could not find an account with this number.');
          } else {
            this.error.set('We could not send the code. Please try again.');
          }
        },
      });
  }

  verifyOtp(): void {
    if (this.otpForm.invalid) {
      this.otpForm.markAllAsTouched();
      return;
    }
    this.loading.set(true);
    this.error.set(null);

    this.auth
      .verifyOtp(this.sentTo(), this.otpForm.controls.otp.value)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.loading.set(false);
          this.router.navigateByUrl(this.target());
        },
        error: (e: Error) => {
          this.loading.set(false);
          this.error.set(e.message);
        },
      });
  }

  resend(): void {
    if (this.resendIn() > 0) return;
    this.otpForm.reset();
    this.sendOtp();
  }

  changeNumber(): void {
    this.error.set(null);
    this.otpForm.reset();
    this.step.set('phone');
  }

  /** Where to go after login: the page they were trying to open, else the home page. */
  private target(): string {
    const url = this.route.snapshot.queryParamMap.get('returnUrl');
    // Only same-site paths, so a crafted link cannot send people to another website.
    return url && url.startsWith('/') && !url.startsWith('//') ? url : '/vehicles';
  }

  private startResendTimer(): void {
    clearInterval(this.timer);
    this.resendIn.set(30);
    this.timer = setInterval(() => {
      this.resendIn.update((s) => s - 1);
      if (this.resendIn() <= 0) clearInterval(this.timer);
    }, 1000);
  }
}
