import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { authApi } from '@/services/auth.api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [initializing, setInitializing] = useState(true);

  useEffect(() => {
    let mounted = true;
    authApi
      .me()
      .then((res) => {
        if (mounted) {
          setUser(res.data?.user || null);
          setInitializing(false);
        }
      })
      .catch(() => {
        if (mounted) {
          setUser(null);
          setInitializing(false);
        }
      });

    return () => {
      mounted = false;
    };
  }, []);

  const login = useCallback(async (credentials) => {
    const res = await authApi.login(credentials);
    setUser(res.data.user);
    return res.data.user;
  }, []);

  const register = useCallback(async (payload) => {
    const res = await authApi.register(payload);
    if (!res.data?.pendingApproval && res.data?.accessToken && res.data?.user) {
      setUser(res.data.user);
    }
    return res.data;
  }, []);

  const logout = useCallback(async () => {
    try {
      await authApi.logout();
    } finally {
      setUser(null);
    }
  }, []);

  const refreshProfile = useCallback(async () => {
    const res = await authApi.me();
    setUser(res.data?.user || null);
    return res.data?.user || null;
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        setUser,
        initializing,
        isAuthenticated: Boolean(user),
        login,
        register,
        logout,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
