import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { GraduationCap, Info } from 'lucide-react';
import { cn } from '../lib/cn';
import useEscuelasIndex from '../hooks/useEscuelasIndex';
import { searchEscuelas } from '../lib/escuelas';

function EscuelaInput({ value, onValueChange, error, enabled = true }) {
  const fieldId = useId();
  const listboxId = `${fieldId}-listbox`;
  const wrapperRef = useRef(null);
  const inputRef = useRef(null);
  const [focused, setFocused] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const { index } = useEscuelasIndex(enabled);

  const normalizedQuery = value.nombre.trim();
  const hasQuery = normalizedQuery.length >= 2;

  const matches = useMemo(() => {
    if (!focused || !index || !hasQuery) return [];
    return searchEscuelas(normalizedQuery, index, 8);
  }, [focused, index, hasQuery, normalizedQuery]);

  const showDropdown = focused && hasQuery;
  const showEmptyState = showDropdown && matches.length === 0;

  useEffect(() => {
    setActiveIndex(0);
  }, [value.nombre]);

  const handleInput = (event) => {
    onValueChange({ nombre: event.target.value, cct: null });
    setFocused(true);
  };

  const handleSelect = (match) => {
    onValueChange({ nombre: match.nombre, cct: match.cct });
    setFocused(false);
    inputRef.current?.blur();
  };

  const handleBlur = () => {
    requestAnimationFrame(() => {
      if (!wrapperRef.current?.contains(document.activeElement)) {
        setFocused(false);
      }
    });
  };

  const handleKeyDown = (event) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      setFocused(false);
      return;
    }

    if (matches.length === 0) return;

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActiveIndex((current) => (current + 1) % matches.length);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActiveIndex((current) => (current - 1 + matches.length) % matches.length);
    } else if (event.key === 'Enter') {
      event.preventDefault();
      const selection = matches[activeIndex];
      if (selection) handleSelect(selection);
    }
  };

  return (
    <div ref={wrapperRef} className="relative flex flex-col gap-1.5">
      {/* eslint-disable-next-line jsx-a11y/label-has-associated-control */}
      <label htmlFor={fieldId} className="text-sm font-medium text-gray-700">
        Escuela (opcional)
      </label>

      <div className="relative">
        <GraduationCap
          aria-hidden="true"
          className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-gray-400"
        />
        <input
          ref={inputRef}
          id={fieldId}
          type="text"
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={showDropdown}
          aria-controls={listboxId}
          aria-activedescendant={showDropdown ? `${listboxId}-${activeIndex}` : undefined}
          autoComplete="off"
          value={value.nombre}
          onChange={handleInput}
          onFocus={() => setFocused(true)}
          onBlur={handleBlur}
          onKeyDown={handleKeyDown}
          placeholder="Escribe el nombre de tu escuela"
          className={cn(
            'min-h-11 w-full cursor-text rounded-lg border border-gray-300 bg-white pl-10 pr-3 text-base text-gray-900 placeholder:text-gray-400',
            'focus:border-gray-500 focus:outline-none focus:ring-1 focus:ring-gray-500',
            error && 'border-red-500 focus:border-red-500 focus:ring-red-500',
          )}
        />

        {showDropdown && (
          <div className="absolute left-0 right-0 top-full z-20 mt-1 overflow-hidden rounded-lg border border-gray-200 bg-white shadow-lg">
            {showEmptyState ? (
              <div className="flex items-start gap-3 p-4">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary-light text-primary">
                  <Info className="size-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-gray-900">No encontramos tu escuela</p>
                  <p className="mt-1 text-pretty text-xs leading-5 text-gray-500">
                    Cubrimos Veracruz y Boca del Río. Si tu escuela no aparece, escríbela completa
                    tal cual la conoces y la guardamos así. También puedes dejar este campo vacío.
                  </p>
                </div>
              </div>
            ) : (
              <>
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 top-0 z-10 h-4 bg-white [-webkit-mask-image:linear-gradient(to_bottom,black,transparent)]"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-4 bg-white [-webkit-mask-image:linear-gradient(to_top,black,transparent)]"
                />
                <ul
                  id={listboxId}
                  role="listbox"
                  className="no-scrollbar relative max-h-60 overflow-y-auto py-1"
                >
                  {matches.map((match, i) => {
                    const active = i === activeIndex;
                    return (
                      <li
                        key={match.cct}
                        role="option"
                        id={`${listboxId}-${i}`}
                        aria-selected={active}
                      >
                        <button
                          type="button"
                          onMouseDown={(event) => event.preventDefault()}
                          onMouseEnter={() => setActiveIndex(i)}
                          onClick={() => handleSelect(match)}
                          className={cn(
                            'flex w-full cursor-pointer flex-col gap-0.5 px-3 py-2 text-left transition-colors duration-100',
                            active ? 'bg-primary-light' : 'hover:bg-gray-50',
                          )}
                        >
                          <span className="line-clamp-1 text-sm font-medium text-gray-900">
                            {match.nombre}
                          </span>
                          <span className="line-clamp-1 text-xs text-gray-500">
                            {match.municipio}
                            {match.nivel && ` · ${match.nivel}`}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </>
            )}
          </div>
        )}
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}
      {!error && value.cct && (
        <p className="text-xs text-emerald-600">Seleccionada del catálogo SEP (CCT {value.cct})</p>
      )}
    </div>
  );
}

export default EscuelaInput;
