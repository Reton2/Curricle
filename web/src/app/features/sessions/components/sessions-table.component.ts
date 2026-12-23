import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { Course } from '../../../core/api/models/curriculum.model';
import { StudySession } from '../../../core/api/models/tracking.model';
import { UiButtonDirective } from '../../../shared/ui';
import { DraftSession, SessionRowEditComponent } from './session-row-edit.component';

@Component({
  selector: 'app-sessions-table',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [UiButtonDirective, SessionRowEditComponent],
  host: { class: 'block' },
  template: `
    <div class="ui-card overflow-x-auto">
      <table class="w-full min-w-[680px] border-collapse text-left text-sm">
        <thead>
          <tr
            class="border-b border-[var(--rule-strong)] bg-[var(--surface-muted)] font-mono text-[11px] font-semibold tracking-wider text-[var(--ink-muted)] uppercase"
          >
            <th class="px-4 py-3">Date</th>
            <th class="px-4 py-3">Course</th>
            <th class="px-4 py-3">Lesson</th>
            <th class="px-4 py-3">Duration</th>
            <th class="px-4 py-3">Note</th>
            <th class="px-4 py-3 text-right">Actions</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-[var(--rule)]">
          @for (s of sessions(); track s.id) {
            @if (editingId() === s.id && draft(); as d) {
              <tr
                app-session-row-edit
                [draft]="d"
                [courses]="courses()"
                [lessons]="lessonsForCourse(d.courseId)"
                [busy]="busyId() === s.id"
                (patched)="draftPatched.emit($event)"
                (courseChanged)="draftCourseChanged.emit($event)"
                (saved)="saveRequested.emit()"
                (cancelled)="cancelRequested.emit()"
              ></tr>
            } @else {
              <tr class="transition hover:bg-[var(--surface-muted)]">
                <td
                  class="px-4 py-3 font-mono text-xs whitespace-nowrap text-[var(--ink-muted)] tabular-nums"
                >
                  {{ s.sessionDate }}
                </td>
                <td class="px-4 py-3">
                  <span
                    class="mr-1.5 font-mono text-[11px] font-semibold text-[var(--ink-muted)] uppercase"
                  >
                    {{ s.courseId }}
                  </span>
                  <span class="text-xs font-medium text-[var(--ink)]">
                    {{ courseTitle(s.courseId) }}
                  </span>
                </td>
                <td class="px-4 py-3 font-mono text-xs whitespace-nowrap text-[var(--ink-muted)]">
                  {{ s.lessonId }}
                </td>
                <td
                  class="px-4 py-3 font-mono text-xs font-semibold whitespace-nowrap text-[var(--ink)] tabular-nums"
                >
                  {{ s.minutes }}m
                </td>
                <td class="max-w-xs truncate px-4 py-3 text-xs text-[var(--ink-muted)]">
                  @if (s.notes) {
                    {{ s.notes }}
                  } @else {
                    <span class="text-[var(--ink-subtle)]">—</span>
                  }
                </td>
                <td class="px-4 py-3 text-right whitespace-nowrap">
                  <div class="inline-flex items-center gap-1.5">
                    <button
                      type="button"
                      uiButton
                      variant="ghost"
                      size="sm"
                      [disabled]="busyId() === s.id"
                      (click)="editRequested.emit(s)"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      uiButton
                      variant="danger"
                      size="sm"
                      [disabled]="busyId() === s.id"
                      (click)="deleteRequested.emit(s.id)"
                    >
                      Delete
                    </button>
                  </div>
                </td>
              </tr>
            }
          }
        </tbody>
      </table>
    </div>
  `,
})
export class SessionsTableComponent {
  readonly sessions = input.required<StudySession[]>();
  readonly courses = input.required<Course[]>();
  readonly courseMap = input.required<Map<string, Course>>();
  readonly editingId = input<number | null>(null);
  readonly draft = input<DraftSession | null>(null);
  readonly busyId = input<number | null>(null);

  readonly editRequested = output<StudySession>();
  readonly deleteRequested = output<number>();
  readonly draftPatched = output<Partial<DraftSession>>();
  readonly draftCourseChanged = output<string>();
  readonly saveRequested = output<void>();
  readonly cancelRequested = output<void>();

  courseTitle(courseId: string): string {
    return this.courseMap().get(courseId)?.title ?? courseId;
  }

  lessonsForCourse(courseId: string): string[] {
    const course = this.courseMap().get(courseId);
    if (!course) return [];
    return (course.weeks ?? []).flatMap((w) => (w.lessons ?? []).map((l) => l.id));
  }
}
