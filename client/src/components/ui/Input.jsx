import { cn } from '../../lib/cn';

function Input({ label, error, id, className, startAdornment, endAdornment, type, ...props }) {
  const isNumber = type === 'number';
  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label htmlFor={id} className="text-sm font-medium text-gray-700">
          {label}
        </label>
      )}
      <div className="relative">
        {startAdornment && (
          <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-sm text-gray-500">
            {startAdornment}
          </div>
        )}
        <input
          id={id}
          type={type}
          onInvalid={isNumber ? (e) => e.preventDefault() : undefined}
          className={cn(
            'min-h-11 w-full cursor-text rounded-lg border border-gray-300 px-3 text-base text-gray-900 placeholder:text-gray-400',
            'transition-[border-color,box-shadow] duration-150 ease-out',
            'focus:border-gray-500 focus:outline-none focus:ring-1 focus:ring-gray-500',
            startAdornment && 'pl-8',
            endAdornment && 'pr-12',
            isNumber &&
              '[appearance:textfield] [&::-webkit-inner-spin-button]:m-0 [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:m-0 [&::-webkit-outer-spin-button]:appearance-none',
            error && 'border-red-500 focus:border-red-500 focus:ring-red-500',
            className,
          )}
          {...props}
        />
        {endAdornment && (
          <div className="absolute inset-y-0 right-0 flex items-center pr-3 text-sm text-gray-500">
            {endAdornment}
          </div>
        )}
      </div>
      {error && <p className="text-sm text-red-600">{error}</p>}
    </div>
  );
}

export default Input;
