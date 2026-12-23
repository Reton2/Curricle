import { Directive, input } from '@angular/core';

@Directive({
  selector: 'a[uiLink]',
  standalone: true,
  host: {
    class: 'ui-link',
    '[class.ui-link-inline]': 'inlineIcon()',
    '[class.ui-link-subtle]': 'subtle()',
  },
})
export class UiLinkDirective {
  readonly inlineIcon = input<boolean>(false);
  readonly subtle = input<boolean>(false);
}
