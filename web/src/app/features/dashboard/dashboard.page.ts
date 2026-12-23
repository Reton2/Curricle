import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  OnInit,
  signal,
} from '@angular/core';
import { createPagination } from '../../core/utils/pagination';
import { PaginationComponent } from '../../shared/components/pagination.component';
import {
  AlertBannerComponent,
  EmptyStateComponent,
  LoadingStateComponent,
  PageHeaderComponent,
  StatusDotComponent,
  UiBadgeDirective,
} from '../../shared/ui';
import { CourseFolioCardComponent } from './components/course-folio-card.component';
import { DashboardFilterBarComponent } from './components/dashboard-filter-bar.component';
import { NextUpBannerComponent } from './components/next-up-banner.component';
import { DashboardFilter, DashboardStore } from './dashboard.store';

const PAGE_SIZE = 12;

@Component({
  selector: 'app-dashboard-page',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    AlertBannerComponent,
    EmptyStateComponent,
    LoadingStateComponent,
    PageHeaderComponent,
    StatusDotComponent,
    UiBadgeDirective,
    NextUpBannerComponent,
    DashboardFilterBarComponent,
    CourseFolioCardComponent,
    PaginationComponent,
  ],
  providers: [DashboardStore],
  template: `
    @if (store.loading()) {
      <app-loading-state label="Loading curriculum..." />
    } @else if (store.error(); as err) {
      <app-alert-banner kind="error">{{ err }}</app-alert-banner>
    } @else {
      @if (store.program(); as prog) {
        @if (store.stats(); as st) {
          <div class="space-y-8">
            <section class="space-y-4">
              <div class="ui-meta-bar">
                <span>Curricle · Study Catalog · Rev. {{ prog.version }}</span>
                <span>
                  {{ st.totalCourses }} Volumes · {{ st.totalHours }} Hrs ·
                  {{ prog.weekly_hour_target }}h/Wk
                </span>
              </div>

              <app-page-header [title]="prog.title" [subtitle]="prog.description" [italic]="true">
                @if (st.reviewCount > 0) {
                  <div uiBadge tone="danger" size="md" class="font-sans">
                    <app-status-dot tone="danger" size="sm" />
                    <span class="pencil-mark">
                      {{ st.reviewCount }}
                      {{ st.reviewCount === 1 ? 'lesson' : 'lessons' }} marked for review
                    </span>
                  </div>
                }
              </app-page-header>
            </section>

            @if (st.nextUp; as next) {
              <app-next-up-banner [next]="next" />
            }

            <section class="space-y-5">
              <app-dashboard-filter-bar
                [taxonomies]="prog.taxonomies"
                [planKeys]="store.planKeys()"
                [activeFilter]="store.filter()"
                [selectedTrack]="selectedTrack()"
                [ongoingCount]="store.ongoingCount()"
                [completedCount]="store.completedCount()"
                [reviewCourseCount]="store.reviewCourseCount()"
                [visibleCount]="visibleCourses().length"
                [visibleHours]="visibleHours()"
                (filterChanged)="selectFilter($event)"
                (trackChanged)="selectTrack($event)"
              />

              @if (visibleCourses().length === 0) {
                <app-empty-state [message]="emptyMessage()" />
              } @else {
                <div class="grid gap-6 md:grid-cols-2">
                  @for (
                    course of pagination.pagedItems();
                    track course.courseId;
                    let idx = $index
                  ) {
                    <app-course-folio-card
                      [course]="course"
                      [orderNumber]="orderByCourseId()[course.courseId] ?? idx + 1"
                      [taxonomies]="prog.taxonomies"
                    />
                  }
                </div>
              }

              <app-pagination
                [currentPage]="pagination.currentPage()"
                [totalItems]="visibleCourses().length"
                [pageSize]="pagination.pageSize"
                (pageChange)="pagination.setPage($event)"
              />
            </section>
          </div>
        }
      }
    }
  `,
})
export class DashboardPage implements OnInit {
  readonly store = inject(DashboardStore);
  readonly selectedTrack = signal('all');

  readonly orderByCourseId = computed(() => {
    const map: Record<string, number | undefined> = {};
    (this.store.stats()?.courses ?? []).forEach((c, i) => {
      map[c.courseId] = i + 1;
    });
    return map;
  });

  readonly visibleCourses = computed(() => {
    const track = this.selectedTrack();
    const list = this.store.filteredCourses();
    return track === 'all' ? list : list.filter((c) => c.track === track);
  });

  readonly pagination = createPagination(this.visibleCourses, PAGE_SIZE);

  readonly visibleHours = computed(() =>
    this.visibleCourses().reduce((sum, c) => sum + c.estimatedHours, 0)
  );

  readonly emptyMessage = computed(() => {
    switch (this.store.filter()) {
      case 'completed':
        return 'No completed courses yet.';
      case 'ongoing':
        return 'No ongoing courses yet.';
      case 'review':
        return 'No courses have lessons marked for review.';
      default:
        return 'No active courses match the selected filters.';
    }
  });

  ngOnInit(): void {
    this.store.load();
  }

  selectFilter(next: DashboardFilter): void {
    this.store.filter.set(next);
    this.pagination.reset();
  }

  selectTrack(next: string): void {
    this.selectedTrack.set(next);
    this.pagination.reset();
  }
}
