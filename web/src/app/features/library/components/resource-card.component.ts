import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NgIcon } from '@ng-icons/core';
import { IndexedResource } from '../../../core/api/models/curriculum.model';
import { UiBadgeDirective, UiCardDirective, UiLinkDirective } from '../../../shared/ui';

@Component({
  selector: 'app-resource-card',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, NgIcon, UiBadgeDirective, UiCardDirective, UiLinkDirective],
  host: { class: 'block h-full' },
  template: `
    <article uiCard [strong]="true" class="flex h-full flex-col justify-between p-4">
      <div>
        <div class="flex items-center justify-between gap-2 text-xs text-[var(--ink-subtle)]">
          <span class="small-caps font-mono">{{ kindLabel() }}</span>
          @if (item().resource.edition) {
            <span>{{ item().resource.edition }}</span>
          }
        </div>
        <h2 class="mt-1 font-serif text-lg font-semibold text-[var(--ink)]">
          @if (item().resource.url; as url) {
            <a
              [href]="url"
              target="_blank"
              rel="noopener noreferrer"
              uiLink
              [inlineIcon]="true"
              [subtle]="true"
              class="text-[var(--ink)]"
            >
              <span>{{ item().resource.title }}</span>
              <ng-icon name="lucideArrowUpRight" class="text-sm" aria-hidden="true" />
            </a>
          } @else {
            {{ item().resource.title }}
          }
        </h2>
        <p class="mt-1 text-xs text-[var(--ink-muted)]">
          {{ item().resource.authors.join(', ') }}
          @if (item().resource.institution) {
            · {{ item().resource.institution }}
          }
        </p>
      </div>

      @if (item().used_by.length > 0) {
        <div class="mt-3 flex flex-wrap gap-1.5">
          @for (u of item().used_by; track u.course_id) {
            <a
              [routerLink]="['/courses', u.course_slug]"
              uiBadge
              tone="muted"
              class="px-2 transition hover:text-[var(--accent)]"
            >
              {{ u.course_title }}
            </a>
          }
        </div>
      }
    </article>
  `,
})
export class ResourceCardComponent {
  readonly item = input.required<IndexedResource>();
  readonly kindLabel = input.required<string>();
}
