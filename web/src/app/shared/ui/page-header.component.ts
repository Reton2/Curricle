import { ChangeDetectionStrategy, Component, input } from '@angular/core';

@Component({
  selector: 'app-page-header',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <div class="editorial-rule flex flex-wrap items-end justify-between gap-4 pb-5">
      <div>
        <h1
          class="heading-double font-serif text-3xl font-bold tracking-tight text-[var(--ink)] sm:text-4xl"
        >
          {{ title() }}
        </h1>
        @if (subtitle()) {
          <p
            class="mt-2 text-sm text-[var(--ink-muted)]"
            [class.font-serif]="italic()"
            [class.italic]="italic()"
          >
            {{ subtitle() }}
          </p>
        }
      </div>
      <ng-content />
    </div>
  `,
})
export class PageHeaderComponent {
  readonly title = input.required<string>();
  readonly subtitle = input<string>('');
  readonly italic = input<boolean>(false);
}
