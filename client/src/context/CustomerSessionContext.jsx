import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { supabase } from '../lib/supabase';
import { publicApi, customerApi } from '../lib/api';
import {
  clearStoredCustomerSession,
  consumeStoredPostAuthRedirect,
  getStoredPostAuthRedirect,
  loadStoredCustomerSession,
  saveStoredCustomerSession,
  setStoredPostAuthRedirect,
} from '../lib/customerAuth';

const CustomerSessionContext = createContext(null);

function mapCustomer(session) {
  if (!session) {
    return null;
  }

  return {
    id: session.customerId || null,
    email: session.customerEmail || null,
    displayName: session.customerDisplayName || null,
  };
}

function mapLoginError(error) {
  if (error?.message === 'Invalid login credentials') {
    return new Error('Correo o contraseña incorrectos');
  }
  return error;
}

function mapPasswordResetError(error) {
  if (error?.message === 'New password should be different from the old password.') {
    return new Error('La nueva contraseña debe ser diferente a la contraseña actual');
  }
  return error;
}

export function CustomerSessionProvider({ children }) {
  const navigate = useNavigate();
  const [customerSession, setCustomerSessionState] = useState(loadStoredCustomerSession);
  const [isLoading, setIsLoading] = useState(true);
  const [authDialog, setAuthDialog] = useState({ open: false, view: 'login' });
  const [isPasswordRecovery, setIsPasswordRecovery] = useState(false);

  const setCustomerSession = useCallback((nextSession) => {
    setCustomerSessionState(nextSession);
    saveStoredCustomerSession(nextSession);
  }, []);

  useEffect(() => {
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'PASSWORD_RECOVERY') {
        setIsPasswordRecovery(true);
        setAuthDialog({ open: true, view: 'reset-password' });
        return;
      }

      if (!session) {
        setIsLoading(false);
        return;
      }

      const stored = loadStoredCustomerSession();
      if (stored?.accessToken && stored.accessToken !== session.access_token) {
        setCustomerSession({
          ...stored,
          accessToken: session.access_token,
        });
      }

      setIsLoading(false);
    });

    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!session) {
        setIsLoading(false);
      }
    });

    return () => subscription.unsubscribe();
  }, [setCustomerSession]);

  const login = useCallback(
    async (email, password) => {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });

      if (error) {
        throw mapLoginError(error);
      }

      const sessionBase = {
        accessToken: data.session.access_token,
        customerId: null,
        customerEmail: data.user.email,
        customerDisplayName: null,
      };
      setCustomerSession(sessionBase);
      toast.success('Sesión iniciada');

      // Fetch nombre en background — customerApi lee de localStorage que ya fue guardado
      customerApi
        .get('/me/profile')
        .then((profile) => {
          setCustomerSession({
            ...sessionBase,
            customerId: profile.data.id_cliente,
            customerDisplayName: profile.data.nombre,
          });
        })
        .catch(() => {
          // Silent — el fallback 'Mi cuenta' ya está en CatalogPage
        });
    },
    [setCustomerSession],
  );

  const register = useCallback(
    async (formData) => {
      await publicApi.post('/auth/register', formData);
      await login(formData.email, formData.password);
    },
    [login],
  );

  const requestPasswordReset = useCallback(async (email) => {
    await publicApi.post('/auth/request-reset', {
      email,
      redirectTo: window.location.origin,
    });
  }, []);

  const confirmPasswordReset = useCallback(async (password) => {
    const { error } = await supabase.auth.updateUser({ password });
    if (error) throw mapPasswordResetError(error);
    setIsPasswordRecovery(false);
  }, []);

  const changePassword = useCallback(
    async ({ currentPassword, newPassword }) => {
      const email = customerSession?.customerEmail;
      if (!email) {
        throw new Error('No se pudo confirmar tu sesión. Vuelve a iniciar sesión.');
      }

      const { data: loginData, error: loginError } = await supabase.auth.signInWithPassword({
        email,
        password: currentPassword,
      });

      if (loginError) {
        throw new Error('La contraseña actual no es correcta');
      }

      if (loginData.session?.access_token) {
        setCustomerSession({
          ...customerSession,
          accessToken: loginData.session.access_token,
        });
      }

      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) throw mapPasswordResetError(error);
    },
    [customerSession, setCustomerSession],
  );

  const setPostAuthRedirect = useCallback((path) => {
    setStoredPostAuthRedirect(path);
  }, []);

  const consumePostAuthRedirect = useCallback(() => consumeStoredPostAuthRedirect(), []);

  const openAuthDialog = useCallback((view = 'login', redirectPath) => {
    if (redirectPath) {
      setStoredPostAuthRedirect(redirectPath);
    }
    setAuthDialog({ open: true, view });
  }, []);

  const closeAuthDialog = useCallback(() => {
    setAuthDialog((prev) => ({ ...prev, open: false }));
  }, []);

  const setAuthDialogView = useCallback((view) => {
    setAuthDialog((prev) => ({ ...prev, open: false }));
    setTimeout(() => {
      setAuthDialog({ open: true, view });
    }, 220);
  }, []);

  const startLogin = useCallback(
    (redirectPath) => {
      openAuthDialog('login', redirectPath);
    },
    [openAuthDialog],
  );

  const logout = useCallback(async () => {
    await supabase.auth.signOut();
    clearStoredCustomerSession();
    setCustomerSessionState(null);
    toast.success('Sesión cerrada');
    navigate('/');
  }, [navigate]);

  const customer = useMemo(() => mapCustomer(customerSession), [customerSession]);
  const isAuthenticated = Boolean(customerSession?.accessToken);

  const value = useMemo(
    () => ({
      customer,
      customerSession,
      isAuthenticated,
      isLoading,
      authDialog,
      login,
      register,
      startLogin,
      openAuthDialog,
      closeAuthDialog,
      setAuthDialogView,
      logout,
      setCustomerSession,
      setPostAuthRedirect,
      getPostAuthRedirect: getStoredPostAuthRedirect,
      consumePostAuthRedirect,
      requestPasswordReset,
      confirmPasswordReset,
      changePassword,
      isPasswordRecovery,
    }),
    [
      customer,
      customerSession,
      authDialog,
      closeAuthDialog,
      consumePostAuthRedirect,
      isAuthenticated,
      isLoading,
      login,
      openAuthDialog,
      register,
      logout,
      setAuthDialogView,
      setCustomerSession,
      setPostAuthRedirect,
      startLogin,
      requestPasswordReset,
      confirmPasswordReset,
      changePassword,
      isPasswordRecovery,
    ],
  );

  return (
    <CustomerSessionContext.Provider value={value}>{children}</CustomerSessionContext.Provider>
  );
}

export function useCustomerSession() {
  const context = useContext(CustomerSessionContext);

  if (!context) {
    throw new Error('useCustomerSession debe usarse dentro de CustomerSessionProvider');
  }

  return context;
}
