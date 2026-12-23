import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { IndexedResource } from '../../core/api/models/curriculum.model';
import { KatexPipe } from '../pipes/katex.pipe';
import { UiLinkDirective } from './link.directive';

@Component({
  selector: 'app-resource-link',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [KatexPipe, UiLinkDirective],
  template: `
    @if (url(); as href) {
      <a [href]="href" target="_blank" rel="noopener noreferrer" uiLink>
        {{ title() }}
      </a>
    } @else {
      <span class="font-medium text-[var(--ink)]">{{ title() }}</span>
    }
    @if (showInstitution() && institution(); as inst) {
      <span class="text-[var(--ink-muted)]"> ({{ inst }})</span>
    }
    @if (note()) {
      <span class="text-[var(--ink-muted)]"> — <span [innerHTML]="note() | katex"></span> </span>
    }
  `,
})
export class ResourceLinkComponent {
  readonly resourceId = input.required<string>();
  readonly resourcesById = input.required<Record<string, IndexedResource | undefined>>();
  readonly note = input<string | undefined>(undefined);
  readonly showInstitution = input<boolean>(false);

  private readonly resource = computed(() => this.resourcesById()[this.resourceId()]?.resource);
  readonly title = computed(() => this.resource()?.title ?? this.resourceId());
  readonly url = computed(() => this.resource()?.url ?? null);
  readonly institution = computed(() => this.resource()?.institution ?? null);
}
