import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  OnInit,
  output,
  signal,
} from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { NgIcon } from '@ng-icons/core';
import { startWith } from 'rxjs';
import { Course } from '../../core/api/models/curriculum.model';
import { CurriculumApiService } from '../../core/api/services/curriculum-api.service';
import { SessionApiService } from '../../core/api/services/session-api.service';
import { SessionEventsService } from '../../core/services/session-events.service';
import { toLocalIsoDate } from '../../core/utils/date';
import { SESSION_MINUTES_MAX, SESSION_MINUTES_MIN } from '../../core/utils/number';
import {
  AlertBannerComponent,
  FormFieldComponent,
  UiButtonDirective,
  UiInputDirective,
  UiLinkDirective,
} from '../ui';

interface LessonOption {
  id: string;
  title: string;
}

interface CourseOption {
  id: string;
  title: string;
  lessons: LessonOption[];
}

const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

@Component({
  selector: 'app-session-logger-form',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    RouterLink,
    NgIcon,
    AlertBannerComponent,
    FormFieldComponent,
    UiButtonDirective,
    UiInputDirective,
    UiLinkDirective,
  ],
  host: { class: 'block' },
  template: `
    <form [formGroup]="form" (ngSubmit)="onSubmit()" class="space-y-3">
      <app-form-field label="Course" forId="dropdown-session-course">
        <select
          id="dropdown-session-course"
          formControlName="courseId"
          uiInput
          surface="paper"
          (change)="handleCourseChange()"
        >
          @for (c of courses(); track c.id) {
            <option [value]="c.id">{{ c.id }} — {{ c.title }}</option>
          }
        </select>
      </app-form-field>

      <app-form-field label="Lesson" forId="dropdown-session-lesson">
        <select
          id="dropdown-session-lesson"
          formControlName="lessonId"
          uiInput
          surface="paper"
          class="font-mono"
        >
          @for (l of lessonOptions(); track l.id) {
            <option [value]="l.id">{{ l.id }} — {{ l.title }}</option>
          }
        </select>
      </app-form-field>

      <div class="grid grid-cols-2 gap-2.5">
        <app-form-field label="Minutes" forId="dropdown-session-minutes" [error]="minutesError()">
          <input
            id="dropdown-session-minutes"
            formControlName="minutes"
            type="number"
            uiInput
            surface="paper"
            class="tabular-nums"
            [min]="minMinutes"
            [max]="maxMinutes"
            step="5"
          />
        </app-form-field>
        <app-form-field label="Date" forId="dropdown-session-date" [error]="dateError()">
          <input
            id="dropdown-session-date"
            formControlName="sessionDate"
            type="date"
            uiInput
            surface="paper"
            class="tabular-nums"
          />
        </app-form-field>
      </div>

      <app-form-field label="Note" forId="dropdown-session-notes" [optional]="true">
        <input
          id="dropdown-session-notes"
          formControlName="notes"
          type="text"
          uiInput
          surface="paper"
          placeholder="e.g. Ch 2 proofs"
        />
      </app-form-field>

      @if (loadError()) {
        <app-alert-banner kind="error">Could not load courses. Please try again.</app-alert-banner>
      }

      @if (feedback(); as fb) {
        <app-alert-banner [kind]="fb.kind">{{ fb.text }}</app-alert-banner>
      }

      <div class="flex items-center justify-between gap-2 border-t border-[var(--rule)] pt-3">
        <a
          routerLink="/sessions"
          uiLink
          [inlineIcon]="true"
          class="text-xs"
          (click)="manageClicked.emit()"
        >
          <span>Manage all sessions</span>
          <ng-icon name="lucideArrowRight" class="text-xs" aria-hidden="true" />
        </a>
        <button type="submit" uiButton variant="primary" [disabled]="submitting() || form.invalid">
          {{ submitting() ? 'Saving…' : 'Save Session' }}
        </button>
      </div>
    </form>
  `,
})
export class SessionLoggerFormComponent implements OnInit {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly curriculumApi = inject(CurriculumApiService);
  private readonly sessionApi = inject(SessionApiService);
  private readonly sessionEvents = inject(SessionEventsService);
  private readonly destroyRef = inject(DestroyRef);

