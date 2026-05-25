import { useState, useEffect, useRef } from 'react';
import { Autocomplete } from '@base-ui-components/react/autocomplete';
import { Loader2, Plus, X } from 'lucide-react';
import { adminApi } from '../lib/api';
import { formatMxPhone } from '../lib/phone';
import { cn } from '../lib/cn';
import ClientCreateDialog from './ClientCreateDialog';

function ClientSearchCombobox({ value, onSelect, error }) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [open, setOpen] = useState(false);
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const hasFetchedRef = useRef(false);

  const fetchClientes = async (searchQuery) => {
    setSearching(true);
    try {
      const params = searchQuery.trim() ? `?q=${encodeURIComponent(searchQuery.trim())}` : '';
      const res = await adminApi.get(`/clientes${params}`);
      setResults(res.data ?? []);
    } catch {
      setResults([]);
    } finally {
      setSearching(false);
    }
  };

  useEffect(() => {
    if (!query.trim()) {
      if (!hasFetchedRef.current) return () => {};
      setResults([]);
      return () => {};
    }

    const timer = setTimeout(() => {
      hasFetchedRef.current = true;
      fetchClientes(query);
    }, 300);
    return () => clearTimeout(timer);
  }, [query]);

  const handleSelect = (cliente) => {
    onSelect(cliente);
    setQuery('');
    setResults([]);
    setOpen(false);
  };

  const handleClear = () => {
    onSelect(null);
    setQuery('');
    setResults([]);
    setOpen(false);
  };

  const handleFocus = () => {
    if (!hasFetchedRef.current) {
      hasFetchedRef.current = true;
      fetchClientes('');
    }
    setOpen(true);
  };

  const handleCreated = (cliente) => {
    onSelect(cliente);
    setQuery('');
    setResults([]);
    setOpen(false);
  };

  if (value) {
    return (
      <div className="flex flex-col gap-1.5">
        <span className="text-sm font-medium text-gray-700">Cliente</span>
        <div className="flex min-h-11 items-center justify-between rounded-lg border border-gray-300 px-3">
          <div className="flex flex-col py-1.5">
            <span className="text-sm font-medium text-gray-900">{value.nombre}</span>
            <span className="text-xs text-gray-500">
              {[value.telefono ? formatMxPhone(value.telefono) : null, value.email]
                .filter(Boolean)
                .join(' · ')}
            </span>
          </div>
          <button
            type="button"
            onClick={handleClear}
            className="cursor-pointer rounded p-1 text-gray-400 transition-colors duration-150 ease-out hover:bg-gray-100 hover:text-gray-600"
            aria-label="Quitar cliente seleccionado"
          >
            <X className="size-4" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <>
      <Autocomplete.Root
        mode="none"
        value={query}
        onValueChange={(v) => setQuery(v)}
        open={open}
        onOpenChange={(nextOpen) => setOpen(nextOpen)}
        items={results}
      >
        <div className="flex flex-col gap-1.5">
          {/* eslint-disable-next-line jsx-a11y/label-has-associated-control */}
          <label htmlFor="client-search" className="text-sm font-medium text-gray-700">
            Cliente
          </label>
          <div className="relative">
            <Autocomplete.Input
              id="client-search"
              onFocus={handleFocus}
              placeholder="Buscar por nombre, teléfono o email..."
              className={cn(
                'min-h-11 w-full cursor-text rounded-lg border border-gray-300 px-3 text-base text-gray-900 placeholder:text-gray-400',
                'transition-[border-color,box-shadow] duration-150 ease-out',
                'focus:border-gray-500 focus:outline-none focus:ring-1 focus:ring-gray-500',
                error && 'border-red-500 focus:border-red-500 focus:ring-red-500',
              )}
            />
            {searching && (
              <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3">
                <Loader2
                  className="size-4 text-gray-400"
                  style={{ animation: 'spin 600ms linear infinite' }}
                />
              </div>
            )}
          </div>
          {error && <p className="text-sm text-red-600">{error}</p>}
        </div>

        <Autocomplete.Portal>
          <Autocomplete.Positioner className="z-50 w-[var(--anchor-width)]" sideOffset={4}>
            <Autocomplete.Popup
              className={cn(
                'no-scrollbar max-h-60 overflow-y-auto rounded-lg border border-gray-200 bg-white py-1 shadow-lg outline-none',
                'origin-[var(--transform-origin)] transition-[transform,opacity] duration-200 ease-out',
                'data-[starting-style]:scale-95 data-[starting-style]:opacity-0',
                'data-[ending-style]:scale-95 data-[ending-style]:opacity-0',
              )}
            >
              <Autocomplete.List>
                {results.length === 0 && !searching ? (
                  <Autocomplete.Empty className="px-3 py-2 text-sm text-gray-500">
                    No se encontraron clientes
                  </Autocomplete.Empty>
                ) : (
                  results.map((cliente) => (
                    <Autocomplete.Item
                      key={cliente.id_cliente}
                      value={cliente}
                      onClick={() => handleSelect(cliente)}
                      className={cn(
                        'flex w-full cursor-pointer flex-col px-3 py-2 text-left',
                        'transition-colors duration-100 ease-out',
                        'data-[highlighted]:bg-gray-100',
                      )}
                    >
                      <span className="text-sm font-medium text-gray-900">{cliente.nombre}</span>
                      <span className="text-xs text-gray-500">
                        {[cliente.telefono ? formatMxPhone(cliente.telefono) : null, cliente.email]
                          .filter(Boolean)
                          .join(' · ')}
                      </span>
                    </Autocomplete.Item>
                  ))
                )}
              </Autocomplete.List>
              <div className="border-t border-gray-100">
                <button
                  type="button"
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => {
                    setOpen(false);
                    setCreateDialogOpen(true);
                  }}
                  className="flex w-full cursor-pointer items-center gap-2 px-3 py-2 text-left text-sm font-medium text-primary transition-colors duration-100 ease-out hover:bg-primary-light"
                >
                  <Plus className="size-4" />
                  {query.trim() ? `Crear cliente "${query.trim()}"` : 'Crear cliente nuevo'}
                </button>
              </div>
            </Autocomplete.Popup>
          </Autocomplete.Positioner>
        </Autocomplete.Portal>
      </Autocomplete.Root>
      <ClientCreateDialog
        open={createDialogOpen}
        onOpenChange={setCreateDialogOpen}
        initialName={query.trim()}
        onCreated={handleCreated}
      />
    </>
  );
}

export default ClientSearchCombobox;
