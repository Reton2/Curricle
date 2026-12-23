import { ChangeDetectionStrategy, Component, computed, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Course } from '../../../core/api/models/curriculum.model';
import { SessionRequest } from '../../../core/api/models/tracking.model';

@Component({
  selector: 'app-session-form',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule],
  template: `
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
        @for (c of courses(); track c.id) {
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
  `,
})
export class SessionFormComponent {
  readonly courses = input.required<Course[]>();
  readonly submitted = output<SessionRequest>();

  readonly selectedCourseId = signal('');
  readonly selectedLessonId = signal('');
  readonly minutes = signal(45);
  readonly sessionDate = signal(new Date().toISOString().slice(0, 10));
  readonly notes = signal('');

  readonly lessonOptions = computed(() => {
    const cid = this.selectedCourseId();
    const course = this.courses().find((c) => c.id === cid);
    return course ? course.weeks.flatMap((w) => w.lessons) : [];
  });

  onCourseSelect(cid: string): void {
    this.selectedCourseId.set(cid);
    const first = this.lessonOptions()[0];
    this.selectedLessonId.set(first ? first.id : '');
  }

  submit(): void {
    if (!this.selectedLessonId() || this.minutes() < 1) return;
    this.submitted.emit({
      lessonId: this.selectedLessonId(),
      minutes: this.minutes(),
      sessionDate: this.sessionDate(),
      notes: this.notes().trim() || null,
    });
    this.notes.set('');
  }
}
