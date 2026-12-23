import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { NgIcon } from '@ng-icons/core';
import { UiButtonDirective } from '../ui';

@Component({
  selector: 'app-pagination',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgIcon, UiButtonDirective],
  host: { class: 'block' },
  template: `
    @if (totalPages() > 1) {
      <div
        class="flex items-center justify-between gap-3 pt-2 font-mono text-xs text-[var(--ink-muted)] tabular-nums"
      >
        <span>Showing {{ start() }}-{{ end() }} of {{ totalItems() }}</span>
        <div class="flex items-center gap-2">
          <button
            type="button"
            uiButton
            variant="secondary"
            [disabled]="safePage() <= 1"
            (click)="pageChange.emit(safePage() - 1)"
          >
            <ng-icon name="lucideChevronLeft" class="text-sm" aria-hidden="true" />
            <span>Prev</span>
          </button>
          <span class="px-1 font-medium text-[var(--ink)]">
            Page {{ safePage() }} of {{ totalPages() }}
          </span>
          <button
            type="button"
            uiButton
            variant="secondary"
            [disabled]="safePage() >= totalPages()"
            (click)="pageChange.emit(safePage() + 1)"
          >
            <span>Next</span>
            <ng-icon name="lucideChevronRight" class="text-sm" aria-hidden="true" />
          </button>
        </div>
      </div>
    }
  `,
})
export class PaginationComponent {
  readonly currentPage = input.required<number>();
  readonly totalItems = input.required<number>();
  readonly pageSize = input.required<number>();
  readonly pageChange = output<number>();

  readonly totalPages = computed(() => Math.max(1, Math.ceil(this.totalItems() / this.pageSize())));

  readonly safePage = computed(() => Math.min(Math.max(1, this.currentPage()), this.totalPages()));

  readonly start = computed(() => (this.safePage() - 1) * this.pageSize() + 1);
  readonly end = computed(() => Math.min(this.safePage() * this.pageSize(), this.totalItems()));
}
