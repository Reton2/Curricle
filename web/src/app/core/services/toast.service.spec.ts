import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ToastService } from './toast.service';

describe('ToastService', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('queues info and error toasts and auto-dismisses them after 4s', () => {
    const service = new ToastService();
    service.info('Saved');
    service.error('Oops');

    expect(service.toasts().length).toBe(2);
    expect(service.toasts()[0].kind).toBe('info');
    expect(service.toasts()[1].kind).toBe('error');

    vi.advanceTimersByTime(4000);
    expect(service.toasts().length).toBe(0);
  });

  it('cancels pending timeout when dismissed manually', () => {
    const clearSpy = vi.spyOn(globalThis, 'clearTimeout');
    const service = new ToastService();
    service.info('Hello');
    const id = service.toasts()[0].id;

    service.dismiss(id);
    expect(service.toasts().length).toBe(0);
    expect(clearSpy).toHaveBeenCalledTimes(1);
    clearSpy.mockRestore();
  });
});
