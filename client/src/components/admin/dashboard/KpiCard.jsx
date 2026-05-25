import { memo, useEffect, useRef, useState } from 'react';
import NumberFlow from '@number-flow/react';
import { ArrowDownRight, ArrowUpRight } from 'lucide-react';
import Skeleton from '../../ui/Skeleton';
import { cn } from '../../../lib/cn';
import { CurrencyAmount } from '../../../lib/currency';

const TONE_STYLES = {
  primary: 'bg-primary-light text-primary',
  rose: 'bg-rose-50 text-rose-600',
  amber: 'bg-amber-50 text-amber-600',
  emerald: 'bg-emerald-50 text-emerald-600',
};

function KpiCard({
  icon: Icon,
  label,
  value,
  format = 'currency',
  suffix,
  deltaPct,
  hint,
  loading,
  tone = 'primary',
}) {
  const hasDelta = typeof deltaPct === 'number' && Number.isFinite(deltaPct);
  const isPositive = hasDelta && deltaPct >= 0;
  const numericValue = Number(value) || 0;

  // Cada vez que `loading` transiciona de true → false, NumberFlow se remonta
  // con un valor nuevo y pierde su valor previo, así que no anima solo.
  // Arrancamos en ~88% del valor real y rodamos al final, igual que en el
  // mockup del login. Se siente como una "actualización" sutil en vez de un
  // crash-to-zero que vuelve a subir.
  const [displayValue, setDisplayValue] = useState(0);
  const prevLoadingRef = useRef(true);

  useEffect(() => {
    if (loading) {
      prevLoadingRef.current = true;
      return undefined;
    }
    if (prevLoadingRef.current) {
      prevLoadingRef.current = false;
      const startValue = Math.round(numericValue * 0.88);
      setDisplayValue(startValue);
      const id = window.setTimeout(() => setDisplayValue(numericValue), 60);
      return () => window.clearTimeout(id);
    }
    setDisplayValue(numericValue);
    return undefined;
  }, [loading, numericValue]);

  return (
    <div className="flex flex-col gap-4 rounded-2xl border border-slate-100 bg-white p-5">
      <div className="flex items-center justify-between">
        <span
          className={cn(
            'flex size-9 items-center justify-center rounded-xl',
            TONE_STYLES[tone] || TONE_STYLES.primary,
          )}
        >
          {Icon ? <Icon className="size-4" /> : null}
        </span>
        {loading ? (
          <Skeleton className="h-5 w-12 rounded-full" />
        ) : (
          hasDelta && (
            <span
              className={cn(
                'inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[11px] font-semibold tabular-nums',
                isPositive ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600',
              )}
            >
              {isPositive ? (
                <ArrowUpRight className="size-3" />
              ) : (
                <ArrowDownRight className="size-3" />
              )}
              {Math.abs(deltaPct).toFixed(1)}%
            </span>
          )
        )}
      </div>

      <div className="flex flex-col gap-1">
        <p className="text-xs font-medium text-slate-500">{label}</p>
        {loading ? (
          <Skeleton className="h-7 w-28 rounded" />
        ) : (
          <div className="flex items-baseline gap-1 text-2xl font-bold tabular-nums text-slate-900">
            {format === 'currency' ? (
              <CurrencyAmount value={displayValue} />
            ) : (
              <NumberFlow value={displayValue} />
            )}
            {suffix ? <span className="text-sm font-medium text-slate-400">{suffix}</span> : null}
          </div>
        )}
        {loading ? (
          <Skeleton className="mt-1 h-3 w-24 rounded" />
        ) : (
          hint && <p className="text-xs text-slate-400">{hint}</p>
        )}
      </div>
    </div>
  );
}

export default memo(KpiCard);
