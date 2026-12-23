import { signal } from '@angular/core';
import { describe, expect, it } from 'vitest';
import { createPagination } from './pagination';

describe('createPagination', () => {
  it('slices items by page size and clamps page bounds', () => {
    const items = signal([1, 2, 3, 4, 5]);
    const pager = createPagination(items, 2);

    expect(pager.totalPages()).toBe(3);
    expect(pager.pagedItems()).toEqual([1, 2]);

    pager.setPage(2);
    expect(pager.pagedItems()).toEqual([3, 4]);

    pager.setPage(99);
    expect(pager.currentPage()).toBe(3);
    expect(pager.pagedItems()).toEqual([5]);

    items.set([1]);
    expect(pager.totalPages()).toBe(1);
    expect(pager.currentPage()).toBe(1);
    expect(pager.pagedItems()).toEqual([1]);

    pager.reset();
    expect(pager.currentPage()).toBe(1);
  });
});
