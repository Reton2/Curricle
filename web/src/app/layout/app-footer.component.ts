import { ChangeDetectionStrategy, Component, input } from '@angular/core';

@Component({
  selector: 'app-footer',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <footer class="border-t border-[var(--rule)] py-6 text-xs text-[var(--ink-muted)]">
      <div class="mx-auto flex max-w-6xl items-center justify-between px-4 sm:px-6">
        <span class="font-serif italic">Powered by Curricle</span>
        @if (updated(); as date) {
          <span class="font-mono text-[11px]">Updated {{ date }}</span>
        }
      </div>
    </footer>
  `,
})
export class AppFooterComponent {
  readonly updated = input<string | null>(null);
}
