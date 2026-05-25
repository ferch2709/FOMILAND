import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion, useAnimate } from 'motion/react';
import { Check, Eye, EyeOff, Mail } from 'lucide-react';
import { MX } from 'country-flag-icons/react/3x2';
import { toast } from 'sonner';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from './ui/Dialog';
import Input from './ui/Input';
import Button from './ui/Button';
import PasswordRequirements from './PasswordRequirements';
import EscuelaInput from './EscuelaInput';
import { useCustomerSession } from '../context/CustomerSessionContext';
import { publicApi } from '../lib/api';
import { loginSchema } from '../schemas/loginSchema';
import { registerSchema, passwordRequirements } from '../schemas/registerSchema';
import { cn } from '../lib/cn';

const EMPTY_LOGIN = { email: '', password: '' };
const EMPTY_REGISTER = {
  nombre: '',
  telefono: '',
  email: '',
  escuela: '',
  escuela_cct: null,
  password: '',
  confirmPassword: '',
};

function formatPhone(digits) {
  const clean = (digits || '').replace(/\D/g, '').slice(0, 10);
  if (clean.length <= 3) return clean;
  if (clean.length <= 6) return `${clean.slice(0, 3)}-${clean.slice(3)}`;
  return `${clean.slice(0, 3)}-${clean.slice(3, 6)}-${clean.slice(6)}`;
}

function PhoneInput({ value, onChange, error, id = 'telefono' }) {
  const handleChange = (event) => {
    const digits = event.target.value.replace(/\D/g, '').slice(0, 10);
    onChange(digits);
  };

  return (
    <div className="flex flex-col gap-1.5">
      {/* eslint-disable-next-line jsx-a11y/label-has-associated-control */}
      <label htmlFor={id} className="text-sm font-medium text-gray-700">
        Teléfono
      </label>
      <div
        className={cn(
          'flex items-stretch overflow-hidden rounded-lg border border-gray-300 bg-white transition-colors',
          'focus-within:border-gray-500 focus-within:ring-1 focus-within:ring-gray-500',
          error && 'border-red-500 focus-within:border-red-500 focus-within:ring-red-500',
        )}
      >
        <span className="flex select-none items-center gap-2 border-r border-gray-300 bg-gray-50 px-3 text-sm font-medium text-gray-600">
          <MX
            title="México"
            className="h-3 w-[18px] overflow-hidden rounded-sm shadow-sm ring-1 ring-black/5"
          />
          +52
        </span>
        <input
          id={id}
          type="tel"
          inputMode="numeric"
          autoComplete="tel-national"
          maxLength={12}
          value={formatPhone(value)}
          onChange={handleChange}
          placeholder="229-123-4567"
          className="min-h-11 w-full cursor-text bg-white px-3 text-base text-gray-900 tabular-nums placeholder:text-gray-400 focus:outline-none"
        />
      </div>
      {error && <p className="text-sm text-red-600">{error}</p>}
    </div>
  );
}

function shake(animate, scope) {
  animate(scope.current, { x: [0, -7, 7, -5, 5, -3, 0] }, { duration: 0.4, ease: 'easeInOut' });
}

function LoginForm({ onSuccess }) {
  const { login, setAuthDialogView } = useCustomerSession();
  const [form, setForm] = useState(EMPTY_LOGIN);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [formScope, animateForm] = useAnimate();

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: '' }));
    if (serverError) setServerError('');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    const result = loginSchema.safeParse(form);
    if (!result.success) {
      const fieldErrors = {};
      result.error.issues.forEach((issue) => {
        const field = issue.path[0];
        if (!fieldErrors[field]) fieldErrors[field] = issue.message;
      });
      setErrors(fieldErrors);
      return;
    }

    setLoading(true);
    setServerError('');

    try {
      await login(form.email, form.password);
      onSuccess();
    } catch (err) {
      let message = err.message || 'Error al iniciar sesión';
      if (err.message === 'Correo o contraseña incorrectos') {
        try {
          const { exists } = await publicApi.post('/auth/check-email', { email: form.email });
          message = exists ? 'Contraseña incorrecta' : 'No encontramos una cuenta con este correo';
        } catch {
          // mantener mensaje genérico si el check falla
        }
      }
      setServerError(message);
      shake(animateForm, formScope);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div ref={formScope}>
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <Input
          label="Correo electrónico"
          id="login-email"
          name="email"
          type="email"
          autoComplete="email"
          value={form.email}
          onChange={handleChange}
          error={errors.email}
          placeholder="correo@ejemplo.com"
        />

        <Input
          label="Contraseña"
          id="login-password"
          name="password"
          type={showPassword ? 'text' : 'password'}
          autoComplete="current-password"
          value={form.password}
          onChange={handleChange}
          error={errors.password}
          placeholder="Tu contraseña"
          endAdornment={
            <button
              type="button"
              data-no-press
              onClick={() => setShowPassword((prev) => !prev)}
              className="flex size-10 cursor-pointer items-center justify-center rounded-md text-gray-400 transition-colors duration-150 ease-out hover:bg-gray-50 hover:text-gray-600 focus:outline-none focus:ring-2 focus:ring-primary/20"
              aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
            >
              {showPassword ? <Eye size={18} /> : <EyeOff size={18} />}
            </button>
          }
        />

        {serverError && (
          <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{serverError}</p>
        )}

        <Button type="submit" loading={loading} className="mt-1 w-full">
          Iniciar sesión
        </Button>

        <div className="flex flex-col items-center gap-1.5">
          <p className="text-sm text-gray-500">
            ¿No tienes cuenta?{' '}
            <button
              type="button"
              onClick={() => setAuthDialogView('register')}
              className="cursor-pointer font-medium text-primary hover:text-primary-dark"
            >
              Regístrate aquí
            </button>
          </p>
          <button
            type="button"
            onClick={() => setAuthDialogView('forgot-password')}
            className="cursor-pointer text-sm text-gray-400 hover:text-gray-600"
          >
            ¿Olvidaste tu contraseña?
          </button>
        </div>
      </form>
    </div>
  );
}

