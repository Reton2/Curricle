import { ChangeDetectionStrategy, Component, input } from '@angular/core';

@Component({
  selector: 'app-loading-state',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <p role="status" aria-live="polite" class="text-sm text-[var(--ink-muted)]">
      {{ label() }}
    </p>
  `,
})
export class LoadingStateComponent {
  readonly label = input<string>('Loading...');
}
