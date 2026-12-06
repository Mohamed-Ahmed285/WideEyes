import { Routes } from '@angular/router';
import { AuthLayout } from './layout/auth-layout/auth-layout';
import { AppShell } from './layout/app-shell/app-shell';
import { authGuard, landingGuard } from './core/guards/auth.guard';

export const routes: Routes = [
{
    path: '',
    pathMatch: 'full',
    title: 'Wide Eyes · Your money, in perspective',
    canActivate: [landingGuard],
    loadComponent: () => import('./pages/landing/landing').then(m => m.Landing),
  },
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
    path: '',
    component: AppShell,
    canActivate: [authGuard],
    children: [
      {
        path: 'dashboard',
        title: 'Dashboard · Wide Eyes',
        loadComponent: () => import('./pages/dashboard/dashboard').then(m => m.Dashboard),
      },
      {
        path: 'expenses',
        title: 'Expenses · Wide Eyes',
        loadComponent: () => import('./pages/expenses-page/expenses-page').then(m => m.ExpensesPage),
      },
      {
        path: 'income',
        title: 'Income · Wide Eyes',
        loadComponent: () => import('./pages/income-page/income-page').then(m => m.IncomePage),
      },
      {
        path: 'goals',
        title: 'Saving Goals · Wide Eyes',
        loadComponent: () => import('./pages/goals-page/goals-page').then(m => m.GoalsPage),
      },
        {
        path: 'settings',
        title: 'Settings & Profile · Wide Eyes',
        loadComponent: () => import('./pages/settings-page/settings-page').then(m => m.SettingsPage),
      },
    ],
  },
  { path: '**', redirectTo: 'dashboard' },
];
