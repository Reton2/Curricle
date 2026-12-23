import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { FormFieldComponent, UiButtonDirective, UiInputDirective } from '../../../shared/ui';

@Component({
  selector: 'app-session-date-filter',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, FormFieldComponent, UiButtonDirective, UiInputDirective],
  host: { class: 'block' },
  template: `
    <div class="flex flex-wrap items-end gap-3">
      <app-form-field label="From" forId="sessions-date-from">
        <input
          id="sessions-date-from"
          type="date"
          uiInput
          inputSize="lg"
          class="tabular-nums"
          [ngModel]="dateFrom()"
          (ngModelChange)="dateFromChange.emit($event)"
        />
      </app-form-field>
      <app-form-field label="To" forId="sessions-date-to">
        <input
          id="sessions-date-to"
          type="date"
          uiInput
          inputSize="lg"
          class="tabular-nums"
          [ngModel]="dateTo()"
          (ngModelChange)="dateToChange.emit($event)"
        />
      </app-form-field>
      @if (hasDateFilter()) {
        <button type="button" uiButton variant="secondary" size="lg" (click)="cleared.emit()">
          Clear dates
        </button>
      }
    </div>
  `,
})
export class SessionDateFilterComponent {
  readonly dateFrom = input.required<string>();
  readonly dateTo = input.required<string>();
  readonly hasDateFilter = input<boolean>(false);

  readonly dateFromChange = output<string>();
  readonly dateToChange = output<string>();
  readonly cleared = output<void>();
}