  readonly saved = output<void>();
  readonly manageClicked = output<void>();

  readonly minMinutes = SESSION_MINUTES_MIN;
  readonly maxMinutes = SESSION_MINUTES_MAX;

  readonly form = this.fb.group({
    courseId: ['', Validators.required],
    lessonId: ['', Validators.required],
    minutes: [
      60,
      [
        Validators.required,
        Validators.min(SESSION_MINUTES_MIN),
        Validators.max(SESSION_MINUTES_MAX),
      ],
    ],
    sessionDate: [toLocalIsoDate(), [Validators.required, Validators.pattern(ISO_DATE_PATTERN)]],
    notes: [''],
  });

  readonly courses = signal<CourseOption[]>([]);
  readonly submitting = signal(false);
  readonly loadError = signal(false);
  readonly feedback = signal<{ kind: 'ok' | 'error'; text: string } | null>(null);

  private readonly selectedCourseId = toSignal(
    this.form.controls.courseId.valueChanges.pipe(startWith(this.form.controls.courseId.value)),
    { initialValue: '' }
  );

  private closeTimer: ReturnType<typeof setTimeout> | null = null;

  readonly lessonOptions = computed<LessonOption[]>(() => {
    const cid = this.selectedCourseId();
    const list = this.courses();
    const selected = list.find((c) => c.id === cid) ?? list[0];
    return selected?.lessons ?? [];
  });

  constructor() {
    this.destroyRef.onDestroy(() => this.clearCloseTimer());
  }

  ngOnInit(): void {
    this.curriculumApi
      .listCourses()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (list: Course[]) => {
          const opts: CourseOption[] = list.map((c) => ({
            id: c.id,
            title: c.title,
            lessons: (c.weeks ?? []).flatMap((w) =>
              (w.lessons ?? []).map((l) => ({ id: l.id, title: l.title }))
            ),
          }));
          this.courses.set(opts);
          if (!this.form.controls.courseId.value && opts.length > 0) {
            this.form.patchValue({
              courseId: opts[0].id,
              lessonId: opts[0].lessons[0]?.id ?? '',
            });
          }
        },
        error: () => this.loadError.set(true),
      });
  }

  minutesError(): string | null {
    const ctrl = this.form.controls.minutes;
    if (!ctrl.touched || ctrl.valid) return null;
    return `Enter ${SESSION_MINUTES_MIN}–${SESSION_MINUTES_MAX} minutes.`;
  }

  dateError(): string | null {
    const ctrl = this.form.controls.sessionDate;
    if (!ctrl.touched || ctrl.valid) return null;
    return 'Enter a valid date.';
  }

  handleCourseChange(): void {
    const nextCourse = this.courses().find((c) => c.id === this.form.controls.courseId.value);
    this.form.controls.lessonId.setValue(nextCourse?.lessons[0]?.id ?? '');
  }

  onSubmit(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid || this.submitting()) return;

    this.submitting.set(true);
    this.feedback.set(null);
    this.clearCloseTimer();

    const { lessonId, minutes, sessionDate, notes } = this.form.getRawValue();
    const roundedMinutes = Math.round(minutes);

    this.sessionApi
      .create({
        lessonId,
        minutes: roundedMinutes,
        sessionDate,
        notes: notes.trim() || undefined,
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (saved) => {
          this.sessionEvents.emitCreated(saved);
          this.form.controls.notes.setValue('');
          this.submitting.set(false);
          this.feedback.set({ kind: 'ok', text: `Logged ${roundedMinutes}m session` });
          this.closeTimer = setTimeout(() => {
            this.feedback.set(null);
            this.closeTimer = null;
            this.saved.emit();
          }, 900);
        },
        error: () => {
          this.submitting.set(false);
          this.feedback.set({ kind: 'error', text: 'Failed to log session. Try again.' });
        },
      });
  }

  private clearCloseTimer(): void {
    if (this.closeTimer !== null) {
      clearTimeout(this.closeTimer);
      this.closeTimer = null;
    }
  }
}
