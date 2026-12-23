import { ChangeDetectionStrategy, Component, inject, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  AlertBannerComponent,
  EmptyStateComponent,
  LoadingStateComponent,
  PageHeaderComponent,
  UiInputDirective,
} from '../../shared/ui';
import { ResourceCardComponent } from './components/resource-card.component';
import { LibraryStore } from './library.store';

@Component({
  selector: 'app-library-page',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    FormsModule,
    AlertBannerComponent,
    EmptyStateComponent,
    LoadingStateComponent,
    PageHeaderComponent,
    UiInputDirective,
    ResourceCardComponent,
  ],
  providers: [LibraryStore],
  template: `
    <div class="space-y-6">
      <app-page-header
        title="Resource Library"
        subtitle="All books, open courses, papers, and video series referenced across the curriculum."
      />

      <div class="flex flex-wrap items-center gap-3">
        <input
          type="search"
          uiInput
          inputSize="lg"
          class="sm:w-72"
          aria-label="Search resources"
          [ngModel]="store.query()"
          (ngModelChange)="store.query.set($event)"
          placeholder="Search title, author, institution..."
        />

        <select
          uiInput
          inputSize="lg"
          class="w-auto"
          aria-label="Filter by resource type"
          [ngModel]="store.selectedKind()"
          (ngModelChange)="store.selectedKind.set($event)"
        >
          <option value="">All types</option>
          @for (k of store.kinds(); track k.id) {
            <option [value]="k.id">{{ k.label }}</option>
          }
        </select>

        <select
          uiInput
          inputSize="lg"
          class="w-auto"
          aria-label="Filter by course"
          [ngModel]="store.selectedCourse()"
          (ngModelChange)="store.selectedCourse.set($event)"
        >
          <option value="">All courses</option>
          @for (c of store.courses(); track c.courseId) {
            <option [value]="c.courseId">{{ c.title }}</option>
          }
        </select>
      </div>

      @if (store.loading()) {
        <app-loading-state label="Loading library..." />
      } @else if (store.error(); as err) {
        <app-alert-banner kind="error">{{ err }}</app-alert-banner>
      } @else {
        @if (store.filtered().length === 0) {
          <app-empty-state message="No matching resources found." />
        } @else {
          <div class="grid gap-4 sm:grid-cols-2">
            @for (item of store.filtered(); track item.id) {
              <app-resource-card [item]="item" [kindLabel]="store.kindLabel(item.resource.kind)" />
            }
          </div>
        }
      }
    </div>
  `,
})
export class LibraryPage implements OnInit {
  readonly store = inject(LibraryStore);

  ngOnInit(): void {
    this.store.load();
  }
}
