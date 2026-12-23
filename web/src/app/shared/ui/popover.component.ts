import {
  ChangeDetectionStrategy,
  Component,
  effect,
  ElementRef,
  HostListener,
  inject,
  input,
  model,
  viewChild,
} from '@angular/core';
import { NgIcon } from '@ng-icons/core';
import { UiButtonDirective } from './button.directive';
import { focusFirstIn, trapFocusOnTab } from './focus-trap';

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
          #panel
          role="dialog"
          tabindex="-1"
          [attr.aria-label]="ariaLabel()"
          class="absolute top-full right-0 z-50 mt-2 w-[calc(100vw-2rem)] max-w-sm rounded-md border border-[var(--rule-strong)] bg-[var(--surface)] p-4 shadow-xl focus:outline-none sm:w-96"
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
  private readonly panelRef = viewChild<ElementRef<HTMLElement>>('panel');

  readonly open = model<boolean>(false);
  readonly title = input<string>('');
  readonly ariaLabel = input<string>('Dialog');

  private previouslyFocused: HTMLElement | null = null;
  private wasOpen = false;

  constructor() {
    effect(() => {
      const isOpen = this.open();
      if (isOpen && !this.wasOpen) {
        this.previouslyFocused = document.activeElement as HTMLElement | null;
        this.wasOpen = true;
        requestAnimationFrame(() => {
          const panel = this.panelRef()?.nativeElement;
          if (panel && this.open()) focusFirstIn(panel);
        });
      } else if (!isOpen && this.wasOpen) {
        this.wasOpen = false;
        const toRestore = this.previouslyFocused;
        this.previouslyFocused = null;
        toRestore?.focus?.();
      }
    });
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.open()) this.open.set(false);
  }

  @HostListener('document:keydown.tab', ['$event'])
  onTab(event: Event): void {
    if (!this.open()) return;
    const panel = this.panelRef()?.nativeElement;
    if (panel) trapFocusOnTab(panel, event);
  }

  @HostListener('document:mousedown', ['$event'])
  onClickOutside(event: MouseEvent): void {
    if (!this.open()) return;
    if (!this.hostRef.nativeElement.contains(event.target as Node)) {
      this.open.set(false);
    }
  }
}
