import { ChangeDetectionStrategy, Component, effect, inject, input } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { NgIcon } from '@ng-icons/core';
import { KatexPipe } from '../../shared/pipes/katex.pipe';
import { AlertBannerComponent, LoadingStateComponent, UiLinkDirective } from '../../shared/ui';
import { CheckpointDrawerComponent } from './components/checkpoint-drawer.component';
import { CourseFrontMatterComponent } from './components/course-front-matter.component';
import { WeekFolioComponent } from './components/week-folio.component';
import { CourseStore } from './course.store';

@Component({
  selector: 'app-course-page',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterLink,
    NgIcon,
    KatexPipe,
    AlertBannerComponent,
    LoadingStateComponent,
    UiLinkDirective,
    CourseFrontMatterComponent,
    WeekFolioComponent,
    CheckpointDrawerComponent,
  ],
  providers: [CourseStore],
  template: `
    @if (store.loading()) {
      <app-loading-state label="Loading syllabus..." />
    } @else if (store.error(); as err) {
      <div class="space-y-3">
        <app-alert-banner kind="error">{{ err }}</app-alert-banner>
        <a routerLink="/" uiLink [inlineIcon]="true" class="text-sm">
          <ng-icon name="lucideArrowLeft" class="text-sm" aria-hidden="true" />
          <span>Back to Dashboard</span>
        </a>
      </div>
    } @else {
      @if (store.course(); as course) {
        <div class="mx-auto max-w-4xl space-y-8">
          <app-course-front-matter
            [course]="course"
            [program]="store.program()"
            [resourcesById]="store.resourcesById()"
            [doneLessons]="store.doneLessons()"
            [totalLessons]="store.totalLessons()"
            [completionPct]="store.completionPct()"
          />

          <section class="space-y-6">
            @for (week of course.weeks; track week.week) {
              <app-week-folio
                [week]="week"
                [program]="store.program()"
                [resourcesById]="store.resourcesById()"
                [progressMap]="store.progressMap()"
                [minutesByLesson]="store.minutesByLesson()"
                [activeTimerMap]="store.activeTimerMap()"
                [checkpointsByLesson]="store.checkpointsByLesson()"
                (progressChanged)="
                  store.updateProgress($event.lessonId, $event.status, $event.confidence)
                "
                (timerStarted)="store.startTimer($event)"
                (timerStopped)="store.stopTimer($event)"
                (checkpointOpened)="store.activeCheckpointLesson.set($event)"
              />
            }
          </section>

          <section
            class="rounded-sm border-4 border-double border-[var(--rule-strong)] bg-[var(--surface)] p-6 text-center"
          >
            <p class="small-caps font-serif text-sm font-bold text-[var(--accent)]">
              Course Capstone Deliverable
            </p>
            <h2
              class="mt-1.5 font-serif text-xl font-bold tracking-tight text-[var(--ink)]"
              [innerHTML]="course.capstone.title | katex"
            ></h2>
            <p
              class="mx-auto mt-2 max-w-2xl font-serif text-sm leading-relaxed text-[var(--ink-muted)] italic"
              [innerHTML]="course.capstone.deliverable | katex"
            ></p>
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
  readonly slug = input.required<string>();
  readonly store = inject(CourseStore);
  private readonly route = inject(ActivatedRoute);

  private lastScrolledCourseId: string | null = null;

  constructor() {
    effect(() => {
      const slug = this.slug();
      this.lastScrolledCourseId = null;
      this.store.load(slug);
    });

    effect((onCleanup) => {
      const course = this.store.course();
      if (this.store.loading() || !course || this.lastScrolledCourseId === course.id) {
        return;
      }
      this.lastScrolledCourseId = course.id;
      const targetId = this.route.snapshot.fragment || this.store.focusLessonId();
      if (targetId) {
        const frame = requestAnimationFrame(() => {
          document.getElementById(targetId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        });
        onCleanup(() => cancelAnimationFrame(frame));
      }
    });
  }
}
