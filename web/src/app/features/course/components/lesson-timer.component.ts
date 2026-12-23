import { ChangeDetectionStrategy, Component, effect, input, OnDestroy, output, signal } from '@angular/core';
import { ActiveTimer } from '../../../core/api/models/tracking.model';

@Component({
  selector: 'app-lesson-timer',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="inline-flex items-center gap-2 text-xs">
      @if (loggedMinutes() > 0) {
        <span class="font-mono text-[var(--ink-subtle)]">{{ loggedMinutes() }}m logged</span>
      }
      @if (activeTimer()) {
        <button
          type="button"
          (click)="stopped.emit()"
          class="inline-flex items-center gap-1.5 rounded-md border border-red-400 bg-red-50 px-2.5 py-1 font-mono text-xs font-medium text-red-700 transition hover:bg-red-100 dark:bg-red-950/50 dark:text-red-300"
        >
          ■ {{ elapsedLabel() }}
        </button>
      } @else {
        <button
          type="button"
          (click)="started.emit()"
          class="inline-flex items-center gap-1 rounded-md border border-[var(--rule-strong)] bg-[var(--surface)] px-2.5 py-1 text-xs font-medium text-[var(--ink-muted)] transition hover:border-[var(--accent)] hover:text-[var(--accent)]"
        >
          ▶ Timer
        </button>
      }
    </div>
  `,
})
export class LessonTimerComponent implements OnDestroy {
  readonly activeTimer = input<ActiveTimer | undefined>(undefined);
  readonly loggedMinutes = input<number>(0);
  readonly started = output<void>();
  readonly stopped = output<void>();

  readonly elapsedLabel = signal('00:00');
  private intervalId: ReturnType<typeof setInterval> | null = null;

  constructor() {
    effect(() => {
      this.clearInterval();
      const timer = this.activeTimer();
      if (!timer) {
        this.elapsedLabel.set('00:00');
        return;
      }
      const update = () => {
        const secs = Math.max(0, Math.floor((Date.now() - Date.parse(timer.startedAt)) / 1000));
        const mins = Math.floor(secs / 60);
        const rem = secs % 60;
        this.elapsedLabel.set(`${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`);
      };
      update();
      this.intervalId = setInterval(update, 1000);
    });
  }

  ngOnDestroy(): void {
    this.clearInterval();
  }

  private clearInterval(): void {
    if (this.intervalId !== null) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
  }
}
