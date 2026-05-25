import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import NumberFlow from '@number-flow/react';
import { Eye, Search, Users } from 'lucide-react';
import { adminApi } from '../../lib/api';
import { formatMxPhone } from '../../lib/phone';
import Skeleton from '../../components/ui/Skeleton';
import ClientDetailCard from '../../components/admin/ClientDetailCard';
import { CurrencyAmount } from '../../lib/currency';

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

function getInitials(nombre) {
  if (!nombre) return '?';
  const parts = nombre.trim().split(/\s+/);
  const first = parts[0]?.[0] || '';
  const second = parts[1]?.[0] || '';
  return (first + second).toUpperCase() || '?';
}

const AVATAR_COLORS = [
  'bg-rose-100 text-rose-600',
  'bg-amber-100 text-amber-600',
  'bg-emerald-100 text-emerald-600',
  'bg-sky-100 text-sky-600',
  'bg-violet-100 text-violet-600',
  'bg-fuchsia-100 text-fuchsia-600',
];

function getAvatarColor(id) {
  const index = Number(id) % AVATAR_COLORS.length;
  return AVATAR_COLORS[Math.abs(index)];
}

function ClientesListPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [clientes, setClientes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState(() => searchParams.get('q') || '');
  const [debouncedSearch, setDebouncedSearch] = useState(() => searchParams.get('q') || '');
  const [retryCount, setRetryCount] = useState(0);
  const [selectedClient, setSelectedClient] = useState(null);
  const [detailOpen, setDetailOpen] = useState(false);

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

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 300);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    mergeParams({ q: debouncedSearch || null });
  }, [debouncedSearch, mergeParams]);

  useEffect(() => {
    const controller = new AbortController();

    async function fetchClientes() {
      setLoading(true);
      setError('');

      const params = new URLSearchParams();
      if (debouncedSearch) params.set('q', debouncedSearch);
      params.set('with_saldo', 'true');
      const qs = `?${params.toString()}`;

      try {
        const res = await adminApi.get(`/clientes${qs}`, { signal: controller.signal });
        if (controller.signal.aborted) return;
        setClientes(res.data ?? []);
      } catch (err) {
        if (err?.name === 'AbortError' || controller.signal.aborted) return;
        setError(err.message || 'Error al cargar clientes');
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    fetchClientes();
    return () => controller.abort();
  }, [debouncedSearch, retryCount]);

  return (
    <div className="rounded-2xl border border-slate-100 bg-white">
      {/* Card header */}
      <div className="flex flex-col gap-4 border-b border-slate-100 px-5 py-5 sm:flex-row sm:items-center sm:justify-between lg:px-6">
        <div className="flex items-center gap-3">
          <span className="flex size-9 items-center justify-center rounded-xl bg-primary-light text-primary">
            <Users className="size-4" />
          </span>
          <div>
            <h1 className="text-base font-bold text-slate-900">Clientes</h1>
            <p className="inline-flex items-center gap-1 text-xs text-slate-500">
              {loading ? (
                <Skeleton className="inline-block h-3 w-5 rounded" />
              ) : (
                <NumberFlow value={clientes.length} />
              )}
              <span>{clientes.length === 1 ? 'cliente' : 'clientes'}</span>
            </p>
          </div>
        </div>

        <div className="relative w-full sm:max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por nombre, correo o teléfono"
            className="h-10 w-full cursor-text rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 transition-[border-color,box-shadow] duration-150 ease-out focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
          />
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
                <Skeleton className="size-10 rounded-full" />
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
            <p className="text-sm text-red-600">No pudimos cargar los clientes.</p>
            <button
              type="button"
              onClick={() => setRetryCount((c) => c + 1)}
              className="mt-3 cursor-pointer text-sm font-medium text-red-700 underline hover:no-underline"
            >
              Reintentar
            </button>
          </motion.div>
        ) : clientes.length === 0 ? (
          <motion.div
            key="empty"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="m-5 rounded-xl border border-dashed border-slate-200 bg-slate-50 px-6 py-12 text-center lg:m-6"
          >
            <p className="text-sm font-medium text-slate-700">
              {debouncedSearch
                ? 'Ningún cliente coincide con la búsqueda'
                : 'Todavía no hay clientes registrados'}
            </p>
            <p className="mt-1 text-sm text-slate-500">
              {debouncedSearch
                ? 'Prueba con otro nombre o correo.'
                : 'Cuando agregues clientes los vas a ver aquí.'}
            </p>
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
                  <th className="px-5 py-3 lg:px-6">Nombre</th>
                  <th className="hidden px-5 py-3 md:table-cell">Correo</th>
                  <th className="hidden px-5 py-3 sm:table-cell">Teléfono</th>
                  <th className="hidden px-5 py-3 lg:table-cell">Escuela</th>
                  <th className="px-5 py-3 text-right">Adeudo</th>
                  <th className="hidden px-5 py-3 sm:table-cell">Estado</th>
                  <th aria-label="Acciones" className="w-12 px-5 py-3 lg:px-6" />
                </tr>
              </thead>
              <tbody>
                {clientes.map((cliente) => (
                  <motion.tr
                    key={cliente.id_cliente}
                    variants={rowVariants}
                    onClick={() => {
                      setSelectedClient(cliente);
                      setDetailOpen(true);
                    }}
                    className="cursor-pointer border-b border-slate-50 last:border-0 transition-colors duration-150 ease-out hover:bg-slate-50/60"
                  >
                    <td className="px-5 py-4 lg:px-6">
                      <div className="flex items-center gap-3">
                        <div
                          className={`flex size-10 items-center justify-center rounded-full text-sm font-semibold ${getAvatarColor(cliente.id_cliente)}`}
                        >
                          {getInitials(cliente.nombre)}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-slate-900">
                            {cliente.nombre || 'Sin nombre'}
                          </p>
                          <p className="text-xs text-slate-400">
                            ID #{String(cliente.id_cliente).padStart(4, '0')}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="hidden px-5 py-4 text-sm text-slate-600 md:table-cell">
                      {cliente.email || <span className="text-slate-300">—</span>}
                    </td>
                    <td className="hidden px-5 py-4 text-sm tabular-nums text-slate-600 sm:table-cell">
                      {cliente.telefono ? (
                        formatMxPhone(cliente.telefono)
                      ) : (
                        <span className="text-slate-300">—</span>
                      )}
                    </td>
                    <td className="hidden px-5 py-4 text-sm text-slate-600 lg:table-cell">
                      {cliente.escuela || <span className="text-slate-300">—</span>}
                    </td>
                    <td className="px-5 py-4 text-right text-sm tabular-nums">
                      {Number(cliente.saldo_pendiente) > 0 ? (
                        <CurrencyAmount
                          value={cliente.saldo_pendiente}
                          className="font-semibold text-rose-600"
                        />
                      ) : (
                        <span className="text-slate-300">—</span>
                      )}
                    </td>
                    <td className="hidden px-5 py-4 sm:table-cell">
                      {cliente.frecuente ? (
                        <span className="inline-flex items-center rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700">
                          Frecuente
                        </span>
                      ) : (
                        <span className="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-500">
                          Nuevo
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-4 text-right lg:px-6">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedClient(cliente);
                          setDetailOpen(true);
                        }}
                        className="inline-flex size-8 cursor-pointer items-center justify-center rounded-lg text-slate-400 transition-colors duration-150 ease-out hover:bg-slate-100 hover:text-slate-700"
                        aria-label="Ver detalle"
                      >
                        <Eye className="size-4" />
                      </button>
                    </td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </motion.div>
        )}
      </AnimatePresence>

      <ClientDetailCard
        cliente={selectedClient}
        open={detailOpen}
        onOpenChange={(next) => {
          setDetailOpen(next);
          if (!next) {
            setTimeout(() => setSelectedClient(null), 200);
          }
        }}
        onUpdated={(updatedCliente) => {
          setClientes((prev) =>
            prev.map((c) =>
              c.id_cliente === updatedCliente.id_cliente ? { ...c, ...updatedCliente } : c,
            ),
          );
          setSelectedClient((prev) => (prev ? { ...prev, ...updatedCliente } : prev));
        }}
        onClientNotFound={() => {
          setDetailOpen(false);
          setTimeout(() => {
            setSelectedClient(null);
            setRetryCount((c) => c + 1);
          }, 200);
        }}
        onVentaSelect={async (ventaId) => {
          // 1. Cerrar drawer del cliente (dispara exit animation de 300ms)
          setDetailOpen(false);
          // 2. Pre-fetch la venta en paralelo con la animacion de cierre
          //    para que el drawer de venta aparezca ya con datos, sin flash en blanco
          let preloadedVenta = null;
          try {
            const res = await adminApi.get(`/ventas/${ventaId}`);
            preloadedVenta = res.data;
          } catch {
            // Si falla, seguimos igual y el drawer hace su propio fetch con skeleton
          }
          // 3. Esperar a que termine la animacion antes de navegar
          setTimeout(() => {
            navigate(`/admin/ventas?venta=${ventaId}`, {
              state: { preloadedVenta },
            });
          }, 320);
        }}
      />
    </div>
  );
}

export default ClientesListPage;
