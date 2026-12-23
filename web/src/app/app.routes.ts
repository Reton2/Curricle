import { Routes } from '@angular/router';
import { authGuard } from './core/auth/auth.guard';

export const routes: Routes = [
  {
    path: '',
    title: 'Curricle · Dashboard',
    canActivate: [authGuard],
    loadComponent: () => import('./features/dashboard/dashboard.page').then((m) => m.DashboardPage),
  },
  {
    path: 'courses/:slug',
    title: 'Curricle · Course',
    canActivate: [authGuard],
    loadComponent: () => import('./features/course/course.page').then((m) => m.CoursePage),
  },
  {
    path: 'sessions',
    title: 'Curricle · Sessions',
    canActivate: [authGuard],
    loadComponent: () => import('./features/sessions/sessions.page').then((m) => m.SessionsPage),
  },
  {
    path: 'library',
    title: 'Curricle · Library',
    canActivate: [authGuard],
    loadComponent: () => import('./features/library/library.page').then((m) => m.LibraryPage),
  },
  { path: '**', redirectTo: '' },
];
