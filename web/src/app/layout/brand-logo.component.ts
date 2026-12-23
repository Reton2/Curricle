import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-brand-logo',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink],
  template: `
    <a
      routerLink="/"
      aria-label="Dashboard"
      title="Dashboard"
      class="relative inline-flex h-[60px] w-[60px] items-center justify-center overflow-hidden rounded-full transition hover:opacity-85"
    >
      <!-- Warm Yellow Sun (rises in light mode, sets in dark mode) -->
      <svg class="logo-celestial logo-sun" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <circle cx="12" cy="12" r="5" fill="#F59E0B" />
        <path
          d="M12 2.5v2.2M12 19.3v2.2M4.9 4.9l1.6 1.6M17.5 17.5l1.6 1.6M2.5 12h2.2M19.3 12h2.2M4.9 19.1l1.6-1.6M17.5 6.5l1.6-1.6"
          stroke="#FBBF24"
          stroke-width="2"
          stroke-linecap="round"
        />
      </svg>

      <!-- Silver Crescent Moon (rises in dark mode, sets in light mode) -->
      <svg
        class="logo-celestial logo-moon drop-shadow-[0_0_3px_rgba(226,232,240,0.45)]"
        viewBox="0 0 24 24"
        fill="none"
        aria-hidden="true"
      >
        <path
          d="M15.5 3.8a7.8 7.8 0 1 0 5.7 13.1A8.4 8.4 0 0 1 15.5 3.8Z"
          fill="#E2E8F0"
          stroke="#CBD5E1"
          stroke-width="1"
        />
      </svg>

      <img
        src="/logo.png"
        alt="Curricle"
        width="60"
        height="60"
        class="relative z-10 h-[60px] w-[60px] object-contain transition dark:brightness-110 dark:invert"
      />
    </a>
  `,
})
export class BrandLogoComponent {}
