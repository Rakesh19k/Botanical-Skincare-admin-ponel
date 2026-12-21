import { ChevronLeft, ChevronRight, Loader2 } from 'lucide-react';

interface PaginationProps {
  page: number;
  pageSize: number;
  itemCount: number;
  totalCount: number;
  itemLabel: string;
  hasMore?: boolean;
  loading?: boolean;
  onPageChange: (nextPage: number) => void;
}

export function Pagination({
  page,
  pageSize,
  itemCount,
  totalCount,
  itemLabel,
  hasMore,
  loading = false,
  onPageChange,
}: PaginationProps) {
  const safeTotal = Math.max(totalCount, (page - 1) * pageSize + itemCount);
  const totalPages = Math.max(1, Math.ceil(safeTotal / pageSize));
  const start = itemCount === 0 ? 0 : (page - 1) * pageSize + 1;
  const end = itemCount === 0 ? 0 : (page - 1) * pageSize + itemCount;

  const canPrev = page > 1 && !loading;
  const canNext = (hasMore !== undefined ? hasMore : page < totalPages) && !loading;

  return (
    <nav
      aria-label={`${itemLabel} pagination`}
      className="flex flex-wrap items-center justify-between gap-gutter-sm pt-gutter-sm border-t glass-divider"
    >
      <div className="flex flex-wrap items-center gap-gutter-sm font-body text-body-sm text-light-on-surface-variant tabular-nums">
        <span>
          {itemCount === 0 ? (
            `0 ${itemLabel}`
          ) : (
            <>
              Showing <span className="text-light-on-surface font-medium">{start}</span>–
              <span className="text-light-on-surface font-medium">{end}</span> of{' '}
              <span className="text-light-on-surface font-medium">{safeTotal}</span> {itemLabel}
            </>
          )}
        </span>
        <span className="px-2 py-0.5 rounded-full liquid-glass-subtle font-mono text-[11px] text-light-on-surface-variant">
          {pageSize} / page
        </span>
        {loading && (
          <Loader2
            className="w-3.5 h-3.5 text-light-primary animate-spin"
            aria-label="Loading page"
          />
        )}
      </div>

      <div className="flex items-center gap-gutter-xs">
        <button
          type="button"
          disabled={!canPrev}
          onClick={() => onPageChange(page - 1)}
          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full liquid-glass-btn-secondary font-label text-label-sm text-light-on-surface disabled:opacity-40 disabled:pointer-events-none whitespace-nowrap"
        >
          <ChevronLeft className="w-4 h-4" aria-hidden="true" />
          <span>Previous</span>
        </button>

        <span className="px-3 py-1.5 rounded-full liquid-glass-subtle font-mono text-mono-sm text-light-on-surface tabular-nums whitespace-nowrap">
          Page {page} of {totalPages}
        </span>

        <button
          type="button"
          disabled={!canNext}
          onClick={() => onPageChange(page + 1)}
          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full liquid-glass-btn-secondary font-label text-label-sm text-light-on-surface disabled:opacity-40 disabled:pointer-events-none whitespace-nowrap"
        >
          <span>Next</span>
          <ChevronRight className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>
    </nav>
  );
}
