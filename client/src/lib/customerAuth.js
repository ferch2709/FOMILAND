export const CUSTOMER_POST_AUTH_REDIRECT_KEY = 'fomistock.customer.post-auth-redirect';
export const CUSTOMER_SESSION_STORAGE_KEY = 'fomistock.customer.session';

function canUseStorage() {
  return typeof window !== 'undefined';
}

function safeParse(value, fallback = null) {
  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
}

export function loadStoredCustomerSession() {
  if (!canUseStorage()) {
    return null;
  }

  return safeParse(window.localStorage.getItem(CUSTOMER_SESSION_STORAGE_KEY), null);
}

export function saveStoredCustomerSession(session) {
  if (!canUseStorage()) {
    return;
  }

  if (!session) {
    window.localStorage.removeItem(CUSTOMER_SESSION_STORAGE_KEY);
    return;
  }

  window.localStorage.setItem(CUSTOMER_SESSION_STORAGE_KEY, JSON.stringify(session));
}

export function clearStoredCustomerSession() {
  if (!canUseStorage()) {
    return;
  }

  window.localStorage.removeItem(CUSTOMER_SESSION_STORAGE_KEY);
}

export function setStoredPostAuthRedirect(path) {
  if (!canUseStorage() || !path) {
    return;
  }

  window.localStorage.setItem(CUSTOMER_POST_AUTH_REDIRECT_KEY, path);
}

export function getStoredPostAuthRedirect() {
  if (!canUseStorage()) {
    return null;
  }

  return window.localStorage.getItem(CUSTOMER_POST_AUTH_REDIRECT_KEY);
}

export function consumeStoredPostAuthRedirect() {
  if (!canUseStorage()) {
    return null;
  }

  const path = window.localStorage.getItem(CUSTOMER_POST_AUTH_REDIRECT_KEY);
  window.localStorage.removeItem(CUSTOMER_POST_AUTH_REDIRECT_KEY);
  return path;
}
