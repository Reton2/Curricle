import { ChangeDetectionStrategy, Component, inject, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HabitSummaryComponent } from './components/habit-summary.component';
import { SessionFormComponent } from './components/session-form.component';
import { SessionRowComponent } from './components/session-row.component';
import { SessionsStore } from './sessions.store';

@Component({
  selector: 'app-sessions-page',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, HabitSummaryComponent, SessionFormComponent, SessionRowComponent],
  providers: [SessionsStore],
  template: `
    <div class="space-y-6">
      <div class="editorial-rule pb-5">
        <h1 class="heading-double font-serif text-3xl font-bold tracking-tight sm:text-4xl">
          Study Sessions
        </h1>
        <p class="mt-2 text-sm text-[var(--ink-muted)]">
          Log, edit, and review study sessions ({{ (store.totalMinutes() / 60).toFixed(1) }}h logged).
        </p>
      </div>

      <app-habit-summary
        [buckets]="store.fourWeekHabit()"
        [targetHours]="store.weeklyTargetHours()"
      />

      <app-session-form
        [courses]="store.courses()"
        (submitted)="store.logSession($event)"
      />

      <div class="flex items-center justify-between gap-3">
        <select
          [ngModel]="store.courseFilter()"
          (ngModelChange)="store.courseFilter.set($event)"
          class="rounded-md border border-[var(--rule-strong)] bg-[var(--surface)] px-3 py-1.5 text-sm"
        >
          <option value="">All courses</option>
          @for (c of store.courses(); track c.id) {
            <option [value]="c.id">{{ c.title }}</option>
          }
        </select>
        <span class="font-mono text-xs text-[var(--ink-subtle)]">
          {{ store.filteredSessions().length }} sessions
        </span>
      </div>

      @if (store.loading()) {
        <p class="text-sm text-[var(--ink-muted)]">Loading sessions...</p>
      } @else {
        <div
          class="divide-y divide-[var(--rule)] rounded-lg border border-[var(--rule-strong)] bg-[var(--surface)]"
        >
          @for (s of store.filteredSessions(); track s.id) {
            <app-session-row
              [session]="s"
              (updated)="store.updateSession($event.id, $event.req)"
              (deleted)="store.deleteSession($event)"
            />
          } @empty {
            <p class="p-6 text-center text-sm text-[var(--ink-subtle)]">
              No study sessions logged yet.
            </p>
          }
        </div>
      }
    </div>
  `,
})
export class SessionsPage implements OnInit {
  readonly store = inject(SessionsStore);

  ngOnInit(): void {
    this.store.load();
  }
}
