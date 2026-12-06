import { Injectable, computed, signal } from '@angular/core';
import { Segment } from './car-catalog';
import { PLANS } from './package-catalog';

export type PayMethod = 'upi' | 'card';

/** What the booking page collects. Fields marked optional may be empty strings. */
export interface BookingDetails {
  name: string;
  phone: string;
  house: string;
  area: string;
  pincode: string;
  landmark?: string;
  notes?: string;
  mapLink?: string;
  addressType?: string;
  date: string; // yyyy-mm-dd, first visit
  slot: string; // slot id such as '09-11'
  payMethod: PayMethod;
}

export interface CarSnapshot {
  name: string;
  plate: string;
  segment: Segment;
  segmentLabel: string;
}

export interface Booking {
  id: string;
  ref: string;
  createdAt: string;
  car: CarSnapshot;
  planId: string;
  planName: string;
  planTagline: string;
  monthlyPrice: number;
  details: BookingDetails;
  /** Stays 'pending' until a payment gateway is connected; set to 'paid' after a successful payment. */
  paymentStatus: 'pending' | 'paid';
}

/** '09-11' -> '9:00 – 11:00 AM', '11-13' -> '11:00 AM – 1:00 PM' (same labels the booking page shows). */
export function slotLabel(id: string): string {
  const [start, end] = id.split('-').map(Number);
  const hour = (h: number) => `${h % 12 || 12}:00`;
  const half = (h: number) => (h >= 12 ? 'PM' : 'AM');
  return half(start) === half(end)
    ? `${hour(start)} – ${hour(end)} ${half(end)}`
    : `${hour(start)} ${half(start)} – ${hour(end)} ${half(end)}`;
}

/** '2026-12-07' -> 'Monday, 7 December 2026' */
export function longDate(iso: string): string {
  return new Date(`${iso}T00:00:00`).toLocaleDateString('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

/**
 * Holds what the customer has picked in the booking flow (car lives in VehicleService,
 * plan and details live here) and the bookings they have placed.
 *
 * TEMPORARY: bookings are kept in this browser's localStorage so the flow works today.
 * When the backend exists, replace place() with POST /bookings (and take payment there).
 */
@Injectable({ providedIn: 'root' })
export class BookingService {
  private readonly KEY = 'anjani.bookings';

  readonly planId = signal<string | null>(null);
  readonly plan = computed(() => PLANS.find((p) => p.id === this.planId()) ?? null);
  readonly details = signal<BookingDetails | null>(null);
  readonly bookings = signal<Booking[]>(this.load());

  private readonly lastId = signal<string | null>(null);
  /** The booking just placed, or (after a refresh) the most recent saved one. */
  readonly last = computed(() => {
    const list = this.bookings();
    return list.find((b) => b.id === this.lastId()) ?? list[list.length - 1] ?? null;
  });

  select(id: string): void {
    this.planId.set(id);
  }

  setDetails(details: BookingDetails): void {
    this.details.set(details);
  }

  /**
   * Turns the plan and details into a saved booking. Safe to call twice: once the booking is
   * placed the plan and details are cleared, so a second call returns the same booking.
   */
  place(car: CarSnapshot | null): Booking | null {
    const details = this.details();
    const plan = this.plan();
    if (!details || !plan || !car) return this.last();

    const id = crypto.randomUUID();
    const booking: Booking = {
      id,
      ref: `ANJ-${id.slice(0, 6).toUpperCase()}`,
      createdAt: new Date().toISOString(),
      car,
      planId: plan.id,
      planName: plan.name,
      planTagline: plan.tagline,
      monthlyPrice: plan.prices[car.segment],
      details,
      paymentStatus: 'pending',
    };

    this.bookings.update((list) => [...list, booking]);
    this.lastId.set(id);
    this.persist();
    this.reset();
    return booking;
  }

  /** Clears the in-progress choices (not the saved bookings). */
  reset(): void {
    this.planId.set(null);
    this.details.set(null);
  }

  private load(): Booking[] {
    try {
      return JSON.parse(localStorage.getItem(this.KEY) ?? '[]') as Booking[];
    } catch {
      return [];
    }
  }

  private persist(): void {
    try {
      localStorage.setItem(this.KEY, JSON.stringify(this.bookings()));
    } catch {
      // Storage can be unavailable (private mode); the app still works for this session.
    }
  }
}
