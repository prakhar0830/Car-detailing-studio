import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'signup' },
  {
    path: 'signup',
    loadComponent: () =>
      import('./features/auth/signup/signup.component').then((m) => m.SignupComponent),
  },
  {
    path: 'login',
    loadComponent: () =>
      import('./features/auth/login/login.component').then((m) => m.LoginComponent),
  },
    {
    path: 'vehicles',
    loadComponent: () =>
      import('./features/vehicles/vehicles.component').then((m) => m.VehiclesComponent),
  },
  {
    path: 'packages',
    loadComponent: () =>
      import('./features/packages/packages.component').then((m) => m.PackagesComponent),
  },
  {
    path: 'booking',
    loadComponent: () =>
      import('./features/booking/booking.component').then((m) => m.BookingComponent),
  },
  {
    path: 'confirmation',
    loadComponent: () =>
     import('./features/confirmation/confirmation.component').then((m) => m.ConfirmationComponent),
  },
];

