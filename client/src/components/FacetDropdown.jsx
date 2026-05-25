import { Popover } from '@base-ui-components/react/popover';
import { Check, ChevronDown } from 'lucide-react';
import { cn } from '../lib/cn';

function FacetDropdown({ label, options, selected, onToggle }) {
  const count = selected.length;
  const hasSelection = count > 0;

  return (
    <Popover.Root>
      <Popover.Trigger
        className={cn(
          'inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-medium',
          'transition-[color,background-color,border-color] duration-150 ease-out',
          hasSelection
            ? 'border-primary bg-primary-light text-primary'
            : 'border-slate-200 text-slate-600 hover:border-slate-300 hover:text-slate-900',
        )}
      >
        <span>{label}</span>
        {hasSelection && (
          <span
            key={`count-${count}`}
            className="animate-badge-pop-in inline-flex min-w-5 items-center justify-center rounded-full bg-primary px-1 text-xs font-semibold tabular-nums text-white"
          >
            {count}
          </span>
        )}
        <ChevronDown className="size-3.5 transition-transform duration-200 ease-out data-[popup-open]:rotate-180" />
      </Popover.Trigger>

      <Popover.Portal>
        <Popover.Positioner sideOffset={6} align="start">
          <Popover.Popup
            className={cn(
              'z-50 min-w-48 rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg outline-none',
              'origin-[var(--transform-origin)] transition-[transform,opacity] duration-200 ease-out',
              'data-[starting-style]:scale-95 data-[starting-style]:opacity-0',
              'data-[ending-style]:scale-95 data-[ending-style]:opacity-0',
            )}
          >
            <div className="no-scrollbar max-h-72 overflow-y-auto">
              {options.map((opt) => {
                const isSelected = selected.includes(opt.value);
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => onToggle(opt.value)}
                    className={cn(
                      'flex w-full cursor-pointer items-center justify-between rounded-lg px-3 py-2 text-sm',
                      'transition-colors duration-100 ease-out',
                      isSelected
                        ? 'bg-primary-light text-primary'
                        : 'text-slate-700 hover:bg-slate-50',
                    )}
                  >
                    <span>{opt.label}</span>
                    {isSelected && <Check className="size-4" />}
                  </button>
                );
              })}
            </div>
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}

export default FacetDropdown;
