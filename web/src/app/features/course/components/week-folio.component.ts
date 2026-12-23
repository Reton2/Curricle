import { ChangeDetectionStrategy, Component, input, output, signal } from '@angular/core';
import { IndexedResource, Lesson, Program, Week } from '../../../core/api/models/curriculum.model';
import {
  ActiveTimer,
  CheckpointLog,
  ObjectiveProgress,
  ObjectiveStatus,
} from '../../../core/api/models/tracking.model';
import { KatexPipe } from '../../../shared/pipes/katex.pipe';
import { RomanNumeralPipe } from '../../../shared/pipes/roman-numeral.pipe';
import { LessonFolioItemComponent } from './lesson-folio-item.component';

@Component({
  selector: 'app-week-folio',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [KatexPipe, RomanNumeralPipe, LessonFolioItemComponent],
  host: { class: 'block' },
  template: `
    <article [id]="'week-' + week().week" class="ui-card scroll-mt-20 overflow-hidden">
      <div
        class="flex items-baseline gap-3 border-b border-[var(--rule-strong)] bg-[var(--surface-muted)] px-6 py-4"
      >
        <span class="font-serif text-xl font-bold text-[var(--accent)]">
          {{ week().week | romanNumeral }}.
        </span>
        <h2
          class="font-serif text-lg font-bold tracking-tight text-[var(--ink)] sm:text-xl"
          [innerHTML]="week().theme | katex"
        ></h2>
        <span
          class="hidden flex-1 border-b border-dotted border-[var(--rule-strong)] sm:block"
          aria-hidden="true"
        ></span>
        <span
          class="ml-auto shrink-0 font-mono text-xs font-medium tracking-wider text-[var(--ink-muted)] uppercase tabular-nums"
        >
          Week {{ weekLabel(week().week) }} · {{ week().estimated_hours }}h
        </span>
      </div>

      <div class="relative divide-y divide-[var(--rule)]">
        <div
          class="pointer-events-none absolute top-0 bottom-0 left-7 w-px bg-[var(--rule-strong)] sm:left-8"
          aria-hidden="true"
        ></div>

        @for (lesson of week().lessons; track lesson.id; let lessonIdx = $index) {
          <app-lesson-folio-item
            [lesson]="lesson"
            [sectionLabel]="week().week + '.' + (lessonIdx + 1)"
            [program]="program()"
            [resourcesById]="resourcesById()"
            [status]="lessonStatus(lesson.id)"
            [confidence]="progressMap()[lesson.id]?.confidence ?? null"
            [loggedMinutes]="minutesByLesson()[lesson.id] ?? 0"
            [activeTimer]="activeTimerMap()[lesson.id]"
            [checkpointCount]="(checkpointsByLesson()[lesson.id] ?? []).length"
            [collapsed]="isCollapsed(lesson.id)"
            (toggleCollapse)="toggleCollapse(lesson.id)"
            (progressChanged)="
              progressChanged.emit({
                lessonId: lesson.id,
                status: $event.status,
                confidence: $event.confidence,
              })
            "
            (timerStarted)="timerStarted.emit(lesson.id)"
            (timerStopped)="timerStopped.emit(lesson.id)"
            (checkpointOpened)="checkpointOpened.emit(lesson)"
          />
        }
      </div>
    </article>
  `,
})
export class WeekFolioComponent {
  readonly week = input.required<Week>();
  readonly program = input<Program | null>(null);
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

  private readonly collapsedMap = signal<Record<string, boolean>>({});

  weekLabel(n: number): string {
    return String(n).padStart(2, '0');
  }

  lessonStatus(id: string): ObjectiveStatus {
    return this.progressMap()[id]?.status ?? 'todo';
  }

  isCollapsed(id: string): boolean {
    const manual = this.collapsedMap()[id];
    if (manual !== undefined) return manual;
    return this.lessonStatus(id) === 'done';
  }

  toggleCollapse(id: string): void {
    const next = !this.isCollapsed(id);
    this.collapsedMap.update((m) => ({ ...m, [id]: next }));
  }
}
