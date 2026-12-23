import { computed, Signal, signal } from '@angular/core';

export interface PaginationState<T> {
  readonly page: ReturnType<typeof signal<number>>;
  readonly totalPages: Signal<number>;
  readonly currentPage: Signal<number>;
  readonly pagedItems: Signal<T[]>;
  readonly pageSize: number;
  setPage(next: number): void;
  reset(): void;
}

export function createPagination<T>(items: Signal<T[]>, pageSize: number): PaginationState<T> {
  const page = signal(1);

  const totalPages = computed(() => Math.max(1, Math.ceil(items().length / pageSize)));

  const currentPage = computed(() => Math.min(Math.max(1, page()), totalPages()));

  const pagedItems = computed(() => {
    const start = (currentPage() - 1) * pageSize;
    return items().slice(start, start + pageSize);
  });

  return {
    page,
    totalPages,
    currentPage,
    pagedItems,
    pageSize,
    setPage(next: number): void {
      page.set(Math.min(Math.max(1, next), totalPages()));
    },
    reset(): void {
      page.set(1);
    },
  };
}
