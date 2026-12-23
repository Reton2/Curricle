import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  HostListener,
  inject,
  input,
  model,
} from '@angular/core';
import { NgIcon } from '@ng-icons/core';
import { UiButtonDirective } from './button.directive';

@Component({
  selector: 'app-popover',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgIcon, UiButtonDirective],
  template: `
    <div class="relative">
      <ng-content select="[popover-trigger]" />

      @if (open()) {
        <div
          role="dialog"
          [attr.aria-label]="ariaLabel()"
          class="absolute top-full right-0 z-50 mt-2 w-[calc(100vw-2rem)] max-w-sm rounded-md border border-[var(--rule-strong)] bg-[var(--surface)] p-4 shadow-xl sm:w-96"
        >
          <div
            class="mb-3.5 flex items-center justify-between gap-2 border-b border-[var(--rule)] pb-2.5"
          >
            <h2 class="font-serif text-base font-semibold text-[var(--ink)]">{{ title() }}</h2>
            <button
              type="button"
              uiButton
              variant="ghost"
              size="icon-sm"
              aria-label="Close popover"
              (click)="open.set(false)"
            >
              <ng-icon name="lucideX" class="text-sm" aria-hidden="true" />
            </button>
          </div>

          <ng-content />
        </div>
      }
    </div>
  `,
})
export class PopoverComponent {
  private readonly hostRef = inject(ElementRef<HTMLElement>);

  readonly open = model<boolean>(false);
  readonly title = input<string>('');
  readonly ariaLabel = input<string>('Dialog');

  toggle(): void {
    this.open.update((v) => !v);
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.open()) this.open.set(false);
  }

  @HostListener('document:mousedown', ['$event'])
  onClickOutside(event: MouseEvent): void {
    if (!this.open()) return;
    if (!this.hostRef.nativeElement.contains(event.target as Node)) {
      this.open.set(false);
    }
  }
}
