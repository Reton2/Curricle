import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { IndexedResource, Lesson, Week } from '../../../core/api/models/curriculum.model';
import {
  ActiveTimer,
  CheckpointLog,
  ObjectiveProgress,
  ObjectiveStatus,
} from '../../../core/api/models/tracking.model';
import { KatexPipe } from '../../../shared/pipes/katex.pipe';
import { LessonTimerComponent } from './lesson-timer.component';
import { ObjectiveControlsComponent } from './objective-controls.component';

@Component({
  selector: 'app-week-folio',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [KatexPipe, ObjectiveControlsComponent, LessonTimerComponent],
  template: `
    <div class="rounded-lg border border-[var(--rule-strong)] bg-[var(--surface)] p-5">
      <div class="flex items-baseline justify-between gap-3 border-b border-[var(--rule)] pb-3">
        <h2 class="font-serif text-xl font-semibold text-[var(--ink)]">
          Week {{ week().week }}: {{ week().theme }}
        </h2>
        <span class="font-mono text-xs text-[var(--ink-subtle)]">{{ week().estimated_hours }}h</span>
      </div>

      <div class="mt-4 divide-y divide-[var(--rule)]">
        @for (lesson of week().lessons; track lesson.id) {
          <article [id]="lesson.id" class="scroll-mt-24 py-4 first:pt-0 last:pb-0">
            <div class="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
              <div class="min-w-0 flex-1">
                <h3
                  class="font-serif text-base font-semibold text-[var(--ink)]"
                  [innerHTML]="lesson.title | katex"
                ></h3>
                @if (lesson.estimated_hours) {
                  <span class="font-mono text-[11px] text-[var(--ink-subtle)]">
                    ~{{ lesson.estimated_hours }}h
                  </span>
                }
              </div>

              <div class="no-print flex flex-wrap items-center gap-2">
                <app-objective-controls
                  [status]="progressMap()[lesson.id]?.status ?? 'todo'"
                  [confidence]="progressMap()[lesson.id]?.confidence ?? null"
                  (changed)="
                    progressChanged.emit({
                      lessonId: lesson.id,
                      status: $event.status,
                      confidence: $event.confidence
                    })
                  "
                />
                <app-lesson-timer
                  [activeTimer]="activeTimerMap()[lesson.id]"
                  [loggedMinutes]="minutesByLesson()[lesson.id] ?? 0"
                  (started)="timerStarted.emit(lesson.id)"
                  (stopped)="timerStopped.emit(lesson.id)"
                />
                <button
                  type="button"
                  (click)="checkpointOpened.emit(lesson)"
                  class="rounded-md border border-[var(--rule-strong)] bg-[var(--paper)] px-2.5 py-1 text-xs font-medium text-[var(--ink-muted)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
                >
                  Checkpoint ({{ (checkpointsByLesson()[lesson.id] ?? []).length }})
                </button>
              </div>
            </div>

            @if (lesson.readings.length > 0) {
              <div class="mt-2.5 space-y-1 text-xs text-[var(--ink-muted)]">
                <span class="small-caps font-mono text-[var(--ink-subtle)]">Readings:</span>
                @for (r of lesson.readings; track r.resource_id + (r.sections ?? '')) {
                  <div class="pl-2">
                    <span class="font-medium text-[var(--ink)]">
                      {{ resourcesById()[r.resource_id]?.resource?.title ?? r.resource_id }}
                    </span>
                    @if (r.sections) {
                      — <span [innerHTML]="r.sections | katex"></span>
                    }
                  </div>
                }
              </div>
            }

            @if (lesson.videos.length > 0) {
              <div class="mt-2 space-y-1 text-xs text-[var(--ink-muted)]">
                <span class="small-caps font-mono text-[var(--ink-subtle)]">Videos:</span>
                @for (v of lesson.videos; track v.title) {
                  <div class="pl-2">
                    <span class="font-medium text-[var(--ink)]">{{ v.title }}</span>
                    — {{ v.source }}
                  </div>
                }
              </div>
            }

            @if (lesson.exercises.length > 0) {
              <div class="mt-2 space-y-1 text-xs text-[var(--ink-muted)]">
                <span class="small-caps font-mono text-[var(--ink-subtle)]">Exercises:</span>
                @for (ex of lesson.exercises; track ex.ref) {
                  <div class="pl-2" [innerHTML]="ex.ref | katex"></div>
                }
              </div>
            }
          </article>
        }
      </div>
    </div>
  `,
})
export class WeekFolioComponent {
  readonly week = input.required<Week>();
  readonly resourcesById = input.required<Record<string, IndexedResource | undefined>>();
  readonly progressMap = input.required<Record<string, ObjectiveProgress | undefined>>();
  readonly minutesByLesson = input.required<Record<string, number | undefined>>();
  readonly activeTimerMap = input.required<Record<string, ActiveTimer | undefined>>();
  readonly checkpointsByLesson = input.required<Record<string, CheckpointLog[] | undefined>>();

  readonly progressChanged = output<{
    lessonId: string;
    status: ObjectiveStatus;
    confidence: number | null;
  }>();
  readonly timerStarted = output<string>();
  readonly timerStopped = output<string>();
  readonly checkpointOpened = output<Lesson>();
}
