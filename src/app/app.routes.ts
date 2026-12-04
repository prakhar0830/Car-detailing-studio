import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'signup' },
  {
    path: 'signup',
    loadComponent: () =>
      import('./features/auth/signup/signup.component').then((m) => m.SignupComponent),
  },
    {
    path: 'vehicles',
    loadComponent: () =>
      import('./features/vehicles/vehicles.component').then((m) => m.VehiclesComponent),
  },
];