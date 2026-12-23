import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { Program } from './core/api/models/curriculum.model';
import { CurriculumApiService } from './core/api/services/curriculum-api.service';
import { AuthService } from './core/auth/auth.service';
import { ThemeService } from './core/services/theme.service';
import { ToastService } from './core/services/toast.service';

@Component({
  selector: 'app-root',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <div class="flex min-h-screen flex-col">
      <header
        class="editorial-header sticky top-0 z-30 border-b border-[var(--rule-strong)] backdrop-blur-md"
      >
        <div class="mx-auto grid h-20 max-w-6xl grid-cols-3 items-center gap-3 px-4 sm:px-6">
          <!-- Left: Program Title -->
          <div class="flex min-w-0 items-center">
            <a
              routerLink="/"
              class="truncate font-serif text-sm font-semibold tracking-tight text-[var(--ink)] transition hover:text-[var(--accent)] sm:text-base"
            >
              {{ program()?.title ?? 'Curricle' }}
            </a>
          </div>

          <!-- Center: Curricle Logo with Rising Sun / Crescent Moon -->
          <div class="flex items-center justify-center">
            <a
              routerLink="/"
              aria-label="Dashboard"
              title="Dashboard"
              class="relative inline-flex h-[60px] w-[60px] items-center justify-center overflow-hidden rounded-full transition hover:opacity-85"
            >
              <!-- Warm Yellow Sun (rises in light mode, sets in dark mode) -->
              <svg class="logo-celestial logo-sun" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <circle cx="12" cy="12" r="5" fill="#F59E0B" />
                <path
                  d="M12 2.5v2.2M12 19.3v2.2M4.9 4.9l1.6 1.6M17.5 17.5l1.6 1.6M2.5 12h2.2M19.3 12h2.2M4.9 19.1l1.6-1.6M17.5 6.5l1.6-1.6"
                  stroke="#FBBF24"
                  stroke-width="2"
                  stroke-linecap="round"
                />
              </svg>

              <!-- Silver Crescent Moon (rises in dark mode, sets in light mode) -->
              <svg
                class="logo-celestial logo-moon drop-shadow-[0_0_3px_rgba(226,232,240,0.45)]"
                viewBox="0 0 24 24"
                fill="none"
                aria-hidden="true"
              >
                <path
                  d="M15.5 3.8a7.8 7.8 0 1 0 5.7 13.1A8.4 8.4 0 0 1 15.5 3.8Z"
                  fill="#E2E8F0"
                  stroke="#CBD5E1"
                  stroke-width="1"
                />
              </svg>

              <img
                src="/logo.png"
                alt="Curricle"
                width="60"
                height="60"
                class="relative z-10 h-[60px] w-[60px] object-contain transition dark:brightness-110 dark:invert"
              />
            </a>
          </div>

          <!-- Right: Library, Sessions, Auth (when enabled), Theme Toggle -->
          <nav class="flex items-center justify-end gap-1.5 sm:gap-2">
            <a
              routerLink="/library"
              routerLinkActive="!border-[var(--accent)] !bg-[var(--accent)] !text-white"
              aria-label="Resource Library"
              title="Resource Library"
              class="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[var(--rule-strong)] bg-[var(--surface)] text-[var(--ink-muted)] transition hover:bg-[var(--surface-muted)] hover:text-[var(--ink)]"
            >
              <svg
                class="h-4 w-4"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
                aria-hidden="true"
              >
                <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H19a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1H6.5a1 1 0 0 1 0-5H20" />
              </svg>
            </a>

            <a
              routerLink="/sessions"
              routerLinkActive="!border-[var(--accent)] !bg-[var(--accent)] !text-white"
              aria-label="Study Sessions"
              title="Study Sessions"
              class="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[var(--rule-strong)] bg-[var(--surface)] text-[var(--ink-muted)] transition hover:bg-[var(--surface-muted)] hover:text-[var(--ink)]"
            >
              <svg
                class="h-4 w-4"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
                aria-hidden="true"
              >
                <circle cx="12" cy="12" r="10" />
                <polyline points="12 6 12 12 16 14" />
              </svg>
            </a>

            @if (auth.enabled()) {
              @if (auth.authenticated()) {
                <button
                  type="button"
                  (click)="auth.logout()"
                  class="inline-flex h-8 cursor-pointer items-center rounded-md border border-[var(--rule-strong)] bg-[var(--surface)] px-2.5 text-xs font-medium text-[var(--ink-muted)] transition hover:bg-[var(--surface-muted)] hover:text-[var(--ink)]"
                >
                  Sign out
                </button>
              } @else {
                <button
                  type="button"
                  (click)="auth.login()"
                  class="inline-flex h-8 cursor-pointer items-center rounded-md bg-[var(--accent)] px-2.5 text-xs font-semibold text-white transition hover:bg-[var(--accent-hover)]"
                >
                  Sign in
                </button>
              }
            }

            <button
              type="button"
              (click)="theme.toggle()"
              aria-label="Toggle color theme"
              title="Toggle color theme"
              class="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md border border-[var(--rule-strong)] bg-[var(--surface)] text-[var(--ink-muted)] transition hover:bg-[var(--surface-muted)] hover:text-[var(--ink)]"
            >
              <svg
                class="hidden h-4 w-4 dark:block"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
                aria-hidden="true"
              >
                <circle cx="12" cy="12" r="4" />
                <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
              </svg>
              <svg
                class="block h-4 w-4 dark:hidden"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
                aria-hidden="true"
              >
                <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
              </svg>
            </button>
          </nav>
        </div>
      </header>

      <main class="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
        <router-outlet />
      </main>

      <footer class="border-t border-[var(--rule)] py-6 text-xs text-[var(--ink-muted)]">
        <div class="mx-auto flex max-w-6xl items-center justify-between px-4 sm:px-6">
          <span class="font-serif italic">Powered by Curricle</span>
          @if (program()?.updated; as updated) {
            <span class="font-mono text-[11px]">Updated {{ updated }}</span>
          }
        </div>
      </footer>

      @if (toast.toasts().length > 0) {
        <div class="no-print fixed right-4 bottom-4 z-50 flex flex-col gap-2">
          @for (t of toast.toasts(); track t.id) {
            <div
              class="flex items-center gap-3 rounded-md border px-3.5 py-2.5 text-xs shadow-lg"
              [class]="
                t.kind === 'error'
                  ? 'border-red-400 bg-red-50 text-red-800 dark:bg-red-950 dark:text-red-200'
                  : 'border-[var(--accent)] bg-[var(--surface)] text-[var(--ink)]'
              "
            >
              <span>{{ t.text }}</span>
              <button type="button" (click)="toast.dismiss(t.id)" class="opacity-70 hover:opacity-100">
                ✕
              </button>
            </div>
          }
        </div>
      }
    </div>
  `,
})
export class AppComponent implements OnInit {
  private readonly curriculumApi = inject(CurriculumApiService);
  readonly theme = inject(ThemeService);
  readonly auth = inject(AuthService);
  readonly toast = inject(ToastService);

  readonly program = signal<Program | null>(null);

  ngOnInit(): void {
    this.curriculumApi.getProgram().subscribe({
      next: (prog) => this.program.set(prog),
      error: () => {},
    });
  }
}
