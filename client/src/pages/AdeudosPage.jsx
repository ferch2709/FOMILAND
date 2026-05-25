import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import NumberFlow from '@number-flow/react';
import { CalendarDays, ChevronLeft, ChevronRight, LayoutList, Search, Wallet } from 'lucide-react';
import { adminApi } from '../lib/api';
import { formatMxPhone } from '../lib/phone';
import Skeleton from '../components/ui/Skeleton';
import VentaDetailDrawer from '../components/admin/VentaDetailDrawer';
import { cn } from '../lib/cn';
import { CurrencyAmount } from '../lib/currency';

const dateFormatter = new Intl.DateTimeFormat('es-MX', {
  dateStyle: 'medium',
  timeStyle: 'short',
});

function getInitials(name) {
  if (!name) return '?';
  const parts = name.trim().split(/\s+/).slice(0, 2);
  return parts.map((p) => p[0]?.toUpperCase() || '').join('');
}

function getAvatarColor(id) {
  const colors = [
    'bg-sky-100 text-sky-700',
    'bg-emerald-100 text-emerald-700',
    'bg-violet-100 text-violet-700',
    'bg-amber-100 text-amber-700',
    'bg-rose-100 text-rose-700',
  ];
  return colors[Number(id) % colors.length];
}

const DAY_LABELS = ['Do', 'Lu', 'Ma', 'Mi', 'Ju', 'Vi', 'Sa'];

function toDayKey(date) {
  const d = new Date(date);
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, '0'),
    String(d.getDate()).padStart(2, '0'),
  ].join('-');
}

const slideVariants = {
  enter: (dir) => ({ x: dir >= 0 ? '55%' : '-55%', opacity: 0 }),
  center: { x: 0, opacity: 1 },
  exit: (dir) => ({ x: dir >= 0 ? '-55%' : '55%', opacity: 0 }),
};

