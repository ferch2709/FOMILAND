import { useOutletContext } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import NumberFlow from '@number-flow/react';
import { X } from 'lucide-react';
import ProductCard from '../components/ProductCard';
import FacetDropdown from '../components/FacetDropdown';
import Skeleton from '../components/ui/Skeleton';
import { createEmptyFacetState, getCategoryLabel } from '../lib/catalog';
import {
  COLOREADO_OPTIONS,
  FOAMI_PERSONAJES,
  FOAMI_SIZES,
  FOAMI_TEMPORADAS,
  GRADOS,
  LIBRO_TIPOS,
} from '../lib/constants';

const gridVariants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.03 } },
};

const cardVariants = {
  hidden: { opacity: 0, y: 8 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.25, ease: [0.23, 1, 0.32, 1] },
  },
};

const FACET_GROUPS = {
  F: [
    {
      key: 'tamano',
      label: 'Tamaño',
      options: Object.entries(FOAMI_SIZES).map(([value, label]) => ({ value, label })),
    },
    {
      key: 'coloreado',
      label: 'Coloreado',
      options: Object.entries(COLOREADO_OPTIONS).map(([value, label]) => ({ value, label })),
    },
    {
      key: 'temporada',
      label: 'Temporada',
      options: FOAMI_TEMPORADAS.map((value) => ({ value, label: value })),
    },
    {
      key: 'personaje',
      label: 'Personaje',
      options: FOAMI_PERSONAJES.map((value) => ({ value, label: value })),
    },
  ],
  L: [
    {
      key: 'tipo_libro',
      label: 'Tipo',
      options: Object.entries(LIBRO_TIPOS).map(([value, label]) => ({ value, label })),
    },
    {
      key: 'grado',
      label: 'Grado',
      options: GRADOS.map((value) => ({ value: String(value), label: `${value}°` })),
    },
  ],
  D: [],
  M: [],
};

function CatalogListPage() {
  const {
    products,
    loading,
    error,
    activeType,
    page,
    selectedFacets,
    pagination,
    activeFacetCount,
    setRetryCount,
    setActiveType,
    setPage,
    setSelectedFacets,
    setSearch,
    onAddToCart,
  } = useOutletContext();

  const handleReset = () => {
    setSearch('');
    setActiveType(null);
    setSelectedFacets(createEmptyFacetState());
    setPage(1);
  };

  const handleToggleFacet = (groupKey, value) => {
    setSelectedFacets((prev) => {
      const current = prev[groupKey] || [];
      const nextValues = current.includes(value)
        ? current.filter((entry) => entry !== value)
        : [...current, value];
      return { ...prev, [groupKey]: nextValues };
    });
    setPage(1);
  };

  const handleClearFacets = () => {
    setSelectedFacets(createEmptyFacetState());
    setPage(1);
  };

  const totalPages = pagination.total > 0 ? Math.ceil(pagination.total / pagination.limit) : 1;
  const facetGroups = activeType ? FACET_GROUPS[activeType] || [] : [];

  return (
    <div className="flex flex-col py-6">
      <div className="content-container py-6">
        {/* Heading */}
        <div className="mb-6 flex items-baseline gap-3">
          <h1 className="text-balance text-2xl font-bold text-slate-900">
            {activeType ? getCategoryLabel(activeType) : 'Todo el catálogo'}
          </h1>
          {!loading && (
            <div className="inline-flex items-center gap-1 whitespace-nowrap text-sm text-slate-500">
              <NumberFlow value={pagination.total} />
              <span>{pagination.total === 1 ? 'producto' : 'productos'}</span>
            </div>
          )}
        </div>

        {/* Facets */}
        {facetGroups.length > 0 && (
          <div className="relative mb-8">
            <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pr-10 lg:pr-0">
              {facetGroups.map((group) => (
                <FacetDropdown
                  key={group.key}
                  label={group.label}
                  options={group.options}
                  selected={selectedFacets[group.key] || []}
                  onToggle={(value) => handleToggleFacet(group.key, value)}
                />
              ))}
              {activeFacetCount > 0 && (
                <button
                  type="button"
                  onClick={handleClearFacets}
                  className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-full px-3 py-1.5 text-xs font-medium text-slate-500 transition-colors duration-150 hover:text-slate-900"
                >
                  <X className="size-3.5" />
                  Limpiar
                </button>
              )}
            </div>
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 right-0 w-10 bg-gradient-to-l from-slate-50 to-transparent lg:hidden"
            />
          </div>
        )}

        {/* Product grid */}
        <AnimatePresence mode="wait" initial={false}>
          {loading ? (
            <motion.div
              key="loading"
              variants={gridVariants}
              initial="hidden"
              animate="show"
              exit={{ opacity: 0, transition: { duration: 0.15 } }}
              className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5"
            >
              {Array.from({ length: 20 }, (_, i) => (
                <motion.div key={i} variants={cardVariants}>
                  <Skeleton className="aspect-square w-full rounded-xl" />
                  <div className="mt-3 flex flex-col gap-2">
                    <Skeleton className="h-4 w-3/4 rounded" />
                    <Skeleton className="h-4 w-1/3 rounded" />
                  </div>
                </motion.div>
              ))}
            </motion.div>
          ) : error ? (
            <motion.div
              key="error"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="rounded-xl border border-red-200 bg-red-50 px-6 py-10 text-center"
            >
              <p className="text-sm text-red-600">
                No pudimos cargar el catálogo. Vuelve a intentarlo en un momento.
              </p>
              <button
                type="button"
                onClick={() => setRetryCount((c) => c + 1)}
                className="mt-3 cursor-pointer text-sm font-medium text-red-700 underline hover:no-underline"
              >
                Reintentar
              </button>
            </motion.div>
          ) : products.length === 0 ? (
            <motion.div
              key="empty"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="rounded-xl border border-dashed border-slate-300 bg-slate-50 px-6 py-10 text-center"
            >
              <p className="text-sm font-medium text-slate-700">
                No encontramos nada con esos filtros
              </p>
              <p className="mt-1 text-sm text-slate-500">
                Quita algunos filtros o cambia la búsqueda.
              </p>
              <button
                type="button"
                onClick={handleReset}
                className="mt-4 cursor-pointer text-sm font-medium text-primary hover:underline"
              >
                Limpiar filtros
              </button>
            </motion.div>
          ) : (
            <motion.div
              key={`grid-${page}`}
              variants={gridVariants}
              initial="hidden"
              animate="show"
              exit={{ opacity: 0, transition: { duration: 0.15 } }}
              className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5"
            >
              {products.map((product) => (
                <motion.div key={product.id_producto} variants={cardVariants}>
                  <ProductCard product={product} onAddToCart={onAddToCart} />
                </motion.div>
              ))}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Pagination */}
        {!loading && !error && pagination.total > pagination.limit && (
          <div className="mt-10 flex w-full items-center justify-center gap-4">
            <button
              type="button"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page <= 1}
              className="cursor-pointer rounded-lg border border-slate-200 px-4 py-2 text-sm text-slate-600 transition-[background-color,color,opacity] duration-150 ease-out hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Anterior
            </button>
            <span className="text-sm tabular-nums text-slate-500">
              Página {page} de {totalPages}
            </span>
            <button
              type="button"
              onClick={() => setPage((p) => p + 1)}
              disabled={!pagination.hasMore}
              className="cursor-pointer rounded-lg border border-slate-200 px-4 py-2 text-sm text-slate-600 transition-[background-color,color,opacity] duration-150 ease-out hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Siguiente
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default CatalogListPage;
