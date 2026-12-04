import { Injectable, computed, signal } from '@angular/core';
import { Segment } from './car-catalog';

export interface Vehicle {
  id: string;
  brand: string;
  model: string;
  segment: Segment;
  plate: string;
  color?: string;
}

export const vehicleName = (v: Vehicle): string => (v.brand === 'Other' ? v.model : `${v.brand} ${v.model}`);

/**
 * TEMPORARY: cars are kept in this browser's localStorage so the flow works today.
 * When the backend exists, replace load/persist with API calls (GET/POST /vehicles),
 * so cars belong to the logged-in account instead of the browser.
 */
@Injectable({ providedIn: 'root' })
export class VehicleService {
  private readonly KEY = 'anjani.vehicles';

  readonly vehicles = signal<Vehicle[]>(this.load());
  readonly selectedId = signal<string | null>(null);
  readonly selected = computed(() => this.vehicles().find((v) => v.id === this.selectedId()) ?? null);

  add(data: Omit<Vehicle, 'id'>): Vehicle {
    const vehicle: Vehicle = { ...data, id: crypto.randomUUID() };
    this.vehicles.update((list) => [...list, vehicle]);
    this.persist();
    return vehicle;
  }

  remove(id: string): void {
    this.vehicles.update((list) => list.filter((v) => v.id !== id));
    if (this.selectedId() === id) this.selectedId.set(null);
    this.persist();
  }

  select(id: string): void {
    this.selectedId.set(id);
  }

  private load(): Vehicle[] {
    try {
      return JSON.parse(localStorage.getItem(this.KEY) ?? '[]') as Vehicle[];
    } catch {
      return [];
    }
  }

  private persist(): void {
    try {
      localStorage.setItem(this.KEY, JSON.stringify(this.vehicles()));
    } catch {
      // Storage can be unavailable (private mode); the app still works for this session.
    }
  }
}