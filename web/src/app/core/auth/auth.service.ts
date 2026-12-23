import { inject, Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { catchError, firstValueFrom, of } from 'rxjs';
import { AuthStatus } from '../api/models/tracking.model';

/**
 * Thin BFF auth skeleton over Go.
 * Go owns the entire OAuth/OIDC flow and HttpOnly session cookies;
 * Angular only queries /api/v1/auth/status and forwards to /api/v1/auth/login.
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);

  readonly enabled = signal(false);
  readonly authenticated = signal(false);
  readonly loaded = signal(false);

  async init(): Promise<void> {
    const status = await firstValueFrom(
      this.http
        .get<AuthStatus>('/api/v1/auth/status')
        .pipe(catchError(() => of<AuthStatus>({ enabled: false, authenticated: false })))
    );
    this.enabled.set(status.enabled);
    this.authenticated.set(status.authenticated);
    this.loaded.set(true);
  }

  login(): void {
    window.location.href = '/api/v1/auth/login';
  }

  logout(): void {
    window.location.href = '/api/v1/auth/logout';
  }
}
