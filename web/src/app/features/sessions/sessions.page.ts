import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { NgIcon } from '@ng-icons/core';
import { StudySession } from '../../core/api/models/tracking.model';
import { clampInt, SESSION_MINUTES_MAX, SESSION_MINUTES_MIN } from '../../core/utils/number';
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
import { DraftSession } from './components/session-row-edit.component';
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
              [draft]="draft()"
              [busyId]="store.busyId()"
              (editRequested)="startEdit($event)"
              (deleteRequested)="removeSession($event)"
              (draftPatched)="patchDraft($event)"
              (draftCourseChanged)="onDraftCourseChange($event)"
              (saveRequested)="saveEdit()"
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
  readonly draft = signal<DraftSession | null>(null);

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
    this.draft.set({
      id: s.id,
      courseId: s.courseId,
      lessonId: s.lessonId,
      minutes: s.minutes,
      sessionDate: s.sessionDate,
      notes: s.notes ?? '',
    });
  }

  cancelEdit(): void {
    this.editingId.set(null);
    this.draft.set(null);
    this.store.error.set(null);
  }

  patchDraft(patch: Partial<DraftSession>): void {
    this.draft.update((d) => (d ? { ...d, ...patch } : null));
  }

  onDraftCourseChange(nextCourseId: string): void {
    const course = this.store.courseMap().get(nextCourseId);
    const firstLesson = course?.weeks?.flatMap((w) => w.lessons ?? [])[0]?.id;
    this.draft.update((d) =>
      d ? { ...d, courseId: nextCourseId, lessonId: firstLesson ?? d.lessonId } : null
    );
  }

  saveEdit(): void {
    const d = this.draft();
    if (!d) return;
    const safeMinutes = clampInt(
      Number(d.minutes),
      SESSION_MINUTES_MIN,
      SESSION_MINUTES_MAX,
      SESSION_MINUTES_MIN
    );
    this.store.updateSession(
      d.id,
      {
        lessonId: d.lessonId,
        minutes: safeMinutes,
        sessionDate: d.sessionDate,
        notes: d.notes.trim() ? d.notes.trim() : null,
      },
      () => {
        this.editingId.set(null);
        this.draft.set(null);
      }
    );
  }

  removeSession(id: number): void {
    this.store.deleteSession(id, () => {
      if (this.editingId() === id) this.cancelEdit();
    });
  }
}
