import { ChangeDetectionStrategy, Component, input } from '@angular/core';

export type StatusDotTone = 'neutral' | 'ok' | 'warn' | 'danger';

@Component({
  selector: 'app-status-dot',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'inline-flex items-center' },
  template: `
    <span
      class="ui-dot"
      [class.ui-dot-sm]="size() === 'sm'"
      [class.ui-dot-neutral]="tone() === 'neutral'"
      [class.ui-dot-ok]="tone() === 'ok'"
      [class.ui-dot-warn]="tone() === 'warn'"
      [class.ui-dot-danger]="tone() === 'danger'"
      aria-hidden="true"
    ></span>
  `,
})
export class StatusDotComponent {
  readonly tone = input<StatusDotTone>('neutral');
  readonly size = input<'sm' | 'md'>('md');
}
