import { ArrowLeft, ArrowRight } from 'lucide-react';
import { cn } from '../../lib/cn';

// Compute the page window (current +/- 1, plus first and last, with gaps).
// Returns an array of numbers or the string '...'.
function buildPageRange(current, total) {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }

  const range = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);

  if (start > 2) range.push('...');
  for (let i = start; i <= end; i += 1) range.push(i);
  if (end < total - 1) range.push('...');

  range.push(total);
  return range;
}

function Pagination({ page, totalPages, onPageChange }) {
  if (totalPages <= 1) return null;

  const pages = buildPageRange(page, totalPages);
  const canPrev = page > 1;
  const canNext = page < totalPages;

  return (
    <div className="flex items-center justify-between gap-3">
      <div className="flex items-center gap-1.5">
        {pages.map((entry, idx) =>
          entry === '...' ? (
            <span
              key={`gap-${idx}`}
              aria-hidden="true"
              className="flex size-9 items-center justify-center text-sm text-slate-400"
            >
              …
            </span>
          ) : (
            <button
              key={entry}
              type="button"
              onClick={() => onPageChange(entry)}
              aria-current={entry === page ? 'page' : undefined}
              className={cn(
                'flex size-9 cursor-pointer items-center justify-center rounded-lg text-sm font-medium tabular-nums transition-colors duration-150 ease-out',
                entry === page
                  ? 'border border-slate-300 bg-white text-slate-900'
                  : 'text-slate-500 hover:bg-slate-100 hover:text-slate-900',
              )}
            >
              {entry}
            </button>
          ),
        )}
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => canPrev && onPageChange(page - 1)}
          disabled={!canPrev}
          aria-label="Página anterior"
          className="inline-flex size-9 cursor-pointer items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 transition-colors duration-150 ease-out hover:bg-slate-50 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-white disabled:hover:text-slate-700"
        >
          <ArrowLeft className="size-4" />
        </button>
        <button
          type="button"
          onClick={() => canNext && onPageChange(page + 1)}
          disabled={!canNext}
          aria-label="Página siguiente"
          className="inline-flex size-9 cursor-pointer items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 transition-colors duration-150 ease-out hover:bg-slate-50 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-white disabled:hover:text-slate-700"
        >
          <ArrowRight className="size-4" />
        </button>
      </div>
    </div>
  );
}

export default Pagination;
