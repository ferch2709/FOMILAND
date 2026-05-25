import { useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { Dialog } from '@base-ui-components/react/dialog';
import { X } from 'lucide-react';
import AdminSidebar from '../components/admin/AdminSidebar';
import AdminTopBar from '../components/admin/AdminTopBar';
import { useAdminAuth } from '../context/AdminAuthContext';
import { cn } from '../lib/cn';

function AdminLayout() {
  const [menuOpen, setMenuOpen] = useState(false);
  const { user, logout } = useAdminAuth();
  const { pathname } = useLocation();

  const closeMenu = () => setMenuOpen(false);

  return (
    <div data-app-shell onContextMenu={(e) => e.preventDefault()} className="min-h-dvh bg-slate-50">
      {/* Sidebar desktop */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:flex lg:w-64 lg:flex-col lg:border-r lg:border-slate-200 lg:bg-slate-100">
        <AdminSidebar onLogout={logout} />
      </aside>

      {/* Sidebar mobile (drawer) */}
      <Dialog.Root open={menuOpen} onOpenChange={setMenuOpen}>
        <Dialog.Portal>
          <Dialog.Backdrop
            className={cn(
              'fixed inset-0 z-40 bg-slate-950/40 lg:hidden',
              'transition-opacity duration-200 ease-out',
              'data-[starting-style]:opacity-0 data-[ending-style]:opacity-0',
            )}
          />
          <Dialog.Popup
            className={cn(
              'fixed inset-x-0 bottom-0 z-50 flex max-h-[85dvh] flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl lg:hidden',
              'transition-transform duration-300 ease-drawer',
              'data-[starting-style]:translate-y-full data-[ending-style]:translate-y-full',
            )}
          >
            <div
              aria-hidden="true"
              className="absolute left-1/2 top-2 h-1 w-10 -translate-x-1/2 rounded-full bg-slate-200"
            />
            <Dialog.Close
              className="absolute right-3 top-3 z-10 flex size-9 cursor-pointer items-center justify-center rounded-full text-slate-500 transition-colors duration-150 ease-out hover:bg-slate-100"
              aria-label="Cerrar menú"
            >
              <X className="size-4" />
            </Dialog.Close>
            <AdminSidebar onLogout={logout} onNavigate={closeMenu} />
          </Dialog.Popup>
        </Dialog.Portal>
      </Dialog.Root>

      {/* Main content */}
      <div className="lg:pl-64">
        <AdminTopBar user={user} onLogout={logout} onOpenSidebar={() => setMenuOpen(true)} />

        <main className="p-4 lg:p-6">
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

export default AdminLayout;
