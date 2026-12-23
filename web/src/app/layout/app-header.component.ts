import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { NgIcon } from '@ng-icons/core';
import { AuthService } from '../core/auth/auth.service';
import { ThemeService } from '../core/services/theme.service';
import { SessionLoggerPopoverComponent } from '../shared/components/session-logger-popover.component';
import { UiButtonDirective } from '../shared/ui';
import { BrandLogoComponent } from './brand-logo.component';

@Component({
  selector: 'app-header',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterLink,
    RouterLinkActive,
    NgIcon,
    UiButtonDirective,
    BrandLogoComponent,
    SessionLoggerPopoverComponent,
  ],
  host: { class: 'sticky top-0 z-30 block' },
  template: `
    <header class="editorial-header border-b border-[var(--rule-strong)] backdrop-blur-md">
      <div class="mx-auto grid h-20 max-w-6xl grid-cols-3 items-center gap-3 px-4 sm:px-6">
        <div class="flex min-w-0 items-center">
          <a
            routerLink="/"
            class="truncate font-serif text-sm font-semibold tracking-tight text-[var(--ink)] transition hover:text-[var(--accent)] sm:text-base"
          >
            {{ programTitle() }}
          </a>
        </div>

        <div class="flex items-center justify-center">
          <app-brand-logo />
        </div>

        <nav class="flex items-center justify-end gap-1.5 sm:gap-2">
          <a
            routerLink="/library"
            routerLinkActive="border-[var(--accent)]! bg-[var(--accent)]! text-white!"
            uiButton
            variant="muted"
            size="icon"
            aria-label="Resource Library"
            title="Resource Library"
          >
            <ng-icon name="lucideBookOpen" class="text-base" aria-hidden="true" />
          </a>

          <app-session-logger-popover />

          @if (auth.enabled()) {
            @if (auth.authenticated()) {
              <button type="button" uiButton variant="muted" (click)="auth.logout()">
                Sign out
              </button>
            } @else {
              <button type="button" uiButton variant="primary" (click)="auth.login()">
                Sign in
              </button>
            }
          }

          <button
            type="button"
            uiButton
            variant="muted"
            size="icon"
            (click)="theme.toggle()"
            aria-label="Toggle color theme"
            title="Toggle color theme"
          >
            @if (theme.dark()) {
              <ng-icon name="lucideSun" class="text-base" aria-hidden="true" />
            } @else {
              <ng-icon name="lucideMoon" class="text-base" aria-hidden="true" />
            }
          </button>
        </nav>
      </div>
    </header>
  `,
})
export class AppHeaderComponent {
  readonly programTitle = input<string>('Curricle');
  readonly theme = inject(ThemeService);
  readonly auth = inject(AuthService);
}
