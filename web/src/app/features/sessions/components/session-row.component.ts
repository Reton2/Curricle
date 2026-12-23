import { ChangeDetectionStrategy, Component, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { SessionRequest, StudySession } from '../../../core/api/models/tracking.model';

@Component({
  selector: 'app-session-row',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule],
  template: `
    <div class="px-4 py-3 text-sm">
      @if (editing()) {
        <form (ngSubmit)="saveEdit()" class="flex flex-wrap items-center gap-2">
          <input
            type="date"
            [ngModel]="editDate()"
            (ngModelChange)="editDate.set($event)"
            name="editDate"
            class="rounded border border-[var(--rule-strong)] bg-[var(--paper)] px-2 py-1 text-xs"
          />
          <input
            type="number"
            min="1"
            max="720"
            [ngModel]="editMinutes()"
            (ngModelChange)="editMinutes.set(+$event)"
            name="editMinutes"
            class="w-20 rounded border border-[var(--rule-strong)] bg-[var(--paper)] px-2 py-1 text-xs"
          />
          <input
            type="text"
            [ngModel]="editNotes()"
            (ngModelChange)="editNotes.set($event)"
            name="editNotes"
            placeholder="Notes..."
            class="min-w-[160px] flex-1 rounded border border-[var(--rule-strong)] bg-[var(--paper)] px-2 py-1 text-xs"
          />
          <button
            type="submit"
            class="rounded bg-[var(--accent)] px-2.5 py-1 text-xs font-medium text-white"
          >
            Save
          </button>
          <button
            type="button"
            (click)="editing.set(false)"
            class="rounded border border-[var(--rule-strong)] px-2.5 py-1 text-xs text-[var(--ink-muted)]"
          >
            Cancel
          </button>
        </form>
      } @else {
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span class="font-mono text-xs text-[var(--ink-subtle)]">{{ session().sessionDate }}</span>
            <span class="ml-3 font-medium text-[var(--ink)]">{{ session().lessonId }}</span>
            <span class="ml-2 text-xs text-[var(--ink-muted)]">({{ session().courseId }})</span>
            @if (session().notes) {
              <p class="mt-0.5 text-xs text-[var(--ink-muted)]">{{ session().notes }}</p>
            }
          </div>
          <div class="flex items-center gap-3">
            <span class="font-mono text-xs font-semibold text-[var(--accent)]">
              {{ session().minutes }}m
            </span>
            <button
              type="button"
              (click)="startEdit()"
              class="text-xs text-[var(--ink-muted)] hover:text-[var(--accent)] hover:underline"
            >
              Edit
            </button>
            <button
              type="button"
              (click)="deleted.emit(session().id)"
              class="text-xs text-red-600 hover:underline"
            >
              Delete
            </button>
          </div>
        </div>
      }
    </div>
  `,
})
export class SessionRowComponent {
  readonly session = input.required<StudySession>();
  readonly updated = output<{ id: number; req: SessionRequest }>();
  readonly deleted = output<number>();

  readonly editing = signal(false);
  readonly editDate = signal('');
  readonly editMinutes = signal(30);
  readonly editNotes = signal('');

  startEdit(): void {
    const s = this.session();
    this.editDate.set(s.sessionDate);
    this.editMinutes.set(s.minutes);
    this.editNotes.set(s.notes ?? '');
    this.editing.set(true);
  }

  saveEdit(): void {
    const s = this.session();
    if (this.editMinutes() < 1) return;
    this.updated.emit({
      id: s.id,
      req: {
        lessonId: s.lessonId,
        minutes: this.editMinutes(),
        sessionDate: this.editDate(),
        notes: this.editNotes().trim() || null,
      },
    });
    this.editing.set(false);
  }
}
