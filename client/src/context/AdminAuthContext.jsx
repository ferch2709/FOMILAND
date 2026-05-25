import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { supabase } from '../lib/supabase';
import { adminApi } from '../lib/api';

const AdminAuthContext = createContext(null);

function mapAuthError(error) {
  if (error?.message === 'Invalid login credentials') {
    return new Error('Correo o contraseña incorrectos');
  }

  return error;
}

export function AdminAuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function fetchAdminProfile() {
      try {
        const { data } = await adminApi.get('/admin/auth/me');
        setUser(data);
      } catch (_err) {
        setUser(null);
      }
    }

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);

      if (nextSession) {
        setIsLoading(true);
        fetchAdminProfile().finally(() => setIsLoading(false));
      } else {
        setUser(null);
        setIsLoading(false);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const login = useCallback(async (email, password) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      throw mapAuthError(error);
    }
    toast.success('Sesión iniciada');
  }, []);

  const logout = useCallback(async () => {
    const farewell = user?.nombre ? `Hasta luego, ${user.nombre}` : 'Sesión cerrada';
    await supabase.auth.signOut();
    toast.success(farewell);
  }, [user?.nombre]);

  const isAdmin = user?.rol === 'A';

  const value = useMemo(
    () => ({ user, session, isLoading, isAdmin, login, logout }),
    [user, session, isLoading, isAdmin, login, logout],
  );

  return <AdminAuthContext.Provider value={value}>{children}</AdminAuthContext.Provider>;
}

export function useAdminAuth() {
  const context = useContext(AdminAuthContext);

  if (!context) {
    throw new Error('useAdminAuth debe usarse dentro de AdminAuthProvider');
  }

  return context;
}
