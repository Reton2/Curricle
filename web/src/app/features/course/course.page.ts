import { Component, inject, input, OnChanges } from '@angular/core';
import { RouterLink } from '@angular/router';
import { KatexPipe } from '../../shared/pipes/katex.pipe';
import { CheckpointDrawerComponent } from './components/checkpoint-drawer.component';
import { LessonTimerComponent } from './components/lesson-timer.component';
import { ObjectiveControlsComponent } from './components/objective-controls.component';
import { CourseStore } from './course.store';

@Component({
  selector: 'app-course-page',
  standalone: true,
  imports: [
    RouterLink,
    KatexPipe,
    ObjectiveControlsComponent,
    LessonTimerComponent,
    CheckpointDrawerComponent,
  ],
  providers: [CourseStore],
  template: `
    @if (store.loading()) {
      <p class="text-sm text-[var(--ink-muted)]">Loading syllabus...</p>
    } @else if (store.error()) {
      <div class="space-y-3">
        <p class="rounded-md border border-red-300 bg-red-50 p-4 text-sm text-red-700">
          {{ store.error() }}
        </p>
        <a routerLink="/" class="text-sm text-[var(--accent)] hover:underline">← Back to Dashboard</a>
      </div>
    } @else {
      @if (store.course(); as course) {
      <div class="mx-auto max-w-4xl space-y-8">
        <div class="editorial-rule pb-6">
          <a routerLink="/" class="text-xs text-[var(--ink-subtle)] hover:text-[var(--accent)]">
            ← Dashboard
          </a>
          <div class="mt-2 flex flex-wrap items-baseline justify-between gap-3">
            <h1 class="heading-double font-serif text-3xl font-bold tracking-tight sm:text-4xl">
              {{ course.title }}
            </h1>
            <span class="font-mono text-xs text-[var(--ink-muted)]">
              {{ course.duration_weeks }}w · {{ course.total_hours }}h ·
              {{ store.doneLessons() }}/{{ store.totalLessons() }} ({{ store.completionPct() }}%)
            </span>
          </div>
          <p class="mt-3 text-sm leading-relaxed text-[var(--ink-muted)]">{{ course.motivation }}</p>

          @if (course.learning_outcomes.length > 0) {
            <div class="mt-4">
              <h2 class="small-caps font-mono text-xs font-semibold text-[var(--ink-subtle)]">
                Learning Outcomes
              </h2>
              <ul class="mt-1.5 list-disc space-y-1 pl-5 text-sm text-[var(--ink-muted)]">
                @for (lo of course.learning_outcomes; track lo) {
                  <li [innerHTML]="lo | katex"></li>
                }
              </ul>
            </div>
          }
        </div>

        <section class="space-y-6">
          @for (week of course.weeks; track week.week) {
            <div class="rounded-lg border border-[var(--rule-strong)] bg-[var(--surface)] p-5">
              <div class="flex items-baseline justify-between gap-3 border-b border-[var(--rule)] pb-3">
                <h2 class="font-serif text-xl font-semibold text-[var(--ink)]">
                  Week {{ week.week }}: {{ week.theme }}
                </h2>
                <span class="font-mono text-xs text-[var(--ink-subtle)]">
                  {{ week.estimated_hours }}h
                </span>
              </div>

              <div class="mt-4 divide-y divide-[var(--rule)]">
                @for (lesson of week.lessons; track lesson.id) {
                  <article [id]="lesson.id" class="py-4 first:pt-0 last:pb-0">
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
                          [status]="store.progressMap()[lesson.id]?.status ?? 'todo'"
                          [confidence]="store.progressMap()[lesson.id]?.confidence ?? null"
                          (changed)="store.updateProgress(lesson.id, $event.status, $event.confidence)"
                        />
                        <app-lesson-timer
                          [activeTimer]="store.activeTimerMap()[lesson.id]"
                          [loggedMinutes]="store.minutesByLesson()[lesson.id] ?? 0"
                          (started)="store.startTimer(lesson.id)"
                          (stopped)="store.stopTimer(lesson.id)"
                        />
                        <button
                          type="button"
                          (click)="store.activeCheckpointLesson.set(lesson)"
                          class="rounded-md border border-[var(--rule-strong)] bg-[var(--paper)] px-2.5 py-1 text-xs font-medium text-[var(--ink-muted)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
                        >
                          Checkpoint ({{ (store.checkpointsByLesson()[lesson.id] ?? []).length }})
                        </button>
                      </div>
                    </div>

                    @if (lesson.readings.length > 0) {
                      <div class="mt-2.5 space-y-1 text-xs text-[var(--ink-muted)]">
                        <span class="small-caps font-mono text-[var(--ink-subtle)]">Readings:</span>
                        @for (r of lesson.readings; track r.resource_id + (r.sections ?? '')) {
                          <div class="pl-2">
                            <span class="font-medium text-[var(--ink)]">
                              {{ store.resourcesById()[r.resource_id]?.resource?.title ?? r.resource_id }}
                            </span>
                            @if (r.sections) {
                              — <span [innerHTML]="r.sections | katex"></span>
                            }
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
          }
        </section>

        <section class="rounded-lg border border-[var(--accent)]/40 bg-[var(--accent-soft)] p-5">
          <div class="small-caps font-mono text-xs font-semibold text-[var(--accent)]">Capstone</div>
          <h2 class="mt-1 font-serif text-xl font-semibold text-[var(--ink)]">
            {{ course.capstone.title }}
          </h2>
          <p class="mt-1.5 text-sm text-[var(--ink-muted)]">{{ course.capstone.deliverable }}</p>
        </section>
      </div>

      @if (store.activeCheckpointLesson(); as activeLesson) {
        <app-checkpoint-drawer
          [lesson]="activeLesson"
          [logs]="store.checkpointsByLesson()[activeLesson.id] ?? []"
          (closed)="store.activeCheckpointLesson.set(null)"
          (submitted)="store.logCheckpoint(activeLesson.id, $event.passed, $event.reflection)"
          (deleted)="store.deleteCheckpoint(activeLesson.id, $event)"
        />
      }
    }
    }
  `,
})
export class CoursePage implements OnChanges {
  readonly slug = input.required<string>();
  readonly store = inject(CourseStore);

  ngOnChanges(): void {
    if (this.slug()) {
      this.store.load(this.slug());
    }
  }
}
