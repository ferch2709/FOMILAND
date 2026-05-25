import { Popover } from '@base-ui-components/react/popover';
import { LogOut, Menu } from 'lucide-react';

function AdminTopBar({ user, onOpenSidebar, onLogout }) {
  const initial = (user?.nombre || user?.correo || 'A').slice(0, 1).toUpperCase();

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 bg-slate-50 px-4 lg:px-6">
      <button
        type="button"
        onClick={onOpenSidebar}
        className="flex size-10 cursor-pointer items-center justify-center rounded-lg text-slate-600 transition-colors duration-150 ease-out hover:bg-slate-100 lg:hidden"
        aria-label="Abrir menú"
      >
        <Menu className="size-5" />
      </button>

      <div className="ml-auto flex items-center gap-3">
        <Popover.Root>
          <Popover.Trigger
            className="flex size-9 cursor-pointer items-center justify-center rounded-full bg-primary-light text-sm font-semibold text-primary transition-colors duration-150 ease-out hover:bg-primary/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
            aria-label="Cuenta"
          >
            {initial}
          </Popover.Trigger>
          <Popover.Portal>
            <Popover.Positioner sideOffset={8} align="end" className="z-50">
              <Popover.Popup className="w-56 origin-[var(--transform-origin)] rounded-xl border border-slate-100 bg-white p-2 shadow-lg outline-none transition-[transform,opacity] duration-200 ease-out data-[starting-style]:scale-95 data-[starting-style]:opacity-0 data-[ending-style]:scale-95 data-[ending-style]:opacity-0">
                {user?.correo && (
                  <div className="border-b border-slate-100 px-3 py-2">
                    <p className="text-xs font-semibold text-slate-400">Cuenta</p>
                    {user?.nombre && (
                      <p className="mt-1 truncate text-sm font-semibold text-slate-900">
                        {user.nombre}
                      </p>
                    )}
                    <p
                      className={`truncate text-xs ${user?.nombre ? 'text-slate-500' : 'mt-1 text-sm text-slate-700'}`}
                    >
                      {user.correo}
                    </p>
                  </div>
                )}
                <button
                  type="button"
                  onClick={onLogout}
                  className="mt-1 flex w-full cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-sm text-slate-600 transition-colors duration-150 ease-out hover:bg-slate-50 hover:text-slate-900"
                >
                  <LogOut className="size-4" />
                  Cerrar sesión
                </button>
              </Popover.Popup>
            </Popover.Positioner>
          </Popover.Portal>
        </Popover.Root>
      </div>
    </header>
  );
}

export default AdminTopBar;
