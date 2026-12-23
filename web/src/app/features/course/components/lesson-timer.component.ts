import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  effect,
  inject,
  input,
  NgZone,
  output,
  signal,
} from '@angular/core';
import { NgIcon } from '@ng-icons/core';
import { ActiveTimer } from '../../../core/api/models/tracking.model';
import { UiButtonDirective } from '../../../shared/ui';

@Component({
  selector: 'app-lesson-timer',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgIcon, UiButtonDirective],
  template: `
    <div class="inline-flex items-center gap-2 text-xs">
      @if (loggedMinutes() > 0) {
        <span class="font-mono text-[var(--ink-subtle)]">{{ loggedMinutes() }}m logged</span>
      }
      @if (activeTimer()) {
        <button
          type="button"
          uiButton
          variant="danger-outline"
          size="sm"
          class="font-mono"
          (click)="stopped.emit()"
        >
          <ng-icon name="lucideSquare" class="text-[11px]" aria-hidden="true" />
          <span>{{ elapsedLabel() }}</span>
        </button>
      } @else {
        <button type="button" uiButton variant="secondary" size="sm" (click)="started.emit()">
          <ng-icon name="lucidePlay" class="text-[11px]" aria-hidden="true" />
          <span>Timer</span>
        </button>
      }
    </div>
  `,
})
export class LessonTimerComponent {
  private readonly ngZone = inject(NgZone);
  private readonly cdr = inject(ChangeDetectorRef);

  readonly activeTimer = input<ActiveTimer | undefined>(undefined);
  readonly loggedMinutes = input<number>(0);
  readonly started = output<void>();
  readonly stopped = output<void>();

  readonly elapsedLabel = signal('00:00');

  constructor() {
    effect((onCleanup) => {
      const timer = this.activeTimer();
      if (!timer) {
        this.elapsedLabel.set('00:00');
        return;
      }

      const startedMs = Date.parse(timer.startedAt);
      const update = () => {
        const secs = Math.max(0, Math.floor((Date.now() - startedMs) / 1000));
        const mins = Math.floor(secs / 60);
        const rem = secs % 60;
        this.elapsedLabel.set(`${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`);
      };

      update();
      // Tick outside Angular so the stopwatch does not trigger app-wide CD every second
      const intervalId = this.ngZone.runOutsideAngular(() =>
        setInterval(() => {
          update();
          this.cdr.detectChanges();
        }, 1000)
      );

      onCleanup(() => clearInterval(intervalId));
    });
  }
}
