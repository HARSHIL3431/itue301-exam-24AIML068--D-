import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  authService,
  registerUnauthorizedHandler,
  TOKEN_STORAGE_KEY,
  USER_STORAGE_KEY,
} from '../services/api';

const AuthContext = createContext(null);

function readStoredUser() {
  try {
    const raw = localStorage.getItem(USER_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_STORAGE_KEY));
  const [user, setUser] = useState(() => readStoredUser());
  const [authLoading, setAuthLoading] = useState(() => Boolean(localStorage.getItem(TOKEN_STORAGE_KEY)));

  const persistSession = useCallback((nextToken, nextUser) => {
    if (nextToken && nextUser) {
      localStorage.setItem(TOKEN_STORAGE_KEY, nextToken);
      localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(nextUser));
      setToken(nextToken);
      setUser(nextUser);
    }
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    localStorage.removeItem(USER_STORAGE_KEY);
    setToken(null);
    setUser(null);
  }, []);

  useEffect(() => {
    registerUnauthorizedHandler(() => {
      logout();
    });
  }, [logout]);

  // Verify and refresh user profile via GET /api/v1/auth/me when a stored token exists
  useEffect(() => {
    let active = true;
    const storedToken = localStorage.getItem(TOKEN_STORAGE_KEY);
    if (!storedToken) {
      setAuthLoading(false);
      return undefined;
    }

    async function verifySession() {
      setAuthLoading(true);
      try {
        const res = await authService.getMe();
        if (active && res?.data?.user) {
          localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(res.data.user));
          setUser(res.data.user);
        }
      } catch (err) {
        if (active && err.response?.status === 401) {
          logout();
        }
      } finally {
        if (active) {
          setAuthLoading(false);
        }
      }
    }

    verifySession();
    return () => {
      active = false;
    };
  }, [logout]);

  const login = useCallback(
    async (credentials) => {
      setAuthLoading(true);
      try {
        const res = await authService.login(credentials);
        persistSession(res.data.token, res.data.user);
        return res.data.user;
      } finally {
        setAuthLoading(false);
      }
    },
    [persistSession]
  );

  const register = useCallback(
    async (formData) => {
      setAuthLoading(true);
      try {
        const res = await authService.register({
          name: formData.name,
          email: formData.email,
          phone: formData.phone,
          password: formData.password,
        });
        persistSession(res.data.token, res.data.user);
        return res.data.user;
      } finally {
        setAuthLoading(false);
      }
    },
    [persistSession]
  );

  const value = useMemo(
    () => ({
      user,
      token,
      isAuthenticated: Boolean(token && user),
      authLoading,
      login,
      register,
      logout,
    }),
    [user, token, authLoading, login, register, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
