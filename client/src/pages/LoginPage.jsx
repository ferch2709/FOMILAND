import { useEffect, useRef, useState } from 'react';
import { Eye, EyeOff, Receipt, Wallet, PackageX, Wallet2, CheckCircle2 } from 'lucide-react';
import { Navigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { useAdminAuth } from '../context/AdminAuthContext';
import { loginSchema } from '../schemas/loginSchema';
import Input from '../components/ui/Input';
import Button from '../components/ui/Button';
import Safari from '../components/ui/Safari';
import KpiCard from '../components/admin/dashboard/KpiCard';
import LivelineSalesChart from '../components/admin/dashboard/LivelineSalesChart';
import CriticalDebtsWidget from '../components/admin/dashboard/CriticalDebtsWidget';
import TopProductsTable from '../components/admin/dashboard/TopProductsTable';
import CategoryDonut from '../components/admin/dashboard/CategoryDonut';
import DateRangeFilter from '../components/admin/dashboard/DateRangeFilter';

const MOCK_TIME_SERIES = Array.from({ length: 30 }, (_, i) => {
  const d = new Date();
  d.setDate(d.getDate() - (29 - i));
  const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const base = 2200 + i * 340 + Math.sin(i * 0.55) * 1800 + Math.cos(i * 0.3) * 900;
  const total = Math.max(Math.round(base), 0);
  return { date: iso, total, count: Math.max(Math.floor(total / 1200), 0) };
});

const MOCK_DEBTS = [
  {
    id_cliente: 1,
    nombre: 'María Rodríguez',
    saldo_total: 3420,
    days_overdue: 45,
    ventas_count: 2,
  },
  {
    id_cliente: 2,
    nombre: 'Sofía López Hernández',
    saldo_total: 2180,
    days_overdue: 38,
    ventas_count: 1,
  },
  { id_cliente: 3, nombre: 'Ana García', saldo_total: 1450, days_overdue: 34, ventas_count: 1 },
  { id_cliente: 4, nombre: 'Carlos Mendoza', saldo_total: 890, days_overdue: 31, ventas_count: 1 },
];

const MOCK_PRODUCTS = [
  { id_producto: 1, nombre_producto: 'El Principito', tipo: 'L', units: 24, revenue: 7200 },
  { id_producto: 2, nombre_producto: 'Mandil de mariposas', tipo: 'M', units: 18, revenue: 4320 },
  { id_producto: 3, nombre_producto: 'Batman', tipo: 'F', units: 42, revenue: 4200 },
  { id_producto: 4, nombre_producto: 'Peluche Kitty', tipo: 'D', units: 15, revenue: 1200 },
  { id_producto: 5, nombre_producto: 'Ariel', tipo: 'F', units: 28, revenue: 2800 },
];

const MOCK_CATEGORIES = [
  { tipo: 'F', label: 'Foami', revenue: 92000, units: 180 },
  { tipo: 'L', label: 'Libros', revenue: 44000, units: 48 },
  { tipo: 'D', label: 'Didácticos', revenue: 28000, units: 72 },
  { tipo: 'M', label: 'Mandiles', revenue: 20320, units: 32 },
];

const DASHBOARD_WIDTH = 1200;

const KPI_TARGETS = {
  ventas: 184320,
  adeudos: 24150,
  stock: 248,
  promedio: 4851,
};

const KPI_INITIAL = { ventas: 0, adeudos: 0, stock: 0, promedio: 0 };

function getGreeting() {
  const h = new Date().getHours();
  if (h >= 5 && h < 12) return 'Buenos días';
  if (h >= 12 && h < 19) return 'Buenas tardes';
  return 'Buenas noches';
}

// Emil-style strong ease-out curve
const EASE_OUT = [0.23, 1, 0.32, 1];

const formContainerVariants = {
  hidden: {},
  show: {
    transition: {
      staggerChildren: 0.12,
      delayChildren: 0.15,
    },
  },
};

const formItemVariants = {
  hidden: { opacity: 0, y: 12, filter: 'blur(10px)' },
  show: {
    opacity: 1,
    y: 0,
    filter: 'blur(0px)',
    transition: { duration: 0.85, ease: EASE_OUT },
  },
};

function LoginPage() {
  const { login, session, isLoading } = useAdminAuth();
  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const dashboardSlotRef = useRef(null);
  const [dashboardScale, setDashboardScale] = useState(0.5);
  const [greeting] = useState(() => getGreeting());
  const [kpiValues, setKpiValues] = useState(KPI_INITIAL);

  useEffect(() => {
    const el = dashboardSlotRef.current;
    if (!el) return undefined;
    const ro = new ResizeObserver(([entry]) => {
      const { width } = entry.contentRect;
      if (width > 0) setDashboardScale(width / DASHBOARD_WIDTH);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    // Dispara el roll-up al mismo tiempo que el Safari entra en el stagger
    // (delayChildren 150 + staggerChildren 120 * 1 = ~270ms)
    const t = setTimeout(() => setKpiValues(KPI_TARGETS), 280);
    return () => clearTimeout(t);
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: '' }));
    if (serverError) setServerError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const result = loginSchema.safeParse(form);
    if (!result.success) {
      const fieldErrors = {};
      result.error.issues.forEach((issue) => {
        const field = issue.path[0];
        if (!fieldErrors[field]) fieldErrors[field] = issue.message;
      });
      setErrors(fieldErrors);
      return;
    }

    setLoading(true);
    setServerError('');

    try {
      await login(form.email, form.password);
    } catch (err) {
      setServerError(err.message || 'Error al iniciar sesión');
    } finally {
      setLoading(false);
    }
  };

  if (!isLoading && session) return <Navigate to="/admin" replace />;

  return (
    <div className="flex min-h-dvh bg-slate-50 p-3 lg:p-5">
      <div className="grid w-full flex-1 overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200/70 lg:grid-cols-2">
        {/* Left — form column */}
        <div className="relative flex flex-col px-6 py-8 sm:px-10 lg:px-14 lg:py-10">
          {/* Logo */}
          <div className="flex items-center gap-2 text-lg font-bold text-slate-900">
            <span className="flex size-9 items-center justify-center rounded-lg bg-primary text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.25),0_1px_2px_rgba(150,112,209,0.35)]">
              F
            </span>
            Fomiver
          </div>

          {/* Form */}
          <div className="flex flex-1 items-center justify-center py-10">
            <motion.div
              variants={formContainerVariants}
              initial="hidden"
              animate="show"
              className="w-full max-w-sm"
            >
              <motion.div variants={formItemVariants} className="mb-8">
                <h1 className="text-balance text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
                  {greeting}
                </h1>
                <p className="mt-2 text-pretty text-sm text-slate-500">
                  Ingresa tus credenciales para acceder al panel de administrador.
                </p>
              </motion.div>

              <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                <motion.div variants={formItemVariants}>
                  <Input
                    label="Correo electrónico"
                    id="email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    value={form.email}
                    onChange={handleChange}
                    error={errors.email}
                    placeholder="correo@ejemplo.com"
                  />
                </motion.div>

                <motion.div variants={formItemVariants}>
                  <Input
                    label="Contraseña"
                    id="password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={form.password}
                    onChange={handleChange}
                    error={errors.password}
                    placeholder="••••••••"
                    endAdornment={
                      <button
                        type="button"
                        data-no-press
                        onClick={() => setShowPassword((prev) => !prev)}
                        className="flex size-10 cursor-pointer items-center justify-center rounded-md text-slate-400 transition-colors duration-150 ease-out hover:bg-slate-50 hover:text-slate-600 focus:outline-none focus:ring-2 focus:ring-primary/20"
                        aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                        aria-pressed={showPassword}
                      >
                        {showPassword ? <Eye size={18} /> : <EyeOff size={18} />}
                      </button>
                    }
                  />
                </motion.div>

                {serverError && (
                  <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">
                    {serverError}
                  </p>
                )}

                <motion.div variants={formItemVariants}>
                  <Button type="submit" loading={loading} className="mt-2 w-full">
                    Iniciar sesión
                  </Button>
                </motion.div>
              </form>
            </motion.div>
          </div>

          {/* Footer */}
          <p className="text-center text-xs text-slate-400 sm:text-left">
            © {new Date().getFullYear()} Fomiver · Panel de administrador
          </p>
        </div>

        {/* Right — marketing panel */}
        <div className="relative hidden overflow-hidden bg-primary lg:block">
          {/* Decorative radial glow */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'radial-gradient(circle at 20% 0%, rgba(255,255,255,0.18), transparent 55%), radial-gradient(circle at 100% 100%, rgba(0,0,0,0.25), transparent 60%)',
            }}
          />
          {/* Decorative grid */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-[0.08]"
            style={{
              backgroundImage:
                'linear-gradient(rgba(255,255,255,0.9) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.9) 1px, transparent 1px)',
              backgroundSize: '44px 44px',
              maskImage: 'radial-gradient(ellipse at center, black 40%, transparent 80%)',
              WebkitMaskImage: 'radial-gradient(ellipse at center, black 40%, transparent 80%)',
            }}
          />

          <motion.div
            variants={formContainerVariants}
            initial="hidden"
            animate="show"
            className="relative flex h-full flex-col justify-center p-12 xl:p-14"
          >
            <motion.div variants={formItemVariants} className="max-w-md">
              <h2 className="text-balance text-3xl font-bold leading-tight tracking-tight text-white xl:text-4xl">
                Administra tu inventario sin complicaciones.
              </h2>
              <p className="mt-4 text-pretty text-sm text-white/75 xl:text-base">
                Controla productos, ventas y adeudos desde un solo lugar. Toda la operación de
                Fomiver, a un clic de distancia.
              </p>
            </motion.div>

            {/* Dashboard preview */}
            <div className="relative mt-8">
              {/* Main dashboard window (Safari frame) */}
              <motion.div
                variants={formItemVariants}
                className="drop-shadow-[0_30px_60px_rgba(3,19,56,0.45)]"
              >
                <Safari url="fomiver.com/admin" className="w-full">
                  {/* Dashboard content — real components, scaled */}
                  <div ref={dashboardSlotRef} className="size-full overflow-hidden bg-slate-50">
                    <div
                      className="pointer-events-none origin-top-left select-none"
                      style={{
                        width: `${DASHBOARD_WIDTH}px`,
                        transform: `scale(${dashboardScale})`,
                      }}
                    >
                      <div className="flex flex-col gap-5 p-6">
                        {/* Header */}
                        <div className="flex items-center justify-between gap-4">
                          <div className="min-w-0">
                            <h1 className="text-lg font-bold text-slate-900">Dashboard</h1>
                            <p className="truncate text-xs text-slate-500">
                              Resumen operativo del negocio
                            </p>
                          </div>
                          <DateRangeFilter value={30} onChange={() => {}} />
                        </div>

                        {/* KPI row */}
                        <div className="grid grid-cols-4 gap-5">
                          <KpiCard
                            icon={Receipt}
                            label="Ventas"
                            value={kpiValues.ventas}
                            format="currency"
                            deltaPct={12.4}
                            hint="38 ventas durante los últimos 30 días"
                            tone="primary"
                          />
                          <KpiCard
                            icon={Wallet}
                            label="Abonos pendientes"
                            value={kpiValues.adeudos}
                            format="currency"
                            deltaPct={-4.8}
                            hint="Total de adeudos"
                            tone="rose"
                          />
                          <KpiCard
                            icon={PackageX}
                            label="Productos en stock"
                            value={kpiValues.stock}
                            format="number"
                            suffix="productos"
                            hint="12 con stock bajo"
                            tone="amber"
                          />
                          <KpiCard
                            icon={Wallet2}
                            label="Venta promedio"
                            value={kpiValues.promedio}
                            format="currency"
                            deltaPct={3.2}
                            hint="38 ventas durante los últimos 30 días"
                            tone="emerald"
                          />
                        </div>

                        {/* Mid row: chart + critical debts */}
                        <div className="grid grid-cols-3 gap-5">
                          <div className="col-span-2">
                            <LivelineSalesChart
                              data={MOCK_TIME_SERIES}
                              rangeLabel="Últimos 30 días"
                            />
                          </div>
                          <div>
                            <CriticalDebtsWidget data={MOCK_DEBTS} onSelectCliente={() => {}} />
                          </div>
                        </div>

                        {/* Bottom row: top products + donut */}
                        <div className="grid grid-cols-3 gap-5">
                          <div className="col-span-2">
                            <TopProductsTable data={MOCK_PRODUCTS} rangeLabel="30 días" />
                          </div>
                          <div>
                            <CategoryDonut data={MOCK_CATEGORIES} rangeLabel="30 días" />
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </Safari>
              </motion.div>

              {/* Floating notification card */}
              <motion.div
                variants={formItemVariants}
                className="absolute -bottom-5 -right-4 flex items-center gap-2.5 rounded-2xl bg-white p-3 pr-4 ring-1 ring-black/5 shadow-[0_20px_40px_-12px_rgba(3,19,56,0.5)]"
              >
                <span className="flex size-9 items-center justify-center rounded-xl bg-emerald-50">
                  <CheckCircle2 className="size-5 text-emerald-600" />
                </span>
                <div>
                  <p className="text-[11px] font-semibold text-slate-900">Venta registrada</p>
                  <p className="text-[10px] tabular-nums text-slate-500">
                    +$1,250 · hace un momento
                  </p>
                </div>
              </motion.div>
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
}

export default LoginPage;
