import { Injectable, signal } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class ThemeService {
  readonly dark = signal(document.documentElement.classList.contains('dark'));

  toggle(): void {
    const next = !this.dark();
    this.dark.set(next);
    document.documentElement.classList.toggle('dark', next);
    try {
      localStorage.setItem('curricle-theme', next ? 'dark' : 'light');
    } catch {
      // Ignore private browsing storage errors
    }
  }
}
