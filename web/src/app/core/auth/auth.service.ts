import { HttpClient } from '@angular/common/http';
import { inject, Injectable, signal } from '@angular/core';
import { ApiConfiguration } from '@reton2/curricle-api/api-configuration';
import { authStatusGet } from '@reton2/curricle-api/functions';
import { catchError, firstValueFrom, map, of } from 'rxjs';
import { AuthStatus } from '../api/models/tracking.model';

/**
 * Thin BFF auth skeleton over Go.
 * Go owns the entire OAuth/OIDC flow and HttpOnly session cookies;
 * Angular only queries /api/v1/auth/status and forwards to /api/v1/auth/login.
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly config = inject(ApiConfiguration);

  readonly enabled = signal(false);
  readonly authenticated = signal(false);
  readonly loaded = signal(false);

  async init(): Promise<void> {
    const status = await firstValueFrom(
      authStatusGet(this.http, this.config.rootUrl).pipe(
        map((r) => r.body),
        catchError(() => of<AuthStatus>({ enabled: false, authenticated: false }))
      )
    );
    this.enabled.set(status.enabled);
    this.authenticated.set(status.authenticated);
    this.loaded.set(true);
  }

  login(): void {
    window.location.href = `${this.config.rootUrl}/auth/login`;
  }

  logout(): void {
    window.location.href = `${this.config.rootUrl}/auth/logout`;
  }
}