function RegisterForm({ onSuccess }) {
  const { register, setAuthDialogView } = useCustomerSession();
  const [form, setForm] = useState(EMPTY_REGISTER);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [emailScope, animateEmail] = useAnimate();
  const [phoneScope, animatePhone] = useAnimate();

  const allPasswordRequirementsMet = passwordRequirements.every((req) => req.test(form.password));
  const showPasswordRequirements =
    !allPasswordRequirementsMet && (form.password.length > 0 || Boolean(errors.password));
  const liveConfirmMismatch =
    form.confirmPassword.length > 0 && form.confirmPassword !== form.password;
  const confirmPasswordError = errors.confirmPassword
    ? errors.confirmPassword
    : liveConfirmMismatch
      ? 'Las contraseñas no coinciden'
      : '';
  const confirmPasswordMatches =
    form.confirmPassword.length > 0 &&
    form.confirmPassword === form.password &&
    allPasswordRequirementsMet;

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: '' }));
    if (serverError) setServerError('');
  };

  const handlePhoneChange = (digits) => {
    setForm((prev) => ({ ...prev, telefono: digits }));
    if (errors.telefono) setErrors((prev) => ({ ...prev, telefono: '' }));
  };

  const handleEscuelaChange = (next) => {
    setForm((prev) => ({
      ...prev,
      escuela: next.nombre,
      escuela_cct: next.cct,
    }));
    if (errors.escuela) setErrors((prev) => ({ ...prev, escuela: '' }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setErrors({});
    setServerError('');

    const result = registerSchema.safeParse(form);
    if (!result.success) {
      const fieldErrors = {};
      result.error.issues.forEach((issue) => {
        const field = issue.path[0];
        if (!fieldErrors[field]) fieldErrors[field] = issue.message;
      });
      setErrors(fieldErrors);
      return;
    }

    setLoading(true);
    try {
      await register(result.data);
      onSuccess();
    } catch (err) {
      if (err.code === 'EMAIL_TAKEN') {
        setErrors((prev) => ({ ...prev, email: err.message }));
        shake(animateEmail, emailScope);
      } else if (err.code === 'PHONE_TAKEN') {
        setErrors((prev) => ({ ...prev, telefono: err.message }));
        shake(animatePhone, phoneScope);
      } else {
        setServerError(err.message || 'No se pudo crear la cuenta');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <Input
        label="Nombre completo"
        id="register-nombre"
        name="nombre"
        type="text"
        autoComplete="name"
        value={form.nombre}
        onChange={handleChange}
        error={errors.nombre}
        placeholder="Juan Pérez"
      />

      <div ref={phoneScope}>
        <PhoneInput
          id="register-telefono"
          value={form.telefono}
          onChange={handlePhoneChange}
          error={errors.telefono}
        />
      </div>

      <div ref={emailScope}>
        <Input
          label="Correo electrónico"
          id="register-email"
          name="email"
          type="email"
          autoComplete="email"
          value={form.email}
          onChange={handleChange}
          error={errors.email}
          placeholder="correo@ejemplo.com"
        />
      </div>

      <EscuelaInput
        value={{ nombre: form.escuela, cct: form.escuela_cct }}
        onValueChange={handleEscuelaChange}
        error={errors.escuela}
      />

      <div>
        <Input
          label="Contraseña"
          id="register-password"
          name="password"
          type={showPassword ? 'text' : 'password'}
          autoComplete="new-password"
          value={form.password}
          onChange={handleChange}
          placeholder="Crea una contraseña"
          endAdornment={
            <button
              type="button"
              data-no-press
              onClick={() => setShowPassword((prev) => !prev)}
              className="flex size-10 cursor-pointer items-center justify-center rounded-md text-gray-400 transition-colors duration-150 ease-out hover:bg-gray-50 hover:text-gray-600 focus:outline-none focus:ring-2 focus:ring-primary/20"
              aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
            >
              {showPassword ? <Eye size={18} /> : <EyeOff size={18} />}
            </button>
          }
        />
        <AnimatePresence initial={false}>
          {showPasswordRequirements && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1, marginTop: 8 }}
              exit={{ height: 0, opacity: 0, marginTop: 0 }}
              transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
              style={{ overflow: 'hidden' }}
              aria-hidden={!showPasswordRequirements}
            >
              <PasswordRequirements value={form.password} />
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div>
        <Input
          label="Confirmar contraseña"
          id="register-confirm-password"
          name="confirmPassword"
          type={showConfirmPassword ? 'text' : 'password'}
          autoComplete="new-password"
          value={form.confirmPassword}
          onChange={handleChange}
          error={confirmPasswordError || undefined}
          placeholder="Repite la contraseña"
          endAdornment={
            <button
              type="button"
              data-no-press
              onClick={() => setShowConfirmPassword((prev) => !prev)}
              className="flex size-10 cursor-pointer items-center justify-center rounded-md text-gray-400 transition-colors duration-150 ease-out hover:bg-gray-50 hover:text-gray-600 focus:outline-none focus:ring-2 focus:ring-primary/20"
              aria-label={showConfirmPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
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

      {serverError && (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{serverError}</p>
      )}

      <Button type="submit" loading={loading} className="mt-1 w-full">
        Crear cuenta
      </Button>

      <p className="mt-1 text-center text-sm text-gray-500">
        ¿Ya tienes cuenta?{' '}
        <button
          type="button"
          onClick={() => setAuthDialogView('login')}
          className="cursor-pointer font-medium text-primary hover:text-primary-dark"
        >
          Inicia sesión
        </button>
      </p>
    </form>
  );
}

function ForgotPasswordForm() {
  const { requestPasswordReset, setAuthDialogView } = useCustomerSession();
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!email.trim()) {
      setError('Ingresa tu correo electrónico');
      return;
    }
    setLoading(true);
    setError('');
    try {
      await requestPasswordReset(email.trim());
      setSent(true);
    } catch (err) {
      setError(err.message || 'No se pudo enviar el correo');
    } finally {
      setLoading(false);
    }
  };

  if (sent) {
    return (
      <div className="flex flex-col items-center gap-4 py-4 text-center">
        <div className="flex size-14 items-center justify-center rounded-full bg-primary/10">
          <Mail className="size-6 text-primary" />
        </div>
        <div>
          <p className="font-semibold text-gray-900">Revisa tu correo</p>
          <p className="mt-1 text-sm text-gray-500">
            Si <span className="font-medium">{email}</span> tiene una cuenta, recibirás un link para
            restablecer tu contraseña.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setAuthDialogView('login')}
          className="cursor-pointer text-sm font-medium text-primary hover:text-primary-dark"
        >
          Volver al inicio de sesión
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <Input
        label="Correo electrónico"
        id="forgot-email"
        name="email"
        type="email"
        autoComplete="email"
        value={email}
        onChange={(e) => {
          setEmail(e.target.value);
          if (error) setError('');
        }}
        error={error}
        placeholder="correo@ejemplo.com"
      />

      <Button type="submit" loading={loading} className="mt-1 w-full">
        Enviar instrucciones
      </Button>

      <p className="mt-1 text-center text-sm text-gray-500">
        <button
          type="button"
          onClick={() => setAuthDialogView('login')}
          className="cursor-pointer font-medium text-primary hover:text-primary-dark"
        >
          Volver al inicio de sesión
        </button>
      </p>
    </form>
  );
}

function ResetPasswordForm({ onSuccess }) {
  const { confirmPasswordReset } = useCustomerSession();
  const [form, setForm] = useState({ password: '', confirmPassword: '' });
  const [errors, setErrors] = useState({});
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [serverError, setServerError] = useState('');

  const liveConfirmMismatch =
    form.confirmPassword.length > 0 && form.confirmPassword !== form.password;
  const confirmPasswordError = errors.confirmPassword
    ? errors.confirmPassword
    : liveConfirmMismatch
      ? 'Las contraseñas no coinciden'
      : '';
  const confirmPasswordMatches =
    form.confirmPassword.length > 0 && form.confirmPassword === form.password;

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: '' }));
    if (serverError) setServerError('');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const errs = {};
    if (!form.password) errs.password = 'Ingresa una contraseña';
    else if (form.password.length < 8) errs.password = 'Mínimo 8 caracteres';
    if (!form.confirmPassword) errs.confirmPassword = 'Confirma la contraseña';
    else if (form.password !== form.confirmPassword)
      errs.confirmPassword = 'Las contraseñas no coinciden';

    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }

    setLoading(true);
    try {
      await confirmPasswordReset(form.password);
      onSuccess();
    } catch (err) {
      setServerError(err.message || 'No se pudo actualizar la contraseña');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <Input
        label="Nueva contraseña"
        id="reset-password"
        name="password"
        type={showPassword ? 'text' : 'password'}
        autoComplete="new-password"
        value={form.password}
        onChange={handleChange}
        error={errors.password}
        placeholder="Mínimo 8 caracteres"
        endAdornment={
          <button
            type="button"
            data-no-press
            onClick={() => setShowPassword((prev) => !prev)}
            className="flex size-10 cursor-pointer items-center justify-center rounded-md text-gray-400 transition-colors duration-150 ease-out hover:bg-gray-50 hover:text-gray-600 focus:outline-none focus:ring-2 focus:ring-primary/20"
            aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
          >
            {showPassword ? <Eye size={18} /> : <EyeOff size={18} />}
          </button>
        }
      />

      <div>
        <Input
          label="Confirmar contraseña"
          id="reset-confirm-password"
          name="confirmPassword"
          type={showConfirm ? 'text' : 'password'}
          autoComplete="new-password"
          value={form.confirmPassword}
          onChange={handleChange}
          error={confirmPasswordError || undefined}
          placeholder="Repite la contraseña"
          endAdornment={
            <button
              type="button"
              data-no-press
              onClick={() => setShowConfirm((prev) => !prev)}
              className="flex size-10 cursor-pointer items-center justify-center rounded-md text-gray-400 transition-colors duration-150 ease-out hover:bg-gray-50 hover:text-gray-600 focus:outline-none focus:ring-2 focus:ring-primary/20"
              aria-label={showConfirm ? 'Ocultar contraseña' : 'Mostrar contraseña'}
            >
              {showConfirm ? <Eye size={18} /> : <EyeOff size={18} />}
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

      {serverError && (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{serverError}</p>
      )}

      <Button type="submit" loading={loading} className="mt-1 w-full">
        Guardar contraseña
      </Button>
    </form>
  );
}

