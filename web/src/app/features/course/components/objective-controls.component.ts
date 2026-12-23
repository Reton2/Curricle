import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { ObjectiveStatus } from '../../../core/api/models/tracking.model';

const STATUS_META: Record<ObjectiveStatus, { label: string; dot: string }> = {
  todo: { label: 'To Do', dot: 'bg-stone-400' },
  in_progress: { label: 'In Progress', dot: 'bg-amber-600' },
  done: { label: 'Done', dot: 'bg-[var(--accent)]' },
  review: { label: 'Needs Review', dot: 'bg-rose-600' },
};

const STATUS_LIST: Array<{ value: ObjectiveStatus; label: string }> = [
  { value: 'todo', label: 'To Do' },
  { value: 'in_progress', label: 'In Progress' },
  { value: 'done', label: 'Done' },
  { value: 'review', label: 'Needs Review' },
];

@Component({
  selector: 'app-objective-controls',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="no-print flex flex-wrap items-center gap-2">
      <div class="relative inline-flex items-center">
        <span
          class="pointer-events-none absolute left-2.5 h-2 w-2 rounded-full transition-colors"
          [class]="statusDot()"
          aria-hidden="true"
        ></span>
        <select
          [value]="status()"
          (change)="onStatusChange($event)"
          aria-label="Lesson status"
          class="h-8 w-[142px] cursor-pointer rounded-md border border-[var(--rule-strong)] bg-[var(--surface)] pr-7 pl-6 text-xs font-medium text-[var(--ink)] transition focus:border-[var(--accent)] focus:outline-none"
        >
          @for (opt of statuses; track opt.value) {
            <option [value]="opt.value">{{ opt.label }}</option>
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
            class="h-6 w-6 cursor-pointer rounded text-xs font-semibold tabular-nums transition"
            [class]="
              confidence() !== null && n <= (confidence() ?? 0)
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
  readonly confidence = input<number | null>(null);
  readonly changed = output<{ status: ObjectiveStatus; confidence: number | null }>();

  readonly statuses = STATUS_LIST;
  readonly statusDot = computed(() => STATUS_META[this.status()]?.dot ?? 'bg-stone-400');

  onStatusChange(ev: Event): void {
    const val = (ev.target as HTMLSelectElement).value as ObjectiveStatus;
    this.changed.emit({ status: val, confidence: this.confidence() });
  }

  selectConfidence(n: number): void {
    const next = this.confidence() === n ? null : n;
    this.changed.emit({ status: this.status(), confidence: next });
  }
}
