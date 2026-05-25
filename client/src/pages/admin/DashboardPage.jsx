import { useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { motion } from 'motion/react';
import { PackageX, Receipt, Wallet, Wallet2 } from 'lucide-react';
import { useAdminAuth } from '../../context/AdminAuthContext';
import { useDashboardData, useCriticalDebts } from '../../hooks/useDashboardData';
import KpiCard from '../../components/admin/dashboard/KpiCard';
import SalesTimeSeriesChart from '../../components/admin/dashboard/SalesTimeSeriesChart';
import CategoryDonut from '../../components/admin/dashboard/CategoryDonut';
import TopProductsTable from '../../components/admin/dashboard/TopProductsTable';
import CriticalDebtsWidget from '../../components/admin/dashboard/CriticalDebtsWidget';
import DateRangeFilter, { DATE_RANGES } from '../../components/admin/dashboard/DateRangeFilter';
import VentaDetailDrawer from '../../components/admin/VentaDetailDrawer';

const gridVariants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.06, delayChildren: 0.05 } },
};

const itemVariants = {
  hidden: { opacity: 0, y: 12 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.35, ease: [0.23, 1, 0.32, 1] },
  },
};

function getGreeting() {
  const h = new Date().getHours();
  if (h >= 5 && h < 12) return 'Buenos días';
  if (h >= 12 && h < 19) return 'Buenas tardes';
  return 'Buenas noches';
}

function DashboardPage() {
  const { user } = useAdminAuth();
  const greeting = useMemo(() => {
    const base = getGreeting();
    return user?.nombre ? `${base}, ${user.nombre}` : base;
  }, [user?.nombre]);

  const [searchParams, setSearchParams] = useSearchParams();
  const [days, setDays] = useState(() => {
    const p = parseInt(searchParams.get('days'), 10);
    if (DATE_RANGES.some((r) => r.value === p)) return p;
    const stored = parseInt(localStorage.getItem('dashboard_days'), 10);
    return DATE_RANGES.some((r) => r.value === stored) ? stored : 30;
  });

  function handleDaysChange(value) {
    setDays(value);
    localStorage.setItem('dashboard_days', String(value));
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (value === 30) next.delete('days');
        else next.set('days', String(value));
        return next;
      },
      { replace: true },
    );
  }
  const rangeLabel = useMemo(
    () => DATE_RANGES.find((r) => r.value === days)?.label ?? `${days} días`,
    [days],
  );
  const periodoFrase =
    days === 1 ? 'durante el día' : `durante los últimos ${rangeLabel.toLowerCase()}`;

  const { kpis, timeSeries, categoryDistribution, topProducts } = useDashboardData(days);
  const criticalDebts = useCriticalDebts();

  const navigate = useNavigate();
  const [detailVentaId, setDetailVentaId] = useState(null);
  const [detailOpen, setDetailOpen] = useState(false);

  function openClienteVenta(cliente) {
    navigate(`/admin/adeudos?cliente=${cliente.id_cliente}`);
  }

  const kpisData = kpis.data || {};

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-balance text-lg font-bold text-slate-900">{greeting}</h1>
          <p className="truncate text-xs text-slate-500">Resumen operativo del negocio</p>
        </div>
        <DateRangeFilter value={days} onChange={handleDaysChange} />
      </div>

      <motion.div
        variants={gridVariants}
        initial="hidden"
        animate="show"
        className="flex flex-col gap-4 lg:gap-5"
      >
        {/* KPI row */}
        <motion.div
          variants={itemVariants}
          className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4 xl:gap-5"
        >
          <KpiCard
            icon={Receipt}
            label="Ventas"
            value={kpisData.ventas_periodo?.total ?? 0}
            format="currency"
            deltaPct={kpisData.ventas_periodo?.delta_pct}
            hint={
              kpisData.ventas_periodo
                ? `${kpisData.ventas_periodo.count} ${
                    kpisData.ventas_periodo.count === 1 ? 'venta' : 'ventas'
                  } ${periodoFrase}`
                : undefined
            }
            loading={kpis.loading}
            tone="primary"
          />
          <KpiCard
            icon={Wallet}
            label="Abonos pendientes"
            value={kpisData.saldo_pendiente?.total ?? 0}
            format="currency"
            deltaPct={kpisData.saldo_pendiente?.delta_pct}
            hint="Total de adeudos"
            loading={kpis.loading}
            tone="rose"
          />
          <KpiCard
            icon={PackageX}
            label="Productos en stock"
            value={kpisData.productos_total?.count ?? 0}
            format="number"
            suffix={kpisData.productos_total?.count === 1 ? 'producto' : 'productos'}
            hint={
              kpisData.stock_bajo
                ? `${kpisData.stock_bajo.count} ${
                    kpisData.stock_bajo.count === 1 ? 'con stock bajo' : 'con stock bajo'
                  }`
                : undefined
            }
            loading={kpis.loading}
            tone="amber"
          />
          <KpiCard
            icon={Wallet2}
            label="Venta promedio"
            value={kpisData.venta_promedio?.value ?? 0}
            format="currency"
            hint={
              kpisData.venta_promedio
                ? `${kpisData.venta_promedio.ventas_count} ${
                    kpisData.venta_promedio.ventas_count === 1 ? 'venta' : 'ventas'
                  } ${periodoFrase}`
                : undefined
            }
            loading={kpis.loading}
            tone="emerald"
          />
        </motion.div>

        {/* Mid row: line chart + critical debts */}
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-3 xl:gap-5">
          <motion.div variants={itemVariants} className="xl:col-span-2">
            <SalesTimeSeriesChart
              data={timeSeries.data}
              loading={timeSeries.loading}
              error={timeSeries.error}
              rangeLabel={`Últimos ${rangeLabel.toLowerCase()}`}
            />
          </motion.div>
          <motion.div variants={itemVariants}>
            <CriticalDebtsWidget
              data={criticalDebts.data}
              loading={criticalDebts.loading}
              error={criticalDebts.error}
              onSelectCliente={openClienteVenta}
            />
          </motion.div>
        </div>

        {/* Bottom row: top products + category donut */}
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-3 xl:gap-5">
          <motion.div variants={itemVariants} className="xl:col-span-2">
            <TopProductsTable
              data={topProducts.data}
              loading={topProducts.loading}
              error={topProducts.error}
              rangeLabel={rangeLabel}
            />
          </motion.div>
          <motion.div variants={itemVariants}>
            <CategoryDonut
              data={categoryDistribution.data}
              loading={categoryDistribution.loading}
              error={categoryDistribution.error}
              rangeLabel={rangeLabel}
            />
          </motion.div>
        </div>
      </motion.div>

      <VentaDetailDrawer
        open={detailOpen}
        onOpenChange={(next) => {
          setDetailOpen(next);
          if (!next) {
            setTimeout(() => setDetailVentaId(null), 300);
          }
        }}
        ventaId={detailVentaId}
        showEdit={false}
        showDelete={false}
      />
    </div>
  );
}

export default DashboardPage;
