import { motion } from 'motion/react';
import { Select as BaseSelect } from '@base-ui-components/react/select';
import { Calendar, Check, ChevronDown } from 'lucide-react';
import { cn } from '../../../lib/cn';

export const DATE_RANGES = [
  { value: 1, label: 'Hoy' },
  { value: 7, label: '7 días' },
  { value: 30, label: '30 días' },
  { value: 90, label: '3 meses' },
  { value: 180, label: '6 meses' },
  { value: 365, label: '1 año' },
];

function DateRangeFilter({ value, onChange }) {
  const current = DATE_RANGES.find((r) => r.value === value) ?? DATE_RANGES[2];

  return (
    <>
      {/* Desktop: pill toggle with sliding indicator */}
      <div
        role="tablist"
        aria-label="Rango de fechas"
        className="relative hidden sm:inline-flex items-center gap-0.5 rounded-xl border border-slate-200 bg-white p-1"
      >
        {DATE_RANGES.map((range) => {
          const isActive = range.value === value;
          return (
            <button
              key={range.value}
              type="button"
              data-no-press
              role="tab"
              aria-selected={isActive}
              onClick={() => onChange?.(range.value)}
              className={cn(
                'relative z-10 cursor-pointer rounded-lg px-3 py-1.5 text-xs font-medium transition-colors duration-150 ease-out',
                isActive ? 'text-white' : 'text-slate-500 hover:text-slate-900',
              )}
            >
              {isActive && (
                <motion.span
                  layoutId="date-range-indicator"
                  className="absolute inset-0 -z-10 rounded-lg bg-slate-900"
                  transition={{ type: 'spring', stiffness: 500, damping: 40, mass: 0.8 }}
                />
              )}
              {range.label}
            </button>
          );
        })}
      </div>

      {/* Mobile: dropdown select */}
      <div className="sm:hidden">
        <BaseSelect.Root value={value} onValueChange={onChange} items={DATE_RANGES}>
          <BaseSelect.Trigger
            className={cn(
              'inline-flex h-10 cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700',
              'transition-[border-color,box-shadow] duration-150 ease-out',
              'data-[popup-open]:border-slate-400',
            )}
          >
            <Calendar className="size-3.5 text-slate-400" />
            <BaseSelect.Value>{current.label}</BaseSelect.Value>
            <BaseSelect.Icon className="transition-transform duration-200 ease-out data-[popup-open]:rotate-180">
              <ChevronDown className="size-3.5 text-slate-400" />
            </BaseSelect.Icon>
          </BaseSelect.Trigger>
          <BaseSelect.Portal>
            <BaseSelect.Positioner
              className="z-50 outline-none"
              side="bottom"
              align="end"
              sideOffset={6}
              alignItemWithTrigger={false}
            >
              <BaseSelect.Popup
                className={cn(
                  'no-scrollbar min-w-[var(--anchor-width)] overflow-y-auto rounded-xl border border-slate-200 bg-white py-1 shadow-lg',
                  'origin-[var(--transform-origin)] transition-[transform,opacity] duration-200 ease-out',
                  'data-[starting-style]:scale-95 data-[starting-style]:opacity-0',
                  'data-[ending-style]:scale-95 data-[ending-style]:opacity-0',
                )}
              >
                {DATE_RANGES.map((opt) => (
                  <BaseSelect.Item
                    key={opt.value}
                    value={opt.value}
                    className={cn(
                      'flex cursor-pointer items-center gap-2 px-3 py-2 text-xs text-slate-700',
                      'transition-colors duration-100 ease-out',
                      'data-[highlighted]:bg-slate-100',
                      'data-[selected]:font-medium data-[selected]:text-slate-900',
                    )}
                  >
                    <BaseSelect.ItemIndicator className="flex size-3.5 shrink-0 items-center justify-center">
                      <Check className="size-3" />
                    </BaseSelect.ItemIndicator>
                    <BaseSelect.ItemText>{opt.label}</BaseSelect.ItemText>
                  </BaseSelect.Item>
                ))}
              </BaseSelect.Popup>
            </BaseSelect.Positioner>
          </BaseSelect.Portal>
        </BaseSelect.Root>
      </div>
    </>
  );
}

export default DateRangeFilter;
