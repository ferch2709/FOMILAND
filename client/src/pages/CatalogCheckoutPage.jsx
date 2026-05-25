import { useEffect, useState } from 'react';
import { Link, useNavigate, useOutletContext } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import NumberFlow from '@number-flow/react';
import { CheckCircle2, Minus, Plus, ShoppingBag, Trash2, TriangleAlert } from 'lucide-react';
import { useCustomerSession } from '../context/CustomerSessionContext';
import { getCategoryLabel } from '../lib/catalog';
import { getCheckoutSummary } from '../lib/checkout';
import { cn } from '../lib/cn';
import { CurrencyAmount } from '../lib/currency';
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
  DialogClose,
} from '../components/ui/Dialog';

function WhatsAppIcon({ className }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M17.6 6.32A7.85 7.85 0 0 0 12.05 4a7.94 7.94 0 0 0-6.87 11.89L4 20l4.22-1.1a7.93 7.93 0 0 0 3.82.97h.01a7.94 7.94 0 0 0 7.94-7.93 7.9 7.9 0 0 0-2.39-5.62ZM12.05 18.52h-.01a6.59 6.59 0 0 1-3.36-.92l-.24-.14-2.5.66.67-2.44-.16-.25a6.6 6.6 0 0 1 1.02-8.3 6.6 6.6 0 0 1 9.32 9.4 6.6 6.6 0 0 1-4.74 1.99Zm3.61-4.93c-.2-.1-1.17-.58-1.35-.64-.18-.07-.31-.1-.45.1-.13.2-.52.64-.64.78-.12.13-.23.15-.43.05-.2-.1-.84-.31-1.6-.99-.59-.52-.98-1.17-1.1-1.37-.11-.2 0-.3.09-.4.09-.09.2-.23.3-.35.1-.12.13-.2.2-.33.07-.13.03-.25-.02-.35-.05-.1-.45-1.08-.62-1.48-.16-.39-.33-.34-.45-.34l-.38-.01a.74.74 0 0 0-.54.25c-.18.2-.71.7-.71 1.69s.73 1.96.83 2.1c.1.13 1.44 2.2 3.48 3.08.49.21.87.33 1.16.43.49.16.93.14 1.28.08.39-.06 1.17-.48 1.34-.94.16-.46.16-.85.12-.94-.05-.08-.18-.13-.38-.23Z" />
    </svg>
  );
}

function EmptyCheckoutState() {
  return (
    <div className="flex flex-1 items-center justify-center px-6 py-10">
      <div className="flex w-full max-w-md flex-col items-center text-center">
        <div
          aria-hidden="true"
          className="flex size-20 items-center justify-center rounded-full bg-slate-100 text-slate-400 ring-8 ring-slate-50"
        >
          <ShoppingBag className="size-8" strokeWidth={1.75} />
        </div>

        <h1 className="mt-6 text-balance text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          Tu carrito está vacío
        </h1>
        <p className="mt-3 text-pretty text-sm leading-6 text-slate-500">
          Cuando agregues productos, van a aparecer aquí para mandarlos por WhatsApp.
        </p>

        <div className="mt-8 flex flex-col items-center gap-3">
          <Link
            to="/productos"
            className={cn(
              'inline-flex min-h-12 cursor-pointer items-center justify-center rounded-full bg-slate-900 px-6 text-sm font-semibold text-white',
              'transition-[background-color,transform] duration-150 ease-out',
              'hover:bg-slate-800 active:scale-[0.98]',
            )}
          >
            Ver catálogo
          </Link>
          <Link
            to="/"
            className="text-sm font-medium text-slate-500 transition-colors duration-150 ease-out hover:text-slate-900"
          >
            Volver al inicio
          </Link>
        </div>
      </div>
    </div>
  );
}

