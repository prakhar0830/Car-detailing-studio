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
  readonly services = [
  { label: 'Car wash', icon: '<path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z" />' },
  { label: 'Detailing', icon: '<path d="M11 3l1.8 5.2L18 10l-5.2 1.8L11 17l-1.8-5.2L4 10l5.2-1.8z" /><path d="M18 15l.8 2.2L21 18l-2.2.8L18 21l-.8-2.2L15 18l2.2-.8z" />' },
  { label: 'PPF & Coating', icon: '<path d="M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6z" />' },
  { label: 'Customization', icon: '<circle cx="12" cy="12" r="3" /><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1" />' },
];

  readonly detailsForm = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(60)]],
    phone: ['', [Validators.required, Validators.pattern(/^[6-9]\d{9}$/)]],
    email: ['', [Validators.email]],
    terms: [false, [Validators.requiredTrue]],
  });

  readonly otpForm = this.fb.nonNullable.group({
    otp: ['', [Validators.required, Validators.pattern(/^\d{6}$/)]],
  });

 maskedPhone(): string {
  const p = this.detailsForm.controls.phone.value;
  return p ? `+91 ${p.slice(0, 2)}••••••${p.slice(-2)}` : '';
}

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