function CalendarView({ adeudos, onOpenVenta }) {
  const [calMonth, setCalMonth] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });
  const [selectedDay, setSelectedDay] = useState(null);
  const [direction, setDirection] = useState(1);

  const eventsByDay = useMemo(() => {
    const map = {};
    for (const cliente of adeudos) {
      for (const venta of cliente.ventas) {
        if (!venta.fecha) continue;
        const key = toDayKey(venta.fecha);
        if (!map[key]) map[key] = [];
        map[key].push({ cliente, venta });
      }
    }
    return map;
  }, [adeudos]);

  const year = calMonth.getFullYear();
  const monthIdx = calMonth.getMonth();
  const daysInMonth = new Date(year, monthIdx + 1, 0).getDate();
  const firstDayOffset = new Date(year, monthIdx, 1).getDay();
  const todayKey = toDayKey(new Date());
  const rawMonth = calMonth.toLocaleDateString('es-MX', { month: 'long', year: 'numeric' });
  const monthName = rawMonth.charAt(0).toUpperCase() + rawMonth.slice(1);

  const selectedEvents = selectedDay ? (eventsByDay[selectedDay] ?? []) : [];

  function goToPrev() {
    setDirection(-1);
    setSelectedDay(null);
    setCalMonth(new Date(year, monthIdx - 1, 1));
  }
  function goToNext() {
    setDirection(1);
    setSelectedDay(null);
    setCalMonth(new Date(year, monthIdx + 1, 1));
  }

  return (
    <div>
      {/* Month navigation */}
      <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 lg:px-6">
        <button
          type="button"
          onClick={goToPrev}
          className="flex size-8 cursor-pointer items-center justify-center rounded-lg text-slate-500 transition-colors duration-150 hover:bg-slate-100"
          aria-label="Mes anterior"
        >
          <ChevronLeft className="size-4" />
        </button>
        <p className="text-sm font-semibold text-slate-900">{monthName}</p>
        <button
          type="button"
          onClick={goToNext}
          className="flex size-8 cursor-pointer items-center justify-center rounded-lg text-slate-500 transition-colors duration-150 hover:bg-slate-100"
          aria-label="Mes siguiente"
        >
          <ChevronRight className="size-4" />
        </button>
      </div>

      {/* Grid */}
      <div className="px-5 py-4 md:py-6 lg:px-6">
        {/* Day-of-week headers: static */}
        <div className="mb-1 grid grid-cols-7 text-center">
          {DAY_LABELS.map((d) => (
            <div key={d} className="py-2 text-xs font-semibold text-slate-400 sm:py-3">
              {d}
            </div>
          ))}
        </div>

        {/* Animated month grid */}
        <div className="relative overflow-hidden">
          <AnimatePresence mode="wait" custom={direction}>
            <motion.div
              key={`${year}-${monthIdx}`}
              custom={direction}
              variants={slideVariants}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }}
              className="grid grid-cols-7"
            >
              {Array.from({ length: firstDayOffset }, (_, i) => (
                <div key={`e-${i}`} />
              ))}
              {Array.from({ length: daysInMonth }, (_, i) => {
                const day = i + 1;
                const key = `${year}-${String(monthIdx + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
                const events = eventsByDay[key] ?? [];
                const hasEvents = events.length > 0;
                const isToday = key === todayKey;
                const isSelected = key === selectedDay;

                return (
                  <button
                    key={day}
                    type="button"
                    onClick={() => setSelectedDay(isSelected ? null : key)}
                    className={cn(
                      'relative flex w-full cursor-pointer flex-col items-center justify-center rounded-xl py-3 text-sm transition-colors duration-150 ease-out sm:py-4 md:py-5',
                      isSelected && 'bg-rose-500',
                      !isSelected && hasEvents && 'hover:bg-rose-50',
                      !isSelected && !hasEvents && 'hover:bg-slate-50',
                      isToday && !isSelected && 'ring-2 ring-inset ring-primary',
                    )}
                  >
                    <span
                      className={cn(
                        'font-medium leading-none sm:text-base',
                        isSelected && 'text-white',
                        !isSelected && hasEvents && 'text-rose-700',
                        !isSelected && !hasEvents && 'text-slate-700',
                      )}
                    >
                      {day}
                    </span>
                    {hasEvents && (
                      <span
                        className={cn(
                          'mt-1 flex size-4 items-center justify-center rounded-full text-[9px] font-bold leading-none',
                          isSelected ? 'bg-white/25 text-white' : 'bg-rose-100 text-rose-600',
                        )}
                      >
                        {events.length}
                      </span>
                    )}
                  </button>
                );
              })}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      {/* Selected day panel */}
      <AnimatePresence initial={false}>
        {selectedDay && (
          <motion.div
            key={selectedDay}
            initial={{ opacity: 0, height: 0 }}
            animate={{
              opacity: 1,
              height: 'auto',
              transition: { duration: 0.22, ease: [0.23, 1, 0.32, 1] },
            }}
            exit={{
              opacity: 0,
              height: 0,
              transition: { duration: 0.16, ease: [0.23, 1, 0.32, 1] },
            }}
            className="overflow-hidden border-t border-slate-100"
          >
            <div className="px-5 pb-1 pt-3 lg:px-6">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                {new Date(`${selectedDay}T12:00:00`).toLocaleDateString('es-MX', {
                  weekday: 'long',
                  day: 'numeric',
                  month: 'long',
                })}
              </p>
            </div>
            {selectedEvents.length === 0 ? (
              <p className="px-5 pb-4 pt-2 text-sm text-slate-400 lg:px-6">
                Sin adeudos registrados este día.
              </p>
            ) : (
              <ul className="divide-y divide-slate-100 pb-2">
                {selectedEvents.map(({ cliente, venta }) => (
                  <li key={venta.id_venta}>
                    <button
                      type="button"
                      data-no-press
                      onClick={() => onOpenVenta(venta.id_venta)}
                      className="flex w-full cursor-pointer items-center gap-3 px-5 py-3 text-left transition-colors duration-150 hover:bg-slate-50/60 lg:px-6"
                    >
                      <div
                        className={cn(
                          'flex size-8 shrink-0 items-center justify-center rounded-full text-xs font-semibold',
                          getAvatarColor(cliente.id_cliente),
                        )}
                      >
                        {getInitials(cliente.nombre)}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-slate-900">
                          {cliente.nombre || 'Sin nombre'}
                        </p>
                        <p className="text-xs text-slate-500">
                          Venta #{String(venta.id_venta).padStart(4, '0')}
                        </p>
                      </div>
                      <div className="flex flex-col items-end">
                        <span className="text-[10px] font-medium text-slate-400">Pendiente</span>
                        <CurrencyAmount
                          value={venta.saldo}
                          className="text-sm font-semibold tabular-nums text-rose-600"
                        />
                      </div>
                      <ChevronRight className="size-4 text-slate-400" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function AdeudosPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const urlVentaId = searchParams.get('venta');
  const [adeudos, setAdeudos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState(() => searchParams.get('q') || '');
  const [debouncedSearch, setDebouncedSearch] = useState(() => searchParams.get('q') || '');
  const [retryCount, setRetryCount] = useState(0);
  const [expanded, setExpanded] = useState(new Set());
  const [detailVentaId, setDetailVentaId] = useState(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [view, setView] = useState(() => {
    const v = searchParams.get('view');
    if (v === 'calendar' || v === 'list') return v;
    const stored = localStorage.getItem('adeudos_view');
    return stored === 'calendar' ? 'calendar' : 'list';
  });
  // Deep-link: abrir el drawer cuando aterrizamos con ?venta=X y ya cargo la lista
  const [deepLinkPending, setDeepLinkPending] = useState(() =>
    Boolean(new URLSearchParams(window.location.search).get('venta')),
  );

  const mergeParams = useCallback(
    (updates) =>
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          Object.entries(updates).forEach(([k, v]) => {
            if (v === null || v === undefined || v === '') next.delete(k);
            else next.set(k, String(v));
          });
          return next;
        },
        { replace: true },
      ),
    [setSearchParams],
  );

  function openVentaDetail(ventaId) {
    setDetailVentaId(ventaId);
    setDetailOpen(true);
    mergeParams({ venta: String(ventaId) });
  }

  // Deep-link: abrir drawer solo cuando la lista ya termino de cargar
  useEffect(() => {
    if (!deepLinkPending) return undefined;
    if (loading) return undefined;

    const parsed = Number(urlVentaId);
    if (Number.isNaN(parsed) || parsed <= 0) {
      setDeepLinkPending(false);
      return undefined;
    }

    const timer = setTimeout(() => {
      setDetailVentaId(parsed);
      setDetailOpen(true);
      setDeepLinkPending(false);
    }, 250);
    return () => clearTimeout(timer);
  }, [deepLinkPending, loading, urlVentaId]);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search.trim()), 300);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    mergeParams({ q: debouncedSearch || null, view: view !== 'list' ? view : null });
  }, [debouncedSearch, view, mergeParams]);

  useEffect(() => {
    const controller = new AbortController();

    async function fetchAdeudos() {
      setLoading(true);
      setError('');

      const qs = debouncedSearch ? `?q=${encodeURIComponent(debouncedSearch)}` : '';
      try {
        const res = await adminApi.get(`/adeudos${qs}`, { signal: controller.signal });
        if (controller.signal.aborted) return;
        setAdeudos(res.data ?? []);
      } catch (err) {
        if (err?.name === 'AbortError' || controller.signal.aborted) return;
        setError(err.message || 'Error al cargar adeudos');
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    fetchAdeudos();
    return () => controller.abort();
  }, [debouncedSearch, retryCount]);

  const totalGlobal = adeudos.reduce((sum, a) => sum + Number(a.saldo_total), 0);

  function toggleRow(id) {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  return (
    <div className="rounded-2xl border border-slate-100 bg-white">
      {/* Card header */}
      <div className="flex flex-col gap-4 border-b border-slate-100 px-5 py-5 sm:flex-row sm:items-center sm:justify-between lg:px-6">
        <div className="flex items-center gap-3">
          <span className="flex size-9 items-center justify-center rounded-xl bg-primary-light text-primary">
            <Wallet className="size-4" />
          </span>
          <div>
            <h1 className="text-base font-bold text-slate-900">Adeudos</h1>
            <p className="inline-flex items-center gap-1 text-xs text-slate-500">
              {loading ? (
                <Skeleton className="inline-block h-3 w-5 rounded" />
              ) : (
                <NumberFlow value={adeudos.length} />
              )}
              <span>
                {adeudos.length === 1
                  ? 'cliente con saldo pendiente'
                  : 'clientes con saldo pendiente'}
              </span>
            </p>
          </div>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <div className="relative sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar por cliente"
              className="h-10 w-full cursor-text rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 transition-[border-color,box-shadow] duration-150 ease-out focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>
          <div className="flex items-center rounded-xl border border-slate-200 bg-slate-50 p-1">
            {[
              { v: 'list', Icon: LayoutList, label: 'Vista lista' },
              { v: 'calendar', Icon: CalendarDays, label: 'Vista calendario' },
            ].map(({ v, Icon, label }) => (
              <button
                key={v}
                type="button"
                onClick={() => {
                  setView(v);
                  localStorage.setItem('adeudos_view', v);
                }}
                aria-label={label}
                className={cn(
                  'relative flex size-8 cursor-pointer items-center justify-center rounded-lg',
                  view === v ? 'text-slate-900' : 'text-slate-400 hover:text-slate-600',
                )}
              >
                {view === v && (
                  <motion.span
                    layoutId="view-toggle-indicator"
                    className="absolute inset-0 rounded-lg bg-white shadow-sm"
                    transition={{ type: 'spring', stiffness: 500, damping: 40, mass: 0.8 }}
                  />
                )}
                <Icon className="relative z-10 size-4" />
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Global summary */}
      {!loading && !error && adeudos.length > 0 && (
        <div className="flex items-end justify-between gap-4 border-b border-slate-100 bg-slate-50/60 px-5 py-4 lg:px-6">
          <div>
            <p className="text-sm font-semibold text-slate-900">Saldo total pendiente</p>
            <p className="mt-1 text-xs text-slate-500">
              Suma de todos los clientes con saldo a favor de Fomiver
            </p>
          </div>
          <CurrencyAmount
            value={totalGlobal}
            className="text-2xl font-bold tabular-nums text-rose-600"
          />
        </div>
      )}

      {/* Content */}
      <AnimatePresence mode="wait" initial={false}>
        {loading ? (
          <motion.div
            key="loading"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            className="space-y-3 p-5 lg:p-6"
          >
            {Array.from({ length: 5 }, (_, i) => (
              <div key={i} className="flex items-center gap-4">
                <Skeleton className="size-10 rounded-full" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-3 w-1/3 rounded" />
                  <Skeleton className="h-3 w-1/5 rounded" />
                </div>
                <Skeleton className="h-4 w-24 rounded" />
              </div>
            ))}
          </motion.div>
        ) : error ? (
          <motion.div
            key="error"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            className="m-5 rounded-xl border border-red-200 bg-red-50 px-6 py-10 text-center lg:m-6"
          >
            <p className="text-sm text-red-600">{error}</p>
            <button
              type="button"
              onClick={() => setRetryCount((c) => c + 1)}
              className="mt-3 cursor-pointer text-sm font-medium text-red-700 underline hover:no-underline"
            >
              Reintentar
            </button>
          </motion.div>
        ) : adeudos.length === 0 ? (
          <motion.div
            key="empty"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            className="m-5 rounded-xl border border-dashed border-slate-200 bg-slate-50 px-6 py-12 text-center lg:m-6"
          >
            <p className="text-sm font-medium text-slate-700">
              {debouncedSearch
                ? 'Ningún cliente coincide con la búsqueda'
                : 'Todos los clientes están al corriente'}
            </p>
            <p className="mt-1 text-sm text-slate-500">
              {debouncedSearch
                ? 'Prueba con otro nombre o correo.'
                : 'Cuando alguien tenga saldo pendiente lo vas a ver aquí.'}
            </p>
          </motion.div>
        ) : view === 'calendar' ? (
          <motion.div
            key="calendar"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
          >
            <CalendarView adeudos={adeudos} onOpenVenta={openVentaDetail} />
          </motion.div>
        ) : (
          <motion.div
            key="data"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="divide-y divide-slate-100"
          >
            {adeudos.map((cliente) => {
              const isExpanded = expanded.has(cliente.id_cliente);
              return (
                <div key={cliente.id_cliente}>
                  <button
                    type="button"
                    data-no-press
                    onClick={() => toggleRow(cliente.id_cliente)}
                    className="flex w-full cursor-pointer items-center gap-4 px-5 py-4 text-left transition-colors duration-150 ease-out hover:bg-slate-50/60 lg:px-6"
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
                        {cliente.ventas_pendientes}{' '}
                        {cliente.ventas_pendientes === 1 ? 'venta pendiente' : 'ventas pendientes'}
                        {cliente.telefono ? ` · ${formatMxPhone(cliente.telefono)}` : ''}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="flex flex-col items-end">
                        <span className="text-[10px] font-medium text-slate-400">Adeuda</span>
                        <CurrencyAmount
                          value={cliente.saldo_total}
                          className="text-base font-bold tabular-nums text-rose-600"
                        />
                      </div>
                      <ChevronRight
                        className={cn(
                          'size-4 text-slate-400 transition-transform duration-200 ease-[cubic-bezier(0.23,1,0.32,1)]',
                          isExpanded && 'rotate-90',
                        )}
                      />
                    </div>
                  </button>

                  <AnimatePresence initial={false}>
                    {isExpanded && (
                      <motion.div
                        key="expansion"
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{
                          opacity: 0,
                          height: 0,
                          transition: { duration: 0.18, ease: [0.23, 1, 0.32, 1] },
                        }}
                        transition={{ duration: 0.24, ease: [0.23, 1, 0.32, 1] }}
                        className="overflow-hidden bg-slate-50/40"
                      >
                        <ul className="divide-y divide-slate-100 px-5 pb-4 pl-[4.25rem] lg:px-6 lg:pl-[4.75rem]">
                          {cliente.ventas.map((venta, ventaIndex) => {
                            const isLast = ventaIndex === cliente.ventas.length - 1;
                            return (
                              <motion.li
                                key={venta.id_venta}
                                initial={{ opacity: 0, y: 4 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{
                                  duration: 0.2,
                                  ease: [0.23, 1, 0.32, 1],
                                  delay: 0.05 + ventaIndex * 0.04,
                                }}
                                className="relative py-3"
                              >
                                {/* Tree connector: vertical trunk segment */}
                                <div
                                  className={cn(
                                    'pointer-events-none absolute -left-7 top-0 w-px bg-slate-200 lg:-left-8',
                                    isLast ? 'h-1/2' : 'h-full',
                                  )}
                                />
                                {/* Tree connector: horizontal branch */}
                                <div className="pointer-events-none absolute -left-7 top-1/2 h-px w-6 bg-slate-200 lg:-left-8 lg:w-7" />
                                <button
                                  type="button"
                                  data-no-press
                                  onClick={() => openVentaDetail(venta.id_venta)}
                                  className="flex w-full cursor-pointer items-center gap-3 text-left transition-opacity duration-150 ease-out active:opacity-70"
                                >
                                  <div className="min-w-0 flex-1">
                                    <p className="text-sm font-semibold text-slate-900 tabular-nums">
                                      Venta #{String(venta.id_venta).padStart(4, '0')}
                                    </p>
                                    <p className="mt-0.5 inline-flex flex-wrap items-center gap-x-1 text-xs text-slate-500">
                                      {venta.fecha
                                        ? dateFormatter.format(new Date(venta.fecha))
                                        : '—'}
                                      <span>· Total</span>
                                      <CurrencyAmount
                                        value={venta.total}
                                        className="tabular-nums"
                                      />
                                      <span>· Abonado</span>
                                      <CurrencyAmount
                                        value={venta.abonado}
                                        className="tabular-nums text-emerald-600"
                                      />
                                    </p>
                                  </div>
                                  <div className="flex flex-col items-end">
                                    <span className="text-[10px] font-medium text-slate-400">
                                      Pendiente
                                    </span>
                                    <CurrencyAmount
                                      value={venta.saldo}
                                      className="text-sm font-semibold tabular-nums text-rose-600"
                                    />
                                  </div>
                                  <ChevronRight className="size-4 text-slate-400" />
                                </button>
                              </motion.li>
                            );
                          })}
                        </ul>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>

      <VentaDetailDrawer
        open={detailOpen}
        onOpenChange={(next) => {
          setDetailOpen(next);
          if (!next) {
            if (urlVentaId) mergeParams({ venta: null });
            setTimeout(() => setDetailVentaId(null), 300);
          }
        }}
        ventaId={detailVentaId}
        showEdit={false}
        showDelete={false}
        onUpdated={() => setRetryCount((c) => c + 1)}
      />
    </div>
  );
}

export default AdeudosPage;
