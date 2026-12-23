import { ChangeDetectionStrategy, Component, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Lesson } from '../../../core/api/models/curriculum.model';
import { CheckpointLog } from '../../../core/api/models/tracking.model';
import { KatexPipe } from '../../../shared/pipes/katex.pipe';

@Component({
  selector: 'app-checkpoint-drawer',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, KatexPipe],
  template: `
    <div
      class="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-sm"
      (click)="closed.emit()"
    >
      <aside
        class="flex h-full w-full max-w-md flex-col border-l border-[var(--rule-strong)] bg-[var(--surface)] p-6 shadow-xl"
        (click)="$event.stopPropagation()"
      >
        <div class="flex items-start justify-between gap-4 border-b border-[var(--rule)] pb-4">
          <div>
            <p class="small-caps font-mono text-xs text-[var(--ink-subtle)]">Checkpoint</p>
            <h2
              class="mt-1 font-serif text-lg font-semibold text-[var(--ink)]"
              [innerHTML]="lesson().title | katex"
            ></h2>
          </div>
          <button
            type="button"
            (click)="closed.emit()"
            class="rounded-md border border-[var(--rule-strong)] px-2 py-1 text-xs text-[var(--ink-muted)] hover:bg-[var(--surface-muted)]"
          >
            ✕
          </button>
        </div>

        <div class="mt-4 rounded-md border border-[var(--rule)] bg-[var(--paper)] p-3 text-sm">
          <div [innerHTML]="lesson().checkpoint | katex"></div>
        </div>

        <form (ngSubmit)="submit()" class="mt-4 space-y-3 border-b border-[var(--rule)] pb-5">
          <div class="flex items-center gap-3">
            <label class="inline-flex items-center gap-1.5 text-sm">
              <input type="radio" name="passed" [value]="true" [ngModel]="passed()" (ngModelChange)="passed.set(true)" />
              Passed
            </label>
            <label class="inline-flex items-center gap-1.5 text-sm">
              <input type="radio" name="passed" [value]="false" [ngModel]="passed()" (ngModelChange)="passed.set(false)" />
              Needs Work
            </label>
          </div>
          <textarea
            rows="3"
            [ngModel]="reflection()"
            (ngModelChange)="reflection.set($event)"
            name="reflection"
            placeholder="Reflection notes (what clicked, what needs review)..."
            class="w-full rounded-md border border-[var(--rule-strong)] bg-[var(--paper)] p-2.5 text-sm"
          ></textarea>
          <button
            type="submit"
            class="w-full rounded-md bg-[var(--accent)] px-4 py-2 text-sm font-medium text-white transition hover:bg-[var(--accent-hover)]"
          >
            Log Attempt
          </button>
        </form>

        <div class="mt-4 flex-1 space-y-2.5 overflow-y-auto">
          <h3 class="small-caps font-mono text-xs text-[var(--ink-subtle)]">
            Past Attempts ({{ logs().length }})
          </h3>
          @for (log of logs(); track log.id) {
            <div class="rounded-md border border-[var(--rule)] bg-[var(--paper)] p-3 text-xs">
              <div class="flex items-center justify-between gap-2">
                <span
                  class="rounded px-1.5 py-0.5 font-mono font-semibold"
                  [class]="
                    log.passed
                      ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                      : 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-200'
                  "
                >
                  {{ log.passed ? 'PASS' : 'RETRY' }}
                </span>
                <div class="flex items-center gap-2 text-[var(--ink-subtle)]">
                  <span>{{ log.loggedAt.slice(0, 10) }}</span>
                  <button
                    type="button"
                    (click)="deleted.emit(log.id)"
                    class="text-red-600 hover:underline"
                  >
                    Delete
                  </button>
                </div>
              </div>
              @if (log.reflection) {
                <p class="mt-2 whitespace-pre-wrap text-[var(--ink-muted)]">{{ log.reflection }}</p>
              }
            </div>
          } @empty {
            <p class="text-xs text-[var(--ink-subtle)]">No attempts logged yet.</p>
          }
        </div>
      </aside>
    </div>
  `,
})
export class CheckpointDrawerComponent {
  readonly lesson = input.required<Lesson>();
  readonly logs = input<CheckpointLog[]>([]);
  readonly closed = output<void>();
  readonly submitted = output<{ passed: boolean; reflection: string }>();
  readonly deleted = output<number>();

  readonly passed = signal(true);
  readonly reflection = signal('');

  submit(): void {
    this.submitted.emit({ passed: this.passed(), reflection: this.reflection() });
    this.reflection.set('');
  }
}
