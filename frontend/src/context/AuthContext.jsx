import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { getCurrentUser, loginUser, logoutUser, registerUser } from '../api/authApi';

const AuthContext = createContext(null);

/**
 * Keeps track of who is logged in. The login token itself lives in an httpOnly
 * cookie that JavaScript cannot read; here we only keep the user's public details.
 */
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [checking, setChecking] = useState(true); // true until the first /auth/me check finishes
  const [serverError, setServerError] = useState(false);

  useEffect(() => {
    let active = true;
    getCurrentUser()
      .then((current) => active && setUser(current))
      .catch(() => active && setServerError(true)) // backend unreachable: treat as logged out
      .finally(() => active && setChecking(false));
    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(async (credentials) => {
    const loggedIn = await loginUser(credentials);
    setUser(loggedIn);
    setServerError(false);
    return loggedIn;
  }, []);

  const register = useCallback(async (details) => {
    const created = await registerUser(details);
    setUser(created);
    setServerError(false);
    return created;
  }, []);

  const logout = useCallback(async () => {
    try {
      await logoutUser();
    } finally {
      setUser(null); // log out locally even if the request fails
    }
  }, []);

  const value = useMemo(
    () => ({
      user,
      checking,
      serverError,
      isAuthenticated: Boolean(user),
      isAdmin: user?.role === 'admin',
      login,
      register,
      logout,
      setUser,
    }),
    [user, checking, serverError, login, register, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside <AuthProvider>');
  return context;
}
