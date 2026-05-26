import { useEffect, useState } from 'react';
import { Dialog } from '@base-ui-components/react/dialog';
import { Check, Eye, EyeOff, KeyRound, User, X } from 'lucide-react';
import { toast } from 'sonner';
import { useCustomerSession } from '../context/CustomerSessionContext';
import { customerApi } from '../lib/api';
import { passwordRequirements } from '../schemas/registerSchema';
import PasswordRequirements from './PasswordRequirements';
import Skeleton from './ui/Skeleton';
import Input from './ui/Input';
import Button from './ui/Button';
import { cn } from '../lib/cn';

const EMPTY_PASSWORD_FORM = {
  currentPassword: '',
  newPassword: '',
  confirmPassword: '',
};

function EditarPerfilDrawer({ open, onOpenChange }) {
  const { customerSession, setCustomerSession, changePassword } = useCustomerSession();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [retryCount, setRetryCount] = useState(0);

  const [profileForm, setProfileForm] = useState({ nombre: '', telefono: '', escuela: '' });
  const [profileErrors, setProfileErrors] = useState({});
  const [savingProfile, setSavingProfile] = useState(false);
  const [passwordForm, setPasswordForm] = useState(EMPTY_PASSWORD_FORM);
  const [passwordErrors, setPasswordErrors] = useState({});
  const [savingPassword, setSavingPassword] = useState(false);
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  useEffect(() => {
    if (!open) {
      setProfile(null);
      setError('');
      setPasswordForm(EMPTY_PASSWORD_FORM);
      setPasswordErrors({});
      setShowCurrentPassword(false);
      setShowNewPassword(false);
      setShowConfirmPassword(false);
      return undefined;
    }

    let cancelled = false;

    async function fetchProfile() {
      setLoading(true);
      setError('');
      try {
        const profileRes = await customerApi.get('/me/profile');
        if (!cancelled) {
          setProfile(profileRes.data);
          setProfileForm({
            nombre: profileRes.data.nombre || '',
            telefono: profileRes.data.telefono || '',
            escuela: profileRes.data.escuela || '',
          });
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message || 'No se pudo cargar el perfil');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    fetchProfile();
    return () => {
      cancelled = true;
    };
  }, [open, retryCount]);

  const handleSaveProfile = async () => {
    const errs = {};
    if (!profileForm.nombre.trim()) {
      errs.nombre = 'El nombre completo es requerido';
    }

    if (Object.keys(errs).length > 0) {
      setProfileErrors(errs);
      return;
    }

    setSavingProfile(true);
    try {
      const res = await customerApi.patch('/me/profile', {
        nombre: profileForm.nombre.trim(),
        telefono: profileForm.telefono.trim() || null,
        escuela: profileForm.escuela.trim() || null,
      });

      toast.success('Perfil actualizado correctamente');
      setProfile(res.data);

      if (customerSession) {
        setCustomerSession({
          ...customerSession,
          customerDisplayName: res.data.nombre,
        });
      }
      onOpenChange(false);
    } catch (err) {
      toast.error(err.message || 'Error al guardar los cambios');
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordChange = (event) => {
    const { name, value } = event.target;
    setPasswordForm((prev) => ({ ...prev, [name]: value }));
    if (passwordErrors[name]) {
      setPasswordErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  const handleSavePassword = async () => {
    const errs = {};
    const allRequirementsMet = passwordRequirements.every((req) => req.test(passwordForm.newPassword));

    if (!passwordForm.currentPassword) {
      errs.currentPassword = 'Ingresa tu contraseña actual';
    }
    if (!passwordForm.newPassword) {
      errs.newPassword = 'Ingresa una nueva contraseña';
    } else if (!allRequirementsMet) {
      errs.newPassword = 'La nueva contraseña no cumple los requisitos';
    }
    if (!passwordForm.confirmPassword) {
      errs.confirmPassword = 'Confirma la nueva contraseña';
    } else if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      errs.confirmPassword = 'Las contraseñas no coinciden';
    }
    if (
      passwordForm.currentPassword &&
      passwordForm.newPassword &&
      passwordForm.currentPassword === passwordForm.newPassword
    ) {
      errs.newPassword = 'La nueva contraseña debe ser diferente a la actual';
    }

    if (Object.keys(errs).length > 0) {
      setPasswordErrors(errs);
      return;
    }

    setSavingPassword(true);
    try {
      await changePassword({
        currentPassword: passwordForm.currentPassword,
        newPassword: passwordForm.newPassword,
      });
      toast.success('Contraseña actualizada correctamente');
      setPasswordForm(EMPTY_PASSWORD_FORM);
      setPasswordErrors({});
    } catch (err) {
      toast.error(err.message || 'No se pudo actualizar la contraseña');
    } finally {
      setSavingPassword(false);
    }
  };

  const allPasswordRequirementsMet = passwordRequirements.every((req) =>
    req.test(passwordForm.newPassword),
  );
  const showPasswordRequirements =
    !allPasswordRequirementsMet &&
    (passwordForm.newPassword.length > 0 || Boolean(passwordErrors.newPassword));
  const liveConfirmMismatch =
    passwordForm.confirmPassword.length > 0 &&
    passwordForm.confirmPassword !== passwordForm.newPassword;
  const confirmPasswordError = passwordErrors.confirmPassword
    ? passwordErrors.confirmPassword
    : liveConfirmMismatch
      ? 'Las contraseñas no coinciden'
      : '';
  const confirmPasswordMatches =
    passwordForm.confirmPassword.length > 0 &&
    passwordForm.confirmPassword === passwordForm.newPassword &&
    allPasswordRequirementsMet;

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
                  <User className="size-4" />
                </span>
                <div>
                  <Dialog.Title className="text-base font-bold text-slate-900">
                    Mi perfil
                  </Dialog.Title>
                  <Dialog.Description className="text-xs text-slate-500">
                    Actualiza tu información personal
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
                <Skeleton className="h-12 w-full rounded" />
                <Skeleton className="h-12 w-full rounded" />
                <Skeleton className="h-12 w-full rounded" />
              </div>
            )}

            {/* Error */}
            {!loading && error && (
              <div className="m-5 rounded-2xl border border-rose-200 bg-rose-50 px-6 py-10 text-center">
                <p className="text-sm text-rose-700">{error}</p>
                <button
                  type="button"
                  onClick={() => setRetryCount((c) => c + 1)}
                  className="mt-3 cursor-pointer text-sm font-medium text-rose-700 underline hover:no-underline"
                >
                  Reintentar
                </button>
              </div>
            )}

            {/* Profile Form */}
            {!loading && !error && profile && (
              <div className="flex flex-col gap-5 px-6 py-6 animate-in fade-in duration-200">
                <div className="rounded-xl border border-slate-100 bg-slate-50/50 p-4">
                  <p className="text-xs font-semibold text-slate-400">Cuenta de acceso</p>
                  <p className="mt-1 truncate text-sm font-medium text-slate-700">{profile?.email || '—'}</p>
                </div>

                <Input
                  label="Nombre completo"
                  id="profile-nombre"
                  value={profileForm.nombre}
                  onChange={(e) => {
                    setProfileForm((prev) => ({ ...prev, nombre: e.target.value }));
                    setProfileErrors((prev) => ({ ...prev, nombre: null }));
                  }}
                  error={profileErrors.nombre}
                  placeholder="Ej. Juan Pérez"
                />

                <Input
                  label="Teléfono"
                  id="profile-telefono"
                  value={profileForm.telefono}
                  onChange={(e) => {
                    setProfileForm((prev) => ({ ...prev, telefono: e.target.value }));
                    setProfileErrors((prev) => ({ ...prev, telefono: null }));
                  }}
                  error={profileErrors.telefono}
                  placeholder="10 dígitos"
                />

                <Input
                  label="Escuela"
                  id="profile-escuela"
                  value={profileForm.escuela}
                  onChange={(e) => {
                    setProfileForm((prev) => ({ ...prev, escuela: e.target.value }));
                    setProfileErrors((prev) => ({ ...prev, escuela: null }));
                  }}
                  error={profileErrors.escuela}
                  placeholder="Nombre de la escuela"
                />

                <div className="mt-2 flex justify-end">
                  <Button
                    type="button"
                    loading={savingProfile}
                    disabled={savingProfile}
                    onClick={handleSaveProfile}
                    className="w-full sm:w-auto"
                  >
                    <Check className="size-4" />
                    Guardar cambios
                  </Button>
                </div>

                <div className="mt-2 border-t border-slate-100 pt-6">
                  <div className="mb-4 flex items-center gap-3">
                    <span className="flex size-9 items-center justify-center rounded-xl bg-slate-100 text-slate-600">
                      <KeyRound className="size-4" />
                    </span>
                    <div>
                      <h3 className="text-sm font-bold text-slate-900">Cambiar contraseña</h3>
                      <p className="text-xs text-slate-500">
                        Usa una contraseña nueva para mantener segura tu cuenta.
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-col gap-4">
                    <Input
                      label="Contraseña actual"
                      id="profile-current-password"
                      name="currentPassword"
                      type={showCurrentPassword ? 'text' : 'password'}
                      autoComplete="current-password"
                      value={passwordForm.currentPassword}
                      onChange={handlePasswordChange}
                      error={passwordErrors.currentPassword}
                      placeholder="Tu contraseña actual"
                      endAdornment={
                        <button
                          type="button"
                          data-no-press
                          onClick={() => setShowCurrentPassword((prev) => !prev)}
                          className="flex size-10 cursor-pointer items-center justify-center rounded-md text-gray-400 transition-colors duration-150 ease-out hover:bg-gray-50 hover:text-gray-600 focus:outline-none focus:ring-2 focus:ring-primary/20"
                          aria-label={
                            showCurrentPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'
                          }
                        >
                          {showCurrentPassword ? <Eye size={18} /> : <EyeOff size={18} />}
                        </button>
                      }
                    />

                    <div>
                      <Input
                        label="Nueva contraseña"
                        id="profile-new-password"
                        name="newPassword"
                        type={showNewPassword ? 'text' : 'password'}
                        autoComplete="new-password"
                        value={passwordForm.newPassword}
                        onChange={handlePasswordChange}
                        error={passwordErrors.newPassword}
                        placeholder="Mínimo 8 caracteres"
                        endAdornment={
                          <button
                            type="button"
                            data-no-press
                            onClick={() => setShowNewPassword((prev) => !prev)}
                            className="flex size-10 cursor-pointer items-center justify-center rounded-md text-gray-400 transition-colors duration-150 ease-out hover:bg-gray-50 hover:text-gray-600 focus:outline-none focus:ring-2 focus:ring-primary/20"
                            aria-label={
                              showNewPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'
                            }
                          >
                            {showNewPassword ? <Eye size={18} /> : <EyeOff size={18} />}
                          </button>
                        }
                      />
                      {showPasswordRequirements && (
                        <div className="mt-2">
                          <PasswordRequirements value={passwordForm.newPassword} />
                        </div>
                      )}
                    </div>

                    <div>
                      <Input
                        label="Confirmar nueva contraseña"
                        id="profile-confirm-password"
                        name="confirmPassword"
                        type={showConfirmPassword ? 'text' : 'password'}
                        autoComplete="new-password"
                        value={passwordForm.confirmPassword}
                        onChange={handlePasswordChange}
                        error={confirmPasswordError || undefined}
                        placeholder="Repite la nueva contraseña"
                        endAdornment={
                          <button
                            type="button"
                            data-no-press
                            onClick={() => setShowConfirmPassword((prev) => !prev)}
                            className="flex size-10 cursor-pointer items-center justify-center rounded-md text-gray-400 transition-colors duration-150 ease-out hover:bg-gray-50 hover:text-gray-600 focus:outline-none focus:ring-2 focus:ring-primary/20"
                            aria-label={
                              showConfirmPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'
                            }
                          >
                            {showConfirmPassword ? <Eye size={18} /> : <EyeOff size={18} />}
                          </button>
                        }
                      />
                      {!confirmPasswordError && confirmPasswordMatches && (
                        <p className="mt-1.5 flex items-center gap-1.5 text-xs text-emerald-600">
                          <Check className="size-3" />
                          Las contraseñas coinciden
                        </p>
                      )}
                    </div>

                    <div className="flex justify-end">
                      <Button
                        type="button"
                        loading={savingPassword}
                        disabled={savingPassword}
                        onClick={handleSavePassword}
                        className="w-full sm:w-auto"
                      >
                        <KeyRound className="size-4" />
                        Actualizar contraseña
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export default EditarPerfilDrawer;
