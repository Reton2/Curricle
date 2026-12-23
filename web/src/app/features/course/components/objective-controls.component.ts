import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { ObjectiveStatus } from '../../../core/api/models/tracking.model';

const STATUSES: Array<{ value: ObjectiveStatus; label: string }> = [
  { value: 'todo', label: 'Todo' },
  { value: 'in_progress', label: 'In Progress' },
  { value: 'done', label: 'Done' },
  { value: 'review', label: 'Review' },
];

@Component({
  selector: 'app-objective-controls',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="flex flex-wrap items-center gap-2">
      <select
        [value]="status()"
        (change)="onStatusChange($event)"
        aria-label="Lesson status"
        class="rounded-md border border-[var(--rule-strong)] bg-[var(--surface)] px-2 py-1 text-xs font-medium text-[var(--ink)]"
      >
        @for (opt of statuses; track opt.value) {
          <option [value]="opt.value">{{ opt.label }}</option>
        }
      </select>

      <div class="flex items-center gap-0.5" role="group" aria-label="Confidence rating">
        @for (n of [1, 2, 3, 4, 5]; track n) {
          <button
            type="button"
            (click)="selectConfidence(n)"
            [attr.aria-label]="'Confidence ' + n"
            class="h-5 w-5 rounded-full border text-[10px] font-mono transition"
            [class]="
              (confidence() ?? 0) >= n
                ? 'border-[var(--accent)] bg-[var(--accent)] text-white'
                : 'border-[var(--rule-strong)] bg-[var(--surface)] text-[var(--ink-subtle)] hover:border-[var(--accent)]'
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

  readonly statuses = STATUSES;

  onStatusChange(ev: Event): void {
    const val = (ev.target as HTMLSelectElement).value as ObjectiveStatus;
    this.changed.emit({ status: val, confidence: this.confidence() });
  }

  selectConfidence(n: number): void {
    const next = this.confidence() === n ? null : n;
    this.changed.emit({ status: this.status(), confidence: next });
  }
}
