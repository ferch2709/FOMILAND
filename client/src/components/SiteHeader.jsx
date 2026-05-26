import { Link } from 'react-router-dom';
import { Popover } from '@base-ui-components/react/popover';
import NumberFlow from '@number-flow/react';
import { LogOut, Menu, Receipt, Search, ShoppingCart, User } from 'lucide-react';
import { cn } from '../lib/cn';
import DesktopSearchBar from './DesktopSearchBar';

const CATEGORIES = [
  { key: null, label: 'Inicio' },
  { key: 'F', label: 'Foami' },
  { key: 'L', label: 'Libros' },
  { key: 'D', label: 'Didácticos' },
  { key: 'M', label: 'Mandiles' },
];

function SiteHeader({
  search,
  cartCount,
  sessionLabel,
  customerEmail,
  isAuthenticated,
  activeType,
  showSearch = true,
  onSearchChange,
  onSearchOpen,
  onCategoryChange,
  onSessionClick,
  onLogout,
  onOpenCart,
  onOpenMobileMenu,
  onOpenOrders,
  onOpenProfile,
}) {
  return (
    <header className="sticky top-0 z-40 bg-white shadow-sm">
      {/* Row 1: Main header */}
      <div className="border-b border-slate-100">
        <div className="content-container flex h-16 items-center gap-4">
          <div className="flex flex-1 items-center gap-4">
            <button
              type="button"
              onClick={onOpenMobileMenu}
              className="flex size-10 cursor-pointer items-center justify-center text-slate-600 transition-colors duration-150 hover:text-primary lg:hidden"
              aria-label="Abrir menú"
            >
              <Menu className="size-5" />
            </button>

            <Link
              to="/"
              className="shrink-0 text-xl font-bold text-primary transition-colors duration-150 hover:text-primary-dark"
            >
              Fomiver
            </Link>
          </div>

          {showSearch && (
            <div className="hidden shrink-0 lg:block lg:w-full lg:max-w-xl">
              <DesktopSearchBar onSearch={onSearchChange} />
            </div>
          )}

          <div className="flex flex-1 items-center justify-end gap-2 lg:gap-5">
            {showSearch && (
              <button
                type="button"
                onClick={onSearchOpen}
                className="flex size-10 cursor-pointer items-center justify-center text-slate-600 transition-colors duration-150 hover:text-primary lg:hidden"
                aria-label="Buscar"
              >
                <Search className="size-5" />
              </button>
            )}

            {isAuthenticated ? (
              <Popover.Root>
                <Popover.Trigger className="flex size-10 cursor-pointer items-center justify-center text-slate-600 transition-colors duration-150 hover:text-primary focus-visible:outline-none lg:size-auto lg:gap-2 lg:text-sm">
                  <User className="size-5" />
                  <span className="hidden lg:inline">{sessionLabel}</span>
                </Popover.Trigger>
                <Popover.Portal>
                  <Popover.Positioner sideOffset={8} align="end" className="z-50">
                    <Popover.Popup className="w-60 origin-[var(--transform-origin)] rounded-xl border border-slate-100 bg-white p-2 shadow-lg outline-none transition-[transform,opacity] duration-200 ease-out data-[starting-style]:scale-95 data-[starting-style]:opacity-0 data-[ending-style]:scale-95 data-[ending-style]:opacity-0">
                      {customerEmail && (
                        <div className="border-b border-slate-100 px-3 py-2">
                          <p className="text-xs font-semibold text-slate-400">Sesión iniciada</p>
                          <p className="mt-1 truncate text-sm text-slate-700">{customerEmail}</p>
                        </div>
                      )}
                      <div className="mt-1 space-y-0.5">
                        <button
                          type="button"
                          onClick={onOpenOrders}
                          className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-sm text-slate-600 transition-colors duration-150 ease-out hover:bg-slate-50 hover:text-slate-900"
                        >
                          <Receipt className="size-4" />
                          Mis órdenes
                        </button>
                        <button
                          type="button"
                          onClick={onOpenProfile}
                          className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-sm text-slate-600 transition-colors duration-150 ease-out hover:bg-slate-50 hover:text-slate-900"
                        >
                          <User className="size-4" />
                          Editar perfil
                        </button>
                        <button
                          type="button"
                          onClick={onLogout}
                          className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-sm text-slate-600 transition-colors duration-150 ease-out hover:bg-slate-50 hover:text-slate-900"
                        >
                          <LogOut className="size-4" />
                          Cerrar sesión
                        </button>
                      </div>
                    </Popover.Popup>
                  </Popover.Positioner>
                </Popover.Portal>
              </Popover.Root>
            ) : (
              <button
                type="button"
                onClick={onSessionClick}
                aria-label="Iniciar sesión"
                className="flex size-10 cursor-pointer items-center justify-center text-slate-600 transition-colors duration-150 hover:text-primary lg:size-auto lg:gap-2 lg:text-sm"
              >
                <User className="size-5" />
                <span className="hidden lg:inline">Iniciar sesión</span>
              </button>
            )}

            <button
              type="button"
              onClick={onOpenCart}
              className="relative flex size-10 cursor-pointer items-center justify-center rounded-xl bg-primary text-white transition-colors duration-150 hover:bg-primary-dark sm:size-auto sm:gap-1.5 sm:rounded-full sm:px-4 sm:py-2 sm:text-sm sm:font-medium"
              aria-label="Carrito"
            >
              <ShoppingCart className="size-4" />
              <span className="hidden sm:inline">Carrito</span>
              {cartCount > 0 && (
                <span className="absolute -right-1 -top-1 inline-flex min-w-5 items-center justify-center rounded-full bg-white px-1 text-xs font-semibold text-primary shadow-sm sm:static sm:shadow-none">
                  <NumberFlow value={cartCount} />
                </span>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Row 2: Category nav (desktop) */}
      <nav className="hidden border-b border-slate-100 lg:block">
        <div className="content-container flex items-center justify-center gap-2 py-2.5">
          {CATEGORIES.map((cat) => (
            <button
              key={cat.key ?? 'all'}
              type="button"
              onClick={() => onCategoryChange(cat.key)}
              className={cn(
                'cursor-pointer rounded-full px-4 py-1.5 text-sm font-medium transition-colors duration-150',
                activeType === cat.key
                  ? 'bg-primary text-white'
                  : 'border border-slate-200 text-slate-600 hover:border-slate-300 hover:text-slate-900',
              )}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </nav>

      {/* Mobile category pills */}
      <nav className="overflow-x-auto border-b border-slate-100 no-scrollbar lg:hidden">
        <div className="flex w-max min-w-full items-center justify-center gap-2 px-4 py-2.5">
          {CATEGORIES.map((cat) => (
            <button
              key={cat.key ?? 'all'}
              type="button"
              onClick={() => onCategoryChange(cat.key)}
              className={cn(
                'shrink-0 cursor-pointer rounded-full px-4 py-1.5 text-sm font-medium transition-colors duration-150',
                activeType === cat.key
                  ? 'bg-primary text-white'
                  : 'border border-slate-200 text-slate-600 hover:border-slate-300 hover:text-slate-900',
              )}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </nav>
    </header>
  );
}

export default SiteHeader;
