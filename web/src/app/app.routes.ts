import { Routes } from '@angular/router';
import { authGuard } from './core/auth/auth.guard';

export const routes: Routes = [
  {
    path: '',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/dashboard/dashboard.page').then((m) => m.DashboardPage),
  },
  {
    path: 'courses/:slug',
    canActivate: [authGuard],
    loadComponent: () => import('./features/course/course.page').then((m) => m.CoursePage),
  },
  {
    path: 'sessions',
    canActivate: [authGuard],
    loadComponent: () => import('./features/sessions/sessions.page').then((m) => m.SessionsPage),
  },
  {
    path: 'library',
    canActivate: [authGuard],
    loadComponent: () => import('./features/library/library.page').then((m) => m.LibraryPage),
  },
  { path: '**', redirectTo: '' },
];
