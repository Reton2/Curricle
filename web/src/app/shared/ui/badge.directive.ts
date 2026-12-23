import { Directive, input } from '@angular/core';

export type BadgeTone = 'neutral' | 'muted' | 'surface' | 'accent' | 'ok' | 'warn' | 'danger';
export type BadgeSize = 'sm' | 'md';

@Directive({
  selector: '[uiBadge]',
  standalone: true,
  host: {
    class: 'ui-badge',
    '[class.ui-badge-md]': "size() === 'md'",
    '[class.ui-badge-muted]': "tone() === 'muted'",
    '[class.ui-badge-surface]': "tone() === 'surface'",
    '[class.ui-badge-accent]': "tone() === 'accent'",
    '[class.ui-badge-ok]': "tone() === 'ok'",
    '[class.ui-badge-warn]': "tone() === 'warn'",
    '[class.ui-badge-danger]': "tone() === 'danger'",
  },
})
export class UiBadgeDirective {
  readonly tone = input<BadgeTone>('neutral');
  readonly size = input<BadgeSize>('sm');
}
