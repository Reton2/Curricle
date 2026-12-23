import { ChangeDetectionStrategy, Component, DestroyRef, effect, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { CheckpointDrawerComponent } from './components/checkpoint-drawer.component';
import { CourseFrontMatterComponent } from './components/course-front-matter.component';
import { WeekFolioComponent } from './components/week-folio.component';
import { CourseStore } from './course.store';

@Component({
  selector: 'app-course-page',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, CourseFrontMatterComponent, WeekFolioComponent, CheckpointDrawerComponent],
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
          <app-course-front-matter
            [course]="course"
            [resourcesById]="store.resourcesById()"
            [doneLessons]="store.doneLessons()"
            [totalLessons]="store.totalLessons()"
            [completionPct]="store.completionPct()"
          />

          <section class="space-y-6">
            @for (week of course.weeks; track week.week) {
              <app-week-folio
                [week]="week"
                [resourcesById]="store.resourcesById()"
                [progressMap]="store.progressMap()"
                [minutesByLesson]="store.minutesByLesson()"
                [activeTimerMap]="store.activeTimerMap()"
                [checkpointsByLesson]="store.checkpointsByLesson()"
                (progressChanged)="store.updateProgress($event.lessonId, $event.status, $event.confidence)"
                (timerStarted)="store.startTimer($event)"
                (timerStopped)="store.stopTimer($event)"
                (checkpointOpened)="store.activeCheckpointLesson.set($event)"
              />
            }
          </section>

          <section class="rounded-md border border-[var(--accent)] bg-[var(--accent-soft)] p-5">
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
export class CoursePage {
  readonly store = inject(CourseStore);
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);

  constructor() {
    this.route.paramMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((params) => {
      const slug = params.get('slug');
      if (slug) {
        this.store.load(slug);
      }
    });

    effect(() => {
      if (!this.store.loading()) {
        const frag = this.route.snapshot.fragment;
        if (frag) {
          queueMicrotask(() => {
            document.getElementById(frag)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
          });
        }
      }
    });
  }
}
