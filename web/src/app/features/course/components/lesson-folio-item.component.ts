import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { NgIcon } from '@ng-icons/core';
import { IndexedResource, Lesson, Program } from '../../../core/api/models/curriculum.model';
import { ActiveTimer, ObjectiveStatus } from '../../../core/api/models/tracking.model';
import { taxonomyLabel } from '../../../core/utils/taxonomy';
import { KatexPipe } from '../../../shared/pipes/katex.pipe';
import { AppIconName, UiBadgeDirective, UiButtonDirective } from '../../../shared/ui';
import { LessonResourcesComponent } from './lesson-resources.component';
import { LessonTimerComponent } from './lesson-timer.component';
import { ObjectiveControlsComponent } from './objective-controls.component';

const NODE_ICON: Record<ObjectiveStatus, AppIconName> = {
  done: 'lucideCheck',
  in_progress: 'lucideCircleDot',
  review: 'lucideCircleAlert',
  todo: 'lucideCircle',
};

const NODE_STYLE: Record<ObjectiveStatus, string> = {
  done: 'border-[var(--accent)] bg-[var(--accent)] text-white',
  in_progress: 'border-amber-600 bg-[var(--surface)] text-amber-700 dark:text-amber-400',
  review: 'border-rose-600 bg-[var(--surface)] text-rose-700 dark:text-rose-400',
  todo: 'border-[var(--rule-strong)] bg-[var(--surface)] text-[var(--ink-subtle)]',
};

@Component({
  selector: 'app-lesson-folio-item',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    NgIcon,
    KatexPipe,
    UiBadgeDirective,
    UiButtonDirective,
    LessonTimerComponent,
    ObjectiveControlsComponent,
    LessonResourcesComponent,
  ],
  host: { class: 'block' },
  template: `
    <div [id]="lesson().id" class="relative scroll-mt-24 py-5 pr-5 pl-14 sm:py-6 sm:pr-6 sm:pl-16">
      <span
        [title]="'Status: ' + status()"
        class="absolute top-5 left-4 z-10 flex h-6 w-6 items-center justify-center rounded-full border transition-colors sm:top-6 sm:left-5"
        [class]="nodeStyle()"
        aria-hidden="true"
      >
        <ng-icon [name]="nodeIcon()" class="text-xs" />
      </span>

      <div class="flex flex-col justify-between gap-3 lg:flex-row lg:items-start">
        <div class="min-w-0 flex-1">
          <div class="flex flex-wrap items-center gap-2 font-mono text-[11px]">
            <button
              type="button"
              (click)="toggleCollapse.emit()"
              [attr.aria-expanded]="!collapsed()"
              class="inline-flex cursor-pointer items-center gap-1 font-semibold tracking-wider text-[var(--accent)] uppercase transition hover:opacity-80"
            >
              <ng-icon
                [name]="collapsed() ? 'lucideChevronRight' : 'lucideChevronDown'"
                class="text-xs"
                aria-hidden="true"
              />
              <span>§ {{ sectionLabel() }}</span>
            </button>
            @if (lesson().estimated_hours !== undefined) {
              <span uiBadge>{{ lesson().estimated_hours }}h</span>
            }
          </div>
          <h3
            class="mt-1 font-serif text-lg leading-snug font-semibold text-[var(--ink)]"
            [innerHTML]="lesson().title | katex"
          ></h3>
        </div>

        <div class="no-print flex flex-wrap items-center gap-2">
          <app-lesson-timer
            [activeTimer]="activeTimer()"
            [loggedMinutes]="loggedMinutes()"
            (started)="timerStarted.emit()"
            (stopped)="timerStopped.emit()"
          />
          <app-objective-controls
            [status]="status()"
            [confidence]="confidence()"
            (changed)="progressChanged.emit($event)"
          />
        </div>
      </div>

      @if (!collapsed()) {
        <div class="mt-4 space-y-4">
          <app-lesson-resources [lesson]="lesson()" [resourcesById]="resourcesById()" />

          @if (lesson().exercises.length > 0) {
            <div>
              <h4 class="small-caps font-serif text-sm font-semibold text-[var(--ink-muted)]">
                Exercises
              </h4>
              <ul class="mt-1.5 space-y-1.5 text-sm leading-relaxed text-[var(--ink)]">
                @for (ex of lesson().exercises; track ex.ref) {
                  <li>
                    <span uiBadge class="mr-2">{{ exerciseLabel(ex.type) }}</span>
                    <span [innerHTML]="ex.ref | katex"></span>
                  </li>
                }
              </ul>
            </div>
          }

          <div
            class="rounded-r-md border border-l-[3px] border-[var(--rule)] border-l-[var(--accent)] bg-[var(--accent-soft)] px-4 py-3 text-sm text-[var(--ink)]"
          >
            <div>
              <span class="small-caps font-serif text-sm font-bold text-[var(--accent)]">
                Checkpoint:
              </span>
              <span class="ml-1" [innerHTML]="lesson().checkpoint | katex"></span>
            </div>
            <div class="no-print mt-2.5">
              <button
                type="button"
                uiButton
                variant="muted"
                size="sm"
                class="font-mono"
                (click)="checkpointOpened.emit()"
              >
                Log / View Attempts ({{ checkpointCount() }})
              </button>
            </div>
          </div>
        </div>
      }
    </div>
  `,
})
export class LessonFolioItemComponent {
  readonly lesson = input.required<Lesson>();
  readonly sectionLabel = input.required<string>();
  readonly program = input<Program | null>(null);
  readonly resourcesById = input.required<Record<string, IndexedResource | undefined>>();
  readonly status = input<ObjectiveStatus>('todo');
  readonly confidence = input<number | null>(null);
  readonly loggedMinutes = input<number>(0);
  readonly activeTimer = input<ActiveTimer | undefined>(undefined);
  readonly checkpointCount = input<number>(0);
  readonly collapsed = input<boolean>(false);

  readonly toggleCollapse = output<void>();
  readonly progressChanged = output<{ status: ObjectiveStatus; confidence: number | null }>();
  readonly timerStarted = output<void>();
  readonly timerStopped = output<void>();
  readonly checkpointOpened = output<void>();

  readonly nodeIcon = computed(() => NODE_ICON[this.status()] ?? 'lucideCircle');
  readonly nodeStyle = computed(() => NODE_STYLE[this.status()] ?? NODE_STYLE.todo);

  exerciseLabel(type: string): string {
    return taxonomyLabel(this.program()?.taxonomies.exercise_types, type);
  }
}
