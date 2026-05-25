import { useState, useEffect, useRef, useCallback } from 'react';
import { useLocation, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import NumberFlow from '@number-flow/react';
import { Plus, Search, ShoppingCart, MoreHorizontal } from 'lucide-react';
import { toast } from 'sonner';
import { adminApi } from '../lib/api';
import { CurrencyAmount } from '../lib/currency';
import Select from '../components/ui/Select';
import Skeleton from '../components/ui/Skeleton';
import NewSaleDrawer from '../components/admin/NewSaleDrawer';
import VentaDetailDrawer from '../components/admin/VentaDetailDrawer';
import Pagination from '../components/admin/Pagination';

const PAGE_SIZE = 20;

const listVariants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.03 } },
};

const rowVariants = {
  hidden: { opacity: 0, y: 6 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.22, ease: [0.23, 1, 0.32, 1] },
  },
};

const dateFormatter = new Intl.DateTimeFormat('es-MX', {
  dateStyle: 'medium',
});

function SalesListPage() {
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const urlVentaId = searchParams.get('venta');
  const [ventas, setVentas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState(() => searchParams.get('q') || '');
  const [tipoPago, setTipoPago] = useState(() => searchParams.get('tipo_pago') || null);
  const [debouncedSearch, setDebouncedSearch] = useState(() => searchParams.get('q') || '');
  const [retryCount, setRetryCount] = useState(0);
  const [page, setPage] = useState(() => {
    const p = parseInt(searchParams.get('page'), 10);
    return p > 1 ? p : 1;
  });
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [detailVentaId, setDetailVentaId] = useState(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [initialDetailVenta] = useState(() => location.state?.preloadedVenta ?? null);
  // Deep-link pendiente: si aterrizamos con ?venta=X, abrir drawer despues
  // de que la lista cargue, no inmediatamente al montar
  const [deepLinkPending, setDeepLinkPending] = useState(() =>
    Boolean(new URLSearchParams(location.search).get('venta')),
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

  const handleDetailOpenChange = (next) => {
    setDetailOpen(next);
    if (!next && urlVentaId) mergeParams({ venta: null });
  };

  const openVentaDetail = (ventaId) => {
    setDetailVentaId(ventaId);
    setDetailOpen(true);
    mergeParams({ venta: String(ventaId) });
  };

  // Deep-link: abrir el drawer SOLO cuando la lista ya termino de cargar,
  // con un pequeno delay para que el usuario vea la seccion primero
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

  const [pagination, setPagination] = useState({
    total: 0,
    limit: PAGE_SIZE,
    offset: 0,
    hasMore: false,
  });

  const toastShown = useRef(false);
  useEffect(() => {
    if (location.state?.success && !toastShown.current) {
      toastShown.current = true;
      toast.success(location.state.success);
      window.history.replaceState({}, '');
    }
  }, [location.state]);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 300);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, tipoPago]);

  // Sincronizar filtros activos a la URL (preserve ?venta= si está abierto)
  useEffect(() => {
    mergeParams({
      q: debouncedSearch || null,
      tipo_pago: tipoPago,
      page: page > 1 ? page : null,
    });
  }, [debouncedSearch, tipoPago, page, mergeParams]);

  useEffect(() => {
    const controller = new AbortController();

    async function fetchVentas() {
      setLoading(true);
      setError('');

      const params = new URLSearchParams();
      params.set('limit', String(PAGE_SIZE));
      params.set('offset', String((page - 1) * PAGE_SIZE));
      if (debouncedSearch) params.set('search', debouncedSearch);
      if (tipoPago) params.set('tipo_pago', tipoPago);

      const qs = params.toString();

      try {
        const res = await adminApi.get(`/ventas${qs ? `?${qs}` : ''}`, {
          signal: controller.signal,
        });
        if (controller.signal.aborted) return;
        setVentas(res.data ?? []);
        setPagination(
          res.pagination ?? {
            total: res.data?.length ?? 0,
            limit: PAGE_SIZE,
            offset: (page - 1) * PAGE_SIZE,
            hasMore: false,
          },
        );
      } catch (err) {
        if (err?.name === 'AbortError' || controller.signal.aborted) return;
        setError(err.message || 'Error al cargar ventas');
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    fetchVentas();
    return () => controller.abort();
  }, [debouncedSearch, tipoPago, retryCount, page]);

  const tipoPagoOptions = [
    { value: null, label: 'Todos los pagos' },
    { value: 'C', label: 'Contado' },
    { value: 'A', label: 'Crédito' },
  ];

  return (
    <div className="rounded-2xl border border-slate-100 bg-white">
      {/* Card header */}
      <div className="flex flex-col gap-4 border-b border-slate-100 px-5 py-5 lg:flex-row lg:items-center lg:justify-between lg:px-6">
        <div className="flex items-center gap-3">
          <span className="flex size-9 items-center justify-center rounded-xl bg-primary-light text-primary">
            <ShoppingCart className="size-4" />
          </span>
          <div>
            <h1 className="text-base font-bold text-slate-900">Ventas</h1>
            <p className="inline-flex items-center gap-1 text-xs text-slate-500">
              {loading ? (
                <Skeleton className="inline-block h-3 w-5 rounded" />
              ) : (
                <NumberFlow value={pagination.total} />
              )}
              <span>{pagination.total === 1 ? 'venta registrada' : 'ventas registradas'}</span>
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
          <div className="sm:w-44">
            <Select options={tipoPagoOptions} value={tipoPago} onChange={setTipoPago} />
          </div>
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="inline-flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-primary px-4 text-sm font-medium text-white transition-colors duration-150 ease-out hover:bg-primary-dark"
          >
            <Plus className="size-4" />
            Nueva
          </button>
        </div>
      </div>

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
            {Array.from({ length: 6 }, (_, i) => (
              <div key={i} className="flex items-center gap-4">
                <Skeleton className="size-10 rounded-xl" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-3 w-1/3 rounded" />
                  <Skeleton className="h-3 w-1/4 rounded" />
                </div>
              </div>
            ))}
          </motion.div>
        ) : error ? (
          <motion.div
            key="error"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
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
        ) : ventas.length === 0 ? (
          <motion.div
            key="empty"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="m-5 rounded-xl border border-dashed border-slate-200 bg-slate-50 px-6 py-12 text-center lg:m-6"
          >
            <p className="text-sm font-medium text-slate-700">
              {debouncedSearch || tipoPago
                ? 'Ninguna venta coincide con los filtros'
                : 'Todavía no hay ventas registradas'}
            </p>
            <p className="mt-1 text-sm text-slate-500">
              {debouncedSearch || tipoPago
                ? 'Prueba con otra búsqueda o cambia el filtro de pago.'
                : 'Cuando registres una venta la vas a ver aquí.'}
            </p>
            {!debouncedSearch && !tipoPago && (
              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                className="mt-4 inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-sm font-medium text-white transition-colors duration-150 ease-out hover:bg-primary-dark"
              >
                <Plus className="size-4" />
                Registrar venta
              </button>
            )}
          </motion.div>
        ) : (
          <motion.div
            key="table"
            variants={listVariants}
            initial="hidden"
            animate="show"
            exit={{ opacity: 0, transition: { duration: 0.15 } }}
            className="no-scrollbar overflow-x-auto"
          >
            <table className="min-w-full">
              <thead>
                <tr className="border-b border-slate-100 text-left text-xs font-medium text-slate-500">
                  <th className="px-5 py-3 lg:px-6">Folio</th>
                  <th className="px-5 py-3">Cliente</th>
                  <th className="px-5 py-3">Fecha</th>
                  <th className="px-5 py-3">Tipo</th>
                  <th className="px-5 py-3">Estado</th>
                  <th className="px-5 py-3 text-right">Total</th>
                  <th aria-label="Acciones" className="w-12 px-5 py-3 text-right lg:px-6" />
                </tr>
              </thead>
              <tbody>
                {ventas.map((venta) => (
                  <motion.tr
                    key={venta.id_venta}
                    variants={rowVariants}
                    onClick={() => openVentaDetail(venta.id_venta)}
                    className="cursor-pointer border-b border-slate-50 last:border-0 transition-colors duration-150 ease-out hover:bg-slate-50/60"
                  >
                    <td className="px-5 py-4 text-sm font-medium tabular-nums text-slate-900 lg:px-6">
                      #{String(venta.id_venta).padStart(4, '0')}
                    </td>
                    <td className="px-5 py-4 text-sm text-slate-600">
                      {venta.cliente?.nombre || <span className="text-slate-300">Sin cliente</span>}
                    </td>
                    <td className="px-5 py-4 text-sm tabular-nums text-slate-600">
                      {venta.fecha ? (
                        dateFormatter.format(new Date(venta.fecha))
                      ) : (
                        <span className="text-slate-300">—</span>
                      )}
                    </td>
                    <td className="px-5 py-4">
                      {venta.tipo_pago === 'C' ? (
                        <span className="inline-flex items-center rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700">
                          Contado
                        </span>
                      ) : (
                        <span className="inline-flex items-center rounded-full bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-700">
                          Crédito
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-4">
                      {venta.tipo_pago === 'C' || Number(venta.saldo_pendiente) === 0 ? (
                        <span className="inline-flex items-center rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700">
                          Completado
                        </span>
                      ) : (
                        <span className="inline-flex items-center rounded-full bg-rose-50 px-2.5 py-1 text-xs font-medium text-rose-700">
                          Pendiente
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-4 text-right text-sm font-semibold tabular-nums text-slate-900">
                      <CurrencyAmount value={venta.total ?? 0} />
                    </td>
                    <td className="px-5 py-4 text-right lg:px-6">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          openVentaDetail(venta.id_venta);
                        }}
                        className="inline-flex size-8 cursor-pointer items-center justify-center rounded-lg text-slate-400 transition-colors duration-150 ease-out hover:bg-slate-100 hover:text-slate-700"
                        aria-label="Ver detalle"
                      >
                        <MoreHorizontal className="size-4" />
                      </button>
                    </td>
                  </motion.tr>
                ))}
              </tbody>
            </table>

            {/* Pagination footer */}
            <div className="border-t border-slate-100 px-5 py-4 lg:px-6">
              <Pagination
                page={page}
                totalPages={Math.max(1, Math.ceil(pagination.total / PAGE_SIZE))}
                onPageChange={setPage}
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <NewSaleDrawer
        open={drawerOpen}
        onOpenChange={setDrawerOpen}
        onCreated={() => setRetryCount((c) => c + 1)}
        onUpdated={() => setRetryCount((c) => c + 1)}
      />

      <VentaDetailDrawer
        open={detailOpen}
        onOpenChange={handleDetailOpenChange}
        ventaId={detailVentaId}
        initialVenta={initialDetailVenta}
        onUpdated={() => setRetryCount((c) => c + 1)}
        showEdit={false}
        showDelete={false}
      />
    </div>
  );
}

export default SalesListPage;
