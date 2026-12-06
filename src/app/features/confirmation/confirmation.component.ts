import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { Booking, BookingService, longDate, slotLabel } from '../../core/booking.service';
import { segmentLabel } from '../../core/car-catalog';
import { formatPrice } from '../../core/package-catalog';
import { VehicleService, vehicleName } from '../../core/vehical.service';

@Component({
  selector: 'app-confirmation',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './confirmation.component.html',
  styleUrl: './confirmation.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConfirmationComponent {
  private readonly router = inject(Router);
  private readonly vehicles = inject(VehicleService);
  private readonly booking = inject(BookingService);

  readonly confirmed: Booking | null;
  readonly copied = signal(false);

  readonly longDate = longDate;
  readonly slotLabel = slotLabel;
  readonly formatPrice = formatPrice;

  constructor() {
    // Turns the booking page's choices into a saved booking. If there is nothing new to place
    // (for example after a refresh), this returns the most recent saved booking instead.
    const v = this.vehicles.selected();
    this.confirmed = this.booking.place(
      v
        ? { name: vehicleName(v), plate: v.plate, segment: v.segment, segmentLabel: segmentLabel(v.segment) }
        : null,
    );
    if (!this.confirmed) this.router.navigate(['/vehicles']);
  }

  firstName(b: Booking): string {
    return b.details.name.trim().split(/\s+/)[0];
  }

  addressLine(b: Booking): string {
    const d = b.details;
    const near = d.landmark ? `, near ${d.landmark}` : '';
    return `${d.house}, ${d.area}${near} – ${d.pincode}`;
  }

  paymentText(b: Booking): string {
    const method = b.details.payMethod === 'upi' ? 'UPI' : 'Card';
    return `${method} · ${b.paymentStatus === 'paid' ? 'Paid' : 'Pending'}`;
  }

  async copyRef(ref: string): Promise<void> {
    try {
      await navigator.clipboard.writeText(ref);
      this.copied.set(true);
      setTimeout(() => this.copied.set(false), 2000);
    } catch {
      // Clipboard can be blocked by the browser; the reference is still on screen to copy by hand.
    }
  }
}
