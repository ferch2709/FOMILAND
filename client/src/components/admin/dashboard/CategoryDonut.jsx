import { memo, useMemo, useState } from 'react';
import { Cell, Pie, PieChart, ResponsiveContainer } from 'recharts';
import { PieChart as PieIcon } from 'lucide-react';
import Skeleton from '../../ui/Skeleton';
import { cn } from '../../../lib/cn';
import { formatCurrency } from '../../../lib/currency';

const COLORS = {
  F: '#ef4444', // rose
  L: '#79B4DA', // accent-blue (complementa la paleta morada)
  D: '#10b981', // emerald
  M: '#f59e0b', // amber
};

/**
 * Recharts Pie por default: startAngle=0 (lado derecho, 3 en punto) y gira
 * counter-clockwise hasta 360. Por eso fracción 0 → right, 0.25 → top,
 * 0.5 → left, 0.75 → bottom. Retorna { cos, sin } del ángulo medio del slice,
 * con sin positivo = arriba en pantalla (coordenadas matemáticas).
 */
function getSliceAngle(index, chartData) {
  const total = chartData.reduce((sum, d) => sum + Number(d.revenue || 0), 0);
  if (total === 0) return { cos: 1, sin: 0 };
  let cumulative = 0;
  for (let i = 0; i < index; i += 1) cumulative += Number(chartData[i].revenue || 0);
  const midFraction = (cumulative + Number(chartData[index].revenue || 0) / 2) / total;
  const angleRad = midFraction * 2 * Math.PI;
  return { cos: Math.cos(angleRad), sin: Math.sin(angleRad) };
}

function CategoryDonut({ data, loading, error, rangeLabel }) {
  const [activeIndex, setActiveIndex] = useState(null);

  const { chartData, totalRevenue } = useMemo(() => {
    const filtered = (data || []).filter((row) => row.revenue > 0);
    const total = filtered.reduce((sum, row) => sum + Number(row.revenue || 0), 0);
    return { chartData: filtered, totalRevenue: total };
  }, [data]);

  const activeRow = activeIndex != null ? chartData[activeIndex] : null;
  const activePct =
    activeRow && totalRevenue > 0
      ? ((Number(activeRow.revenue) / totalRevenue) * 100).toFixed(1)
      : null;

  // Cuadrante del slice activo → de qué lado del donut anclar el tooltip
  const tooltipSide =
    activeIndex != null && chartData[activeIndex]
      ? (() => {
          const { cos, sin } = getSliceAngle(activeIndex, chartData);
          return {
            right: cos >= 0,
            top: sin >= 0,
          };
        })()
      : null;

  return (
    <div className="flex h-full flex-col rounded-2xl border border-slate-100 bg-white p-5 lg:p-6">
      <div className="flex items-center gap-3">
        <span className="flex size-9 items-center justify-center rounded-xl bg-primary-light text-primary">
          <PieIcon className="size-4" />
        </span>
        <div>
          <h2 className="text-sm font-bold text-slate-900">Categorías</h2>
          <p className="text-xs text-slate-500">
            {rangeLabel
              ? rangeLabel.toLowerCase() === 'hoy'
                ? 'Lo más vendido hoy'
                : `Lo más vendido los últimos ${rangeLabel.toLowerCase()}`
              : 'Lo más vendido'}
          </p>
        </div>
      </div>

      {loading ? (
        <div className="mt-6 flex flex-1 items-center justify-center">
          <Skeleton className="size-40 rounded-full" />
        </div>
      ) : error ? (
        <div className="mt-6 flex flex-1 items-center justify-center text-sm text-rose-600">
          {error}
        </div>
      ) : chartData.length === 0 ? (
        <div className="mt-6 flex flex-1 items-center justify-center text-sm text-slate-400">
          Sin ventas en el periodo
        </div>
      ) : (
        <>
          <div className="relative flex flex-1 items-center justify-center py-6">
            <div className="relative h-48 w-full" onMouseLeave={() => setActiveIndex(null)}>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={chartData}
                    dataKey="revenue"
                    nameKey="label"
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={84}
                    paddingAngle={2}
                    stroke="none"
                    isAnimationActive
                    animationDuration={650}
                    animationEasing="ease-out"
                    onMouseEnter={(_, index) => setActiveIndex(index)}
                  >
                    {chartData.map((entry, index) => (
                      <Cell
                        key={entry.tipo}
                        fill={COLORS[entry.tipo] || '#94a3b8'}
                        fillOpacity={activeIndex == null || activeIndex === index ? 1 : 0.4}
                        style={{
                          transition: 'fill-opacity 150ms ease-out',
                          cursor: 'pointer',
                          outline: 'none',
                        }}
                      />
                    ))}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>

              {/* Center total — siempre visible */}
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="text-[10px] font-medium uppercase tracking-wider text-slate-400">
                  Total
                </span>
                <span className="text-sm font-bold tabular-nums text-slate-900">
                  {formatCurrency(totalRevenue)}
                </span>
              </div>

              {/* Smart tooltip: se ancla en el lado del slice activo */}
              {activeRow && tooltipSide && (
                <div
                  className={cn(
                    'pointer-events-none absolute z-20 rounded-lg border border-slate-200 bg-white px-3 py-2 shadow-lg',
                    tooltipSide.right ? 'left-[calc(50%+64px)]' : 'right-[calc(50%+64px)]',
                    tooltipSide.top ? 'top-2' : 'bottom-2',
                  )}
                >
                  <div className="flex items-center gap-2">
                    <span
                      className="size-2 rounded-full"
                      style={{ backgroundColor: COLORS[activeRow.tipo] || '#94a3b8' }}
                    />
                    <p className="text-xs font-semibold text-slate-900">{activeRow.label}</p>
                  </div>
                  <p className="mt-1 text-sm font-bold tabular-nums text-slate-900">
                    {formatCurrency(activeRow.revenue)}
                  </p>
                  <p className="text-[11px] tabular-nums text-slate-500">
                    {activeRow.units} {activeRow.units === 1 ? 'unidad' : 'unidades'} · {activePct}%
                  </p>
                </div>
              )}
            </div>
          </div>

          <div className="mt-auto flex flex-col gap-2 border-t border-slate-100 pt-4">
            {(data || []).map((row) => (
              <div key={row.tipo} className="flex items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2">
                  <span
                    className="size-2 rounded-full"
                    style={{ backgroundColor: COLORS[row.tipo] || '#94a3b8' }}
                  />
                  <span className="font-medium text-slate-700">{row.label}</span>
                </div>
                <span className="tabular-nums text-slate-500">{formatCurrency(row.revenue)}</span>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

export default memo(CategoryDonut);
