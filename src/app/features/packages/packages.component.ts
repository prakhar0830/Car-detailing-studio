import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { BookingService } from '../../core/booking.service';
import { segmentLabel } from '../../core/car-catalog';
import { PLANS, Plan, formatPrice } from '../../core/package-catalog';
import { VehicleService, vehicleName } from '../../core/vehical.service';

@Component({
  selector: 'app-packages',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './packages.component.html',
  styleUrl: './packages.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PackagesComponent {
  private readonly router = inject(Router);
  private readonly vehicles = inject(VehicleService);
  private readonly booking = inject(BookingService);

  readonly vehicle = this.vehicles.selected;
  readonly plans = PLANS;
  readonly carName = computed(() => {
    const v = this.vehicle();
    return v ? vehicleName(v) : '';
  });
  readonly segment = computed(() => {
    const v = this.vehicle();
    return v ? segmentLabel(v.segment) : '';
  });

  constructor() {
    // No car chosen (for example the page was refreshed): go back and pick one first.
    if (!this.vehicle()) this.router.navigate(['/vehicles']);
  }

  price(plan: Plan): string {
    const v = this.vehicle();
    return v ? formatPrice(plan.prices[v.segment]) : '';
  }

  choose(plan: Plan): void {
    this.booking.select(plan.id);
    this.router.navigate(['/booking']); // next screen: address and time slot
  }
}
