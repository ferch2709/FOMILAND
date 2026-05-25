import { memo } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { AlertCircle, ChevronRight } from 'lucide-react';
import Skeleton from '../../ui/Skeleton';
import { cn } from '../../../lib/cn';
import { CurrencyAmount } from '../../../lib/currency';

const listVariants = {
  show: { transition: { staggerChildren: 0.045 } },
};

const itemVariants = {
  hidden: { opacity: 0, y: 6 },
  show: { opacity: 1, y: 0, transition: { duration: 0.18, ease: [0.23, 1, 0.32, 1] } },
};

function formatDaysOverdue(days) {
  if (days === 0) return 'Hoy';
  if (days === 1) return 'Hace 1 día';
  return `Hace ${days} días`;
}

const AVATAR_COLORS = [
  'bg-sky-100 text-sky-700',
  'bg-emerald-100 text-emerald-700',
  'bg-violet-100 text-violet-700',
  'bg-amber-100 text-amber-700',
  'bg-rose-100 text-rose-700',
];

function getInitials(name) {
  if (!name) return '?';
  const parts = name.trim().split(/\s+/).slice(0, 2);
  return parts.map((p) => p[0]?.toUpperCase() || '').join('');
}

function getAvatarColor(id) {
  return AVATAR_COLORS[Number(id) % AVATAR_COLORS.length];
}

function CriticalDebtsWidget({ data, loading, error, onSelectCliente }) {
  return (
    <div className="flex h-full flex-col rounded-2xl border border-slate-100 bg-white">
      <div className="flex items-center justify-between border-b border-slate-100 px-5 py-5 lg:px-6">
        <div className="flex items-center gap-3">
          <span className="flex size-9 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
            <AlertCircle className="size-4" />
          </span>
          <div>
            <h2 className="text-sm font-bold text-slate-900">Adeudos</h2>
            <p className="text-xs text-slate-500">Ventas con adeudos</p>
          </div>
        </div>
        <Link
          to="/admin/adeudos"
          className="cursor-pointer text-xs font-medium text-primary transition-colors duration-150 ease-out hover:text-primary-dark"
        >
          Ver todos
        </Link>
      </div>

      {loading ? (
        <div className="space-y-3 p-5 lg:p-6">
          {Array.from({ length: 4 }, (_, i) => (
            <div key={i} className="flex items-center gap-3">
              <Skeleton className="size-10 rounded-full" />
              <div className="flex-1 space-y-1.5">
                <Skeleton className="h-3 w-3/4 rounded" />
                <Skeleton className="h-3 w-1/2 rounded" />
              </div>
              <Skeleton className="h-4 w-16 rounded" />
            </div>
          ))}
        </div>
      ) : error ? (
        <div className="m-5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-center text-sm text-rose-600 lg:m-6">
          {error}
        </div>
      ) : (data || []).length === 0 ? (
        <div className="m-5 flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50 px-6 py-10 text-center lg:m-6">
          <p className="text-sm font-medium text-slate-700">Nada pendiente</p>
          <p className="mt-1 text-sm text-slate-500">
            Ningún cliente lleva más de 30 días con saldo.
          </p>
        </div>
      ) : (
        <motion.div
          className="divide-y divide-slate-100"
          variants={listVariants}
          initial="hidden"
          animate="show"
        >
          {(data || []).map((cliente) => (
            <motion.button
              key={cliente.id_cliente}
              variants={itemVariants}
              type="button"
              data-no-press
              onClick={() => onSelectCliente?.(cliente)}
              className="flex w-full cursor-pointer items-center gap-3 px-5 py-4 text-left transition-colors duration-150 ease-out hover:bg-slate-50/60 lg:px-6"
            >
              <div
                className={cn(
                  'flex size-10 shrink-0 items-center justify-center rounded-full text-sm font-semibold',
                  getAvatarColor(cliente.id_cliente),
                )}
              >
                {getInitials(cliente.nombre)}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-slate-900">
                  {cliente.nombre || 'Sin nombre'}
                </p>
                <p className="truncate text-xs text-slate-500">
                  {formatDaysOverdue(cliente.days_overdue)} · {cliente.ventas_count}{' '}
                  {cliente.ventas_count === 1 ? 'venta' : 'ventas'}
                </p>
              </div>
              <CurrencyAmount
                value={cliente.saldo_total}
                className="text-sm font-bold tabular-nums text-rose-600"
              />
              <ChevronRight className="size-4 text-slate-400" />
            </motion.button>
          ))}
        </motion.div>
      )}
    </div>
  );
}

export default memo(CriticalDebtsWidget);
