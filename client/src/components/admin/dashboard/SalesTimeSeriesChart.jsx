import { memo, useMemo } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { motion } from 'motion/react';
import { TrendingUp } from 'lucide-react';
import Skeleton from '../../ui/Skeleton';
import { CurrencyAmount, formatCurrency } from '../../../lib/currency';

const dateFormatter = new Intl.DateTimeFormat('es-MX', {
  day: 'numeric',
  month: 'short',
});

function formatMxDate(iso) {
  const [year, month, day] = iso.split('-').map(Number);
  return dateFormatter.format(new Date(year, month - 1, day));
}

function ChartTooltip({ active, payload }) {
  if (!active || !payload || payload.length === 0) return null;
  const row = payload[0].payload;
  return (
    <div className="pointer-events-none rounded-lg border border-slate-200 bg-white px-3 py-2 shadow-lg">
      <p className="text-xs font-semibold text-slate-500">{formatMxDate(row.date)}</p>
      <p className="mt-0.5 text-sm font-bold tabular-nums text-slate-900">
        {formatCurrency(row.total)}
      </p>
      <p className="text-[11px] tabular-nums text-slate-500">
        {row.count} {row.count === 1 ? 'venta' : 'ventas'}
      </p>
    </div>
  );
}

/**
 * Vista especial para cuando hay un único día (range=Hoy): un chart de una sola
 * fila no se ve bien, así que renderizamos un número grande con una barra de
 * crecimiento animada que sube desde 0.
 */
function SingleDayView({ row }) {
  const total = Number(row?.total) || 0;
  const count = Number(row?.count) || 0;

  return (
    <div className="flex h-[240px] flex-col items-center justify-center gap-4">
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.4, ease: [0.23, 1, 0.32, 1] }}
        className="flex flex-col items-center gap-1"
      >
        <p className="text-[10px] font-medium uppercase tracking-wider text-slate-400">
          Ventas de hoy
        </p>
        <p className="text-4xl font-bold tabular-nums text-slate-900">
          <CurrencyAmount value={total} />
        </p>
        <p className="text-xs tabular-nums text-slate-500">
          {count} {count === 1 ? 'venta registrada' : 'ventas registradas'}
        </p>
      </motion.div>

      <motion.div
        initial={{ scaleX: 0 }}
        animate={{ scaleX: 1 }}
        transition={{ duration: 0.9, ease: [0.23, 1, 0.32, 1], delay: 0.1 }}
        style={{ originX: 0 }}
        className="h-1 w-48 rounded-full bg-gradient-to-r from-primary-darker via-primary to-secondary"
      />
    </div>
  );
}

function SalesTimeSeriesChart({ data, loading, error, rangeLabel }) {
  const { series, totalPeriod, totalCount, nonZeroDays, showDots, isSingleDay } = useMemo(() => {
    const s = data || [];
    let total = 0;
    let count = 0;
    let nonZero = 0;
    for (const row of s) {
      const t = Number(row.total || 0);
      total += t;
      count += Number(row.count || 0);
      if (t > 0) nonZero += 1;
    }
    return {
      series: s,
      totalPeriod: total,
      totalCount: count,
      nonZeroDays: nonZero,
      showDots: s.length <= 31,
      isSingleDay: s.length === 1,
    };
  }, [data]);

  return (
    <div className="flex h-full flex-col gap-5 rounded-2xl border border-slate-100 bg-white p-5 lg:p-6">
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="flex size-9 items-center justify-center rounded-xl bg-primary-light text-primary">
            <TrendingUp className="size-4" />
          </span>
          <div>
            <h2 className="text-sm font-bold text-slate-900">Ventas</h2>
            <p className="text-xs text-slate-500">{rangeLabel || 'Tendencia diaria'}</p>
          </div>
        </div>
        {!loading && !error && !isSingleDay && (
          <div className="text-right">
            <p className="text-xs font-medium text-slate-500">Total del periodo</p>
            <p className="text-lg font-bold tabular-nums text-slate-900">
              <CurrencyAmount value={totalPeriod} whole />
            </p>
            <p className="text-xs tabular-nums text-slate-400">
              {totalCount} {totalCount === 1 ? 'venta' : 'ventas'} · {nonZeroDays}{' '}
              {nonZeroDays === 1 ? 'día con ventas' : 'días con ventas'}
            </p>
          </div>
        )}
      </div>

      <div className="min-h-[240px] flex-1">
        {loading ? (
          <Skeleton className="h-[240px] w-full rounded-xl" />
        ) : error ? (
          <div className="flex h-[240px] items-center justify-center text-sm text-rose-600">
            {error}
          </div>
        ) : series.length === 0 ? (
          <div className="flex h-[240px] items-center justify-center text-sm text-slate-400">
            Sin ventas en el periodo
          </div>
        ) : isSingleDay ? (
          <SingleDayView row={series[0]} />
        ) : (
          <ResponsiveContainer width="100%" height={240}>
            <AreaChart data={series} margin={{ top: 12, right: 12, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="salesGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#9670D1" stopOpacity={0.32} />
                  <stop offset="100%" stopColor="#9670D1" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid vertical={false} stroke="#f1f5f9" />
              <XAxis
                dataKey="date"
                tickFormatter={formatMxDate}
                stroke="#94a3b8"
                tick={{ fontSize: 11 }}
                axisLine={false}
                tickLine={false}
                minTickGap={24}
              />
              <YAxis
                stroke="#94a3b8"
                tick={{ fontSize: 11 }}
                axisLine={false}
                tickLine={false}
                tickFormatter={(v) => (v >= 1000 ? `${(v / 1000).toFixed(0)}k` : `${v}`)}
                width={40}
                domain={[0, (dataMax) => Math.max(dataMax * 1.15, 100)]}
              />
              <Tooltip
                content={<ChartTooltip />}
                cursor={{ stroke: '#cbd5e1', strokeWidth: 1, strokeDasharray: '4 4' }}
                wrapperStyle={{ outline: 'none' }}
              />
              <Area
                type="monotone"
                dataKey="total"
                stroke="#9670D1"
                strokeWidth={2.5}
                fill="url(#salesGradient)"
                dot={showDots ? { r: 3, fill: '#9670D1', strokeWidth: 0 } : false}
                activeDot={{ r: 5, strokeWidth: 2, stroke: '#fff', fill: '#9670D1' }}
                isAnimationActive
                animationDuration={900}
                animationEasing="ease-out"
              />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
}

export default memo(SalesTimeSeriesChart);
