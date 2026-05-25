import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Dialog } from '@base-ui-components/react/dialog';
import {
  ChevronRight,
  Eye,
  EyeOff,
  KeyRound,
  Mail,
  Pencil,
  Phone,
  ReceiptText,
  School,
  Sparkles,
  UserCircle2,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '../../lib/cn';
import { adminApi } from '../../lib/api';
import { formatMxPhone } from '../../lib/phone';
import Skeleton from '../ui/Skeleton';
import Input from '../ui/Input';
import Button from '../ui/Button';
import { CurrencyAmount } from '../../lib/currency';

const dateFormatter = new Intl.DateTimeFormat('es-MX', {
  dateStyle: 'medium',
});

const AVATAR_COLORS = [
  'bg-rose-100 text-rose-600',
  'bg-amber-100 text-amber-600',
  'bg-emerald-100 text-emerald-600',
  'bg-sky-100 text-sky-600',
  'bg-violet-100 text-violet-600',
  'bg-fuchsia-100 text-fuchsia-600',
];

function getAvatarColor(id) {
  const index = Number(id) % AVATAR_COLORS.length;
  return AVATAR_COLORS[Math.abs(index)];
}

function getInitials(nombre) {
  if (!nombre) return '?';
  const parts = nombre.trim().split(/\s+/);
  const first = parts[0]?.[0] || '';
  const second = parts[1]?.[0] || '';
  return (first + second).toUpperCase() || '?';
}

function DetailRow({ icon: Icon, label, value, placeholder = 'Sin registro' }) {
  return (
    <div className="flex items-start gap-3 py-4">
      <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-500">
        <Icon className="size-4" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[11px] font-semibold text-slate-400">{label}</p>
        <p className={cn('mt-0.5 truncate text-sm', value ? 'text-slate-800' : 'text-slate-300')}>
          {value || placeholder}
        </p>
      </div>
    </div>
  );
}

function ToggleVisibility({ show, onToggle }) {
  const Icon = show ? EyeOff : Eye;
  return (
    <button
      type="button"
      onClick={onToggle}
      className="flex size-9 cursor-pointer items-center justify-center rounded-lg text-gray-400 transition-colors duration-150 ease-out hover:text-gray-600"
      aria-label={show ? 'Ocultar contraseña' : 'Mostrar contraseña'}
    >
      <Icon className="size-4" />
    </button>
  );
}

function ClientDetailCard({
  cliente,
  open,
  onOpenChange,
  onVentaSelect,
  onUpdated,
  onClientNotFound,
}) {
  const [ventas, setVentas] = useState([]);
  const [loadingVentas, setLoadingVentas] = useState(false);

  // Edit mode
  const [isEditing, setIsEditing] = useState(false);
  const [editForm, setEditForm] = useState({});
  const [editErrors, setEditErrors] = useState({});
  const [saving, setSaving] = useState(false);

  // Password change
  const [showPasswordSection, setShowPasswordSection] = useState(false);
  const [passwordForm, setPasswordForm] = useState({ nueva: '', confirmar: '' });
  const [passwordErrors, setPasswordErrors] = useState({});
  const [showPassword, setShowPassword] = useState({ nueva: false, confirmar: false });
  const [savingPassword, setSavingPassword] = useState(false);

  useEffect(() => {
    if (!open || !cliente) {
      setVentas([]);
      setIsEditing(false);
      setShowPasswordSection(false);
      return undefined;
    }

    let cancelled = false;

    async function fetchHistorial() {
      setLoadingVentas(true);
      try {
        const res = await adminApi.get(`/ventas?id_cliente=${cliente.id_cliente}&limit=50`);
        if (!cancelled) setVentas(res.data ?? []);
      } catch {
        if (!cancelled) setVentas([]);
      } finally {
        if (!cancelled) setLoadingVentas(false);
      }
    }

    fetchHistorial();
    return () => {
      cancelled = true;
    };
  }, [open, cliente]);

  function startEditing() {
    setEditForm({
      nombre: cliente.nombre || '',
      email: cliente.email || '',
      telefono: cliente.telefono || '',
      escuela: cliente.escuela || '',
      frecuente: cliente.frecuente ?? false,
    });
    setEditErrors({});
    setPasswordForm({ nueva: '', confirmar: '' });
    setPasswordErrors({});
    setShowPasswordSection(false);
    setIsEditing(true);
  }

  function cancelEditing() {
    setIsEditing(false);
    setShowPasswordSection(false);
    setEditErrors({});
    setPasswordErrors({});
  }

  function updateField(field, value) {
    setEditForm((prev) => ({ ...prev, [field]: value }));
    setEditErrors((prev) => {
      const next = { ...prev };
      delete next[field];
      return next;
    });
  }

  function validateEdit() {
    const errs = {};
    if (!editForm.nombre?.trim()) errs.nombre = 'El nombre es obligatorio';
    if (editForm.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(editForm.email)) {
      errs.email = 'Correo inválido';
    }
    return errs;
  }

  async function handleSave() {
    const errs = validateEdit();
    if (Object.keys(errs).length > 0) {
      setEditErrors(errs);
      return;
    }

    setSaving(true);
    try {
      const res = await adminApi.patch(`/clientes/${cliente.id_cliente}`, {
        nombre: editForm.nombre.trim(),
        email: editForm.email.trim() || null,
        telefono: editForm.telefono.trim() || null,
        escuela: editForm.escuela.trim() || null,
        frecuente: editForm.frecuente,
      });
      toast.success('Cliente actualizado');
      onUpdated?.(res.data);
      setIsEditing(false);
      setShowPasswordSection(false);
    } catch (err) {
      if (err?.code === 'NOT_FOUND') {
        toast.error('Este cliente ya no existe en el sistema');
        onClientNotFound?.();
      } else {
        toast.error(err?.message || 'Error al guardar los cambios');
      }
    } finally {
      setSaving(false);
    }
  }

  function validatePassword() {
    const errs = {};
    if (!passwordForm.nueva) {
      errs.nueva = 'Ingresa la nueva contraseña';
    } else if (passwordForm.nueva.length < 8) {
      errs.nueva = 'Mínimo 8 caracteres';
    }
    if (!passwordForm.confirmar) {
      errs.confirmar = 'Confirma la contraseña';
    } else if (passwordForm.nueva !== passwordForm.confirmar) {
      errs.confirmar = 'Las contraseñas no coinciden';
    }
    return errs;
  }

  async function handleChangePassword() {
    const errs = validatePassword();
    if (Object.keys(errs).length > 0) {
      setPasswordErrors(errs);
      return;
    }

    setSavingPassword(true);
    try {
      await adminApi.post(`/clientes/${cliente.id_cliente}/password`, {
        password: passwordForm.nueva,
      });
      toast.success('Contraseña actualizada');
      setPasswordForm({ nueva: '', confirmar: '' });
      setPasswordErrors({});
      setShowPasswordSection(false);
    } catch (err) {
      if (err?.code === 'NOT_FOUND') {
        toast.error('Este cliente ya no existe en el sistema');
        onClientNotFound?.();
      } else if (err?.code === 'NO_EMAIL') {
        toast.error('Agrega un correo al cliente antes de crear su cuenta de acceso.');
      } else {
        toast.error(err?.message || 'Error al cambiar la contraseña');
      }
    } finally {
      setSavingPassword(false);
    }
  }

  const displayCliente = isEditing
    ? { ...cliente, nombre: editForm.nombre, frecuente: editForm.frecuente }
    : cliente;

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Backdrop
          className={cn(
            'fixed inset-0 z-40 bg-slate-950/40',
            'transition-opacity duration-200 ease-out',
            'data-[starting-style]:opacity-0 data-[ending-style]:opacity-0',
          )}
        />
        <Dialog.Popup
          className={cn(
            'fixed inset-x-0 bottom-0 z-50 flex max-h-[92dvh] flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl',
            'lg:inset-y-0 lg:right-0 lg:left-auto lg:h-dvh lg:max-h-none lg:w-full lg:max-w-md lg:rounded-none lg:rounded-l-3xl',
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
          <div className="flex items-start justify-between border-b border-slate-100 px-6 pb-5 pt-6">
            <div>
              <Dialog.Title className="text-base font-bold text-slate-900">
                {isEditing ? 'Editar cliente' : 'Detalle del cliente'}
              </Dialog.Title>
              <Dialog.Description className="text-xs text-slate-500">
                {isEditing
                  ? 'Modifica los datos del cliente'
                  : 'Información registrada en el sistema'}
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
          {cliente && (
            <div className="no-scrollbar flex-1 overflow-y-auto">
              {/* Avatar hero */}
              <div className="flex flex-col items-center gap-3 border-b border-slate-100 px-6 py-8 text-center">
                <div
                  className={cn(
                    'flex size-20 items-center justify-center rounded-full text-2xl font-semibold',
                    getAvatarColor(cliente.id_cliente),
                  )}
                >
                  {getInitials(displayCliente.nombre)}
                </div>
                <div>
                  <p className="text-lg font-bold text-slate-900">
                    {displayCliente.nombre || 'Sin nombre'}
                  </p>
                  <p className="mt-0.5 text-xs tabular-nums text-slate-400">
                    ID #{String(cliente.id_cliente).padStart(4, '0')}
                  </p>
                </div>
                <AnimatePresence mode="wait" initial={false}>
                  {displayCliente.frecuente ? (
                    <motion.span
                      key="frecuente"
                      initial={{ opacity: 0, scale: 0.85 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.85 }}
                      transition={{ duration: 0.16, ease: [0.23, 1, 0.32, 1] }}
                      className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700"
                    >
                      <Sparkles className="size-3" />
                      Cliente frecuente
                    </motion.span>
                  ) : (
                    <motion.span
                      key="nuevo"
                      initial={{ opacity: 0, scale: 0.85 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.85 }}
                      transition={{ duration: 0.16, ease: [0.23, 1, 0.32, 1] }}
                      className="inline-flex items-center rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-500"
                    >
                      Cliente nuevo
                    </motion.span>
                  )}
                </AnimatePresence>
              </div>

              {/* View mode: detail rows */}
              {!isEditing && (
                <div className="divide-y divide-slate-50 px-6">
                  <DetailRow icon={Mail} label="Correo" value={cliente.email} />
                  <DetailRow
                    icon={Phone}
                    label="Teléfono"
                    value={cliente.telefono ? formatMxPhone(cliente.telefono) : ''}
                  />
                  <DetailRow icon={School} label="Escuela" value={cliente.escuela} />
                  <DetailRow
                    icon={UserCircle2}
                    label="Estado"
                    value={cliente.frecuente ? 'Cliente frecuente' : 'Cliente nuevo'}
                  />
                </div>
              )}

              {/* Edit mode: form fields */}
              {isEditing && (
                <div className="flex flex-col gap-4 px-6 py-5">
                  <Input
                    label="Nombre"
                    id="edit-nombre"
                    value={editForm.nombre}
                    onChange={(e) => updateField('nombre', e.target.value)}
                    error={editErrors.nombre}
                    placeholder="Nombre completo"
                  />
                  <Input
                    label="Correo"
                    id="edit-email"
                    type="email"
                    value={editForm.email}
                    onChange={(e) => updateField('email', e.target.value)}
                    error={editErrors.email}
                    placeholder="correo@ejemplo.com"
                  />
                  <Input
                    label="Teléfono"
                    id="edit-telefono"
                    value={editForm.telefono}
                    onChange={(e) => updateField('telefono', e.target.value)}
                    error={editErrors.telefono}
                    placeholder="10 dígitos"
                  />
                  <Input
                    label="Escuela"
                    id="edit-escuela"
                    value={editForm.escuela}
                    onChange={(e) => updateField('escuela', e.target.value)}
                    error={editErrors.escuela}
                    placeholder="Nombre de la escuela"
                  />
                  {/* eslint-disable-next-line jsx-a11y/label-has-associated-control */}
                  <label className="flex cursor-pointer items-center gap-3">
                    <input
                      type="checkbox"
                      checked={editForm.frecuente}
                      onChange={(e) => updateField('frecuente', e.target.checked)}
                      className="size-4 cursor-pointer rounded border-slate-300 text-primary"
                    />
                    <div className="flex min-w-0 flex-1 items-center gap-1.5">
                      <div>
                        <p
                          className={cn(
                            'text-sm font-medium transition-colors duration-200',
                            editForm.frecuente ? 'text-emerald-700' : 'text-slate-700',
                          )}
                        >
                          Cliente frecuente
                        </p>
                        <p className="text-xs text-slate-400">
                          Marca clientes habituales del negocio
                        </p>
                      </div>
                      <AnimatePresence initial={false}>
                        {editForm.frecuente && (
                          <motion.span
                            initial={{ opacity: 0, scale: 0.5 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.5 }}
                            transition={{ duration: 0.18, ease: [0.23, 1, 0.32, 1] }}
                          >
                            <Sparkles className="size-3.5 text-emerald-500" />
                          </motion.span>
                        )}
                      </AnimatePresence>
                    </div>
                  </label>

                  {/* Password change section */}
                  <div className="mt-1 overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
                    <button
                      type="button"
                      onClick={() => {
                        setShowPasswordSection((s) => !s);
                        setPasswordForm({ nueva: '', confirmar: '' });
                        setPasswordErrors({});
                      }}
                      className="flex w-full cursor-pointer items-center gap-3 px-4 py-3 text-left"
                    >
                      <KeyRound className="size-4 text-slate-500" />
                      <span className="text-sm font-medium text-slate-700">
                        {cliente.id_usuario ? 'Cambiar contraseña' : 'Crear cuenta de acceso'}
                      </span>
                      <ChevronRight
                        className={cn(
                          'ml-auto size-4 text-slate-400 transition-transform duration-200',
                          showPasswordSection && 'rotate-90',
                        )}
                      />
                    </button>

                    <AnimatePresence initial={false}>
                      {showPasswordSection && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{
                            height: 'auto',
                            opacity: 1,
                            transition: { duration: 0.22, ease: [0.23, 1, 0.32, 1] },
                          }}
                          exit={{
                            height: 0,
                            opacity: 0,
                            transition: { duration: 0.14, ease: [0.4, 0, 1, 1] },
                          }}
                          style={{ overflow: 'hidden' }}
                          className="flex flex-col gap-3 border-t border-slate-200 px-4 pb-4 pt-3"
                        >
                          <Input
                            label="Nueva contraseña"
                            id="pw-nueva"
                            type={showPassword.nueva ? 'text' : 'password'}
                            value={passwordForm.nueva}
                            onChange={(e) => {
                              setPasswordForm((p) => ({ ...p, nueva: e.target.value }));
                              setPasswordErrors((p) => {
                                const n = { ...p };
                                delete n.nueva;
                                delete n.confirmar;
                                return n;
                              });
                            }}
                            error={passwordErrors.nueva}
                            placeholder="••••••••"
                            endAdornment={
                              <ToggleVisibility
                                show={showPassword.nueva}
                                onToggle={() => setShowPassword((s) => ({ ...s, nueva: !s.nueva }))}
                              />
                            }
                          />
                          <Input
                            label="Confirmar contraseña"
                            id="pw-confirmar"
                            type={showPassword.confirmar ? 'text' : 'password'}
                            value={passwordForm.confirmar}
                            onChange={(e) => {
                              setPasswordForm((p) => ({ ...p, confirmar: e.target.value }));
                              setPasswordErrors((p) => {
                                const n = { ...p };
                                delete n.confirmar;
                                return n;
                              });
                            }}
                            error={passwordErrors.confirmar}
                            placeholder="••••••••"
                            endAdornment={
                              <ToggleVisibility
                                show={showPassword.confirmar}
                                onToggle={() =>
                                  setShowPassword((s) => ({ ...s, confirmar: !s.confirmar }))
                                }
                              />
                            }
                          />
                          <div className="flex justify-end">
                            <Button
                              type="button"
                              onClick={handleChangePassword}
                              disabled={savingPassword}
                              className="text-sm"
                            >
                              {savingPassword ? 'Guardando...' : 'Actualizar contraseña'}
                            </Button>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </div>
              )}

              {/* Historial de ventas (solo en view mode) */}
              {!isEditing && (
                <div className="border-t border-slate-100 px-6 py-5">
                  <div className="flex items-center gap-2">
                    <ReceiptText className="size-4 text-slate-400" />
                    <h3 className="text-sm font-bold text-slate-900">Historial de ventas</h3>
                  </div>

                  {loadingVentas ? (
                    <div className="mt-4 flex flex-col gap-2">
                      <Skeleton className="h-12 w-full rounded-xl" />
                      <Skeleton className="h-12 w-full rounded-xl" />
                      <Skeleton className="h-12 w-full rounded-xl" />
                    </div>
                  ) : ventas.length === 0 ? (
                    <p className="mt-3 text-xs text-slate-400">
                      Este cliente todavía no tiene ventas registradas.
                    </p>
                  ) : (
                    <ul className="mt-3 flex flex-col gap-2">
                      {ventas.map((venta) => (
                        <li key={venta.id_venta}>
                          <button
                            type="button"
                            onClick={() => onVentaSelect?.(venta.id_venta)}
                            className="flex w-full cursor-pointer items-center gap-3 rounded-xl border border-slate-100 bg-white px-3 py-2.5 text-left transition-colors duration-150 ease-out hover:bg-slate-50"
                          >
                            <div className="min-w-0 flex-1">
                              <p className="text-sm font-semibold text-slate-900 tabular-nums">
                                Venta #{String(venta.id_venta).padStart(4, '0')}
                              </p>
                              <p className="mt-0.5 text-xs text-slate-500">
                                {venta.fecha ? dateFormatter.format(new Date(venta.fecha)) : '—'}
                                {' · '}
                                {venta.tipo_pago === 'A' ? 'Crédito' : 'Contado'}
                              </p>
                            </div>
                            <CurrencyAmount
                              value={venta.total ?? 0}
                              className="text-sm font-semibold tabular-nums text-slate-900"
                            />
                            <ChevronRight className="size-4 text-slate-400" />
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Footer */}
          {cliente && (
            <div
              className="flex items-center justify-end gap-2 border-t border-slate-100 bg-slate-50/50 px-6 py-4"
              style={{ paddingBottom: 'max(1rem, env(safe-area-inset-bottom))' }}
            >
              {!isEditing ? (
                <button
                  type="button"
                  onClick={startEditing}
                  className="inline-flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 transition-colors duration-150 ease-out hover:bg-slate-50"
                >
                  <Pencil className="size-4" />
                  Editar
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={cancelEditing}
                    disabled={saving}
                    className="inline-flex h-10 cursor-pointer items-center justify-center rounded-xl border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 transition-colors duration-150 ease-out hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Cancelar
                  </button>
                  <Button type="button" onClick={handleSave} disabled={saving}>
                    {saving ? 'Guardando...' : 'Guardar cambios'}
                  </Button>
                </>
              )}
            </div>
          )}
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export default ClientDetailCard;
