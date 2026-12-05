import { Routes } from '@angular/router';
import { AuthLayout } from './layout/auth-layout/auth-layout';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'auth/login' },
  {
    path: 'auth',
    component: AuthLayout,
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'login' },
      {
        path: 'login',
        title: 'Login · Wide Eyes',
        loadComponent: () => import('./pages/auth/login/login').then(m => m.Login),
      },
      {
        path: 'register',
        title: 'Create account · Wide Eyes',
        loadComponent: () => import('./pages/auth/register/register').then(m => m.Register),
      },
      {
        path: 'forgot-password',
        title: 'Forgot password · Wide Eyes',
        loadComponent: () =>
          import('./pages/auth/forgot-password/forgot-password').then(m => m.ForgotPassword),
      },
    ],
  },
  {
    path: 'dashboard',
    loadComponent: () => import('./pages/dashboard/dashboard').then(m => m.Dashboard),
  },
  { path: '**', redirectTo: 'auth/login' },
];
