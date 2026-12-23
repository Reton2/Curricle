import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { SessionsStore } from './sessions.store';

@Component({
  selector: 'app-sessions-page',
  standalone: true,
  imports: [FormsModule],
  providers: [SessionsStore],
  template: `
    <div class="space-y-6">
      <div class="editorial-rule pb-5">
        <h1 class="heading-double font-serif text-3xl font-bold tracking-tight sm:text-4xl">
          Study Sessions
        </h1>
        <p class="mt-2 text-sm text-[var(--ink-muted)]">
          Log study sessions and review total time ({{ (store.totalMinutes() / 60).toFixed(1) }}h logged).
        </p>
      </div>

      <form
        (ngSubmit)="submit()"
        class="grid gap-3 rounded-lg border border-[var(--rule-strong)] bg-[var(--surface)] p-4 sm:grid-cols-5"
      >
        <select
          [ngModel]="selectedCourseId()"
          (ngModelChange)="onCourseSelect($event)"
          name="course"
          class="rounded-md border border-[var(--rule-strong)] bg-[var(--paper)] px-2.5 py-1.5 text-sm"
        >
          <option value="">Select course...</option>
          @for (c of store.courses(); track c.id) {
            <option [value]="c.id">{{ c.title }}</option>
          }
        </select>

        <select
          [ngModel]="selectedLessonId()"
          (ngModelChange)="selectedLessonId.set($event)"
          name="lesson"
          class="rounded-md border border-[var(--rule-strong)] bg-[var(--paper)] px-2.5 py-1.5 text-sm"
        >
          <option value="">Select lesson...</option>
          @for (l of lessonOptions(); track l.id) {
            <option [value]="l.id">{{ l.title }}</option>
          }
        </select>

        <input
          type="number"
          min="1"
          max="720"
          [ngModel]="minutes()"
          (ngModelChange)="minutes.set(+$event)"
          name="minutes"
          placeholder="Minutes"
          class="rounded-md border border-[var(--rule-strong)] bg-[var(--paper)] px-2.5 py-1.5 text-sm"
        />

        <input
          type="date"
          [ngModel]="sessionDate()"
          (ngModelChange)="sessionDate.set($event)"
          name="date"
          class="rounded-md border border-[var(--rule-strong)] bg-[var(--paper)] px-2.5 py-1.5 text-sm"
        />

        <button
          type="submit"
          [disabled]="!selectedLessonId() || minutes() < 1"
          class="rounded-md bg-[var(--accent)] px-4 py-1.5 text-sm font-medium text-white transition hover:bg-[var(--accent-hover)] disabled:opacity-50"
        >
          + Log Session
        </button>

        <input
          type="text"
          [ngModel]="notes()"
          (ngModelChange)="notes.set($event)"
          name="notes"
          placeholder="Optional study notes..."
          class="rounded-md border border-[var(--rule-strong)] bg-[var(--paper)] px-2.5 py-1.5 text-sm sm:col-span-5"
        />
      </form>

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
        <div class="divide-y divide-[var(--rule)] rounded-lg border border-[var(--rule-strong)] bg-[var(--surface)]">
          @for (s of store.filteredSessions(); track s.id) {
            <div class="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm">
              <div>
                <span class="font-mono text-xs text-[var(--ink-subtle)]">{{ s.sessionDate }}</span>
                <span class="ml-3 font-medium text-[var(--ink)]">{{ s.lessonId }}</span>
                <span class="ml-2 text-xs text-[var(--ink-muted)]">({{ s.courseId }})</span>
                @if (s.notes) {
                  <p class="mt-0.5 text-xs text-[var(--ink-muted)]">{{ s.notes }}</p>
                }
              </div>
              <div class="flex items-center gap-3">
                <span class="font-mono text-xs font-semibold text-[var(--accent)]">
                  {{ s.minutes }}m
                </span>
                <button
                  type="button"
                  (click)="store.deleteSession(s.id)"
                  class="text-xs text-red-600 hover:underline"
                >
                  Delete
                </button>
              </div>
            </div>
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

  readonly selectedCourseId = signal('');
  readonly selectedLessonId = signal('');
  readonly minutes = signal(45);
  readonly sessionDate = signal(new Date().toISOString().slice(0, 10));
  readonly notes = signal('');

  readonly lessonOptions = computed(() => {
    const cid = this.selectedCourseId();
    const course = this.store.courses().find((c) => c.id === cid);
    return course ? course.weeks.flatMap((w) => w.lessons) : [];
  });

  ngOnInit(): void {
    this.store.load();
  }

  onCourseSelect(cid: string): void {
    this.selectedCourseId.set(cid);
    const first = this.lessonOptions()[0];
    this.selectedLessonId.set(first ? first.id : '');
  }

  submit(): void {
    if (!this.selectedLessonId() || this.minutes() < 1) return;
    this.store.logSession(
      this.selectedLessonId(),
      this.minutes(),
      this.sessionDate(),
      this.notes()
    );
    this.notes.set('');
  }
}
