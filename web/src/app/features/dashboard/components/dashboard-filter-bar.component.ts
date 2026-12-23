import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Taxonomies } from '../../../core/api/models/curriculum.model';
import { taxonomyLabel } from '../../../core/utils/taxonomy';
import { UiButtonDirective, UiInputDirective } from '../../../shared/ui';
import { DashboardFilter } from '../dashboard.store';

@Component({
  selector: 'app-dashboard-filter-bar',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, UiButtonDirective, UiInputDirective],
  host: { class: 'block' },
  template: `
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div class="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          uiButton
          variant="pill"
          [active]="activeFilter() === 'all'"
          (click)="filterChanged.emit('all')"
        >
          All Plans
        </button>

        <button
          type="button"
          uiButton
          variant="pill"
          tone="warn"
          [active]="activeFilter() === 'ongoing'"
          (click)="filterChanged.emit('ongoing')"
        >
          Ongoing{{ ongoingCount() > 0 ? ' (' + ongoingCount() + ')' : '' }}
        </button>

        @for (planKey of planKeys(); track planKey) {
          <button
            type="button"
            uiButton
            variant="pill"
            [active]="activeFilter() === planKey"
            (click)="filterChanged.emit(planKey)"
          >
            {{ planLabel(planKey) }}
          </button>
        }

        <button
          type="button"
          uiButton
          variant="pill"
          tone="stamp"
          [active]="activeFilter() === 'completed'"
          (click)="filterChanged.emit('completed')"
        >
          Completed{{ completedCount() > 0 ? ' (' + completedCount() + ')' : '' }}
        </button>

        <button
          type="button"
          uiButton
          variant="pill"
          tone="danger"
          [active]="activeFilter() === 'review'"
          (click)="filterChanged.emit('review')"
        >
          Needs Review{{ reviewCourseCount() > 0 ? ' (' + reviewCourseCount() + ')' : '' }}
        </button>
      </div>

      <div class="flex flex-wrap items-center gap-3">
        <select
          aria-label="Filter by track"
          uiInput
          class="w-auto cursor-pointer font-medium"
          [ngModel]="selectedTrack()"
          (ngModelChange)="trackChanged.emit($event)"
        >
          <option value="all">All Tracks</option>
          @for (tKey of trackKeys(); track tKey) {
            <option [value]="tKey">{{ trackLabel(tKey) }}</option>
          }
        </select>
        <span class="font-mono text-xs text-[var(--ink-muted)] tabular-nums">
          {{ visibleCount() }} {{ visibleCount() === 1 ? 'folio' : 'folios' }} ·
          {{ visibleHours() }}h
        </span>
      </div>
    </div>
  `,
})
export class DashboardFilterBarComponent {
  readonly taxonomies = input.required<Taxonomies>();
  readonly planKeys = input.required<string[]>();
  readonly activeFilter = input.required<DashboardFilter>();
  readonly selectedTrack = input.required<string>();
  readonly ongoingCount = input.required<number>();
  readonly completedCount = input.required<number>();
  readonly reviewCourseCount = input.required<number>();
  readonly visibleCount = input.required<number>();
  readonly visibleHours = input.required<number>();

  readonly filterChanged = output<DashboardFilter>();
  readonly trackChanged = output<string>();

  readonly trackKeys = computed(() => Object.keys(this.taxonomies().tracks));

  planLabel(key: string): string {
    return taxonomyLabel(this.taxonomies().plans, key);
  }

  trackLabel(key: string): string {
    return taxonomyLabel(this.taxonomies().tracks, key);
  }
}
