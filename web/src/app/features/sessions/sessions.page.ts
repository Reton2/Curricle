import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { NgIcon } from '@ng-icons/core';
import { SessionRequest, StudySession } from '../../core/api/models/tracking.model';
import { createPagination } from '../../core/utils/pagination';
import { PaginationComponent } from '../../shared/components/pagination.component';
import {
  AlertBannerComponent,
  EmptyStateComponent,
  LoadingStateComponent,
  PageHeaderComponent,
} from '../../shared/ui';
import { HabitSummaryComponent } from './components/habit-summary.component';
import { SessionDateFilterComponent } from './components/session-date-filter.component';
import { SessionsTableComponent } from './components/sessions-table.component';
import { SessionsStore } from './sessions.store';

const PAGE_SIZE = 25;

@Component({
  selector: 'app-sessions-page',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    NgIcon,
    AlertBannerComponent,
    EmptyStateComponent,
    LoadingStateComponent,
    PageHeaderComponent,
    HabitSummaryComponent,
    SessionDateFilterComponent,
    SessionsTableComponent,
    PaginationComponent,
  ],
  providers: [SessionsStore],
  template: `
    <div class="space-y-6">
      <app-page-header
        title="Study Sessions"
        subtitle="Review, edit, or delete logged study sessions."
      />

      @if (store.loading()) {
        <app-loading-state label="Loading sessions..." />
      } @else {
        <div class="space-y-6">
          <app-habit-summary
            [allSessions]="store.sessions()"
            [filteredSessions]="store.filteredSessions()"
            [hasDateFilter]="store.hasDateFilter()"
            [targetHours]="store.weeklyTargetHours()"
          />

          <app-session-date-filter
            [dateFrom]="store.dateFrom()"
            [dateTo]="store.dateTo()"
            [hasDateFilter]="store.hasDateFilter()"
            (dateFromChange)="setDateFrom($event)"
            (dateToChange)="setDateTo($event)"
            (cleared)="clearDates()"
          />

          @if (store.error(); as err) {
            <app-alert-banner kind="error">{{ err }}</app-alert-banner>
          }

          @if (store.filteredSessions().length === 0) {
            <app-empty-state>
              @if (store.hasDateFilter()) {
                No study sessions in this date range.
              } @else {
                No study sessions logged yet. Click
                <span
                  class="inline-flex h-5 w-5 items-center justify-center rounded bg-[var(--accent)] align-middle text-white"
                  aria-label="add session"
                >
                  <ng-icon name="lucidePlus" class="text-xs" aria-hidden="true" />
                </span>
                in the top bar to record your first one.
              }
            </app-empty-state>
          } @else {
            <app-sessions-table
              [sessions]="pagination.pagedItems()"
              [courses]="store.courses()"
              [courseMap]="store.courseMap()"
              [editingId]="editingId()"
              [busyIds]="store.busyIds()"
              (editRequested)="startEdit($event)"
              (deleteRequested)="removeSession($event)"
              (saveRequested)="saveEdit($event.id, $event.req)"
              (cancelRequested)="cancelEdit()"
            />
          }

          <app-pagination
            [currentPage]="pagination.currentPage()"
            [totalItems]="store.filteredSessions().length"
            [pageSize]="pagination.pageSize"
            (pageChange)="pagination.setPage($event)"
          />
        </div>
      }
    </div>
  `,
})
export class SessionsPage implements OnInit {
  readonly store = inject(SessionsStore);
  readonly pagination = createPagination(this.store.filteredSessions, PAGE_SIZE);
  readonly editingId = signal<number | null>(null);

  ngOnInit(): void {
    this.store.load();
  }

  setDateFrom(val: string): void {
    this.store.dateFrom.set(val);
    this.pagination.reset();
  }

  setDateTo(val: string): void {
    this.store.dateTo.set(val);
    this.pagination.reset();
  }

  clearDates(): void {
    this.store.dateFrom.set('');
    this.store.dateTo.set('');
    this.pagination.reset();
  }

  startEdit(s: StudySession): void {
    this.store.error.set(null);
    this.editingId.set(s.id);
  }

  cancelEdit(): void {
    this.editingId.set(null);
    this.store.error.set(null);
  }

  saveEdit(id: number, req: SessionRequest): void {
    this.store.updateSession(id, req, () => this.editingId.set(null));
  }

  removeSession(id: number): void {
    this.store.deleteSession(id, () => {
      if (this.editingId() === id) this.cancelEdit();
    });
  }
}
