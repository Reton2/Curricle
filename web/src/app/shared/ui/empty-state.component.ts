import { ChangeDetectionStrategy, Component, input } from '@angular/core';

@Component({
  selector: 'app-empty-state',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <div class="ui-empty-state">
      @if (message()) {
        {{ message() }}
      } @else {
        <ng-content />
      }
    </div>
  `,
})
export class EmptyStateComponent {
  readonly message = input<string>('');
}
