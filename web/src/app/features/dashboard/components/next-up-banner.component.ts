import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NgIcon } from '@ng-icons/core';
import { NextUpLesson } from '../../../core/api/models/stats.model';
import { KatexPipe } from '../../../shared/pipes/katex.pipe';
import { UiCardDirective } from '../../../shared/ui';

@Component({
  selector: 'app-next-up-banner',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, NgIcon, KatexPipe, UiCardDirective],
  host: { class: 'block' },
  template: `
    <a
      [routerLink]="['/courses', next().courseSlug]"
      [fragment]="'week-' + next().week"
      uiCard
      [strong]="true"
      [accentEdge]="true"
      class="group relative flex flex-col justify-between gap-3 p-4 pt-5 transition hover:border-[var(--accent)] sm:flex-row sm:items-center sm:px-5"
    >
      <span
        class="bookmark-ribbon absolute -top-px right-5 h-7 w-5 bg-[var(--accent)] transition-transform group-hover:translate-y-0.5"
        aria-hidden="true"
      ></span>
      <div class="min-w-0 pr-8 sm:pr-0">
        <div
          class="flex flex-wrap items-center gap-2 font-mono text-[11px] font-semibold tracking-wider text-[var(--accent)] uppercase"
        >
          <span>
            {{ next().status === 'in_progress' ? 'Open Bookmark · Continue' : 'Next in Queue' }}
          </span>
          <span class="text-[var(--rule-strong)]">·</span>
          <span>{{ next().courseId }}</span>
          <span class="text-[var(--rule-strong)]">·</span>
          <span>Week {{ next().week }}</span>
        </div>
        <p
          class="mt-1 truncate font-serif text-base font-semibold text-[var(--ink)]"
          [innerHTML]="next().lessonTitle | katex"
        ></p>
        <p class="text-xs text-[var(--ink-muted)]">{{ next().courseTitle }}</p>
      </div>
      <span
        class="ui-link inline-flex shrink-0 items-center gap-1 self-start pr-8 text-xs font-semibold sm:self-center"
      >
        <span>Open Week {{ next().week }}</span>
        <ng-icon name="lucideArrowRight" class="text-xs" aria-hidden="true" />
      </span>
    </a>
  `,
})
export class NextUpBannerComponent {
  readonly next = input.required<NextUpLesson>();
}
