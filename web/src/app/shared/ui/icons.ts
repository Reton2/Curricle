import {
  lucideArrowLeft,
  lucideArrowRight,
  lucideArrowUpRight,
  lucideBookOpen,
  lucideCheck,
  lucideChevronDown,
  lucideChevronLeft,
  lucideChevronRight,
  lucideCircle,
  lucideCircleAlert,
  lucideCircleDot,
  lucideClock,
  lucideMoon,
  lucidePlay,
  lucidePlus,
  lucideSquare,
  lucideSun,
  lucideX,
} from '@ng-icons/lucide';

/**
 * Single registry of UI icons used across Curricle.
 * Import icon name constants from here rather than duplicating inline SVGs or Unicode glyphs.
 */
export const APP_ICONS = {
  lucideArrowLeft,
  lucideArrowRight,
  lucideArrowUpRight,
  lucideBookOpen,
  lucideCheck,
  lucideChevronDown,
  lucideChevronLeft,
  lucideChevronRight,
  lucideCircle,
  lucideCircleAlert,
  lucideCircleDot,
  lucideClock,
  lucideMoon,
  lucidePlay,
  lucidePlus,
  lucideSquare,
  lucideSun,
  lucideX,
} as const;

export type AppIconName = keyof typeof APP_ICONS;
