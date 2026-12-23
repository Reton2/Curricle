import { ChangeDetectionStrategy, Component, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Lesson } from '../../../core/api/models/curriculum.model';
import { CheckpointLog } from '../../../core/api/models/tracking.model';
import { KatexPipe } from '../../../shared/pipes/katex.pipe';
import {
  DrawerComponent,
  UiBadgeDirective,
  UiButtonDirective,
  UiCardDirective,
  UiInputDirective,
} from '../../../shared/ui';

@Component({
  selector: 'app-checkpoint-drawer',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    FormsModule,
    KatexPipe,
    DrawerComponent,
    UiBadgeDirective,
    UiButtonDirective,
    UiCardDirective,
    UiInputDirective,
  ],
  template: `
    <app-drawer ariaLabel="Checkpoint attempts" (closed)="closed.emit()">
      <div drawer-header>
        <p class="small-caps font-mono text-xs text-[var(--ink-subtle)]">Checkpoint</p>
        <h2
          class="mt-1 font-serif text-lg font-semibold text-[var(--ink)]"
          [innerHTML]="lesson().title | katex"
        ></h2>
      </div>

      <div uiCard surface="paper" class="mt-4 p-3 text-sm">
        <div [innerHTML]="lesson().checkpoint | katex"></div>
      </div>

      <form (ngSubmit)="submit()" class="mt-4 space-y-3 border-b border-[var(--rule)] pb-5">
        <div class="flex items-center gap-3">
          <label class="inline-flex items-center gap-1.5 text-sm">
            <input type="radio" name="passed" [checked]="passed()" (change)="passed.set(true)" />
            Passed
          </label>
          <label class="inline-flex items-center gap-1.5 text-sm">
            <input type="radio" name="passed" [checked]="!passed()" (change)="passed.set(false)" />
            Needs Work
          </label>
        </div>
        <textarea
          rows="3"
          uiInput
          surface="paper"
          [ngModel]="reflection()"
          (ngModelChange)="reflection.set($event)"
          name="reflection"
          placeholder="Reflection notes (what clicked, what needs review)..."
        ></textarea>
        <button type="submit" uiButton variant="primary" size="lg" class="w-full">
          Log Attempt
        </button>
      </form>

      <div class="mt-4 flex-1 space-y-2.5 overflow-y-auto">
        <h3 class="small-caps font-mono text-xs text-[var(--ink-subtle)]">
          Past Attempts ({{ logs().length }})
        </h3>
        @for (log of logs(); track log.id) {
          <div uiCard surface="paper" class="p-3 text-xs">
            <div class="flex items-center justify-between gap-2">
              <span uiBadge [tone]="log.passed ? 'accent' : 'warn'" class="font-semibold">
                {{ log.passed ? 'PASS' : 'RETRY' }}
              </span>
              <div class="flex items-center gap-2 text-[var(--ink-subtle)]">
                <span>{{ log.loggedAt.slice(0, 10) }}</span>
                <button
                  type="button"
                  uiButton
                  variant="danger"
                  size="sm"
                  (click)="deleted.emit(log.id)"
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
    </app-drawer>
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
