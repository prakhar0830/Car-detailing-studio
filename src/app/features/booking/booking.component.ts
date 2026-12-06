import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { BookingService } from '../../core/booking.service';
import { segmentLabel } from '../../core/car-catalog';
import { formatPrice } from '../../core/package-catalog';
import { VehicleService, vehicleName } from '../../core/vehical.service';

type PayMethod = 'upi' | 'card';
type FieldName = 'name' | 'phone' | 'house' | 'area' | 'pincode';
type LocationState = 'idle' | 'locating' | 'found' | 'failed';

interface DayOption {
  iso: string;
  weekday: string;
  day: number;
  month: string;
  label: string; // "Today" / "Tomorrow" / ''
}

interface SlotOption {
  id: string;
  label: string;
  start: number; // start hour, 24h clock
}

/** A same-day slot must start at least this many minutes from now. Change to suit your team. */
const LEAD_MINUTES = 120;

@Component({
  selector: 'app-booking',
  standalone: true,
  imports: [RouterLink, ReactiveFormsModule],
  templateUrl: './booking.component.html',
  styleUrl: './booking.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BookingComponent {
  private readonly router = inject(Router);
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly vehicles = inject(VehicleService);
  private readonly booking = inject(BookingService);

  readonly vehicle = this.vehicles.selected;
  readonly plan = this.booking.plan;

  readonly carName = computed(() => {
    const v = this.vehicle();
    return v ? vehicleName(v) : '';
  });
  readonly segment = computed(() => {
    const v = this.vehicle();
    return v ? segmentLabel(v.segment) : '';
  });
  readonly price = computed(() => {
    const v = this.vehicle();
    const p = this.plan();
    return v && p ? formatPrice(p.prices[v.segment]) : '';
  });

  readonly days: DayOption[] = this.buildDays(7);
  readonly slots: SlotOption[] = [
    { id: '07-09', label: '7:00 – 9:00 AM', start: 7 },
    { id: '09-11', label: '9:00 – 11:00 AM', start: 9 },
    { id: '11-13', label: '11:00 AM – 1:00 PM', start: 11 },
    { id: '14-16', label: '2:00 – 4:00 PM', start: 14 },
    { id: '16-18', label: '4:00 – 6:00 PM', start: 16 },
  ];

  readonly addressTypes = ['Home', 'Office', 'Other'];

  readonly selectedDay = signal<string>(this.days[1]?.iso ?? this.days[0].iso);
  readonly selectedSlot = signal<string | null>(null);
  readonly payMethod = signal<PayMethod>('upi');
  readonly submitted = signal(false);
  readonly locationState = signal<LocationState>('idle');

  readonly selectedDayLabel = computed(() => {
    const d = this.days.find((x) => x.iso === this.selectedDay());
    return d ? `${d.label || d.weekday}, ${d.day} ${d.month}` : '';
  });
  readonly selectedSlotLabel = computed(
    () => this.slots.find((s) => s.id === this.selectedSlot())?.label ?? '',
  );

  // Name and phone are already known from signup, so they are prefilled when available.
  readonly form = this.fb.nonNullable.group({
    name: [this.auth.user()?.name ?? '', [Validators.required, Validators.minLength(2)]],
    phone: [this.auth.user()?.phone ?? '', [Validators.required, Validators.pattern(/^[6-9]\d{9}$/)]],
    house: ['', Validators.required],
    area: ['', Validators.required],
    landmark: [''],
    pincode: ['', [Validators.required, Validators.pattern(/^\d{6}$/)]],
    addressType: ['Home'],
    notes: [''],
    mapLink: [''], // filled by "Use My Location"; travels with the other details
  });

  constructor() {
    if (!this.vehicle() || !this.plan()) this.router.navigate(['/vehicles']);
  }

  invalid(name: FieldName): boolean {
    const c = this.form.controls[name];
    return c.invalid && (c.touched || this.submitted());
  }

  /** True when a slot cannot be booked: today only, and too close to now. */
  slotDisabled(slot: SlotOption, iso: string = this.selectedDay()): boolean {
    if (iso !== this.days[0].iso) return false;
    const now = new Date();
    return slot.start * 60 < now.getHours() * 60 + now.getMinutes() + LEAD_MINUTES;
  }

  /** A day is disabled when none of its slots can be booked (for example late evening today). */
  dayDisabled(day: DayOption): boolean {
    return this.slots.every((s) => this.slotDisabled(s, day.iso));
  }

  pickDay(iso: string): void {
    this.selectedDay.set(iso);
    const chosen = this.slots.find((s) => s.id === this.selectedSlot());
    if (chosen && this.slotDisabled(chosen)) this.selectedSlot.set(null);
  }

  pickSlot(id: string): void {
    this.selectedSlot.set(id);
  }

  pickPay(m: PayMethod): void {
    this.payMethod.set(m);
  }

  useMyLocation(): void {
    if (!navigator.geolocation) {
      this.locationState.set('failed');
      return;
    }
    this.locationState.set('locating');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        this.form.controls.mapLink.setValue(
          `https://www.google.com/maps?q=${latitude.toFixed(6)},${longitude.toFixed(6)}`,
        );
        this.locationState.set('found');
      },
      () => this.locationState.set('failed'),
      { enableHighAccuracy: true, timeout: 10000 },
    );
  }

  confirm(): void {
    this.submitted.set(true);
    this.form.markAllAsTouched();
    if (this.form.invalid || !this.selectedSlot()) {
      this.scrollToFirstProblem();
      return;
    }

    this.booking.setDetails({
      ...this.form.getRawValue(),
      date: this.selectedDay(),
      slot: this.selectedSlot()!,
      payMethod: this.payMethod(),
    });

    // TODO: open Razorpay (or your gateway) checkout, then navigate on payment success.
    this.router.navigate(['/confirmation']);
  }

  /** The submit button is at the bottom, so bring the first mistake into view. */
  private scrollToFirstProblem(): void {
    requestAnimationFrame(() => {
      document.querySelector('.is-invalid, .error')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
  }

  private buildDays(count: number): DayOption[] {
    const out: DayOption[] = [];
    const wd = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const mo = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    for (let i = 0; i < count; i++) {
      const d = new Date();
      d.setDate(d.getDate() + i);
      const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      out.push({
        iso,
        weekday: wd[d.getDay()],
        day: d.getDate(),
        month: mo[d.getMonth()],
        label: i === 0 ? 'Today' : i === 1 ? 'Tomorrow' : '',
      });
    }
    return out;
  }
}
