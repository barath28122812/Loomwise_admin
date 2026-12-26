import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

const AuthContext = createContext(null);

const OFFLINE = 'Unable to reach the login server. Check that it is running and try again.';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState('');
  const [configured, setConfigured] = useState(true);

  const signIn = useCallback((data) => {
    setConfigured(true);
    setAuthError('');
    setUser((prev) => (prev?.email === data.email && prev?.expiresAt === data.expiresAt
      ? prev
      : { email: data.email, role: data.role, expiresAt: data.expiresAt }));
  }, []);

  // Only a clear "authenticated: true" from the server opens the admin.
  const refresh = useCallback(async () => {
    try {
      const res = await fetch('/api/me', { credentials: 'include', cache: 'no-store' });
      const data = res.ok ? await res.json() : null;
      if (typeof data?.authenticated !== 'boolean') throw new Error('Unexpected answer');
      if (data.authenticated) {
        signIn(data);
      } else {
        setUser(null);
        setConfigured(data.configured !== false);
        setAuthError('');
      }
    } catch {
      setAuthError(OFFLINE);
    } finally {
      setLoading(false);
    }
  }, [signIn]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  useEffect(() => {
    // The browser can bring back an old page with Back, or the user can log out in another tab.
    const onPageShow = (event) => {
      if (!event.persisted) return;
      setUser(null);
      setLoading(true);
      refresh();
    };
    const onVisible = () => { if (document.visibilityState === 'visible') refresh(); };
    const onUnauthorized = () => {
      setUser(null);
      setAuthError('');
    };
    window.addEventListener('pageshow', onPageShow);
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('loomwise:unauthorized', onUnauthorized);
    return () => {
      window.removeEventListener('pageshow', onPageShow);
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('loomwise:unauthorized', onUnauthorized);
    };
  }, [refresh]);

  // Close the admin when the 8 hour session ends.
  const expiresAt = user?.expiresAt;
  useEffect(() => {
    if (!expiresAt) return undefined;
    const timer = window.setTimeout(() => setUser(null), Math.max(0, expiresAt - Date.now()));
    return () => window.clearTimeout(timer);
  }, [expiresAt]);

  const login = useCallback(async ({ email, password }) => {
    let res;
    try {
      res = await fetch('/api/login', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
    } catch {
      throw new Error(OFFLINE);
    }
    const data = await res.json().catch(() => null);
    if (!res.ok || data?.authenticated !== true) throw new Error(data?.message || OFFLINE);
    signIn(data);
    return data;
  }, [signIn]);

  const logout = useCallback(async () => {
    let message = '';
    try {
      const res = await fetch('/api/logout', { method: 'POST', credentials: 'include' });
      if (!res.ok) throw new Error('Logout failed');
    } catch {
      // The login cookie can only be removed by the server, so say that it is still there.
      message = 'You may still be logged in, because the login server could not be reached. Try again and log out once more.';
    }
    setUser(null);
    setAuthError(message);
  }, []);

  const value = useMemo(() => ({ user, loading, authError, configured, login, logout, refresh }), [user, loading, authError, configured, login, logout, refresh]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
