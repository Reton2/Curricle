export const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function focusFirstIn(container: HTMLElement): void {
  const first = container.querySelector<HTMLElement>(FOCUSABLE_SELECTOR);
  (first ?? container).focus();
}

export function trapFocusOnTab(container: HTMLElement, event: Event): void {
  const focusables = Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR));
  if (focusables.length === 0) {
    event.preventDefault();
    container.focus();
    return;
  }

  const kbEvent = event as KeyboardEvent;
  const first = focusables[0];
  const last = focusables[focusables.length - 1];
  const active = document.activeElement as HTMLElement | null;

  if (kbEvent.shiftKey && (active === first || !container.contains(active))) {
    kbEvent.preventDefault();
    last.focus();
  } else if (!kbEvent.shiftKey && (active === last || !container.contains(active))) {
    kbEvent.preventDefault();
    first.focus();
  }
}