function QuantityStepper({ value, min = 1, max = Infinity, onChange, productName }) {
  const canDec = value > min;
  const canInc = value < max;

  return (
    <div className="inline-flex items-center overflow-hidden rounded-full border border-slate-200 bg-white">
      <button
        type="button"
        onClick={() => canDec && onChange(value - 1)}
        disabled={!canDec}
        className="inline-flex size-9 cursor-pointer items-center justify-center text-slate-600 transition-colors duration-150 ease-out hover:bg-slate-50 disabled:cursor-not-allowed disabled:text-slate-300 disabled:hover:bg-transparent"
        aria-label={`Disminuir cantidad de ${productName}`}
      >
        <Minus className="size-4" />
      </button>
      <NumberFlow
        value={value}
        className="min-w-8 select-none text-center text-sm font-semibold text-slate-900"
      />
      <button
        type="button"
        onClick={() => canInc && onChange(value + 1)}
        disabled={!canInc}
        className="inline-flex size-9 cursor-pointer items-center justify-center text-slate-600 transition-colors duration-150 ease-out hover:bg-slate-50 disabled:cursor-not-allowed disabled:text-slate-300 disabled:hover:bg-transparent"
        aria-label={`Aumentar cantidad de ${productName}`}
      >
        <Plus className="size-4" />
      </button>
    </div>
  );
}

