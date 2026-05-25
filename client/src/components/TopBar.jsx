import { Truck, Phone, Tag } from 'lucide-react';
import { formatMxPhone } from '../lib/phone';

function TopBar() {
  const whatsappNumber = import.meta.env.VITE_WHATSAPP_NUMBER;

  return (
    <div className="hidden bg-primary-dark text-white lg:block">
      <div className="content-container flex items-center justify-between py-3 text-xs">
        <span>Bienvenido a Fomiver!</span>

        <div className="flex items-center gap-4">
          <span className="flex items-center gap-1.5">
            <Truck className="size-3.5" />
            Entregamos en toda la zona conurbada
          </span>

          {whatsappNumber && (
            <a
              href={`https://wa.me/${whatsappNumber}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex cursor-pointer items-center gap-1.5 transition-colors duration-150 hover:text-white/80"
            >
              <Phone className="size-3.5" />
              {formatMxPhone(whatsappNumber)}
            </a>
          )}

          <span className="flex items-center gap-1.5">
            <Tag className="size-3.5" />
            Precios de mayoreo
          </span>
        </div>
      </div>
    </div>
  );
}

export default TopBar;
