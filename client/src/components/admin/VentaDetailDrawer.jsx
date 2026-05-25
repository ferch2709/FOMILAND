import { useEffect, useState } from 'react';
import { Dialog } from '@base-ui-components/react/dialog';
import { Download, Pencil, Plus, Trash2, User, X } from 'lucide-react';
import { toast } from 'sonner';
import { adminApi } from '../../lib/api';
import { downloadRemisionPdf } from '../../lib/remisionPdf';
import Button from '../ui/Button';
import Skeleton from '../ui/Skeleton';
import Badge from '../ui/Badge';
import AbonoFormDialog from '../AbonoFormDialog';
import { cn } from '../../lib/cn';
import { formatMxPhone } from '../../lib/phone';
import { CurrencyAmount } from '../../lib/currency';

const dateFormatter = new Intl.DateTimeFormat('es-MX', {
  dateStyle: 'medium',
  timeStyle: 'short',
});

function VentaDetailDrawer({
  open,
  onOpenChange,
  ventaId,
  initialVenta = null,
  onUpdated,
  onDeleted,
  onEdit,
  showEdit = true,
  showDelete = true,
}) {
  const [venta, setVenta] = useState(initialVenta);
  const [error, setError] = useState('');
  const [abonoDialogOpen, setAbonoDialogOpen] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (!open || !ventaId) {
      setVenta(null);
      setError('');
      return undefined;
    }

    // Si nos pasaron initialVenta para este ventaId, usarla sin fetch (sin flash en blanco)
    if (initialVenta && Number(initialVenta.id_venta) === Number(ventaId)) {
      setVenta(initialVenta);
      setError('');
      return undefined;
    }

    let cancelled = false;

    async function fetchVenta() {
      setError('');
      try {
        const res = await adminApi.get(`/ventas/${ventaId}`);
        if (!cancelled) setVenta(res.data);
      } catch (err) {
        if (!cancelled) setError(err.message || 'No se pudo cargar la venta');
      }
    }

    fetchVenta();
    return () => {
      cancelled = true;
    };
  }, [open, ventaId, initialVenta]);

  function handleAbonoSuccess(updatedVenta) {
    setVenta(updatedVenta);
    onUpdated?.(updatedVenta);
  }

  async function handleDownloadPdf() {
    if (!venta) return;
    try {
      await downloadRemisionPdf(venta);
    } catch {
      toast.error('Error al generar el PDF');
    }
  }

  async function handleDelete() {
    if (!venta) return;
    setDeleting(true);
    try {
      await adminApi.delete(`/ventas/${venta.id_venta}`);
      toast.success('Venta eliminada');
      setConfirmDeleteOpen(false);
      onOpenChange(false);
      onDeleted?.(venta.id_venta);
    } catch (err) {
      toast.error(err?.response?.data?.error?.message || 'Error al eliminar la venta');
    } finally {
      setDeleting(false);
    }
  }

  function handleEdit() {
    if (!venta) return;
    onOpenChange(false);
    onEdit?.(venta.id_venta);
  }

  const isCredito = venta?.tipo_pago === 'A';
  const totalAbonado = (venta?.abonos || []).reduce((sum, a) => sum + Number(a.monto_abonado), 0);
  const clienteName = venta?.cliente?.nombre;

  return (
    <>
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
              'lg:inset-y-0 lg:right-0 lg:left-auto lg:h-dvh lg:max-h-none lg:w-full lg:max-w-2xl lg:rounded-none lg:rounded-l-3xl',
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
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-5">
              <div>
                <Dialog.Title className="text-base font-bold text-slate-900">
                  {venta ? `Venta #${String(venta.id_venta).padStart(4, '0')}` : 'Detalle de venta'}
                </Dialog.Title>
                <Dialog.Description className="text-xs text-slate-500">
                  {venta?.fecha
                    ? dateFormatter.format(new Date(venta.fecha))
                    : 'Consulta del ticket de venta'}
                </Dialog.Description>
              </div>
              <Dialog.Close
                className="flex size-9 cursor-pointer items-center justify-center rounded-lg text-slate-500 transition-colors duration-150 ease-out hover:bg-slate-100 hover:text-slate-700"
                aria-label="Cerrar"
              >
                <X className="size-4" />
              </Dialog.Close>
            </div>

            {/* Body */}
            <div className="no-scrollbar flex-1 overflow-y-auto px-6 py-5">
              {!venta && !error && (
                <div className="flex flex-col gap-4">
                  <Skeleton className="h-24 w-full rounded-2xl" />
                  <Skeleton className="h-40 w-full rounded-2xl" />
                  <Skeleton className="h-32 w-full rounded-2xl" />
                </div>
              )}

              {error && (
                <div className="rounded-2xl border border-rose-200 bg-rose-50 p-5 text-center">
                  <p className="text-sm text-rose-700">{error}</p>
                </div>
              )}

              {venta && !error && (
                <div className="flex flex-col gap-5">
                  {/* Cliente */}
                  {venta.cliente && (
                    <section className="rounded-2xl border border-slate-100 bg-slate-50/40 p-4">
                      <div className="flex items-center gap-2 text-xs font-semibold text-slate-400">
                        <User className="size-3.5" />
                        Cliente
                      </div>
                      <p className="mt-2 text-base font-semibold text-slate-900">{clienteName}</p>
                      {venta.cliente.email && (
                        <p className="text-sm text-slate-500">{venta.cliente.email}</p>
                      )}
                      {venta.cliente.telefono && (
                        <p className="text-sm text-slate-500 tabular-nums">
                          {formatMxPhone(venta.cliente.telefono)}
                        </p>
                      )}
                    </section>
                  )}

                  {/* Productos */}
                  <section className="rounded-2xl border border-slate-100">
                    <div className="border-b border-slate-100 px-4 py-3">
                      <h3 className="text-sm font-bold text-slate-900">Productos</h3>
                    </div>
                    <ul className="divide-y divide-slate-100">
                      {(venta.productos || []).map((item) => (
                        <li
                          key={`${item.id_producto}-${item.id_venta}`}
                          className="flex items-center gap-3 px-4 py-3"
                        >
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-semibold text-slate-900">
                              {item.producto?.nombre_producto || `Producto ${item.id_producto}`}
                            </p>
                            <p className="mt-0.5 inline-flex items-center gap-1 text-xs text-slate-500 tabular-nums">
                              {item.cantidad} ×
                              <CurrencyAmount value={item.p_unitario_venta} />
                            </p>
                          </div>
                          <CurrencyAmount
                            value={Number(item.cantidad) * Number(item.p_unitario_venta)}
                            className="text-sm font-semibold tabular-nums text-slate-900"
                          />
                        </li>
                      ))}
                    </ul>
                  </section>

                  {/* Resumen pago */}
                  <section className="rounded-2xl border border-slate-100 p-4">
                    <h3 className="text-sm font-bold text-slate-900">Resumen de pago</h3>
                    <div className="mt-3 flex items-center justify-between text-sm">
                      <span className="text-slate-500">Tipo</span>
                      <Badge variant={isCredito ? 'L' : 'F'}>
                        {isCredito ? 'Credito' : 'Contado'}
                      </Badge>
                    </div>
                    <div className="mt-2 flex items-end justify-between">
                      <span className="text-sm text-slate-500">Total</span>
                      <CurrencyAmount
                        value={venta.total}
                        className="text-xl font-bold tabular-nums text-slate-900"
                      />
                    </div>

                    {isCredito && (
                      <>
                        <div className="my-3 h-px bg-slate-100" />
                        <div className="flex items-center justify-between text-sm">
                          <span className="text-slate-500">Abonado</span>
                          <CurrencyAmount
                            value={totalAbonado}
                            className="font-semibold tabular-nums text-emerald-600"
                          />
                        </div>
                        <div className="mt-2 flex items-end justify-between">
                          <span className="text-sm text-slate-500">Saldo</span>
                          <CurrencyAmount
                            value={venta.saldo_pendiente}
                            className={cn(
                              'text-lg font-bold tabular-nums',
                              Number(venta.saldo_pendiente) > 0
                                ? 'text-rose-600'
                                : 'text-emerald-600',
                            )}
                          />
                        </div>
                      </>
                    )}
                  </section>

                  {/* Historial de abonos */}
                  {isCredito && venta.abonos?.length > 0 && (
                    <section className="rounded-2xl border border-slate-100 p-4">
                      <h3 className="text-sm font-bold text-slate-900">Historial de abonos</h3>
                      <ul className="mt-3 flex flex-col gap-2">
                        {venta.abonos.map((abono) => (
                          <li
                            key={abono.id_abono}
                            className="flex items-center justify-between gap-4 border-b border-slate-100 pb-2 last:border-0 last:pb-0"
                          >
                            <p className="text-sm text-slate-700 tabular-nums">
                              {abono.fecha
                                ? dateFormatter.format(new Date(abono.fecha))
                                : 'Sin fecha'}
                            </p>
                            <CurrencyAmount
                              value={abono.monto_abonado}
                              className="text-sm font-semibold tabular-nums text-slate-900"
                            />
                          </li>
                        ))}
                      </ul>
                    </section>
                  )}
                </div>
              )}
            </div>

            {/* Footer */}
            {venta && !error && (
              <div
                className="flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 bg-slate-50/50 px-6 py-4"
                style={{ paddingBottom: 'max(1rem, env(safe-area-inset-bottom))' }}
              >
                {showDelete && (
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteOpen(true)}
                    className="inline-flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-rose-200 bg-white px-4 text-sm font-medium text-rose-600 transition-colors duration-150 ease-out hover:bg-rose-50"
                  >
                    <Trash2 className="size-4" />
                    Borrar venta
                  </button>
                )}
                {showEdit && (
                  <button
                    type="button"
                    onClick={handleEdit}
                    className="inline-flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 transition-colors duration-150 ease-out hover:bg-slate-50"
                  >
                    <Pencil className="size-4" />
                    Editar
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleDownloadPdf}
                  className="inline-flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 transition-colors duration-150 ease-out hover:bg-slate-50"
                >
                  <Download className="size-4" />
                  Descargar PDF
                </button>
                {isCredito && Number(venta.saldo_pendiente) > 0 && (
                  <Button
                    type="button"
                    onClick={() => setAbonoDialogOpen(true)}
                    className="inline-flex items-center gap-1.5 rounded-xl"
                  >
                    <Plus className="size-4" />
                    Registrar abono
                  </Button>
                )}
              </div>
            )}
          </Dialog.Popup>
        </Dialog.Portal>
      </Dialog.Root>

      {venta && (
        <AbonoFormDialog
          open={abonoDialogOpen}
          onOpenChange={setAbonoDialogOpen}
          ventaId={venta.id_venta}
          saldoPendiente={Number(venta.saldo_pendiente)}
          onSuccess={handleAbonoSuccess}
        />
      )}

      <Dialog.Root open={confirmDeleteOpen} onOpenChange={setConfirmDeleteOpen}>
        <Dialog.Portal>
          <Dialog.Backdrop
            className={cn(
              'fixed inset-0 z-[70] bg-slate-950/60 backdrop-blur-sm',
              'transition-opacity duration-300 ease-[cubic-bezier(0.32,0.72,0,1)]',
              'data-[starting-style]:opacity-0 data-[ending-style]:opacity-0',
            )}
          />
          <Dialog.Popup
            className={cn(
              'fixed left-1/2 top-1/2 z-[70] w-full max-w-sm -translate-x-1/2 -translate-y-1/2',
              'rounded-2xl bg-white p-6 shadow-2xl outline-none',
              'transition-[transform,opacity] duration-300 ease-[cubic-bezier(0.32,0.72,0,1)]',
              'data-[starting-style]:scale-[0.96] data-[starting-style]:opacity-0',
              'data-[ending-style]:scale-[0.96] data-[ending-style]:opacity-0',
            )}
          >
            <div className="flex size-12 items-center justify-center rounded-full bg-rose-50">
              <Trash2 className="size-5 text-rose-600" />
            </div>
            <Dialog.Title className="mt-4 text-lg font-bold text-slate-900">
              Eliminar venta
            </Dialog.Title>
            <Dialog.Description className="mt-1 text-sm text-slate-500">
              Esta accion es irreversible. Se eliminara la venta #
              {venta ? String(venta.id_venta).padStart(4, '0') : ''}, sus productos asociados y los
              abonos registrados. El stock se restaurara.
            </Dialog.Description>
            <div className="mt-6 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setConfirmDeleteOpen(false)}
                disabled={deleting}
                className="cursor-pointer rounded-lg px-4 py-2 text-sm font-medium text-slate-600 transition-colors duration-150 ease-out hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleDelete}
                disabled={deleting}
                className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold text-white transition-colors duration-150 ease-out hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {deleting ? 'Eliminando...' : 'Eliminar'}
              </button>
            </div>
          </Dialog.Popup>
        </Dialog.Portal>
      </Dialog.Root>
    </>
  );
}

export default VentaDetailDrawer;
