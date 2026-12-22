import { BTN_SECONDARY } from '../lib/styles';

interface Props {
  currentPage: number;
  totalItems: number;
  pageSize: number;
  onPageChange: (page: number) => void;
}

export default function Pagination({ currentPage, totalItems, pageSize, onPageChange }: Props) {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  if (totalPages <= 1) return null;

  const safePage = Math.min(Math.max(1, currentPage), totalPages);
  const start = (safePage - 1) * pageSize + 1;
  const end = Math.min(safePage * pageSize, totalItems);

  return (
    <div class="flex items-center justify-between gap-3 pt-2 font-mono text-xs text-[var(--ink-muted)] tabular-nums">
      <span>
        Showing {start}-{end} of {totalItems}
      </span>
      <div class="flex items-center gap-2">
        <button
          type="button"
          disabled={safePage <= 1}
          onClick={() => onPageChange(safePage - 1)}
          class={BTN_SECONDARY}
        >
          ← Prev
        </button>
        <span class="px-1 font-medium text-[var(--ink)]">
          Page {safePage} of {totalPages}
        </span>
        <button
          type="button"
          disabled={safePage >= totalPages}
          onClick={() => onPageChange(safePage + 1)}
          class={BTN_SECONDARY}
        >
          Next →
        </button>
      </div>
    </div>
  );
}
