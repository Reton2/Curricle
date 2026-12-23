import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { NgIcon } from '@ng-icons/core';
import { PopoverComponent, UiButtonDirective } from '../ui';
import { SessionLoggerFormComponent } from './session-logger-form.component';

@Component({
  selector: 'app-session-logger-popover',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgIcon, PopoverComponent, UiButtonDirective, SessionLoggerFormComponent],
  template: `
    <app-popover [(open)]="open" title="Log Study Session" ariaLabel="Log Study Session">
      <button
        popover-trigger
        type="button"
        uiButton
        variant="primary"
        size="icon"
        aria-label="Log study session"
        title="Log study session"
        [attr.aria-expanded]="open()"
        aria-haspopup="dialog"
        (click)="open.set(!open())"
      >
        <ng-icon name="lucidePlus" class="text-base" aria-hidden="true" />
      </button>

      <app-session-logger-form
        [active]="open()"
        (saved)="open.set(false)"
        (manageClicked)="open.set(false)"
      />
    </app-popover>
  `,
})
export class SessionLoggerPopoverComponent {
  readonly open = signal(false);
}
