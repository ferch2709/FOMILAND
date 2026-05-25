import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ImageOff, Loader2, Search } from 'lucide-react';
import { publicApi } from '../lib/api';
import { formatPrice, getCategoryLabel, getProductSlug } from '../lib/catalog';

function DesktopSearchBar({ onSearch }) {
  const navigate = useNavigate();
  const containerRef = useRef(null);
  const inputRef = useRef(null);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      setResults([]);
      setLoading(false);
      setOpen(false);
      return undefined;
    }

    setLoading(true);
    setOpen(true);
    const t = setTimeout(async () => {
      try {
        const params = new URLSearchParams({ search: trimmed, limit: '6' });
        const res = await publicApi.get(`/catalogo?${params}`);
        setResults(res.data ?? []);
      } catch {
        setResults([]);
      } finally {
        setLoading(false);
      }
    }, 200);

    return () => clearTimeout(t);
  }, [query]);

  useEffect(() => {
    function handlePointerDown(e) {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    }
    document.addEventListener('pointerdown', handlePointerDown);
    return () => document.removeEventListener('pointerdown', handlePointerDown);
  }, []);

  const handleSubmit = (e) => {
    e?.preventDefault();
    if (!query.trim()) return;
    onSearch(query.trim());
    setOpen(false);
  };

  const handleSelectProduct = (product) => {
    navigate(`/producto/${getProductSlug(product)}`);
    setOpen(false);
    setQuery('');
  };

  const showDropdown = open && query.trim().length > 0;

  return (
    <div ref={containerRef} className="relative w-full max-w-xl">
      <form onSubmit={handleSubmit}>
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => {
              const val = e.target.value;
              setQuery(val);
              if (!val.trim()) onSearch('');
            }}
            onFocus={() => query.trim() && setOpen(true)}
            placeholder="Busca productos, personajes, temporadas y más..."
            className="w-full cursor-text rounded-full border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 transition-[border-color,box-shadow] duration-150 ease-out focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 [&::-webkit-search-cancel-button]:hidden"
          />
        </div>
      </form>

      {showDropdown && (
        <div className="absolute left-0 right-0 top-full z-50 mt-2 overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-xl">
          {loading && (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="size-4 animate-spin text-slate-400" />
            </div>
          )}

          {!loading && results.length === 0 && (
            <div className="px-4 py-8 text-center text-sm text-slate-500">
              Sin resultados para &ldquo;{query}&rdquo;
            </div>
          )}

          {!loading && results.length > 0 && (
            <>
              <ul className="divide-y divide-slate-100">
                {results.map((product) => (
                  <li key={product.id_producto}>
                    <button
                      type="button"
                      onClick={() => handleSelectProduct(product)}
                      className="flex w-full cursor-pointer items-center gap-3 px-4 py-2.5 text-left transition-colors duration-150 ease-out hover:bg-slate-50 active:bg-slate-100"
                    >
                      <div className="size-10 shrink-0 overflow-hidden rounded-lg bg-slate-100">
                        {product.imagen_url ? (
                          <img
                            src={product.imagen_url}
                            alt={product.nombre_producto}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-full items-center justify-center text-slate-300">
                            <ImageOff className="size-3.5" />
                          </div>
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-slate-900">
                          {product.nombre_producto}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-500">
                          {getCategoryLabel(product.tipo)} ·{' '}
                          <span className="tabular-nums">{formatPrice(product.precio)}</span>
                        </p>
                      </div>
                    </button>
                  </li>
                ))}
              </ul>
              <div className="border-t border-slate-100 px-4 py-2.5">
                <button
                  type="button"
                  onClick={handleSubmit}
                  className="w-full cursor-pointer rounded-lg py-2 text-sm font-medium text-primary transition-colors duration-150 ease-out hover:bg-primary/5 active:bg-primary/10"
                >
                  Ver todos los resultados para &ldquo;{query}&rdquo;
                </button>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}

export default DesktopSearchBar;
