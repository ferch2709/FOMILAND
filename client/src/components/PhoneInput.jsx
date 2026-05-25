import { MX } from 'country-flag-icons/react/3x2';
import { cn } from '../lib/cn';

export function formatMxPhoneInput(digits) {
  const clean = (digits || '').replace(/\D/g, '').slice(0, 10);
  if (clean.length <= 3) return clean;
  if (clean.length <= 6) return `${clean.slice(0, 3)}-${clean.slice(3)}`;
  return `${clean.slice(0, 3)}-${clean.slice(3, 6)}-${clean.slice(6)}`;
}

function PhoneInput({ value, onChange, error, id = 'telefono', label = 'Teléfono' }) {
  const handleChange = (event) => {
    const digits = event.target.value.replace(/\D/g, '').slice(0, 10);
    onChange(digits);
  };

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium text-gray-700">
        {label}
      </label>
      <div
        className={cn(
          'flex items-stretch overflow-hidden rounded-lg border border-gray-300 bg-white transition-colors',
          'focus-within:border-gray-500 focus-within:ring-1 focus-within:ring-gray-500',
          error && 'border-red-500 focus-within:border-red-500 focus-within:ring-red-500',
        )}
      >
        <span className="flex select-none items-center gap-2 border-r border-gray-300 bg-gray-50 px-3 text-sm font-medium text-gray-600">
          <MX
            title="México"
            className="h-3 w-[18px] overflow-hidden rounded-sm shadow-sm ring-1 ring-black/5"
          />
          +52
        </span>
        <input
          id={id}
          type="tel"
          inputMode="numeric"
          autoComplete="tel-national"
          maxLength={12}
          value={formatMxPhoneInput(value)}
          onChange={handleChange}
          placeholder="229-123-4567"
          className="min-h-11 w-full cursor-text bg-white px-3 text-base text-gray-900 tabular-nums placeholder:text-gray-400 focus:outline-none"
        />
      </div>
      {error && <p className="text-sm text-red-600">{error}</p>}
    </div>
  );
}

export default PhoneInput;
