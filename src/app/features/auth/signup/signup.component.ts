import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../core/auth.service';

type Step = 'details' | 'otp';

@Component({
  selector: 'app-signup',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './signup.component.html',
  styleUrl: './signup.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SignupComponent {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  readonly step = signal<Step>('details');
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly resendIn = signal(0);
  private timer?: ReturnType<typeof setInterval>;

  readonly detailsForm = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(60)]],
    phone: ['', [Validators.required, Validators.pattern(/^[6-9]\d{9}$/)]],
    email: ['', [Validators.email]],
    terms: [false, [Validators.requiredTrue]],
  });

  readonly otpForm = this.fb.nonNullable.group({
    otp: ['', [Validators.required, Validators.pattern(/^\d{6}$/)]],
  });

  readonly maskedPhone = computed(() => {
    const p = this.detailsForm.controls.phone.value;
    return p ? `+91 ${p.slice(0, 2)}••••••${p.slice(-2)}` : '';
  });

  constructor() {
    this.destroyRef.onDestroy(() => clearInterval(this.timer));
  }

  showError(name: 'name' | 'phone' | 'email' | 'terms'): boolean {
    const c = this.detailsForm.controls[name];
    return c.invalid && (c.touched || c.dirty);
  }

  sendOtp(): void {
    if (this.detailsForm.invalid) {
      this.detailsForm.markAllAsTouched();
      return;
    }
    const { name, phone, email } = this.detailsForm.getRawValue();
    this.loading.set(true);
    this.error.set(null);

    this.auth
      .requestOtp({ name: name.trim(), phone, email: email.trim() || undefined })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.loading.set(false);
          this.step.set('otp');
          this.startResendTimer();
        },
        error: () => {
          this.loading.set(false);
          this.error.set('We could not send the code. Check your number and try again.');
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
      .verifyOtp(this.detailsForm.controls.phone.value, this.otpForm.controls.otp.value)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.loading.set(false);
          this.router.navigate(['/vehicles']);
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

  editNumber(): void {
    this.error.set(null);
    this.otpForm.reset();
    this.step.set('details');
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