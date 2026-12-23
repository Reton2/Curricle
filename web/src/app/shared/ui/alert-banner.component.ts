import { ChangeDetectionStrategy, Component, input } from '@angular/core';

@Component({
  selector: 'app-alert-banner',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <div
      [attr.role]="kind() === 'error' ? 'alert' : 'status'"
      [class]="kind() === 'error' ? 'ui-alert-error' : 'ui-alert-ok'"
    >
      <ng-content />
    </div>
  `,
})
export class AlertBannerComponent {
  readonly kind = input<'error' | 'ok'>('error');
}
