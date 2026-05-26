import { Dialog } from '@base-ui-components/react/dialog';
import { LogOut, Receipt, User, X } from 'lucide-react';
import { cn } from '../lib/cn';

const CATEGORIES = [
  { key: null, label: 'Inicio' },
  { key: 'F', label: 'Foami' },
  { key: 'L', label: 'Libros' },
  { key: 'D', label: 'Didácticos' },
  { key: 'M', label: 'Mandiles' },
];

function MobileMenu({
  open,
  onClose,
  activeType,
  onCategoryChange,
  isAuthenticated,
  onSessionClick,
  onLogout,
  onOpenOrders,
  onOpenProfile,
}) {
  return (
    <Dialog.Root
      open={open}
      onOpenChange={(v) => {
        if (!v) onClose();
      }}
    >
      <Dialog.Portal>
        <Dialog.Backdrop
          className={cn(
            'fixed inset-0 z-50 bg-black/40',
            'transition-opacity duration-200 ease-out',
            'data-[starting-style]:opacity-0 data-[ending-style]:opacity-0',
          )}
        />
        <Dialog.Popup
          className={cn(
            'fixed inset-x-0 bottom-0 z-50 flex max-h-[85dvh] flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl',
            'transition-transform duration-300 ease-drawer',
            'data-[starting-style]:translate-y-full data-[ending-style]:translate-y-full',
          )}
        >
          <div
            aria-hidden="true"
            className="absolute left-1/2 top-2 h-1 w-10 -translate-x-1/2 rounded-full bg-slate-200"
          />
          <div className="flex items-center justify-between border-b border-slate-100 px-5 pb-4 pt-5">
            <span className="text-base font-bold text-primary">Fomiver</span>
            <Dialog.Close
              className="flex size-9 cursor-pointer items-center justify-center rounded-full text-slate-500 transition-colors duration-150 ease-out hover:bg-slate-100"
              aria-label="Cerrar menú"
            >
              <X className="size-5" />
            </Dialog.Close>
          </div>

          <nav className="no-scrollbar flex-1 overflow-y-auto px-4 py-4">
            <p className="mb-2 text-xs font-semibold text-slate-400">Categorías</p>
            <div className="space-y-1">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat.key ?? 'all'}
                  type="button"
                  onClick={() => {
                    onCategoryChange(cat.key);
                    onClose();
                  }}
                  className={cn(
                    'flex w-full cursor-pointer items-center rounded-lg px-3 py-2.5 text-sm font-medium',
                    'transition-colors duration-150 ease-out',
                    activeType === cat.key
                      ? 'bg-primary-light text-primary'
                      : 'text-slate-700 hover:bg-slate-100',
                  )}
                >
                  {cat.label}
                </button>
              ))}
            </div>
          </nav>

          <div className="border-t border-slate-200 px-4 py-4 space-y-1">
            {isAuthenticated ? (
              <>
                <button
                  type="button"
                  onClick={() => {
                    onOpenOrders?.();
                    onClose();
                  }}
                  className="flex w-full cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-slate-700 transition-colors duration-150 ease-out hover:bg-slate-100"
                >
                  <Receipt className="size-4" />
                  Mis órdenes
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onOpenProfile?.();
                    onClose();
                  }}
                  className="flex w-full cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-slate-700 transition-colors duration-150 ease-out hover:bg-slate-100"
                >
                  <User className="size-4" />
                  Editar perfil
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onLogout();
                    onClose();
                  }}
                  className="flex w-full cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-red-600 transition-colors duration-150 ease-out hover:bg-red-50"
                >
                  <LogOut className="size-4" />
                  Cerrar sesión
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => {
                  onSessionClick();
                  onClose();
                }}
                className="flex w-full cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-slate-700 transition-colors duration-150 ease-out hover:bg-slate-100"
              >
                <User className="size-4" />
                Mi cuenta
              </button>
            )}
          </div>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export default MobileMenu;
