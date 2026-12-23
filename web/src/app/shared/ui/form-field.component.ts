import { ChangeDetectionStrategy, Component, input } from '@angular/core';

@Component({
  selector: 'app-form-field',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <div>
      <label [attr.for]="forId()" class="ui-label">
        {{ label() }}
        @if (optional()) {
          <span class="font-normal text-[var(--ink-subtle)] lowercase">(optional)</span>
        }
      </label>
      <ng-content />
      @if (error(); as err) {
        <p class="mt-1 text-[11px] text-[var(--danger)]">{{ err }}</p>
      }
    </div>
  `,
})
export class FormFieldComponent {
  readonly label = input.required<string>();
  readonly forId = input.required<string>();
  readonly optional = input<boolean>(false);
  readonly error = input<string | null>(null);
}