function CatalogCheckoutPage() {
  const navigate = useNavigate();
  const { isAuthenticated, startLogin } = useCustomerSession();
  const { cartItems, whatsappAvailable, onSendWhatsApp, onChangeQuantity } = useOutletContext();
  const summary = getCheckoutSummary(cartItems);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirmStep, setConfirmStep] = useState('idle'); // 'idle' | 'warn'
  const [successOpen, setSuccessOpen] = useState(false);
  const [sending, setSending] = useState(false);

  const handleConfirmSend = async () => {
    setSending(true);
    try {
      await onSendWhatsApp();
      setSuccessOpen(true);
    } finally {
      setSending(false);
      setConfirmOpen(false);
    }
  };

  useEffect(() => {
    if (cartItems.length === 0 || isAuthenticated) return;
    startLogin('/pedido');
  }, [cartItems.length, isAuthenticated, startLogin]);

  if (cartItems.length === 0) {
    return <EmptyCheckoutState />;
  }

  if (!isAuthenticated) {
    return (
      <div className="flex flex-1 items-center justify-center px-6 py-10">
        <div className="flex w-full max-w-md flex-col items-center text-center">
          <h1 className="text-balance text-2xl font-bold text-slate-900 sm:text-3xl">
            Inicia sesión para continuar
          </h1>
          <p className="mt-3 text-pretty text-sm leading-6 text-slate-500">
            Tu pedido se guarda en este navegador. Al iniciar sesión vas a volver aquí.
          </p>
        </div>
      </div>
    );
  }

  return (
    <>
      <main className="content-container py-6 lg:py-10">
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-10 xl:grid-cols-[minmax(0,1fr)_24rem]">
          {/* ── Left: Cart ── */}
          <section className="min-w-0">
            <div className="mb-6 flex items-center justify-between gap-4">
              <h1 className="text-balance text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                Mi carrito
              </h1>
              <button
                type="button"
                onClick={() => navigate('/')}
                className="cursor-pointer text-sm font-medium text-slate-600 transition-colors duration-150 ease-out hover:text-slate-900"
              >
                Seguir comprando
              </button>
            </div>

            <ul className="flex flex-col gap-3">
              {cartItems.map((item) => {
                const subtotal = Number(item.precio || 0) * item.quantity;
                const maxStock = Math.max(Number(item.stock) || 1, 1);

                return (
                  <li
                    key={item.id_producto}
                    className="flex gap-4 rounded-2xl border border-slate-200 bg-white p-4 sm:gap-5 sm:p-5"
                  >
                    <div className="size-20 shrink-0 overflow-hidden rounded-xl bg-slate-50 ring-1 ring-black/5 sm:size-24">
                      {item.imagen_url ? (
                        <img
                          src={item.imagen_url}
                          alt={item.nombre_producto}
                          loading="lazy"
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center text-[10px] text-slate-400">
                          Sin imagen
                        </div>
                      )}
                    </div>

                    <div className="flex min-w-0 flex-1 flex-col gap-2">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <h2 className="line-clamp-2 text-sm font-semibold text-slate-900 sm:text-base">
                            {item.nombre_producto}
                          </h2>
                          {item.tipo && (
                            <p className="mt-0.5 text-xs text-slate-500">
                              {getCategoryLabel(item.tipo)}
                            </p>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => onChangeQuantity(item.id_producto, 0)}
                          className={cn(
                            'flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-slate-400',
                            'transition-[color,background-color,transform] duration-150 ease-out',
                            'hover:bg-rose-50 hover:text-rose-600 active:scale-[0.96]',
                          )}
                          aria-label={`Quitar ${item.nombre_producto} del carrito`}
                        >
                          <Trash2 className="size-4" />
                        </button>
                      </div>

                      <div className="mt-auto flex items-end justify-between gap-3 pt-1">
                        <CurrencyAmount
                          value={subtotal}
                          className="text-base font-bold text-slate-900 sm:text-lg"
                        />
                        <QuantityStepper
                          value={item.quantity}
                          min={1}
                          max={maxStock}
                          onChange={(next) => onChangeQuantity(item.id_producto, next)}
                          productName={item.nombre_producto}
                        />
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>

          {/* ── Right: Order Summary ── */}
          <aside className="lg:sticky lg:top-[92px] lg:self-start">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
              <h2 className="text-base font-bold text-slate-900">Resumen del pedido</h2>

              <dl className="mt-5 flex flex-col gap-3 text-sm">
                <div className="flex items-center justify-between text-slate-600">
                  <dt className="inline-flex items-center gap-1">
                    Subtotal (<NumberFlow value={summary.totalItems} />{' '}
                    {summary.totalItems === 1 ? 'pieza' : 'piezas'})
                  </dt>
                  <dd>
                    <CurrencyAmount value={summary.total} className="text-slate-900" />
                  </dd>
                </div>
                <div className="flex items-center justify-between text-slate-600">
                  <dt>Envío</dt>
                  <dd className="text-slate-500">Por acordar</dd>
                </div>
              </dl>

              <div className="my-5 h-px bg-slate-100" aria-hidden="true" />

              <div className="flex items-end justify-between">
                <span className="text-sm font-semibold text-slate-900">Total</span>
                <CurrencyAmount
                  value={summary.total}
                  className="text-2xl font-bold text-slate-900"
                />
              </div>

              <div className="mt-6 flex flex-col gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmOpen(true)}
                  disabled={!whatsappAvailable}
                  className={cn(
                    'inline-flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-full bg-slate-900 px-5 text-sm font-semibold text-white',
                    'transition-[background-color,transform] duration-150 ease-out',
                    'hover:bg-slate-800 active:scale-[0.98]',
                    'disabled:cursor-not-allowed disabled:bg-slate-300 disabled:active:scale-100',
                  )}
                >
                  <WhatsAppIcon className="size-4" />
                  Enviar cotización por WhatsApp
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/')}
                  className={cn(
                    'inline-flex min-h-12 cursor-pointer items-center justify-center rounded-full border border-slate-200 bg-white px-5 text-sm font-medium text-slate-700',
                    'transition-[background-color,transform] duration-150 ease-out',
                    'hover:bg-slate-50 active:scale-[0.98]',
                  )}
                >
                  Seguir comprando
                </button>
              </div>

              {!whatsappAvailable && (
                <p className="mt-3 text-center text-xs text-amber-700">
                  WhatsApp no está configurado.
                </p>
              )}

              <p className="mt-4 text-pretty text-center text-[11px] leading-5 text-slate-400">
                Se descargará tu cotización en PDF y se abrirá WhatsApp para enviarla.
              </p>
            </div>
          </aside>
        </div>
      </main>

      <Dialog
        open={confirmOpen}
        onOpenChange={(open) => {
          setConfirmOpen(open);
          if (!open) setConfirmStep('idle');
        }}
      >
        <DialogContent showCloseButton={false}>
          <div className="relative min-h-72 overflow-hidden">
            <AnimatePresence mode="popLayout" initial={false}>
              {confirmStep === 'idle' && (
                <motion.div
                  key="idle"
                  initial={{ opacity: 0, scale: 0.96, y: 4 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.96, y: -4 }}
                  transition={{ duration: 0.16, ease: [0.23, 1, 0.32, 1] }}
                  className="flex flex-col items-center text-center"
                >
                  <div className="flex size-14 items-center justify-center rounded-full bg-[#25D366]/10">
                    <WhatsAppIcon className="size-7 text-[#25D366]" />
                  </div>

                  <DialogTitle className="mt-4">¿Enviar cotización?</DialogTitle>
                  <DialogDescription className="mt-2">
                    Se descargará el PDF de tu cotización.
                  </DialogDescription>
                  <p className="mt-3 text-sm text-slate-500">
                    WhatsApp se abrirá para que puedas enviarlo.
                  </p>

                  <div className="mt-6 flex w-full flex-col gap-2">
                    <button
                      type="button"
                      onClick={() => setConfirmStep('warn')}
                      className={cn(
                        'inline-flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-full bg-[#25D366] px-5 text-sm font-semibold text-white',
                        'transition-[background-color,transform] duration-150 ease-out',
                        'hover:bg-[#1FB855] active:scale-[0.98]',
                      )}
                    >
                      <WhatsAppIcon className="size-4" />
                      Confirmar y enviar
                    </button>
                    <DialogClose
                      className={cn(
                        'inline-flex min-h-12 cursor-pointer items-center justify-center rounded-full border border-slate-200 bg-white px-5 text-sm font-medium text-slate-700',
                        'transition-[background-color,transform] duration-150 ease-out',
                        'hover:bg-slate-50 active:scale-[0.98]',
                      )}
                    >
                      Cancelar
                    </DialogClose>
                  </div>
                </motion.div>
              )}

              {confirmStep === 'warn' && (
                <motion.div
                  key="warn"
                  initial={{ opacity: 0, scale: 0.96, y: 4 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.96, y: -4 }}
                  transition={{ duration: 0.16, ease: [0.23, 1, 0.32, 1] }}
                  className="flex flex-col items-center text-center"
                >
                  <div className="flex size-14 items-center justify-center rounded-full bg-rose-50">
                    <TriangleAlert className="size-7 text-rose-500" />
                  </div>

                  <DialogTitle className="mt-4">¿Estás seguro?</DialogTitle>
                  <DialogDescription className="mt-2">
                    Se abrirá WhatsApp para enviar tu cotización.
                  </DialogDescription>

                  <p className="mt-3 text-sm font-medium text-rose-600">
                    Una vez enviada, no podrás modificar esta cotización.
                  </p>

                  <div className="mt-6 flex w-full flex-col gap-2">
                    <button
                      type="button"
                      onClick={handleConfirmSend}
                      disabled={sending}
                      className={cn(
                        'inline-flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-full bg-[#25D366] px-5 text-sm font-semibold text-white',
                        'transition-[background-color,transform] duration-150 ease-out',
                        'hover:bg-[#1FB855] active:scale-[0.98]',
                        'disabled:cursor-not-allowed disabled:opacity-60 disabled:active:scale-100',
                      )}
                    >
                      <WhatsAppIcon className="size-4" />
                      {sending ? 'Generando...' : 'Sí, enviar ahora'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmStep('idle')}
                      disabled={sending}
                      className={cn(
                        'inline-flex min-h-12 cursor-pointer items-center justify-center rounded-full border border-slate-200 bg-white px-5 text-sm font-medium text-slate-700',
                        'transition-[background-color,transform] duration-150 ease-out',
                        'hover:bg-slate-50 active:scale-[0.98]',
                        'disabled:cursor-not-allowed disabled:opacity-50',
                      )}
                    >
                      Regresar
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={successOpen} onOpenChange={setSuccessOpen}>
        <DialogContent showCloseButton={false}>
          <div className="flex flex-col items-center text-center">
            <div className="flex size-14 items-center justify-center rounded-full bg-green-50">
              <CheckCircle2 className="size-7 text-green-500" />
            </div>

            <DialogTitle className="mt-4">¡Cotización enviada!</DialogTitle>
            <DialogDescription className="mt-2">
              Tu cotización ya se descargó. Adjúntalo en WhatsApp y envíalo para completar la
              compra.
            </DialogDescription>

            <div className="mt-6 w-full">
              <DialogClose
                className={cn(
                  'inline-flex min-h-12 w-full cursor-pointer items-center justify-center rounded-full bg-slate-900 px-5 text-sm font-semibold text-white',
                  'transition-[background-color,transform] duration-150 ease-out',
                  'hover:bg-slate-800 active:scale-[0.98]',
                )}
              >
                Listo
              </DialogClose>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

export default CatalogCheckoutPage;
