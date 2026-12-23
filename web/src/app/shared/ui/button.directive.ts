import { Directive, input } from '@angular/core';

export type ButtonVariant =
  'primary' | 'secondary' | 'muted' | 'ghost' | 'danger' | 'danger-outline' | 'pill';
export type ButtonSize = 'sm' | 'md' | 'lg' | 'icon' | 'icon-sm';
export type PillTone = 'accent' | 'warn' | 'stamp' | 'danger';

@Directive({
  selector: 'button[uiButton], a[uiButton]',
  standalone: true,
  host: {
    class: 'ui-btn',
    '[class.ui-btn-sm]': "size() === 'sm'",
    '[class.ui-btn-lg]': "size() === 'lg'",
    '[class.ui-btn-icon]': "size() === 'icon'",
    '[class.ui-btn-icon-sm]': "size() === 'icon-sm'",
    '[class.ui-btn-primary]': "variant() === 'primary'",
    '[class.ui-btn-secondary]': "variant() === 'secondary'",
    '[class.ui-btn-muted]': "variant() === 'muted'",
    '[class.ui-btn-ghost]': "variant() === 'ghost'",
    '[class.ui-btn-danger]': "variant() === 'danger'",
    '[class.ui-btn-danger-outline]': "variant() === 'danger-outline'",
    '[class.ui-btn-pill]': "variant() === 'pill'",
    '[class.ui-btn-pill-active]': "variant() === 'pill' && active() && tone() === 'accent'",
    '[class.ui-btn-pill-warn]': "variant() === 'pill' && active() && tone() === 'warn'",
    '[class.ui-btn-pill-stamp]': "variant() === 'pill' && active() && tone() === 'stamp'",
    '[class.ui-btn-pill-danger]': "variant() === 'pill' && active() && tone() === 'danger'",
  },
})
export class UiButtonDirective {
  readonly variant = input<ButtonVariant>('secondary');
  readonly size = input<ButtonSize>('md');
  readonly active = input<boolean>(false);
  readonly tone = input<PillTone>('accent');
}
