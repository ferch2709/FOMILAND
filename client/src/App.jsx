import { lazy, Suspense } from 'react';
import { Routes, Route, Navigate, Outlet } from 'react-router-dom';
import { Toaster } from 'sonner';
import AuthGuard from './components/AuthGuard';
import AuthDialog from './components/AuthDialog';
import CatalogPage from './pages/CatalogPage';
import CatalogHomePage from './pages/CatalogHomePage';
import CatalogListPage from './pages/CatalogListPage';
import CatalogProductDetailPage from './pages/CatalogProductDetailPage';
import CatalogCheckoutPage from './pages/CatalogCheckoutPage';
import { AdminAuthProvider } from './context/AdminAuthContext';
import { CustomerSessionProvider } from './context/CustomerSessionContext';

// Admin bundle (recharts, pdf, widgets del dashboard). Lazy-cargado
// para que el catálogo público no pague el costo de estas libs.
const LoginPage = lazy(() => import('./pages/LoginPage'));
const AdminLayout = lazy(() => import('./layouts/AdminLayout'));
const DashboardPage = lazy(() => import('./pages/admin/DashboardPage'));
const ClientesListPage = lazy(() => import('./pages/admin/ClientesListPage'));
const ProductListPage = lazy(() => import('./pages/ProductListPage'));
const SalesListPage = lazy(() => import('./pages/SalesListPage'));
const AdeudosPage = lazy(() => import('./pages/AdeudosPage'));
const ConfiguracionPage = lazy(() => import('./pages/admin/ConfiguracionPage'));

function AdminFallback() {
  return <div className="h-dvh bg-slate-50" aria-hidden="true" />;
}

function AdminShell() {
  return (
    <AdminAuthProvider>
      <Suspense fallback={<AdminFallback />}>
        <Outlet />
      </Suspense>
    </AdminAuthProvider>
  );
}

function CustomerShell() {
  return (
    <CustomerSessionProvider>
      <Outlet />
      <AuthDialog />
    </CustomerSessionProvider>
  );
}

function App() {
  return (
    <>
      <Toaster
        position="top-right"
        richColors
        closeButton
        expand={false}
        visibleToasts={3}
        toastOptions={{ duration: 4000, className: 'rounded-lg' }}
      />
      <Routes>
        <Route element={<CustomerShell />}>
          <Route path="/" element={<CatalogPage />}>
            <Route index element={<CatalogHomePage />} />
            <Route path="productos" element={<CatalogListPage />} />
            <Route path="pedido" element={<CatalogCheckoutPage />} />
            <Route path="producto/:slug" element={<CatalogProductDetailPage />} />
          </Route>
        </Route>
        <Route element={<AdminShell />}>
          <Route path="/admin/login" element={<LoginPage />} />
          <Route path="/admin" element={<AuthGuard />}>
            <Route element={<AdminLayout />}>
              <Route index element={<DashboardPage />} />
              <Route path="inventario" element={<ProductListPage />} />
              <Route path="ventas" element={<SalesListPage />} />
              <Route path="adeudos" element={<AdeudosPage />} />
              <Route path="clientes" element={<ClientesListPage />} />
              <Route path="configuracion" element={<ConfiguracionPage />} />
            </Route>
          </Route>
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
}

export default App;
