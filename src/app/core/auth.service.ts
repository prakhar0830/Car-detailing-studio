import { Injectable, signal } from '@angular/core';
import { Observable, delay, of, throwError } from 'rxjs';

export interface SignupPayload {
  name: string;
  phone: string;
  email?: string;
}

export interface AuthUser {
  id: string;
  name: string;
  phone: string;
  email?: string;
  role: 'customer' | 'staff' | 'admin';
}

/**
 * MOCK implementation so the UI works today.
 * When your backend is ready, replace the bodies with HttpClient calls:
 *   POST /auth/signup/request-otp   { name, phone, email }
 *   POST /auth/signup/verify-otp    { phone, otp }  -> { token, user }
 * The method signatures can stay exactly the same.
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly DEMO_OTP = '123456';
  private pending: SignupPayload | null = null;

  readonly user = signal<AuthUser | null>(null);

  requestOtp(payload: SignupPayload): Observable<void> {
    this.pending = payload;
    return of(void 0).pipe(delay(700));
  }

  verifyOtp(phone: string, otp: string): Observable<AuthUser> {
    if (!this.pending || this.pending.phone !== phone || otp !== this.DEMO_OTP) {
      return throwError(() => new Error('That code is incorrect. Check the SMS and try again.')).pipe(delay(500));
    }
    const user: AuthUser = {
      id: crypto.randomUUID(),
      name: this.pending.name,
      phone,
      email: this.pending.email,
      role: 'customer',
    };
    this.user.set(user);
    // TODO: store the JWT returned by the backend (memory + refresh cookie is safest)
    return of(user).pipe(delay(700));
  }
}
