import { useState } from 'react';
import { Outlet, Link, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { Dialog } from '@base-ui-components/react/dialog';
import { Package, Users, ShoppingCart, Menu, X, LogOut } from 'lucide-react';
import { useAdminAuth } from '../context/AdminAuthContext';
import { cn } from '../lib/cn';

function NavLink({ to, icon: Icon, children, disabled, onClick }) {
  const { pathname } = useLocation();
  const active = !disabled && pathname.startsWith(to);

  if (disabled) {
    return (
      <span className="flex cursor-not-allowed items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-gray-400">
        <Icon className="size-5" />
        {children}
      </span>
    );
  }

  return (
    <Link
      to={to}
      onClick={onClick}
      className={cn(
        'flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium',
        'transition-colors duration-150 ease-out',
        active ? 'bg-gray-100 text-gray-900' : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900',
      )}
    >
      <Icon className="size-5" />
      {children}
    </Link>
  );
}

function DashboardLayout() {
  const [menuOpen, setMenuOpen] = useState(false);
  const { user, logout } = useAdminAuth();
  const { pathname } = useLocation();

  const closeMenu = () => setMenuOpen(false);

  const nav = (
    <>
      <NavLink to="/admin/inventario" icon={Package} onClick={closeMenu}>
        Inventario
      </NavLink>
      <NavLink to="#" icon={Users} disabled>
        Clientes
      </NavLink>
      <NavLink to="/admin/ventas" icon={ShoppingCart} onClick={closeMenu}>
        Ventas
      </NavLink>
    </>
  );

  const userFooter = (
    <div className="border-t px-4 py-4">
      <p className="truncate text-sm font-medium text-gray-900">Admin</p>
      <p className="truncate text-xs text-gray-500">{user?.correo}</p>
      <button
        type="button"
        onClick={logout}
        className="mt-3 flex w-full cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-sm text-gray-600 transition-colors duration-150 ease-out hover:bg-gray-50"
      >
        <LogOut className="size-4" />
        Cerrar sesión
      </button>
    </div>
  );

  return (
    <div className="min-h-dvh bg-gray-50">
      {/* Sidebar desktop */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:flex lg:w-64 lg:flex-col lg:border-r lg:border-gray-200 lg:bg-white">
        <div className="border-b px-4 py-4">
          <span className="text-lg font-bold text-gray-900">FomiStock</span>
        </div>
        <nav className="flex-1 space-y-1 px-3 py-4">{nav}</nav>
        {userFooter}
      </aside>

      {/* Sidebar mobile */}
      <Dialog.Root open={menuOpen} onOpenChange={setMenuOpen}>
        <Dialog.Portal>
          <Dialog.Backdrop
            className={cn(
              'fixed inset-0 z-40 bg-black/40 lg:hidden',
              'transition-opacity duration-200 ease-out',
              'data-[starting-style]:opacity-0 data-[ending-style]:opacity-0',
            )}
          />
          <Dialog.Popup
            className={cn(
              'fixed inset-y-0 left-0 z-50 flex w-64 flex-col bg-white shadow-xl lg:hidden',
              'transition-transform duration-300 ease-drawer',
              'data-[starting-style]:-translate-x-full data-[ending-style]:-translate-x-full',
            )}
          >
            <div className="flex items-center justify-between border-b px-4 py-4">
              <span className="text-lg font-bold text-gray-900">FomiStock</span>
              <Dialog.Close
                className="cursor-pointer rounded-lg p-1 text-gray-400 transition-colors duration-150 ease-out hover:text-gray-600"
                aria-label="Cerrar menú"
              >
                <X className="size-5" />
              </Dialog.Close>
            </div>
            <nav className="flex-1 space-y-1 px-3 py-4">{nav}</nav>
            {userFooter}
          </Dialog.Popup>
        </Dialog.Portal>
      </Dialog.Root>

      {/* Contenido */}
      <div className="lg:pl-64">
        <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-gray-200 bg-white px-4 py-3 lg:hidden">
          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            className="cursor-pointer rounded-lg p-1 text-gray-600 transition-colors duration-150 ease-out hover:bg-gray-100"
            aria-label="Abrir menú"
          >
            <Menu className="size-6" />
          </button>
          <span className="text-lg font-bold text-gray-900">FomiStock</span>
        </header>

        <main className="p-4 lg:px-6">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={pathname}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, transition: { duration: 0.15 } }}
              transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
            >
              <Outlet />
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
}

export default DashboardLayout;
