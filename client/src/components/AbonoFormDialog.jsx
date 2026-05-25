import { useEffect, useState } from 'react';
import { Dialog } from '@base-ui-components/react/dialog';
import { toast } from 'sonner';
import { X } from 'lucide-react';
import { adminApi } from '../lib/api';
import Button from './ui/Button';
import Input from './ui/Input';
import { cn } from '../lib/cn';
import { CurrencyAmount } from '../lib/currency';

function AbonoFormDialog({ open, onOpenChange, ventaId, saldoPendiente, onSuccess }) {
  const [monto, setMonto] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open) {
      setMonto('');
      setError('');
      setLoading(false);
    }
  }, [open]);

  const parsedMonto = Number(monto);
  const isValidMonto =
    !Number.isNaN(parsedMonto) && parsedMonto > 0 && parsedMonto <= saldoPendiente;

  async function handleSubmit(event) {
    event.preventDefault();
    if (!isValidMonto) {
      setError(
        parsedMonto > saldoPendiente
          ? `El abono no puede exceder el saldo (${saldoPendiente})`
          : 'Ingresa un monto valido mayor a 0',
      );
      return;
    }

    setLoading(true);
    setError('');
    try {
      const res = await adminApi.post(`/ventas/${ventaId}/abonos`, {
        monto_abonado: parsedMonto,
      });
      toast.success('Abono registrado');
      onSuccess?.(res.data);
      onOpenChange(false);
    } catch (err) {
      setError(err?.response?.data?.error?.message || err.message || 'Error al registrar abono');
    } finally {
      setLoading(false);
    }
  }

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Backdrop
          className={cn(
            'fixed inset-0 z-[60] bg-slate-950/60 backdrop-blur-sm',
            'transition-opacity duration-300 ease-[cubic-bezier(0.32,0.72,0,1)]',
            'data-[starting-style]:opacity-0 data-[ending-style]:opacity-0',
          )}
        />
        <Dialog.Popup
          className={cn(
            'fixed left-1/2 top-1/2 z-[60] w-full max-w-md -translate-x-1/2 -translate-y-1/2',
            'rounded-2xl bg-white p-6 shadow-2xl outline-none',
            'transition-[transform,opacity] duration-300 ease-[cubic-bezier(0.32,0.72,0,1)]',
            'data-[starting-style]:scale-[0.96] data-[starting-style]:opacity-0',
            'data-[ending-style]:scale-[0.96] data-[ending-style]:opacity-0',
          )}
        >
          <div className="flex items-start justify-between gap-4">
            <div>
              <Dialog.Title className="text-lg font-bold text-slate-900">
                Registrar abono
              </Dialog.Title>
              <Dialog.Description className="mt-1 text-sm text-slate-500">
                Saldo pendiente:{' '}
                <CurrencyAmount value={saldoPendiente} className="font-semibold text-slate-900" />
              </Dialog.Description>
            </div>
            <Dialog.Close
              className="inline-flex size-8 cursor-pointer items-center justify-center rounded-full text-slate-400 transition-colors duration-150 ease-out hover:bg-slate-100 hover:text-slate-700"
              aria-label="Cerrar"
            >
              <X className="size-4" />
            </Dialog.Close>
          </div>

          <form onSubmit={handleSubmit} className="mt-5 flex flex-col gap-4">
            <Input
              id="monto_abonado"
              name="monto_abonado"
              type="number"
              step="0.01"
              label="Monto"
              value={monto}
              onChange={(event) => setMonto(event.target.value)}
              placeholder="0.00"
              autoFocus
              startAdornment="$"
              endAdornment="MXN"
              className="tabular-nums"
            />
            {error && <p className="text-sm text-red-600">{error}</p>}

            <div className="mt-2 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => onOpenChange(false)}
                disabled={loading}
                className="cursor-pointer rounded-lg px-4 py-2 text-sm font-medium text-slate-600 transition-colors duration-150 ease-out hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Cancelar
              </button>
              <Button type="submit" disabled={loading || !isValidMonto}>
                {loading ? 'Registrando...' : 'Registrar abono'}
              </Button>
            </div>
          </form>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export default AbonoFormDialog;
