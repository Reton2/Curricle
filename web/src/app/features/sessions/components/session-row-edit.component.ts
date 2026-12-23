import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  output,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { startWith } from 'rxjs';
import { Course } from '../../../core/api/models/curriculum.model';
import { SessionRequest, StudySession } from '../../../core/api/models/tracking.model';
import { SESSION_MINUTES_MAX, SESSION_MINUTES_MIN } from '../../../core/utils/number';
import { UiButtonDirective, UiInputDirective } from '../../../shared/ui';

const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

@Component({
  selector: 'tr[app-session-row-edit]',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, UiButtonDirective, UiInputDirective],
  host: {
    class: 'bg-[var(--accent-soft)]',
  },
  template: `
    <td class="px-3 py-2.5">
      <input
        type="date"
        [formControl]="form.controls.sessionDate"
        uiInput
        inputSize="sm"
        class="tabular-nums"
        aria-label="Session date"
      />
    </td>
    <td class="px-3 py-2.5">
      <select
        [formControl]="form.controls.courseId"
        uiInput
        inputSize="sm"
        aria-label="Course"
        (change)="onCourseChange()"
      >
        @for (c of courses(); track c.id) {
          <option [value]="c.id">{{ c.id }} — {{ c.title }}</option>
        }
      </select>
    </td>
    <td class="px-3 py-2.5">
      <select
        [formControl]="form.controls.lessonId"
        uiInput
        inputSize="sm"
        class="font-mono"
        aria-label="Lesson"
      >
        @for (lid of lessons(); track lid) {
          <option [value]="lid">{{ lid }}</option>
        }
      </select>
    </td>
    <td class="w-24 px-3 py-2.5">
      <input
        type="number"
        [formControl]="form.controls.minutes"
        uiInput
        inputSize="sm"
        class="tabular-nums"
        aria-label="Duration in minutes"
        [min]="minMinutes"
        [max]="maxMinutes"
        step="5"
      />
    </td>
    <td class="px-3 py-2.5">
      <input
        type="text"
        [formControl]="form.controls.notes"
        uiInput
        inputSize="sm"
        aria-label="Session note"
        placeholder="Optional note"
      />
    </td>
    <td class="px-4 py-2.5 text-right whitespace-nowrap">
      <div class="inline-flex items-center gap-1.5">
        <button
          type="button"
          uiButton
          variant="primary"
          size="sm"
          [disabled]="busy() || form.invalid"
          (click)="onSave()"
        >
          Save
        </button>
        <button
          type="button"
          uiButton
          variant="secondary"
          size="sm"
          [disabled]="busy()"
          (click)="cancelled.emit()"
        >
          Cancel
        </button>
      </div>
    </td>
  `,
})
export class SessionRowEditComponent {
  private readonly fb = inject(NonNullableFormBuilder);

  readonly session = input.required<StudySession>();
  readonly courses = input.required<Course[]>();
  readonly busy = input<boolean>(false);

  readonly saved = output<SessionRequest>();
  readonly cancelled = output<void>();

  readonly minMinutes = SESSION_MINUTES_MIN;
  readonly maxMinutes = SESSION_MINUTES_MAX;

  readonly form = this.fb.group({
    courseId: ['', Validators.required],
    lessonId: ['', Validators.required],
    minutes: [
      1,
      [
        Validators.required,
        Validators.min(SESSION_MINUTES_MIN),
        Validators.max(SESSION_MINUTES_MAX),
      ],
    ],
    sessionDate: ['', [Validators.required, Validators.pattern(ISO_DATE_PATTERN)]],
    notes: [''],
  });

  private readonly selectedCourseId = toSignal(
    this.form.controls.courseId.valueChanges.pipe(startWith(this.form.controls.courseId.value)),
    { initialValue: '' }
  );

  readonly lessons = computed<string[]>(() => {
    const course = this.courses().find((c) => c.id === this.selectedCourseId());
    if (!course) return [];
    return (course.weeks ?? []).flatMap((w) => (w.lessons ?? []).map((l) => l.id));
  });

  constructor() {
    effect(() => {
      const s = this.session();
      this.form.reset({
        courseId: s.courseId,
        lessonId: s.lessonId,
        minutes: s.minutes,
        sessionDate: s.sessionDate,
        notes: s.notes ?? '',
      });
    });
  }

  onCourseChange(): void {
    const course = this.courses().find((c) => c.id === this.form.controls.courseId.value);
    const firstLesson = course?.weeks?.flatMap((w) => w.lessons ?? [])[0]?.id ?? '';
    this.form.controls.lessonId.setValue(firstLesson);
  }

  onSave(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid) return;
    const { lessonId, minutes, sessionDate, notes } = this.form.getRawValue();
    this.saved.emit({
      lessonId,
      minutes: Math.round(minutes),
      sessionDate,
      notes: notes.trim() || undefined,
    });
  }
}
