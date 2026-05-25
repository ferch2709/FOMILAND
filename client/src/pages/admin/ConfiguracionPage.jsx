import { useState } from 'react';
import { Eye, EyeOff, KeyRound, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '../../lib/supabase';
import Input from '../../components/ui/Input';
import Button from '../../components/ui/Button';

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

function ConfiguracionPage() {
  const [form, setForm] = useState({ nueva: '', confirmar: '' });
  const [show, setShow] = useState({ nueva: false, confirmar: false });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  function validate() {
    const errs = {};
    if (!form.nueva) {
      errs.nueva = 'Ingresa la nueva contraseña';
    } else if (form.nueva.length < 8) {
      errs.nueva = 'La contraseña debe tener al menos 8 caracteres';
    }
    if (!form.confirmar) {
      errs.confirmar = 'Confirma la nueva contraseña';
    } else if (form.nueva !== form.confirmar) {
      errs.confirmar = 'Las contraseñas no coinciden';
    }
    return errs;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }

    setLoading(true);
    try {
      const { error } = await supabase.auth.updateUser({ password: form.nueva });
      if (error) throw error;
      toast.success('Contraseña actualizada correctamente');
      setForm({ nueva: '', confirmar: '' });
      setErrors({});
    } catch (err) {
      toast.error(err?.message || 'Error al actualizar la contraseña');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-[60dvh] items-center justify-center">
      <div className="w-full max-w-md lg:max-w-xl">
        <div className="flex items-center gap-3">
          <span className="flex size-9 items-center justify-center rounded-xl bg-primary-light text-primary">
            <KeyRound className="size-4" />
          </span>
          <div>
            <h1 className="text-base font-bold text-slate-900">Configuración</h1>
            <p className="text-xs text-slate-500">Gestiona tu cuenta de administrador</p>
          </div>
        </div>

        <div className="mt-6 rounded-2xl border border-slate-100 bg-white p-6 lg:p-8">
          <h2 className="text-sm font-bold text-slate-900">Cambiar contraseña</h2>
          <p className="mt-1 text-xs text-slate-500">Mínimo 8 caracteres</p>

          <form onSubmit={handleSubmit} className="mt-5 flex flex-col gap-4">
            <Input
              label="Nueva contraseña"
              id="nueva"
              name="nueva"
              type={show.nueva ? 'text' : 'password'}
              value={form.nueva}
              onChange={(e) => {
                setForm((prev) => ({ ...prev, nueva: e.target.value }));
                setErrors((prev) => {
                  const next = { ...prev };
                  delete next.nueva;
                  delete next.confirmar;
                  return next;
                });
              }}
              error={errors.nueva}
              placeholder="••••••••"
              endAdornment={
                <ToggleVisibility
                  show={show.nueva}
                  onToggle={() => setShow((s) => ({ ...s, nueva: !s.nueva }))}
                />
              }
            />

            <Input
              label="Confirmar contraseña"
              id="confirmar"
              name="confirmar"
              type={show.confirmar ? 'text' : 'password'}
              value={form.confirmar}
              onChange={(e) => {
                setForm((prev) => ({ ...prev, confirmar: e.target.value }));
                setErrors((prev) => {
                  const next = { ...prev };
                  delete next.confirmar;
                  return next;
                });
              }}
              error={errors.confirmar}
              placeholder="••••••••"
              endAdornment={
                <ToggleVisibility
                  show={show.confirmar}
                  onToggle={() => setShow((s) => ({ ...s, confirmar: !s.confirmar }))}
                />
              }
            />

            <div className="flex justify-end pt-1">
              <Button type="submit" disabled={loading}>
                {loading && <Loader2 className="mr-2 size-4 animate-spin" />}
                Guardar cambios
              </Button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

export default ConfiguracionPage;
