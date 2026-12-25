import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api, setUnauthorizedHandler, tokenStore } from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  // True until we know whether a saved token is still valid
  const [loading, setLoading] = useState(Boolean(tokenStore.get()));
  // True after the user clicked Log out. ProtectedRoute then sends them to /login
  // without remembering the page, so the next person starts on the incident list.
  // After an expired token it stays false, and logging in returns to the same page.
  const [loggedOutByUser, setLoggedOutByUser] = useState(false);

  const logout = useCallback(({ byUser = false } = {}) => {
    tokenStore.clear();
    setUser(null);
    setLoggedOutByUser(byUser);
  }, []);

  // On first load, check a saved token with GET /me
  useEffect(() => {
    setUnauthorizedHandler(() => logout());
    const savedToken = tokenStore.get();
    if (!savedToken) return;
    // Ignore the answer if the user logged out (or in as someone else) while waiting
    const stillCurrent = () => tokenStore.get() === savedToken;
    api('/auth/me')
      .then((res) => stillCurrent() && setUser(res.user))
      .catch(() => stillCurrent() && logout())
      .finally(() => setLoading(false));
  }, [logout]);

  const saveSession = (res) => {
    tokenStore.set(res.token);
    setUser(res.user);
    setLoggedOutByUser(false);
    return res.user;
  };

  const login = useCallback(
    async (email, password) => saveSession(await api('/auth/login', { method: 'POST', body: { email, password } })),
    []
  );

  const register = useCallback(
    async (name, email, password) =>
      saveSession(await api('/auth/register', { method: 'POST', body: { name, email, password } })),
    []
  );

  const value = useMemo(
    () => ({ user, loading, loggedOutByUser, isAdmin: user?.role === 'admin', login, register, logout }),
    [user, loading, loggedOutByUser, login, register, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside AuthProvider');
  return context;
}
