import { useState, useEffect, useRef, useCallback } from 'react';
import { useLocation, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import NumberFlow from '@number-flow/react';
import { Package, Plus, Search } from 'lucide-react';
import { toast } from 'sonner';
import { adminApi } from '../lib/api';
import { PRODUCT_TYPES } from '../lib/constants';
import Select from '../components/ui/Select';
import Skeleton from '../components/ui/Skeleton';
import ProductTable from '../components/ProductTable';
import ProductFormDrawer from '../components/admin/ProductFormDrawer';
import Pagination from '../components/admin/Pagination';

const PAGE_SIZE = 20;

const listVariants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.03 } },
};

function ProductListPage() {
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const urlProductoId = searchParams.get('producto');
  const [productos, setProductos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState(() => searchParams.get('q') || '');
  const [tipo, setTipo] = useState(() => searchParams.get('tipo') || null);
  const [debouncedSearch, setDebouncedSearch] = useState(() => searchParams.get('q') || '');
  const [retryCount, setRetryCount] = useState(0);
  const [page, setPage] = useState(() => {
    const p = parseInt(searchParams.get('page'), 10);
    return p > 1 ? p : 1;
  });
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  // Deep-link pendiente: si aterrizamos con ?producto=X, abrir drawer despues
  // de que la lista cargue, no inmediatamente al montar
  const [deepLinkPending, setDeepLinkPending] = useState(() =>
    Boolean(new URLSearchParams(location.search).get('producto')),
  );

  const handleEdit = (id) => {
    setEditingId(id);
    setDrawerOpen(true);
  };

  const handleCreate = () => {
    setEditingId(null);
    setDrawerOpen(true);
  };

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

  const handleDrawerOpenChange = (next) => {
    setDrawerOpen(next);
    if (!next && urlProductoId) mergeParams({ producto: null });
  };

  // Deep-link: abrir el drawer solo cuando la lista ya termino de cargar
  useEffect(() => {
    if (!deepLinkPending) return undefined;
    if (loading) return undefined;

    const parsed = Number(urlProductoId);
    if (Number.isNaN(parsed) || parsed <= 0) {
      setDeepLinkPending(false);
      return undefined;
    }

    const timer = setTimeout(() => {
      setEditingId(parsed);
      setDrawerOpen(true);
      setDeepLinkPending(false);
    }, 250);
    return () => clearTimeout(timer);
  }, [deepLinkPending, loading, urlProductoId]);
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
  }, [debouncedSearch, tipo]);

  // Sincronizar filtros activos a la URL (preserve ?producto= si está abierto)
  useEffect(() => {
    mergeParams({
      q: debouncedSearch || null,
      tipo,
      page: page > 1 ? page : null,
    });
  }, [debouncedSearch, tipo, page, mergeParams]);

  useEffect(() => {
    const controller = new AbortController();

    async function fetchProductos() {
      setLoading(true);
      setError('');

      const params = new URLSearchParams();
      params.set('limit', String(PAGE_SIZE));
      params.set('offset', String((page - 1) * PAGE_SIZE));
      if (debouncedSearch) params.set('search', debouncedSearch);
      if (tipo) params.set('tipo', tipo);

      const qs = params.toString();

      try {
        const res = await adminApi.get(`/productos${qs ? `?${qs}` : ''}`, {
          signal: controller.signal,
        });
        if (controller.signal.aborted) return;
        setProductos(res.data ?? []);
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
        setError(err.message || 'Error al cargar productos');
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    fetchProductos();
    return () => controller.abort();
  }, [debouncedSearch, tipo, retryCount, page]);

  const tipoOptions = [
    { value: null, label: 'Todos los tipos' },
    ...Object.entries(PRODUCT_TYPES).map(([value, label]) => ({ value, label })),
  ];

  return (
    <div className="rounded-2xl border border-slate-100 bg-white">
      {/* Card header */}
      <div className="flex flex-col gap-4 border-b border-slate-100 px-5 py-5 lg:flex-row lg:items-center lg:justify-between lg:px-6">
        <div className="flex items-center gap-3">
          <span className="flex size-9 items-center justify-center rounded-xl bg-primary-light text-primary">
            <Package className="size-4" />
          </span>
          <div>
            <h1 className="text-base font-bold text-slate-900">Productos</h1>
            <p className="inline-flex items-center gap-1 text-xs text-slate-500">
              {loading ? (
                <Skeleton className="inline-block h-3 w-5 rounded" />
              ) : (
                <NumberFlow value={pagination.total} />
              )}
              <span>
                {pagination.total === 1 ? 'producto en inventario' : 'productos en inventario'}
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
              placeholder="Buscar por nombre"
              className="h-10 w-full cursor-text rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 transition-[border-color,box-shadow] duration-150 ease-out focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>
          <div className="sm:w-44">
            <Select options={tipoOptions} value={tipo} onChange={setTipo} />
          </div>
          <button
            type="button"
            onClick={handleCreate}
            className="inline-flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-primary px-4 text-sm font-medium text-white transition-colors duration-150 ease-out hover:bg-primary-dark"
          >
            <Plus className="size-4" />
            Nuevo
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
                <Skeleton className="size-12 rounded-xl" />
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
        ) : productos.length === 0 ? (
          <motion.div
            key="empty"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="m-5 rounded-xl border border-dashed border-slate-200 bg-slate-50 px-6 py-12 text-center lg:m-6"
          >
            <p className="text-sm font-medium text-slate-700">
              {debouncedSearch || tipo
                ? 'Ningún producto coincide con los filtros'
                : 'Todavía no hay productos registrados'}
            </p>
            <p className="mt-1 text-sm text-slate-500">
              {debouncedSearch || tipo
                ? 'Prueba con otra búsqueda o quita algún filtro.'
                : 'Empieza agregando tu primer producto al inventario.'}
            </p>
            {!debouncedSearch && !tipo && (
              <button
                type="button"
                onClick={handleCreate}
                className="mt-4 inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-sm font-medium text-white transition-colors duration-150 ease-out hover:bg-primary-dark"
              >
                <Plus className="size-4" />
                Crear producto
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
          >
            <ProductTable
              productos={productos}
              onToggle={(id, nuevoOculto) => {
                setProductos((prev) =>
                  prev.map((p) => (p.id_producto === id ? { ...p, oculto: nuevoOculto } : p)),
                );
              }}
              onEdit={handleEdit}
            />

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

      <ProductFormDrawer
        open={drawerOpen}
        productId={editingId}
        onOpenChange={(next) => {
          handleDrawerOpenChange(next);
          if (!next) {
            setTimeout(() => setEditingId(null), 300);
          }
        }}
        onSaved={() => setRetryCount((c) => c + 1)}
      />
    </div>
  );
}

export default ProductListPage;
