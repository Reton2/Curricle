import { Injectable, signal } from '@angular/core';

export interface ToastMessage {
  id: number;
  text: string;
  kind: 'info' | 'error';
}

const DEFAULT_TOAST_DURATION_MS = 4000;

@Injectable({ providedIn: 'root' })
export class ToastService {
  private nextId = 1;
  private readonly timers = new Map<number, ReturnType<typeof setTimeout>>();

  readonly toasts = signal<ToastMessage[]>([]);

  error(text: string): void {
    this.push(text, 'error');
  }

  info(text: string): void {
    this.push(text, 'info');
  }

  dismiss(id: number): void {
    const timer = this.timers.get(id);
    if (timer !== undefined) {
      clearTimeout(timer);
      this.timers.delete(id);
    }
    this.toasts.update((list) => list.filter((t) => t.id !== id));
  }

  private push(text: string, kind: 'info' | 'error'): void {
    const id = this.nextId++;
    this.toasts.update((list) => [...list, { id, text, kind }]);
    const timer = setTimeout(() => this.dismiss(id), DEFAULT_TOAST_DURATION_MS);
    this.timers.set(id, timer);
  }
}
