import { Directive, input } from '@angular/core';

export type CardSurface = 'surface' | 'paper';

@Directive({
  selector: '[uiCard]',
  standalone: true,
  host: {
    class: 'ui-card',
    '[class.ui-card-strong]': 'strong()',
    '[class.ui-card-paper]': "surface() === 'paper'",
    '[class.ui-card-accent-l]': 'accentEdge()',
    '[class.ui-card-interactive]': 'interactive()',
  },
})
export class UiCardDirective {
  readonly surface = input<CardSurface>('surface');
  readonly strong = input<boolean>(false);
  readonly accentEdge = input<boolean>(false);
  readonly interactive = input<boolean>(false);
}
