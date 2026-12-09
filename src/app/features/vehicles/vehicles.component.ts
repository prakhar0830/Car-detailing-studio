import { ChangeDetectionStrategy, Component, HostListener, computed, effect, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { CATALOG, SEGMENTS, Segment, segmentLabel } from '../../core/car-catalog';
import { VehicleService, vehicleName } from '../../core/vehical.service';
import { AuthService } from '../../core/auth.service';

// Standard (UP32 AB 1234) and Bharat series (22 BH 1234 AA) plates; spaces/hyphens allowed.
const PLATE = /^(?:[A-Z]{2}[\s-]?\d{1,2}[\s-]?[A-Z]{1,3}[\s-]?\d{4}|\d{2}[\s-]?BH[\s-]?\d{4}[\s-]?[A-Z]{1,2})$/i;

type FieldName = 'brand' | 'model' | 'segment' | 'plate' | 'color';

@Component({
  selector: 'app-vehicles',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './vehicles.component.html',
  styleUrl: './vehicles.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class VehiclesComponent {
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);
  private readonly store = inject(VehicleService);
  private readonly auth = inject(AuthService);

  readonly brands = Object.keys(CATALOG);
  readonly segments = SEGMENTS;
  readonly segmentLabel = segmentLabel;
  readonly name = vehicleName;
  readonly vehicles = this.store.vehicles;
  readonly showForm = signal(this.store.vehicles().length === 0);
  readonly bookingModalOpen = signal(false);
  readonly menuOpen = signal(false);

  readonly form = this.fb.nonNullable.group({
    brand: ['', Validators.required],
    model: ['', [Validators.required, Validators.maxLength(40)]],
    segment: this.fb.nonNullable.control<Segment | ''>('', Validators.required),
    plate: ['', [Validators.required, Validators.pattern(PLATE)]],
    color: ['', Validators.maxLength(30)],
  });

  private readonly brand = toSignal(this.form.controls.brand.valueChanges, { initialValue: '' });
  readonly isOther = computed(() => this.brand() === 'Other');
  readonly models = computed(() => CATALOG[this.brand()] ?? []);
  readonly firstName = computed(() => this.auth.user()?.name.trim().split(/\s+/)[0] ?? '');

  constructor() {
    const { brand, model, segment } = this.form.controls;

    // New brand: clear model and type. Picking a known model: fill the type automatically.
    brand.valueChanges.pipe(takeUntilDestroyed()).subscribe(() => {
      model.reset('');
      segment.reset('');
    });
    model.valueChanges.pipe(takeUntilDestroyed()).subscribe((m) => {
      const hit = this.models().find((x) => x.model === m);
      if (hit) segment.setValue(hit.segment);
    });

    // Modal khula ho to peeche ka page scroll na kare (mobile par zaroori)
    effect((onCleanup) => {
      document.body.style.overflow = this.bookingModalOpen() ? 'hidden' : '';
      onCleanup(() => (document.body.style.overflow = ''));
    });
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.closeBooking();
    this.closeMenu();
  }

  toggleMenu(): void {
    this.menuOpen.update((v) => !v);
  }

  closeMenu(): void {
    this.menuOpen.set(false);
  }

  openBooking(): void {
    this.closeMenu();
    this.showForm.set(this.vehicles().length === 0);
    this.bookingModalOpen.set(true);
  }

  closeBooking(): void {
    this.bookingModalOpen.set(false);
  }

  show(field: FieldName): boolean {
    const c = this.form.controls[field];
    return c.invalid && (c.touched || c.dirty);
  }

  save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    const created = this.store.add({
      brand: v.brand,
      model: v.model.trim(),
      segment: v.segment as Segment,
      plate: v.plate.toUpperCase().replace(/[\s-]/g, ''),
      color: v.color.trim() || undefined,
    });
    this.choose(created.id);
  }

  choose(id: string): void {
    this.store.select(id);
    this.bookingModalOpen.set(false);
    this.router.navigate(['/packages']);
  }

  remove(id: string): void {
    this.store.remove(id);
    if (this.vehicles().length === 0) this.showForm.set(true);
  }

  cancel(): void {
    this.form.reset();
    this.showForm.set(false);
  }

  logout(): void {
    this.auth.logout();
    this.router.navigate(['/login']);
  }
}