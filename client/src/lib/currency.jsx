import NumberFlow from '@number-flow/react';

export const CURRENCY_LOCALE = 'es-MX';
export const CURRENCY_PREFIX = '$';
export const CURRENCY_SUFFIX = ' MXN';

export const currencyFormat = {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
};

export const currencyFormatWhole = {
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
};

export function formatCurrency(value, { whole = false } = {}) {
  const formatted = Number(value || 0).toLocaleString(
    CURRENCY_LOCALE,
    whole ? currencyFormatWhole : currencyFormat,
  );
  return `${CURRENCY_PREFIX}${formatted}${CURRENCY_SUFFIX}`;
}

export function CurrencyAmount({ value, whole = false, ...rest }) {
  return (
    <NumberFlow
      value={Number(value || 0)}
      locales={CURRENCY_LOCALE}
      format={whole ? currencyFormatWhole : currencyFormat}
      prefix={CURRENCY_PREFIX}
      suffix={CURRENCY_SUFFIX}
      {...rest}
    />
  );
}
