import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

export type ProgressTone = 'accent' | 'stamp';

@Component({
  selector: 'app-progress-bar',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <div
      role="progressbar"
      aria-valuemin="0"
      aria-valuemax="100"
      [attr.aria-valuenow]="clampedValue()"
      [attr.aria-label]="ariaLabel()"
      class="overflow-hidden rounded-full bg-[var(--rule)]"
      [class]="trackClass()"
    >
      <div
        class="h-full transition-all duration-300"
        [class]="tone() === 'stamp' ? 'bg-[var(--stamp-blue)]' : 'bg-[var(--accent)]'"
        [style.width.%]="clampedValue()"
      ></div>
    </div>
  `,
})
export class ProgressBarComponent {
  readonly value = input.required<number>();
  readonly tone = input<ProgressTone>('accent');
  readonly size = input<'xs' | 'sm'>('sm');
  readonly ariaLabel = input<string>('Progress');

  readonly clampedValue = computed(() => Math.min(100, Math.max(0, Math.round(this.value()))));
  readonly trackClass = computed(() =>
    this.size() === 'xs' ? 'h-[2px] w-full rounded-none' : 'h-1.5 w-full'
  );
}
