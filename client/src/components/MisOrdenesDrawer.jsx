import { useEffect, useState } from 'react';
import { Dialog } from '@base-ui-components/react/dialog';
import { AnimatePresence, motion } from 'motion/react';
import { ChevronRight, Download, Loader2, Receipt, Wallet, X } from 'lucide-react';
import { customerApi } from '../lib/api';
import { downloadRemisionPdf } from '../lib/remisionPdf';
import { WhatsAppLogo } from './WhatsAppButton';
import Skeleton from './ui/Skeleton';
import { cn } from '../lib/cn';
import { CurrencyAmount, formatCurrency } from '../lib/currency';

const dateFormatter = new Intl.DateTimeFormat('es-MX', { dateStyle: 'medium' });
const dateTimeFormatter = new Intl.DateTimeFormat('es-MX', {
  dateStyle: 'medium',
  timeStyle: 'short',
});

function VentaRow({ venta, cliente }) {
  const [expanded, setExpanded] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const isCredito = venta.tipo_pago === 'A';
  const hasPending = Number(venta.saldo_pendiente) > 0;

  const handleWhatsApp = (e) => {
    e.stopPropagation();
    const folio = String(venta.id_venta).padStart(4, '0');
    const saldo = formatCurrency(venta.saldo_pendiente);
    const text = encodeURIComponent(
      `Hola, me gustaría abonar a mi pedido #${folio}. Saldo pendiente: ${saldo}.`,
    );
    const phone = import.meta.env.VITE_WHATSAPP_NUMBER;
    window.open(`https://wa.me/${phone}?text=${text}`, '_blank');
  };

  const handleDownload = async (e) => {
    e.stopPropagation();
    setDownloading(true);
    try {
      let freshProfile = null;
      try {
        const profileRes = await customerApi.get('/me/profile');
        freshProfile = profileRes.data;
      } catch {
        freshProfile = null;
      }

      const pdfCliente = {
        ...venta.cliente,
        ...cliente,
        ...freshProfile,
        nombre: freshProfile?.nombre ?? cliente?.nombre ?? venta.cliente?.nombre ?? 'Cliente',
        telefono: freshProfile?.telefono ?? cliente?.telefono ?? venta.cliente?.telefono ?? null,
        email: freshProfile?.email ?? cliente?.email ?? venta.cliente?.email ?? null,
        escuela: freshProfile?.escuela ?? cliente?.escuela ?? venta.cliente?.escuela ?? null,
      };

      await downloadRemisionPdf({
        id_venta: venta.id_venta,
        fecha: venta.fecha,
        tipo_pago: venta.tipo_pago,
        total: venta.total,
        cliente_nombre: pdfCliente.nombre,
        cliente_email: pdfCliente.email,
        cliente_telefono: pdfCliente.telefono,
        cliente_escuela: pdfCliente.escuela,
        cliente: pdfCliente,
        productos: venta.productos.map((item) => ({
          nombre_producto: item.producto?.nombre_producto ?? `Producto ${item.id_producto}`,
          cantidad: item.cantidad,
          p_unitario_venta: item.p_unitario_venta,
          imagen_url: item.imagen_url ?? item.producto?.imagen_url ?? null,
          producto: {
            ...item.producto,
            imagen_url: item.producto?.imagen_url ?? item.imagen_url ?? null,
          },
        })),
        abonos: venta.abonos,
        saldo_pendiente: venta.saldo_pendiente,
      });
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="border-b border-slate-100 last:border-0">
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        className="flex w-full cursor-pointer items-center gap-3 px-6 py-4 text-left hover:bg-slate-50/60"
      >
        {/* Folio + fecha */}
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold tabular-nums text-slate-900">
            Pedido #{String(venta.id_venta).padStart(4, '0')}
          </p>
          <p className="mt-0.5 text-xs text-slate-500">
            {venta.fecha ? dateFormatter.format(new Date(venta.fecha)) : '—'}
          </p>
        </div>

        {/* Tipo + total */}
        <div className="flex flex-col items-end gap-1">
          <span
            className={cn(
              'inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold',
              isCredito ? 'bg-amber-50 text-amber-700' : 'bg-emerald-50 text-emerald-700',
            )}
          >
            {isCredito ? 'Crédito' : 'Contado'}
          </span>
          <CurrencyAmount
            value={venta.total}
            className="text-sm font-bold tabular-nums text-slate-900"
          />
        </div>

        <ChevronRight className={cn('size-4 shrink-0 text-slate-400', expanded && 'rotate-90')} />
      </button>

      {/* Accordion detail */}
      <AnimatePresence initial={false}>
        {expanded && (
          <motion.div
            initial={{ height: 0 }}
            animate={{ height: 'auto' }}
            exit={{ height: 0 }}
            transition={{ type: 'spring', stiffness: 300, damping: 30, restDelta: 0.001 }}
            style={{ overflow: 'hidden' }}
            className="bg-slate-50/40"
          >
            <motion.div
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ type: 'spring', stiffness: 400, damping: 35, delay: 0.03 }}
              className="px-6 pb-4"
            >
              {/* Productos */}
              <p className="mb-2 text-xs font-semibold text-slate-400">Productos</p>
              <ul className="mb-3 divide-y divide-slate-100 rounded-xl border border-slate-100 bg-white">
                {venta.productos.map((item) => (
                  <li
                    key={item.id_producto}
                    className="flex items-center justify-between gap-3 px-3 py-2.5"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-slate-900">
                        {item.producto?.nombre_producto || `Producto ${item.id_producto}`}
                      </p>
                      <p className="mt-0.5 text-xs tabular-nums text-slate-500">
                        {item.cantidad} × <CurrencyAmount value={item.p_unitario_venta} />
                      </p>
                    </div>
                    <CurrencyAmount
                      value={Number(item.cantidad) * Number(item.p_unitario_venta)}
                      className="shrink-0 text-sm font-semibold tabular-nums text-slate-900"
                    />
                  </li>
                ))}
              </ul>

              {/* Abonos (solo crédito) */}
              {isCredito && venta.abonos.length > 0 && (
                <>
                  <p className="mb-2 text-xs font-semibold text-slate-400">Abonos realizados</p>
                  <ul className="divide-y divide-slate-100 rounded-xl border border-slate-100 bg-white">
                    {venta.abonos.map((abono) => (
                      <li
                        key={abono.id_abono}
                        className="flex items-center justify-between px-3 py-2.5"
                      >
                        <p className="text-sm text-slate-600">
                          {abono.fecha ? dateTimeFormatter.format(new Date(abono.fecha)) : '—'}
                        </p>
                        <CurrencyAmount
                          value={abono.monto_abonado}
                          className="text-sm font-semibold tabular-nums text-emerald-600"
                        />
                      </li>
                    ))}
                  </ul>
                </>
              )}

              {/* Resumen saldo */}
              {isCredito && (
                <div
                  className={cn(
                    'mt-3 flex items-center justify-between rounded-xl px-3 py-2.5',
                    hasPending ? 'bg-rose-50' : 'bg-emerald-50',
                  )}
                >
                  <p
                    className={cn(
                      'text-sm font-semibold',
                      hasPending ? 'text-rose-700' : 'text-emerald-700',
                    )}
                  >
                    {hasPending ? 'Saldo pendiente' : 'Liquidado'}
                  </p>
                  {hasPending ? (
                    <CurrencyAmount
                      value={venta.saldo_pendiente}
                      className="text-sm font-bold tabular-nums text-rose-700"
                    />
                  ) : (
                    <span className="text-sm font-semibold text-emerald-700">✓</span>
                  )}
                </div>
              )}

              {/* Acciones */}
              <div className={cn('mt-3', hasPending && 'grid grid-cols-2 gap-2')}>
                {hasPending && (
                  <motion.button
                    type="button"
                    onClick={handleWhatsApp}
                    whileTap={{ scale: 0.97 }}
                    transition={{ type: 'spring', stiffness: 400, damping: 17 }}
                    className="flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#25D366] py-2.5 text-sm font-medium text-white hover:bg-[#1ebe5d]"
                  >
                    <WhatsAppLogo className="size-4" />
                    Pagar adeudo
                  </motion.button>
                )}
                <motion.button
                  type="button"
                  onClick={handleDownload}
                  disabled={downloading}
                  whileTap={downloading ? {} : { scale: 0.97 }}
                  transition={{ type: 'spring', stiffness: 400, damping: 17 }}
                  className={cn(
                    'flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-slate-200 py-2.5 text-sm font-medium text-slate-600 hover:border-primary hover:text-primary disabled:cursor-default disabled:opacity-60',
                    !hasPending && 'w-full',
                  )}
                >
                  {downloading ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <Download className="size-4" />
                  )}
                  Descargar remisión
                </motion.button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function MisOrdenesDrawer({ open, onOpenChange }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [errorCode, setErrorCode] = useState(null);
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    if (!open) {
      setData(null);
      setError('');
      setErrorCode(null);
      return undefined;
    }

    let cancelled = false;

    async function fetchData() {
      setLoading(true);
      setError('');
      setErrorCode(null);
      try {
        const [ordersRes, profileRes] = await Promise.all([
          customerApi.get('/me/orders'),
          customerApi.get('/me/profile'),
        ]);
        if (!cancelled) {
          setData({
            ...ordersRes.data,
            cliente: {
              ...ordersRes.data.cliente,
              ...profileRes.data,
            },
          });
        }
      } catch (err) {
        if (!cancelled) {
          setErrorCode(err.status === 403 ? 'FORBIDDEN' : 'ERROR');
          setError(err.message || 'No se pudo cargar la información');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    fetchData();
    return () => {
      cancelled = true;
    };
  }, [open, retryCount]);

  const ventasPendientes = data?.ventas.filter((v) => Number(v.saldo_pendiente) > 0) ?? [];
  const ventasLiquidadas = data?.ventas.filter((v) => Number(v.saldo_pendiente) === 0) ?? [];

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Backdrop
          className={cn(
            'fixed inset-0 z-[55] bg-slate-950/40',
            'transition-opacity duration-200 ease-out',
            'data-[starting-style]:opacity-0 data-[ending-style]:opacity-0',
          )}
        />
        <Dialog.Popup
          className={cn(
            // Mobile: bottom sheet
            'fixed inset-x-0 bottom-0 z-[60] flex h-[92dvh] flex-col rounded-t-3xl bg-white shadow-2xl',
            // Desktop: right drawer
            'lg:inset-y-0 lg:right-0 lg:left-auto lg:h-dvh lg:max-h-none lg:w-full lg:max-w-xl lg:rounded-none lg:rounded-l-3xl',
            // Animation
            'transition-transform duration-300 ease-drawer',
            'data-[starting-style]:translate-y-full data-[ending-style]:translate-y-full',
            'lg:data-[starting-style]:translate-y-0 lg:data-[ending-style]:translate-y-0',
            'lg:data-[starting-style]:translate-x-full lg:data-[ending-style]:translate-x-full',
          )}
        >
          <div
            aria-hidden="true"
            className="absolute left-1/2 top-2 h-1 w-10 -translate-x-1/2 rounded-full bg-slate-200 lg:hidden"
          />

          {/* Header */}
          <div className="flex flex-col border-b border-slate-100">
            <div className="flex items-center justify-between px-6 py-5">
              <div className="flex items-center gap-3">
                <span className="flex size-9 items-center justify-center rounded-xl bg-primary-light text-primary">
                  <Receipt className="size-4" />
                </span>
                <div>
                  <Dialog.Title className="text-base font-bold text-slate-900">
                    Mis órdenes
                  </Dialog.Title>
                  <Dialog.Description className="text-xs text-slate-500">
                    {data
                      ? `${data.ventas.length} ${data.ventas.length === 1 ? 'pedido' : 'pedidos'} registrados`
                      : 'Historial de compras y adeudos'}
                  </Dialog.Description>
                </div>
              </div>
              <Dialog.Close
                className="flex size-8 cursor-pointer items-center justify-center rounded-full text-slate-500 transition-colors duration-150 ease-out hover:bg-slate-100"
                aria-label="Cerrar"
              >
                <X className="size-4" />
              </Dialog.Close>
            </div>
          </div>

          {/* Body */}
          <div className="no-scrollbar flex flex-1 flex-col overflow-y-auto">
            {/* Loading */}
            {loading && (
              <div className="flex flex-col gap-4 px-6 py-5">
                <Skeleton className="h-24 w-full rounded-2xl" />
                {Array.from({ length: 4 }, (_, i) => (
                  <div key={i} className="flex items-center gap-4 py-1">
                    <div className="flex-1 space-y-2">
                      <Skeleton className="h-3 w-1/3 rounded" />
                      <Skeleton className="h-3 w-1/4 rounded" />
                    </div>
                    <Skeleton className="h-6 w-20 rounded" />
                  </div>
                ))}
              </div>
            )}

            {/* Error */}
            {!loading && error && (
              <div className="m-5 rounded-2xl border border-rose-200 bg-rose-50 px-6 py-10 text-center">
                {errorCode === 'FORBIDDEN' ? (
                  <>
                    <p className="text-sm font-medium text-rose-700">
                      Esta sección es exclusiva para clientes registrados.
                    </p>
                    <p className="mt-1 text-xs text-rose-500">
                      Las ventas del negocio están en el panel de administración.
                    </p>
                  </>
                ) : (
                  <>
                    <p className="text-sm text-rose-700">{error}</p>
                    <button
                      type="button"
                      onClick={() => setRetryCount((c) => c + 1)}
                      className="mt-3 cursor-pointer text-sm font-medium text-rose-700 underline hover:no-underline"
                    >
                      Reintentar
                    </button>
                  </>
                )}
              </div>
            )}

            {/* Authenticated Content: Orders Tab (Empty) */}
            {!loading && !error && data && data.ventas.length === 0 && (
              <div className="flex flex-1 flex-col items-center justify-center gap-1.5 px-6 py-12 text-center">
                <p className="text-sm font-medium text-slate-700">Sin pedidos registrados</p>
                <p className="text-sm text-slate-500">Cuando realices una compra aparecerá aquí.</p>
              </div>
            )}

            {/* Authenticated Content: Orders Tab (With Sales) */}
            {!loading && !error && data && data.ventas.length > 0 && (
              <>
                {/* Saldo pendiente total */}
                {data.cliente.saldo_pendiente_total > 0 && (
                  <div className="border-b border-slate-100 bg-rose-50/60 px-6 py-4">
                    <div className="flex items-center gap-3 rounded-2xl border border-rose-100 bg-white p-4">
                      <div className="flex size-10 items-center justify-center rounded-xl bg-rose-100 text-rose-600">
                        <Wallet className="size-4" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold text-rose-600">Saldo pendiente</p>
                        <p className="mt-0.5 text-xs text-slate-500">
                          {ventasPendientes.length}{' '}
                          {ventasPendientes.length === 1
                            ? 'pedido con adeudo'
                            : 'pedidos con adeudo'}
                        </p>
                      </div>
                      <CurrencyAmount
                        value={data.cliente.saldo_pendiente_total}
                        className="text-lg font-bold tabular-nums text-rose-600"
                      />
                    </div>
                  </div>
                )}

                {/* Pendientes */}
                {ventasPendientes.length > 0 && (
                  <div>
                    <p className="px-6 pb-2 pt-4 text-xs font-semibold text-rose-500">Con adeudo</p>
                    {ventasPendientes.map((venta) => (
                      <VentaRow key={venta.id_venta} venta={venta} cliente={data.cliente} />
                    ))}
                  </div>
                )}

                {/* Liquidadas / Contado */}
                {ventasLiquidadas.length > 0 && (
                  <div>
                    <p className="px-6 pb-2 pt-4 text-xs font-semibold text-slate-400">Historial</p>
                    {ventasLiquidadas.map((venta) => (
                      <VentaRow key={venta.id_venta} venta={venta} cliente={data.cliente} />
                    ))}
                  </div>
                )}
              </>
            )}
          </div>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export default MisOrdenesDrawer;
