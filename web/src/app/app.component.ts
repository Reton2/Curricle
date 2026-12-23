import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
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
        class="sticky top-0 z-30 border-b border-[var(--rule-strong)] bg-[var(--paper)]/95 backdrop-blur-md"
      >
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
            <a
              routerLink="/"
              aria-label="Dashboard"
              title="Dashboard"
              class="inline-flex h-14 w-14 items-center justify-center overflow-hidden rounded-full transition hover:opacity-85"
            >
              <img
                src="/logo.png"
                alt="Curricle"
                width="56"
                height="56"
                class="h-14 w-14 object-contain transition dark:brightness-110 dark:invert"
              />
            </a>
          </div>

          <nav class="flex items-center justify-end gap-1.5 sm:gap-2">
            <a
              routerLink="/sessions"
              routerLinkActive="border-[var(--accent)] bg-[var(--accent)] text-white"
              class="inline-flex h-8 items-center rounded-md border border-[var(--rule-strong)] bg-[var(--surface)] px-2.5 text-xs font-medium text-[var(--ink-muted)] transition hover:bg-[var(--surface-muted)] hover:text-[var(--ink)]"
            >
              Sessions
            </a>
            <a
              routerLink="/library"
              routerLinkActive="border-[var(--accent)] bg-[var(--accent)] text-white"
              class="inline-flex h-8 items-center rounded-md border border-[var(--rule-strong)] bg-[var(--surface)] px-2.5 text-xs font-medium text-[var(--ink-muted)] transition hover:bg-[var(--surface-muted)] hover:text-[var(--ink)]"
            >
              Library
            </a>
            @if (auth.enabled()) {
              @if (auth.authenticated()) {
                <button
                  type="button"
                  (click)="auth.logout()"
                  class="inline-flex h-8 items-center rounded-md border border-[var(--rule-strong)] bg-[var(--surface)] px-2.5 text-xs font-medium text-[var(--ink-muted)] transition hover:bg-[var(--surface-muted)] hover:text-[var(--ink)]"
                >
                  Sign out
                </button>
              } @else {
                <button
                  type="button"
                  (click)="auth.login()"
                  class="inline-flex h-8 items-center rounded-md border border-[var(--accent)] bg-[var(--accent)] px-2.5 text-xs font-medium text-white transition hover:bg-[var(--accent-hover)]"
                >
                  Sign in
                </button>
              }
            }
            <button
              type="button"
              (click)="theme.toggle()"
              [attr.aria-label]="theme.dark() ? 'Switch to light mode' : 'Switch to dark mode'"
              class="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[var(--rule-strong)] bg-[var(--surface)] text-xs text-[var(--ink-muted)] transition hover:bg-[var(--surface-muted)] hover:text-[var(--ink)]"
            >
              {{ theme.dark() ? '☀' : '☾' }}
            </button>
          </nav>
        </div>
      </header>

      <main class="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
        <router-outlet />
      </main>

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

  readonly programTitle = signal('Curricle');

  ngOnInit(): void {
    this.curriculumApi.getProgram().subscribe({
      next: (prog) => this.programTitle.set(prog.title),
      error: () => {},
    });
  }
}
