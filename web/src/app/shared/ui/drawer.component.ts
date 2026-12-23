import { ChangeDetectionStrategy, Component, HostListener, input, output } from '@angular/core';
import { NgIcon } from '@ng-icons/core';
import { UiButtonDirective } from './button.directive';

@Component({
  selector: 'app-drawer',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgIcon, UiButtonDirective],
  template: `
    <div class="fixed inset-0 z-50 flex justify-end">
      <button
        type="button"
        aria-label="Close panel"
        tabindex="-1"
        class="fixed inset-0 cursor-default border-0 bg-black/40 p-0 backdrop-blur-sm"
        (click)="closed.emit()"
      ></button>

      <aside
        role="dialog"
        aria-modal="true"
        [attr.aria-label]="ariaLabel()"
        class="relative z-10 flex h-full w-full max-w-md flex-col border-l border-[var(--rule-strong)] bg-[var(--surface)] p-6 shadow-xl"
      >
        <div class="flex items-start justify-between gap-4 border-b border-[var(--rule)] pb-4">
          <div class="min-w-0 flex-1">
            <ng-content select="[drawer-header]" />
          </div>
          <button
            type="button"
            uiButton
            variant="muted"
            size="icon-sm"
            aria-label="Close panel"
            (click)="closed.emit()"
          >
            <ng-icon name="lucideX" class="text-sm" aria-hidden="true" />
          </button>
        </div>

        <div class="flex min-h-0 flex-1 flex-col">
          <ng-content />
        </div>
      </aside>
    </div>
  `,
})
export class DrawerComponent {
  readonly ariaLabel = input<string>('Side panel');
  readonly closed = output<void>();

  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.closed.emit();
  }
}
