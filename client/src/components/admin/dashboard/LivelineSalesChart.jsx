import { memo, useMemo } from 'react';
import { Liveline } from 'liveline';
import { TrendingUp } from 'lucide-react';
import { CurrencyAmount } from '../../../lib/currency';

function LivelineSalesChart({ data, rangeLabel }) {
  const { points, total, count, nonZero, latest, windowSecs } = useMemo(() => {
    const s = data || [];
    if (s.length === 0) {
      return { points: [], total: 0, count: 0, nonZero: 0, latest: 0, windowSecs: 1 };
    }
    const nowSec = Math.floor(Date.now() / 1000);
    const daySec = 86400;
    let t = 0;
    let c = 0;
    let nz = 0;
    const pts = s.map((row, i) => {
      const v = Number(row.total) || 0;
      t += v;
      c += Number(row.count) || 0;
      if (v > 0) nz += 1;
      return {
        time: nowSec - (s.length - 1 - i) * daySec,
        value: v,
      };
    });
    return {
      points: pts,
      total: t,
      count: c,
      nonZero: nz,
      latest: pts[pts.length - 1].value,
      windowSecs: (s.length - 1) * daySec,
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
        <div className="text-right">
          <p className="text-xs font-medium text-slate-500">Total del periodo</p>
          <p className="text-lg font-bold tabular-nums text-slate-900">
            <CurrencyAmount value={total} whole />
          </p>
          <p className="text-xs tabular-nums text-slate-400">
            {count} {count === 1 ? 'venta' : 'ventas'} · {nonZero}{' '}
            {nonZero === 1 ? 'día con ventas' : 'días con ventas'}
          </p>
        </div>
      </div>

      <div className="min-h-[240px] flex-1">
        <Liveline
          data={points}
          value={latest}
          window={windowSecs}
          color="#9670D1"
          theme="light"
          grid
          fill
          badge={false}
          badgeTail={false}
          showValue={false}
          momentum={false}
          loading={false}
          emptyText=""
          lineWidth={2.5}
          lerpSpeed={0.06}
          style={{ width: '100%', height: 240 }}
        />
      </div>
    </div>
  );
}

export default memo(LivelineSalesChart);
