import { useEffect, useState } from 'react';
import { Dialog } from '@base-ui-components/react/dialog';
import { toast } from 'sonner';
import { X } from 'lucide-react';
import { adminApi } from '../lib/api';
import Button from './ui/Button';
import Input from './ui/Input';
import PhoneInput from './PhoneInput';
import EscuelaInput from './EscuelaInput';
import { cn } from '../lib/cn';

const EMPTY = {
  nombre: '',
  telefono: '',
  email: '',
  escuela: '',
  escuela_cct: null,
};

function ClientCreateDialog({ open, onOpenChange, initialName = '', onCreated }) {
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (open) {
      setForm({ ...EMPTY, nombre: initialName });
      setErrors({});
      setServerError('');
      setLoading(false);
    }
  }, [open, initialName]);

  function handleChange(field) {
    return (event) => {
      setForm((prev) => ({ ...prev, [field]: event.target.value }));
      if (errors[field]) {
        setErrors((prev) => {
          const next = { ...prev };
          delete next[field];
          return next;
        });
      }
    };
  }

  function handlePhoneChange(digits) {
    setForm((prev) => ({ ...prev, telefono: digits }));
    if (errors.telefono) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next.telefono;
        return next;
      });
    }
  }

  function handleEscuelaChange(next) {
    setForm((prev) => ({
      ...prev,
      escuela: next?.nombre || '',
      escuela_cct: next?.cct || null,
    }));
    if (errors.escuela) {
      setErrors((prev) => {
        const nextErrors = { ...prev };
        delete nextErrors.escuela;
        return nextErrors;
      });
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (!form.nombre.trim()) {
      setErrors({ nombre: 'El nombre es obligatorio' });
      return;
    }

    setLoading(true);
    setServerError('');
    try {
      const payload = {
        nombre: form.nombre.trim(),
        telefono: form.telefono.trim() || null,
        email: form.email.trim() || null,
        escuela: form.escuela.trim() || null,
        escuela_cct: form.escuela_cct || null,
      };
      const res = await adminApi.post('/clientes', payload);
      toast.success('Cliente registrado');
      onCreated?.(res.data);
      onOpenChange(false);
    } catch (err) {
      const fieldErrors = err?.response?.data?.error?.details;
      if (fieldErrors && typeof fieldErrors === 'object') {
        const mapped = {};
        for (const [key, value] of Object.entries(fieldErrors)) {
          mapped[key] = Array.isArray(value) ? value[0] : String(value);
        }
        setErrors(mapped);
      }
      setServerError(
        err?.response?.data?.error?.message || err.message || 'Error al crear cliente',
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Backdrop
          className={cn(
            'fixed inset-0 z-[60] bg-slate-950/40',
            'transition-opacity duration-200 ease-out',
            'data-[starting-style]:opacity-0 data-[ending-style]:opacity-0',
          )}
        />
        <Dialog.Popup
          className={cn(
            // Mobile: bottom sheet
            'fixed inset-x-0 bottom-0 z-[70] flex max-h-[92dvh] flex-col rounded-t-3xl bg-white shadow-2xl',
            // Desktop: right drawer
            'lg:inset-y-0 lg:right-0 lg:left-auto lg:h-dvh lg:max-h-none lg:w-full lg:max-w-md lg:rounded-none lg:rounded-l-3xl',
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

          <div className="flex items-center justify-between border-b border-slate-100 px-6 py-5">
            <div>
              <Dialog.Title className="text-base font-bold text-slate-900">
                Nuevo cliente
              </Dialog.Title>
              <Dialog.Description className="text-xs text-slate-500">
                Registra un cliente nuevo para asignarlo a esta venta.
              </Dialog.Description>
            </div>
            <Dialog.Close
              className="flex size-9 cursor-pointer items-center justify-center rounded-lg text-slate-500 transition-colors duration-150 ease-out hover:bg-slate-100 hover:text-slate-700"
              aria-label="Cerrar"
            >
              <X className="size-4" />
            </Dialog.Close>
          </div>

          <form
            id="client-create-drawer-form"
            onSubmit={handleSubmit}
            className="no-scrollbar flex-1 overflow-y-auto px-6 py-5"
          >
            <div className="flex flex-col gap-4">
              <Input
                id="cliente_nombre"
                name="nombre"
                label="Nombre"
                value={form.nombre}
                onChange={handleChange('nombre')}
                error={errors.nombre}
                autoFocus
                placeholder="Nombre completo"
              />
              <PhoneInput
                id="cliente_telefono"
                value={form.telefono}
                onChange={handlePhoneChange}
                error={errors.telefono}
              />
              <Input
                id="cliente_email"
                name="email"
                type="email"
                label="Correo (opcional)"
                value={form.email}
                onChange={handleChange('email')}
                error={errors.email}
                placeholder="correo@ejemplo.com"
              />
              <EscuelaInput
                value={{ nombre: form.escuela, cct: form.escuela_cct }}
                onValueChange={handleEscuelaChange}
                error={errors.escuela}
              />
              {serverError && <p className="text-sm text-red-600">{serverError}</p>}
            </div>
          </form>

          <div className="flex items-center justify-end gap-3 border-t border-slate-100 bg-slate-50/50 px-6 py-4">
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              disabled={loading}
              className="inline-flex h-10 cursor-pointer items-center justify-center rounded-xl border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 transition-colors duration-150 ease-out hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Cancelar
            </button>
            <Button
              type="submit"
              form="client-create-drawer-form"
              disabled={loading || !form.nombre.trim()}
              className="rounded-xl"
            >
              {loading ? 'Creando...' : 'Crear cliente'}
            </Button>
          </div>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export default ClientCreateDialog;
