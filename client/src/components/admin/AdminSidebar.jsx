import { Link, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Package,
  ShoppingCart,
  Users,
  Wallet,
  Settings,
  LogOut,
} from 'lucide-react';
import { cn } from '../../lib/cn';

const NAVIGATION = [
  { to: '/admin', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/admin/inventario', icon: Package, label: 'Productos' },
  { to: '/admin/ventas', icon: ShoppingCart, label: 'Ventas' },
  { to: '/admin/adeudos', icon: Wallet, label: 'Adeudos' },
  { to: '/admin/clientes', icon: Users, label: 'Clientes' },
];

const SETTINGS_NAVIGATION = [
  { to: '/admin/configuracion', icon: Settings, label: 'Configuración' },
];

function NavItem({ item, onNavigate }) {
  const { pathname } = useLocation();
  const Icon = item.icon;
  const isActive = item.to === '/admin' ? pathname === '/admin' : pathname.startsWith(item.to);

  if (item.soon) {
    return (
      <span className="group flex cursor-not-allowed items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-sm text-slate-400">
        <span className="flex items-center gap-3">
          <Icon className="size-4" />
          {item.label}
        </span>
        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-500">
          Próximamente
        </span>
      </span>
    );
  }

  return (
    <Link
      to={item.to}
      onClick={onNavigate}
      className={cn(
        'group flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors duration-150 ease-out',
        isActive
          ? 'bg-slate-100 text-slate-900'
          : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900',
      )}
    >
      <span
        className={cn(
          'flex size-1.5 rounded-full transition-colors duration-150 ease-out',
          isActive ? 'bg-primary' : 'bg-transparent',
        )}
      />
      <Icon className="size-4" />
      {item.label}
    </Link>
  );
}

function SectionLabel({ children }) {
  return <p className="px-3 pb-2 pt-4 text-[11px] font-semibold text-slate-400">{children}</p>;
}

function AdminSidebar({ onLogout, onNavigate }) {
  return (
    <div className="flex h-full flex-col bg-slate-100">
      {/* Logo */}
      <div className="flex h-16 items-center px-5">
        <Link
          to="/admin"
          onClick={onNavigate}
          className="flex items-center gap-2 text-lg font-bold text-primary transition-colors duration-150 ease-out hover:text-primary-dark"
        >
          <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-white">
            F
          </span>
          Fomiver
        </Link>
      </div>

      {/* Nav */}
      <nav className="no-scrollbar flex-1 overflow-y-auto px-3 pb-4">
        <SectionLabel>Navegación</SectionLabel>
        <div className="space-y-1">
          {NAVIGATION.map((item) => (
            <NavItem key={item.to} item={item} onNavigate={onNavigate} />
          ))}
        </div>
        <SectionLabel>Cuenta</SectionLabel>
        <div className="space-y-1">
          {SETTINGS_NAVIGATION.map((item) => (
            <NavItem key={item.to} item={item} onNavigate={onNavigate} />
          ))}
        </div>
      </nav>

      {/* User footer */}
      <div className="border-t border-slate-200 p-3">
        <button
          type="button"
          onClick={onLogout}
          className="flex w-full cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-slate-500 transition-colors duration-150 ease-out hover:bg-slate-50 hover:text-slate-900"
        >
          <LogOut className="size-4" />
          Cerrar sesión
        </button>
      </div>
    </div>
  );
}

export default AdminSidebar;
