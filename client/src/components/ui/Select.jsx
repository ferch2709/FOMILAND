import { Select as BaseSelect } from '@base-ui-components/react/select';
import { ChevronDown, Check } from 'lucide-react';
import { cn } from '../../lib/cn';

function Select({ label, error, id, options = [], value, onChange, className, disabled = false }) {
  const isEmpty = value === null || value === undefined;

  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label htmlFor={id} className="text-sm font-medium text-gray-700">
          {label}
        </label>
      )}
      <BaseSelect.Root value={value} onValueChange={onChange} items={options} disabled={disabled}>
        <BaseSelect.Trigger
          id={id}
          disabled={disabled}
          className={cn(
            'flex min-h-11 w-full items-center justify-between rounded-lg border px-3 text-sm',
            'transition-[border-color,box-shadow] duration-150 ease-out',
            disabled
              ? 'cursor-not-allowed bg-gray-100 text-gray-500'
              : isEmpty
                ? 'cursor-pointer bg-white text-gray-400'
                : 'cursor-pointer bg-white text-gray-900',
            'focus:border-gray-500 focus:outline-none focus:ring-1 focus:ring-gray-500',
            'data-[popup-open]:border-gray-500 data-[popup-open]:ring-1 data-[popup-open]:ring-gray-500',
            error && 'border-red-500 focus:border-red-500 focus:ring-red-500',
            className,
          )}
        >
          <BaseSelect.Value />
          <BaseSelect.Icon className="transition-transform duration-200 ease-out data-[popup-open]:rotate-180">
            <ChevronDown className="size-4 text-gray-400" />
          </BaseSelect.Icon>
        </BaseSelect.Trigger>
        <BaseSelect.Portal>
          <BaseSelect.Positioner
            className="z-50 outline-none"
            side="bottom"
            align="start"
            sideOffset={4}
            alignItemWithTrigger={false}
          >
            <BaseSelect.Popup
              className={cn(
                'no-scrollbar max-h-60 min-w-[var(--anchor-width)] overflow-y-auto rounded-lg border border-gray-200 bg-white py-1 shadow-lg',
                'origin-[var(--transform-origin)] transition-[transform,opacity] duration-200 ease-out',
                'data-[starting-style]:scale-95 data-[starting-style]:opacity-0',
                'data-[ending-style]:scale-95 data-[ending-style]:opacity-0',
              )}
            >
              {options.map((opt) => (
                <BaseSelect.Item
                  key={opt.value}
                  value={opt.value}
                  disabled={opt.disabled}
                  className={cn(
                    'flex cursor-pointer items-center gap-2 px-3 py-2 text-sm text-gray-700',
                    'transition-colors duration-100 ease-out',
                    'data-[highlighted]:bg-gray-100',
                    'data-[selected]:font-medium data-[selected]:text-gray-900',
                    'data-[disabled]:cursor-not-allowed data-[disabled]:text-gray-400',
                  )}
                >
                  <BaseSelect.ItemIndicator className="flex size-4 shrink-0 items-center justify-center">
                    <Check className="size-3.5" />
                  </BaseSelect.ItemIndicator>
                  <BaseSelect.ItemText>{opt.label}</BaseSelect.ItemText>
                </BaseSelect.Item>
              ))}
            </BaseSelect.Popup>
          </BaseSelect.Positioner>
        </BaseSelect.Portal>
      </BaseSelect.Root>
      {error && <p className="text-sm text-red-600">{error}</p>}
    </div>
  );
}

export default Select;
