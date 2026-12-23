import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  inject,
  input,
  OnInit,
  output,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { NgIcon } from '@ng-icons/core';
import { Course } from '../../core/api/models/curriculum.model';
import { CurriculumApiService } from '../../core/api/services/curriculum-api.service';
import { SessionApiService } from '../../core/api/services/session-api.service';
import { SessionEventsService } from '../../core/services/session-events.service';
import { toLocalIsoDate } from '../../core/utils/date';
import { clampInt, SESSION_MINUTES_MAX, SESSION_MINUTES_MIN } from '../../core/utils/number';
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

@Component({
  selector: 'app-session-logger-form',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    FormsModule,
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
    <form (ngSubmit)="onSubmit()" class="space-y-3">
      <app-form-field label="Course" forId="dropdown-session-course">
        <select
          id="dropdown-session-course"
          name="courseId"
          uiInput
          surface="paper"
          [ngModel]="courseId()"
          (ngModelChange)="handleCourseChange($event)"
        >
          @for (c of courses(); track c.id) {
            <option [value]="c.id">{{ c.id }} — {{ c.title }}</option>
          }
        </select>
      </app-form-field>

      <app-form-field label="Lesson" forId="dropdown-session-lesson">
        <select
          id="dropdown-session-lesson"
          name="lessonId"
          uiInput
          surface="paper"
          class="font-mono"
          [ngModel]="lessonId()"
          (ngModelChange)="lessonId.set($event)"
        >
          @for (l of lessonOptions(); track l.id) {
            <option [value]="l.id">{{ l.id }} — {{ l.title }}</option>
          }
        </select>
      </app-form-field>

      <div class="grid grid-cols-2 gap-2.5">
        <app-form-field label="Minutes" forId="dropdown-session-minutes">
          <input
            id="dropdown-session-minutes"
            name="minutes"
            type="number"
            uiInput
            surface="paper"
            class="tabular-nums"
            [min]="minMinutes"
            [max]="maxMinutes"
            step="5"
            [ngModel]="minutes()"
            (ngModelChange)="minutes.set($event)"
          />
        </app-form-field>
        <app-form-field label="Date" forId="dropdown-session-date">
          <input
            id="dropdown-session-date"
            name="sessionDate"
            type="date"
            uiInput
            surface="paper"
            class="tabular-nums"
            [ngModel]="sessionDate()"
            (ngModelChange)="sessionDate.set($event)"
          />
        </app-form-field>
      </div>

      <app-form-field label="Note" forId="dropdown-session-notes" [optional]="true">
        <input
          id="dropdown-session-notes"
          name="notes"
          type="text"
          uiInput
          surface="paper"
          [ngModel]="notes()"
          (ngModelChange)="notes.set($event)"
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
        <button
          type="submit"
          uiButton
          variant="primary"
          [disabled]="submitting() || !courseId() || !lessonId()"
        >
          {{ submitting() ? 'Saving…' : 'Save Session' }}
        </button>
      </div>
    </form>
  `,
})
export class SessionLoggerFormComponent implements OnInit {
  private readonly curriculumApi = inject(CurriculumApiService);
  private readonly sessionApi = inject(SessionApiService);
  private readonly sessionEvents = inject(SessionEventsService);
  private readonly destroyRef = inject(DestroyRef);

  readonly active = input<boolean>(false);
  readonly saved = output<void>();
  readonly manageClicked = output<void>();

  readonly minMinutes = SESSION_MINUTES_MIN;
  readonly maxMinutes = SESSION_MINUTES_MAX;

  readonly courses = signal<CourseOption[]>([]);
  readonly courseId = signal('');
  readonly lessonId = signal('');
  readonly minutes = signal(60);
  readonly sessionDate = signal(toLocalIsoDate());
  readonly notes = signal('');
  readonly submitting = signal(false);
  readonly loadError = signal(false);
  readonly feedback = signal<{ kind: 'ok' | 'error'; text: string } | null>(null);

  private closeTimer: ReturnType<typeof setTimeout> | null = null;

  readonly lessonOptions = computed<LessonOption[]>(() => {
    const cid = this.courseId();
    const list = this.courses();
    const selected = list.find((c) => c.id === cid) ?? list[0];
    return selected?.lessons ?? [];
  });

  constructor() {
    effect(() => {
      this.clearCloseTimer();
      if (this.active()) {
        this.feedback.set(null);
        this.sessionDate.set(toLocalIsoDate());
      }
    });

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
          if (!this.courseId() && opts.length > 0) {
            this.courseId.set(opts[0].id);
            this.lessonId.set(opts[0].lessons[0]?.id ?? '');
          }
        },
        error: () => this.loadError.set(true),
      });
  }

  handleCourseChange(nextId: string): void {
    this.courseId.set(nextId);
    const nextCourse = this.courses().find((c) => c.id === nextId);
    this.lessonId.set(nextCourse?.lessons[0]?.id ?? '');
  }

  onSubmit(): void {
    if (!this.lessonId() || this.submitting()) return;
    this.submitting.set(true);
    this.feedback.set(null);
    this.clearCloseTimer();

    const safeMinutes = clampInt(
      Number(this.minutes()),
      SESSION_MINUTES_MIN,
      SESSION_MINUTES_MAX,
      SESSION_MINUTES_MIN
    );

    this.sessionApi
      .create({
        lessonId: this.lessonId(),
        minutes: safeMinutes,
        sessionDate: this.sessionDate(),
        notes: this.notes().trim() || undefined,
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (saved) => {
          this.sessionEvents.emitCreated(saved);
          this.notes.set('');
          this.submitting.set(false);
          this.feedback.set({ kind: 'ok', text: `Logged ${safeMinutes}m session` });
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
