import { Link } from 'react-router-dom';
import { useCustomerSession } from '../context/CustomerSessionContext';

const CATALOG_LINKS = [
  { label: 'Foami', to: '/productos?tipo=F' },
  { label: 'Libros', to: '/productos?tipo=L' },
  { label: 'Didácticos', to: '/productos?tipo=D' },
  { label: 'Mandiles', to: '/productos?tipo=M' },
];

function SiteFooter() {
  const { openAuthDialog } = useCustomerSession();

  return (
    <footer className="bg-primary-darker text-white">
      <div className="content-container flex flex-col gap-10 py-16 lg:flex-row lg:items-start lg:justify-between">
        {/* Brand (left) */}
        <div className="max-w-sm">
          <Link
            to="/"
            className="cursor-pointer text-xl font-bold transition-colors duration-150 hover:text-white/80"
          >
            Fomiver
          </Link>
          <p className="mt-3 text-pretty text-sm text-white/60">
            Foami, libros y material didáctico al mayoreo en Veracruz. Surtimos escuelas y maestras
            de toda la zona conurbada.
          </p>
        </div>

        {/* Link columns (right) */}
        <div>
          <p className="text-sm font-semibold">Catálogo</p>
          <div className="mt-4 space-y-2">
            {CATALOG_LINKS.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className="block cursor-pointer text-sm text-white/60 transition-colors duration-150 hover:text-white"
              >
                {item.label}
              </Link>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom bar: copyright + admin links */}
      <div className="border-t border-white/10">
        <div className="content-container flex flex-col items-center justify-between gap-2 py-4 text-xs text-white/40 sm:flex-row">
          <span>© {new Date().getFullYear()} Fomiver. Todos los derechos reservados.</span>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => openAuthDialog('login')}
              className="cursor-pointer transition-colors duration-150 hover:text-white"
            >
              Iniciar sesión
            </button>
            <Link
              to="/admin/login"
              className="cursor-pointer transition-colors duration-150 hover:text-white"
            >
              Administración
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}

export default SiteFooter;
