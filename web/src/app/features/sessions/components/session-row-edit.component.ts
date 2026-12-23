import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Course } from '../../../core/api/models/curriculum.model';
import { SESSION_MINUTES_MAX, SESSION_MINUTES_MIN } from '../../../core/utils/number';
import { UiButtonDirective, UiInputDirective } from '../../../shared/ui';

export interface DraftSession {
  id: number;
  courseId: string;
  lessonId: string;
  minutes: number;
  sessionDate: string;
  notes: string;
}

@Component({
  selector: 'tr[app-session-row-edit]',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, UiButtonDirective, UiInputDirective],
  host: {
    class: 'bg-[var(--accent-soft)]',
  },
  template: `
    <td class="px-3 py-2.5">
      <input
        type="date"
        uiInput
        inputSize="sm"
        class="tabular-nums"
        aria-label="Session date"
        [ngModel]="draft().sessionDate"
        (ngModelChange)="patched.emit({ sessionDate: $event })"
      />
    </td>
    <td class="px-3 py-2.5">
      <select
        uiInput
        inputSize="sm"
        aria-label="Course"
        [ngModel]="draft().courseId"
        (ngModelChange)="courseChanged.emit($event)"
      >
        @for (c of courses(); track c.id) {
          <option [value]="c.id">{{ c.id }} — {{ c.title }}</option>
        }
      </select>
    </td>
    <td class="px-3 py-2.5">
      <select
        uiInput
        inputSize="sm"
        class="font-mono"
        aria-label="Lesson"
        [ngModel]="draft().lessonId"
        (ngModelChange)="patched.emit({ lessonId: $event })"
      >
        @for (lid of lessons(); track lid) {
          <option [value]="lid">{{ lid }}</option>
        }
      </select>
    </td>
    <td class="w-24 px-3 py-2.5">
      <input
        type="number"
        uiInput
        inputSize="sm"
        class="tabular-nums"
        aria-label="Duration in minutes"
        [min]="minMinutes"
        [max]="maxMinutes"
        step="5"
        [ngModel]="draft().minutes"
        (ngModelChange)="patched.emit({ minutes: +$event })"
      />
    </td>
    <td class="px-3 py-2.5">
      <input
        type="text"
        uiInput
        inputSize="sm"
        aria-label="Session note"
        [ngModel]="draft().notes"
        (ngModelChange)="patched.emit({ notes: $event })"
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
          [disabled]="busy()"
          (click)="saved.emit()"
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
  readonly draft = input.required<DraftSession>();
  readonly courses = input.required<Course[]>();
  readonly lessons = input.required<string[]>();
  readonly busy = input<boolean>(false);

  readonly patched = output<Partial<DraftSession>>();
  readonly courseChanged = output<string>();
  readonly saved = output<void>();
  readonly cancelled = output<void>();

  readonly minMinutes = SESSION_MINUTES_MIN;
  readonly maxMinutes = SESSION_MINUTES_MAX;
}
