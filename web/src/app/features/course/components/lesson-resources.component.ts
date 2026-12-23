import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { IndexedResource, Lesson } from '../../../core/api/models/curriculum.model';
import { UiBadgeDirective } from '../../../shared/ui';
import { ResourceLinkComponent } from '../../../shared/ui/resource-link.component';

@Component({
  selector: 'app-lesson-resources',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [UiBadgeDirective, ResourceLinkComponent],
  host: { class: 'block space-y-4' },
  template: `
    @if (lesson().readings.length > 0) {
      <div>
        <h4 class="small-caps font-serif text-sm font-semibold text-[var(--ink-muted)]">
          Readings
        </h4>
        <ul class="mt-1.5 space-y-1.5 text-sm leading-relaxed text-[var(--ink)]">
          @for (r of lesson().readings; track r.resource_id + '-' + $index) {
            <li>
              <app-resource-link
                [resourceId]="r.resource_id"
                [resourcesById]="resourcesById()"
                [note]="r.sections"
              />
            </li>
          }
        </ul>
      </div>
    }

    @if (lesson().optional_open_courses.length > 0 || lesson().videos.length > 0) {
      <details class="ui-disclosure">
        <summary
          class="cursor-pointer font-mono text-xs font-semibold text-[var(--ink-muted)] hover:text-[var(--ink)]"
        >
          Optional Open Courses &amp; Videos ({{
            lesson().optional_open_courses.length + lesson().videos.length
          }})
        </summary>
        <ul class="mt-2.5 space-y-1.5 text-[var(--ink)]">
          @for (ref of lesson().optional_open_courses; track ref.resource_id + '-' + $index) {
            <li>
              <span uiBadge tone="surface" class="mr-1.5 text-[var(--accent)]">
                {{ resourceInstitution(ref.resource_id) }}
              </span>
              <app-resource-link
                [resourceId]="ref.resource_id"
                [resourcesById]="resourcesById()"
                [note]="ref.sections"
              />
            </li>
          }
          @for (v of lesson().videos; track v.title) {
            <li>
              <span uiBadge tone="surface" class="mr-1.5">Video</span>
              <span class="font-medium text-[var(--ink)]">{{ v.title }}</span>
              <span class="text-[var(--ink-muted)]"> ({{ v.source }})</span>
            </li>
          }
        </ul>
      </details>
    }
  `,
})
export class LessonResourcesComponent {
  readonly lesson = input.required<Lesson>();
  readonly resourcesById = input.required<Record<string, IndexedResource | undefined>>();

  resourceInstitution(id: string): string {
    return this.resourcesById()[id]?.resource.institution ?? 'Open Course';
  }
}
