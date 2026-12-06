import { Injectable, signal } from '@angular/core';
import { Observable, delay, of, switchMap, throwError, timer } from 'rxjs';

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

/** Error message used when someone tries to log in with a number that has no account. */
export const NO_ACCOUNT = 'NO_ACCOUNT';

interface PendingOtp {
  phone: string;
  signup?: SignupPayload; // present only when the code was requested from the signup page
}

/**
 * MOCK implementation so the UI works today. Accounts and the login session are kept in
 * this browser's localStorage; the demo OTP is always 123456.
 *
 * When your backend is ready, replace the bodies with HttpClient calls and keep the
 * method signatures the same:
 *   POST /auth/signup/request-otp   { name, phone, email }
 *   POST /auth/login/request-otp    { phone }                -> error if no account
 *   POST /auth/verify-otp           { phone, otp }           -> { token, user }
 * The real session should be a token from the server (httpOnly cookie is safest),
 * never data the browser can edit.
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly DEMO_OTP = '123456';
  private readonly USERS_KEY = 'anjani.users';
  private readonly SESSION_KEY = 'anjani.session';
  private pending: PendingOtp | null = null;

  readonly user = signal<AuthUser | null>(this.read<AuthUser | null>(this.SESSION_KEY, null));

  /** Signup: send a code for a new (or returning) customer. */
  requestOtp(payload: SignupPayload): Observable<void> {
    this.pending = { phone: payload.phone, signup: payload };
    return of(void 0).pipe(delay(700));
  }

  /** Login: send a code, but only if this number already has an account. */
  requestLoginOtp(phone: string): Observable<void> {
    const exists = this.read<AuthUser[]>(this.USERS_KEY, []).some((u) => u.phone === phone);
    if (!exists) return this.fail(NO_ACCOUNT);
    this.pending = { phone };
    return of(void 0).pipe(delay(700));
  }

  /** Works for both signup and login: checks the code, then starts the session. */
  verifyOtp(phone: string, otp: string): Observable<AuthUser> {
    const p = this.pending;
    if (!p || p.phone !== phone || otp !== this.DEMO_OTP) {
      return this.fail('That code is incorrect. Check the SMS and try again.');
    }

    const users = this.read<AuthUser[]>(this.USERS_KEY, []);
    let user = users.find((u) => u.phone === phone);

    if (p.signup) {
      user = {
        id: user?.id ?? crypto.randomUUID(),
        name: p.signup.name,
        phone,
        email: p.signup.email,
        role: 'customer',
      };
      this.write(this.USERS_KEY, [...users.filter((u) => u.phone !== phone), user]);
    }

    if (!user) return this.fail(NO_ACCOUNT);

    this.pending = null;
    this.user.set(user);
    this.write(this.SESSION_KEY, user);
    return of(user).pipe(delay(700));
  }

  logout(): void {
    this.user.set(null);
    try {
      localStorage.removeItem(this.SESSION_KEY);
    } catch {
      // Storage can be unavailable (private mode); the in-memory session is already cleared.
    }
  }

  /** rxjs `delay` does not delay errors, so wait first and then fail. */
  private fail(message: string): Observable<never> {
    return timer(500).pipe(switchMap(() => throwError(() => new Error(message))));
  }

  private read<T>(key: string, fallback: T): T {
    try {
      const raw = localStorage.getItem(key);
      return raw ? (JSON.parse(raw) as T) : fallback;
    } catch {
      return fallback;
    }
  }

  private write(key: string, value: unknown): void {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Storage can be unavailable (private mode); the app still works for this session.
    }
  }
}