function AuthDialog() {
  const navigate = useNavigate();
  const { authDialog, closeAuthDialog, consumePostAuthRedirect } = useCustomerSession();

  const { open, view } = authDialog;

  const handleSuccess = () => {
    closeAuthDialog();
    const redirect = consumePostAuthRedirect();
    if (redirect) {
      navigate(redirect);
    }
  };

  const handleResetSuccess = () => {
    closeAuthDialog();
    toast.success('Contraseña actualizada correctamente');
  };

  function renderView() {
    if (view === 'login') return <LoginForm onSuccess={handleSuccess} />;
    if (view === 'register') return <RegisterForm onSuccess={handleSuccess} />;
    if (view === 'forgot-password') return <ForgotPasswordForm />;
    if (view === 'reset-password') return <ResetPasswordForm onSuccess={handleResetSuccess} />;
    return null;
  }

  const dialogWidth = view === 'register' ? 'sm:max-w-xl' : 'sm:max-w-md';

  return (
    <Dialog open={open} onOpenChange={(next) => (next ? null : closeAuthDialog())}>
      <DialogContent className={dialogWidth}>
        <div className="mb-5 pr-8">
          <DialogTitle>
            {view === 'login' && 'Inicia sesión'}
            {view === 'register' && 'Crea tu cuenta'}
            {view === 'forgot-password' && 'Recuperar contraseña'}
            {view === 'reset-password' && 'Nueva contraseña'}
          </DialogTitle>
          <DialogDescription>
            {view === 'login' && 'Accede para guardar tu carrito y hacer pedidos más rápido.'}
            {view === 'register' &&
              'Regístrate para comprar al mayoreo y recibir tus pedidos en Veracruz.'}
            {view === 'forgot-password' && 'Te enviaremos un link para restablecer tu contraseña.'}
            {view === 'reset-password' && 'Crea una nueva contraseña para tu cuenta.'}
          </DialogDescription>
        </div>
        {renderView()}
      </DialogContent>
    </Dialog>
  );
}

export default AuthDialog;
