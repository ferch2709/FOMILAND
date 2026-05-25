import { supabase } from './supabase';

const BASE_URL = import.meta.env.VITE_API_URL || '/api';
const CUSTOMER_SESSION_STORAGE_KEY = 'fomistock.customer.session';
// Refrescamos el token cacheado 60s antes de que el expires_at real expire,
// para dar margen a requests en vuelo.
const TOKEN_EARLY_REFRESH_MS = 60_000;

let adminTokenCache = null; // { token, expiresAtMs }
let adminTokenInflight = null; // Promise<{ token, expiresAtMs } | null>

function readSessionToken(session) {
  if (!session?.access_token) return null;
  const expiresAt = Number(session.expires_at) || 0;
  return {
    token: session.access_token,
    // session.expires_at viene en segundos epoch; si no existe, asumimos 10min
    expiresAtMs: expiresAt ? expiresAt * 1000 : Date.now() + 10 * 60_000,
  };
}

function fetchSessionTokenOnce() {
  if (!adminTokenInflight) {
    adminTokenInflight = supabase.auth
      .getSession()
      .then(({ data: { session } }) => {
        const cached = readSessionToken(session);
        adminTokenCache = cached;
        return cached;
      })
      .catch(() => null)
      .finally(() => {
        // Limpiamos el inflight solo después de que resolvió, para que
        // callers simultáneos compartan la misma promesa.
        adminTokenInflight = null;
      });
  }
  return adminTokenInflight;
}

async function getAdminAuthHeaders() {
  const now = Date.now();
  if (adminTokenCache && adminTokenCache.expiresAtMs - now > TOKEN_EARLY_REFRESH_MS) {
    return { Authorization: `Bearer ${adminTokenCache.token}` };
  }
  const fresh = await fetchSessionTokenOnce();
  if (!fresh?.token) return {};
  return { Authorization: `Bearer ${fresh.token}` };
}

// Invalidamos el cache cuando supabase-js detecta cambios de sesión
// (refresh automático, login, logout, etc.). La próxima request obtiene un
// token fresco sin requerir refresh manual.
if (supabase?.auth?.onAuthStateChange) {
  supabase.auth.onAuthStateChange((event, session) => {
    adminTokenCache = readSessionToken(session);
    if (event === 'SIGNED_OUT') adminTokenCache = null;
  });
}

function getCustomerAuthHeaders() {
  try {
    const rawSession = window.localStorage.getItem(CUSTOMER_SESSION_STORAGE_KEY);
    const customerSession = rawSession ? JSON.parse(rawSession) : null;

    if (!customerSession?.accessToken) {
      return {};
    }

    return { Authorization: `Bearer ${customerSession.accessToken}` };
  } catch {
    return {};
  }
}

async function performRequest(endpoint, options, resolveAuthHeaders) {
  const authHeaders = await resolveAuthHeaders();
  const { body, signal, ...rest } = options;

  const config = {
    ...rest,
    signal,
    headers: {
      ...authHeaders,
      ...options.headers,
    },
  };

  if (body instanceof FormData) {
    config.body = body;
  } else if (body) {
    config.headers['Content-Type'] = 'application/json';
    config.body = JSON.stringify(body);
  }

  return fetch(`${BASE_URL}${endpoint}`, config);
}

async function request(endpoint, options = {}, resolveAuthHeaders = async () => ({})) {
  let res = await performRequest(endpoint, options, resolveAuthHeaders);

  // Si el backend rechaza por token expirado y estamos en modo admin,
  // invalidamos el cache y reintentamos UNA vez con un token fresco.
  if (res.status === 401 && resolveAuthHeaders === getAdminAuthHeaders) {
    adminTokenCache = null;
    res = await performRequest(endpoint, options, resolveAuthHeaders);
  }

  let data;
  try {
    data = await res.json();
  } catch {
    if (res.status === 204 || res.status === 205) return null;
    const err = new Error('Respuesta inesperada del servidor');
    err.status = res.status;
    err.code = 'PARSE_ERROR';
    throw err;
  }

  if (!res.ok) {
    const err = new Error(data?.error?.message || 'Error del servidor');
    err.code = data?.error?.code || 'UNKNOWN';
    err.status = res.status;
    err.details = data?.error?.details;
    throw err;
  }

  return data;
}

function createApiClient(resolveAuthHeaders) {
  return {
    get: (endpoint, options = {}) => request(endpoint, options, resolveAuthHeaders),
    post: (endpoint, body, options = {}) =>
      request(endpoint, { ...options, method: 'POST', body }, resolveAuthHeaders),
    put: (endpoint, body, options = {}) =>
      request(endpoint, { ...options, method: 'PUT', body }, resolveAuthHeaders),
    patch: (endpoint, body, options = {}) =>
      request(endpoint, { ...options, method: 'PATCH', body }, resolveAuthHeaders),
    delete: (endpoint, options = {}) =>
      request(endpoint, { ...options, method: 'DELETE' }, resolveAuthHeaders),
  };
}

export const publicApi = createApiClient();
export const adminApi = createApiClient(getAdminAuthHeaders);
export const customerApi = createApiClient(async () => getCustomerAuthHeaders());
