import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ObjectiveStatus } from '../../../core/api/models/tracking.model';
import { StatusDotComponent, StatusDotTone, UiInputDirective } from '../../../shared/ui';

const STATUS_DOT_TONE: Record<ObjectiveStatus, StatusDotTone> = {
  todo: 'neutral',
  in_progress: 'warn',
  done: 'ok',
  review: 'danger',
};

const STATUS_LIST: ReadonlyArray<{ value: ObjectiveStatus; label: string }> = [
  { value: 'todo', label: 'To Do' },
  { value: 'in_progress', label: 'In Progress' },
  { value: 'done', label: 'Done' },
  { value: 'review', label: 'Needs Review' },
];

@Component({
  selector: 'app-objective-controls',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, StatusDotComponent, UiInputDirective],
  template: `
    <div class="no-print flex flex-wrap items-center gap-2">
      <div class="relative inline-flex items-center">
        <app-status-dot
          class="pointer-events-none absolute left-2.5 flex items-center"
          [tone]="statusTone()"
        />
        <select
          uiInput
          [ngModel]="status()"
          (ngModelChange)="onStatusChange($event)"
          aria-label="Lesson status"
          class="w-[136px] cursor-pointer pr-2 pl-6 font-medium"
        >
          @for (opt of statuses; track opt.value) {
            <option [ngValue]="opt.value">{{ opt.label }}</option>
          }
        </select>
      </div>

      <div
        class="inline-flex h-8 items-center gap-0.5 rounded-md border border-[var(--rule-strong)] bg-[var(--surface)] p-0.5"
        role="group"
        aria-label="Mastery confidence"
      >
        <span class="px-1.5 font-mono text-[10px] font-medium text-[var(--ink-muted)] uppercase">
          Conf
        </span>
        @for (n of [1, 2, 3, 4, 5]; track n) {
          <button
            type="button"
            (click)="selectConfidence(n)"
            [attr.aria-label]="'Confidence ' + n + ' of 5'"
            [attr.aria-pressed]="confidence() === n"
            class="h-6 w-6 cursor-pointer rounded text-xs font-semibold tabular-nums transition"
            [class]="
              confidence() !== undefined && n <= (confidence() ?? 0)
                ? 'bg-[var(--accent)] text-white'
                : 'text-[var(--ink-muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--ink)]'
            "
          >
            {{ n }}
          </button>
        }
      </div>
    </div>
  `,
})
export class ObjectiveControlsComponent {
  readonly status = input<ObjectiveStatus>('todo');
  readonly confidence = input<number | undefined>(undefined);
  readonly changed = output<{ status: ObjectiveStatus; confidence?: number }>();

  readonly statuses = STATUS_LIST;
  readonly statusTone = computed<StatusDotTone>(() => STATUS_DOT_TONE[this.status()] ?? 'neutral');

  onStatusChange(val: ObjectiveStatus): void {
    this.changed.emit({ status: val, confidence: this.confidence() });
  }

  selectConfidence(n: number): void {
    const next = this.confidence() === n ? undefined : n;
    this.changed.emit({ status: this.status(), confidence: next });
  }
}
