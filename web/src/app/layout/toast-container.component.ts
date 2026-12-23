import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { NgIcon } from '@ng-icons/core';
import { ToastService } from '../core/services/toast.service';

@Component({
  selector: 'app-toast-container',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgIcon],
  template: `
    @if (toast.toasts().length > 0) {
      <div
        role="status"
        aria-live="polite"
        class="no-print fixed right-4 bottom-4 z-50 flex flex-col gap-2"
      >
        @for (t of toast.toasts(); track t.id) {
          <div
            class="flex items-center gap-3 rounded-md border px-3.5 py-2.5 text-xs shadow-lg"
            [class]="
              t.kind === 'error'
                ? 'border-[var(--danger-border)] bg-[var(--danger-soft)] text-[var(--danger)]'
                : 'border-[var(--accent)] bg-[var(--surface)] text-[var(--ink)]'
            "
          >
            <span>{{ t.text }}</span>
            <button
              type="button"
              aria-label="Dismiss notification"
              (click)="toast.dismiss(t.id)"
              class="inline-flex cursor-pointer items-center opacity-70 transition hover:opacity-100"
            >
              <ng-icon name="lucideX" class="text-sm" aria-hidden="true" />
            </button>
          </div>
        }
      </div>
    }
  `,
})
export class ToastContainerComponent {
  readonly toast = inject(ToastService);
}
