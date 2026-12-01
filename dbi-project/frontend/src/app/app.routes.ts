import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'builder' },
  { path: 'builder', title: 'Build a bouquet',
    loadComponent: () => import('./features/builder/builder.component').then(m => m.BuilderComponent) },
  { path: 'extras', title: 'Extras',
    loadComponent: () => import('./features/extras/extras.component').then(m => m.ExtrasComponent) },
  { path: 'checkout', title: 'Checkout',
    loadComponent: () => import('./features/checkout/checkout.component').then(m => m.CheckoutComponent) },
  { path: 'purchases', title: 'My orders',
    loadComponent: () => import('./features/purchases/purchases.component').then(m => m.PurchasesComponent) },
  { path: 'admin', title: 'Shop admin',
    loadComponent: () => import('./features/admin/admin.component').then(m => m.AdminComponent) },
  { path: '**', redirectTo: 'builder' }
];
