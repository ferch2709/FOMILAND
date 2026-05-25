import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Dialog } from '@base-ui-components/react/dialog';
import { ChevronRight, ImageOff, Loader2, Search, X } from 'lucide-react';
import { publicApi } from '../lib/api';
import { formatPrice, getCategoryLabel, getProductSlug } from '../lib/catalog';
import { cn } from '../lib/cn';

function MobileSearchDrawer({ open, onClose, onSearch }) {
  const navigate = useNavigate();
  const inputRef = useRef(null);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchError, setSearchError] = useState(false);

  // Reset state and focus input when drawer opens
  useEffect(() => {
    if (!open) {
      setQuery('');
      setResults([]);
      setSearchError(false);
      return undefined;
    }
    // Delay lets the Base UI animation start before the keyboard appears
    const t = setTimeout(() => inputRef.current?.focus(), 100);
    return () => clearTimeout(t);
  }, [open]);

  // Debounced live search
  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      setResults([]);
      setSearchError(false);
      setLoading(false);
      return undefined;
    }

    setLoading(true);
    setSearchError(false);
    const t = setTimeout(async () => {
      try {
        const params = new URLSearchParams({ search: trimmed, limit: '8' });
        const res = await publicApi.get(`/catalogo?${params}`);
        setResults(res.data ?? []);
      } catch {
        setResults([]);
        setSearchError(true);
      } finally {
        setLoading(false);
      }
    }, 250);

    return () => clearTimeout(t);
  }, [query]);

  const handleSubmit = (e) => {
    e?.preventDefault();
    if (!query.trim()) return;
    onSearch(query.trim());
    navigate('/productos');
    onClose();
  };

  const handleSelectProduct = (product) => {
    navigate(`/producto/${getProductSlug(product)}`);
    onClose();
  };

  const handleClear = () => {
    setQuery('');
    setResults([]);
    inputRef.current?.focus();
  };

  return (
    <Dialog.Root
      open={open}
      onOpenChange={(isOpen) => {
        if (!isOpen) onClose();
      }}
    >
      <Dialog.Portal>
        <Dialog.Backdrop
          className={cn(
            'fixed inset-0 z-[55] bg-slate-950/40',
            'transition-opacity duration-200 ease-out',
            'data-[starting-style]:opacity-0 data-[ending-style]:opacity-0',
          )}
        />
        <Dialog.Popup
          className={cn(
            'fixed inset-x-0 bottom-0 z-[60] flex h-[96dvh] flex-col rounded-t-3xl bg-white shadow-2xl outline-none',
            'transition-transform duration-300 ease-drawer',
            'data-[starting-style]:translate-y-full data-[ending-style]:translate-y-full',
          )}
        >
          {/* Drag handle */}
          <div
            aria-hidden="true"
            className="absolute left-1/2 top-2 h-1 w-10 -translate-x-1/2 rounded-full bg-slate-200"
          />

          {/* Header */}
          <div className="flex items-center justify-between border-b border-slate-100 px-5 pb-4 pt-5">
            <Dialog.Title className="text-lg font-semibold text-slate-900">Buscar</Dialog.Title>
            <button
              type="button"
              onClick={onClose}
              className="inline-flex size-8 cursor-pointer items-center justify-center rounded-full text-slate-500 transition-colors duration-150 ease-out hover:bg-slate-100"
              aria-label="Cerrar búsqueda"
            >
              <X className="size-4" />
            </button>
          </div>

          {/* Search bar */}
          <form onSubmit={handleSubmit} className="border-b border-slate-100 px-5 py-4">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
              <input
                ref={inputRef}
                type="search"
                inputMode="search"
                enterKeyHint="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Busca productos, personajes..."
                className="w-full cursor-text rounded-full border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-10 text-sm text-slate-900 placeholder:text-slate-400 transition-[border-color,box-shadow] duration-150 ease-out focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 [&::-webkit-search-cancel-button]:hidden"
              />
              {query && (
                <button
                  type="button"
                  onClick={handleClear}
                  className="absolute right-2 top-1/2 flex size-7 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-slate-400 transition-colors duration-150 ease-out hover:bg-slate-100 hover:text-slate-600"
                  aria-label="Limpiar búsqueda"
                >
                  <X className="size-4" />
                </button>
              )}
            </div>
          </form>

          {/* Body */}
          <div className="no-scrollbar flex-1 overflow-y-auto">
            {/* Loading */}
            {loading && (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="size-5 animate-spin text-slate-400" />
              </div>
            )}

            {/* Empty query hint */}
            {!loading && !query.trim() && (
              <div className="flex flex-col items-center justify-center gap-2 py-16 text-center">
                <Search className="size-8 text-slate-200" />
                <p className="text-sm text-slate-400">Escribe para buscar productos</p>
              </div>
            )}

            {/* Search error */}
            {!loading && searchError && (
              <div className="px-6 py-16 text-center">
                <p className="text-sm font-medium text-slate-700">No se pudo buscar</p>
                <p className="mt-1 text-sm text-slate-400">
                  Verifica tu conexión e intenta de nuevo
                </p>
              </div>
            )}

            {/* No results */}
            {!loading && !searchError && query.trim() && results.length === 0 && (
              <div className="px-6 py-16 text-center">
                <p className="text-sm font-medium text-slate-700">
                  Sin resultados para &ldquo;{query}&rdquo;
                </p>
                <p className="mt-1 text-sm text-slate-400">Intenta con otro término</p>
              </div>
            )}

            {/* Results list */}
            {!loading && results.length > 0 && (
              <>
                <ul className="divide-y divide-slate-100">
                  {results.map((product) => (
                    <li key={product.id_producto}>
                      <button
                        type="button"
                        onClick={() => handleSelectProduct(product)}
                        className="flex w-full cursor-pointer items-center gap-3 px-4 py-3 text-left transition-colors duration-150 ease-out hover:bg-slate-50 active:bg-slate-100"
                      >
                        <div className="size-12 shrink-0 overflow-hidden rounded-xl bg-slate-100">
                          {product.imagen_url ? (
                            <img
                              src={product.imagen_url}
                              alt={product.nombre_producto}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <div className="flex h-full items-center justify-center text-slate-300">
                              <ImageOff className="size-4" />
                            </div>
                          )}
                        </div>

                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium text-slate-900">
                            {product.nombre_producto}
                          </p>
                          <p className="mt-0.5 text-xs text-slate-500">
                            {getCategoryLabel(product.tipo)} ·{' '}
                            <span className="tabular-nums">{formatPrice(product.precio)} MXN</span>
                          </p>
                        </div>

                        <ChevronRight className="size-4 shrink-0 text-slate-300" />
                      </button>
                    </li>
                  ))}
                </ul>

                <div className="border-t border-slate-100 px-4 py-3">
                  <button
                    type="button"
                    onClick={handleSubmit}
                    className="w-full cursor-pointer rounded-xl py-3 text-sm font-medium text-primary transition-colors duration-150 ease-out hover:bg-primary/5 active:bg-primary/10"
                  >
                    Ver todos los resultados para &ldquo;{query}&rdquo;
                  </button>
                </div>
              </>
            )}
          </div>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export default MobileSearchDrawer;
