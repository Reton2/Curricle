import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IndexedResource } from '../../../core/api/models/curriculum.model';

@Component({
  selector: 'app-resource-card',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink],
  template: `
    <article
      class="flex h-full flex-col justify-between rounded-lg border border-[var(--rule-strong)] bg-[var(--surface)] p-4"
    >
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
              class="hover:text-[var(--accent)] hover:underline"
            >
              {{ item().resource.title }} ↗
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
              class="rounded bg-[var(--surface-muted)] px-2 py-0.5 text-[11px] text-[var(--ink-muted)] hover:text-[var(--accent)]"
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
