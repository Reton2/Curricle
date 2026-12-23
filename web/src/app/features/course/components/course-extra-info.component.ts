import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { Course, IndexedResource } from '../../../core/api/models/curriculum.model';
import { KatexPipe } from '../../../shared/pipes/katex.pipe';
import { ResourceLinkComponent } from '../../../shared/ui/resource-link.component';

@Component({
  selector: 'app-course-extra-info',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [KatexPipe, ResourceLinkComponent],
  host: { class: 'block' },
  template: `
    <details class="ui-disclosure-plain">
      <summary
        class="cursor-pointer font-mono text-xs font-semibold tracking-wide text-[var(--ink-muted)] hover:text-[var(--ink)]"
      >
        Course Aims, Prerequisites &amp; Extra References
      </summary>
      <div class="mt-4 grid gap-6 text-sm md:grid-cols-2">
        @if (course().aims.length > 0) {
          <div>
            <h3 class="ui-section-heading">Aims</h3>
            <ul class="mt-2 list-disc space-y-1 pl-5 text-[var(--ink)]">
              @for (aim of course().aims; track aim) {
                <li [innerHTML]="aim | katex"></li>
              }
            </ul>
          </div>
        }

        @if (course().prerequisiteSkills.length > 0) {
          <div>
            <h3 class="ui-section-heading">Prerequisite Skills</h3>
            <ul class="mt-2 list-disc space-y-1 pl-5 text-[var(--ink)]">
              @for (skill of course().prerequisiteSkills; track skill) {
                <li [innerHTML]="skill | katex"></li>
              }
            </ul>
          </div>
        }

        @if (course().supplementaryResources.length > 0) {
          <div>
            <h3 class="ui-section-heading">Supplementary Resources</h3>
            <ul class="mt-2 space-y-1.5 text-[var(--ink)]">
              @for (ref of course().supplementaryResources; track ref.resourceId) {
                <li>
                  <app-resource-link
                    [resourceId]="ref.resourceId"
                    [resourcesById]="resourcesById()"
                    [note]="ref.focus"
                  />
                </li>
              }
            </ul>
          </div>
        }

        @if (course().optionalOpenCourses.length > 0) {
          <div>
            <h3 class="ui-section-heading">Optional Open Courses</h3>
            <ul class="mt-2 space-y-1.5 text-[var(--ink)]">
              @for (ref of course().optionalOpenCourses; track ref.resourceId) {
                <li>
                  <app-resource-link
                    [resourceId]="ref.resourceId"
                    [resourcesById]="resourcesById()"
                    [showInstitution]="true"
                  />
                </li>
              }
            </ul>
          </div>
        }
      </div>
    </details>
  `,
})
export class CourseExtraInfoComponent {
  readonly course = input.required<Course>();
  readonly resourcesById = input.required<Record<string, IndexedResource | undefined>>();
}
