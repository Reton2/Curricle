import { Directive, input } from '@angular/core';

export type InputSize = 'sm' | 'md' | 'lg';
export type InputSurface = 'surface' | 'paper';

@Directive({
  selector: 'input[uiInput], select[uiInput], textarea[uiInput]',
  standalone: true,
  host: {
    class: 'ui-input',
    '[class.ui-input-sm]': "inputSize() === 'sm'",
    '[class.ui-input-lg]': "inputSize() === 'lg'",
    '[class.ui-input-paper]': "surface() === 'paper'",
  },
})
export class UiInputDirective {
  readonly inputSize = input<InputSize>('md');
  readonly surface = input<InputSurface>('surface');
}
