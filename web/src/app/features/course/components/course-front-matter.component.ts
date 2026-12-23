import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NgIcon } from '@ng-icons/core';
import { Course, IndexedResource, Program } from '../../../core/api/models/curriculum.model';
import { taxonomyLabel } from '../../../core/utils/taxonomy';
import { KatexPipe } from '../../../shared/pipes/katex.pipe';
import { ProgressBarComponent, UiCardDirective } from '../../../shared/ui';
import { ResourceLinkComponent } from '../../../shared/ui/resource-link.component';
import { CourseExtraInfoComponent } from './course-extra-info.component';

@Component({
  selector: 'app-course-front-matter',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterLink,
    NgIcon,
    KatexPipe,
    ProgressBarComponent,
    UiCardDirective,
    ResourceLinkComponent,
    CourseExtraInfoComponent,
  ],
  host: { class: 'block' },
  template: `
    <header uiCard class="space-y-6 p-6">
      <div class="ui-meta-bar gap-3">
        <div class="flex flex-wrap items-center gap-2">
          <a
            routerLink="/"
            class="no-print inline-flex items-center gap-1 font-semibold text-[var(--accent)] hover:underline"
          >
            <ng-icon name="lucideArrowLeft" class="text-xs" aria-hidden="true" />
            <span>Dashboard</span>
          </a>
          <span class="no-print text-[var(--rule-strong)]">/</span>
          <span class="font-bold text-[var(--ink)]">{{ course().id }}</span>
          <span class="text-[var(--rule-strong)]">·</span>
          <span>{{ trackLabel() }}</span>
          <span class="text-[var(--rule-strong)]">·</span>
          <span>
            {{ levelLabel() }} · {{ course().duration_weeks }}w · {{ course().total_hours }}h
          </span>
        </div>

        <div class="flex items-center gap-2.5 tabular-nums">
          <span class="font-semibold text-[var(--ink)]">
            {{ doneLessons() }}/{{ totalLessons() }} done ({{ completionPct() }}%)
          </span>
          <app-progress-bar
            class="w-20"
            [value]="completionPct()"
            [ariaLabel]="course().title + ' completion'"
          />
        </div>
      </div>

      <div class="editorial-rule pb-5">
        <h1
          class="heading-double font-serif text-3xl font-bold tracking-tight text-[var(--ink)] sm:text-4xl"
        >
          {{ course().title }}
        </h1>
        <blockquote
          class="mt-4 max-w-3xl border-l-2 border-[var(--rule-strong)] pl-4 font-serif text-base leading-relaxed text-[var(--ink-muted)] italic"
          [innerHTML]="course().motivation | katex"
        ></blockquote>
      </div>

      <div class="grid gap-8 md:grid-cols-2">
        <div>
          <h2 class="ui-section-heading">Learning Outcomes</h2>
          <ul class="mt-3 list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-[var(--ink)]">
            @for (lo of course().learning_outcomes; track lo) {
              <li [innerHTML]="lo | katex"></li>
            }
          </ul>
        </div>

        <div>
          <h2 class="ui-section-heading">Primary Resources</h2>
          <ul class="mt-3 space-y-2 text-sm leading-relaxed text-[var(--ink)]">
            @for (ref of course().primary_resources; track ref.resource_id) {
              <li>
                <app-resource-link
                  [resourceId]="ref.resource_id"
                  [resourcesById]="resourcesById()"
                  [note]="ref.focus"
                />
              </li>
            }
          </ul>
        </div>
      </div>

      @if (hasExtraHeaderInfo()) {
        <app-course-extra-info [course]="course()" [resourcesById]="resourcesById()" />
      }
    </header>
  `,
})
export class CourseFrontMatterComponent {
  readonly course = input.required<Course>();
  readonly program = input<Program | null>(null);
  readonly resourcesById = input.required<Record<string, IndexedResource | undefined>>();
  readonly doneLessons = input.required<number>();
  readonly totalLessons = input.required<number>();
  readonly completionPct = input.required<number>();

  readonly trackLabel = computed(() =>
    taxonomyLabel(this.program()?.taxonomies.tracks, this.course().track)
  );
  readonly levelLabel = computed(() =>
    taxonomyLabel(this.program()?.taxonomies.levels, this.course().level)
  );

  readonly hasExtraHeaderInfo = computed(() => {
    const c = this.course();
    return (
      c.aims.length > 0 ||
      c.prerequisite_skills.length > 0 ||
      c.supplementary_resources.length > 0 ||
      c.optional_open_courses.length > 0
    );
  });
}
