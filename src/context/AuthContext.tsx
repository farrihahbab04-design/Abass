import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { api } from '../lib/api';
import type { PublicUser } from '../shared/types';

interface AuthContextValue {
  user: PublicUser | null;
  hasUsers: boolean;
  loading: boolean;
  refreshStatus: () => Promise<void>;
  login: (email: string, password: string) => Promise<PublicUser>;
  registerFirstAdmin: (payload: {
    name: string;
    email: string;
    password: string;
    nip?: string;
    position?: string;
  }) => Promise<PublicUser>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<PublicUser | null>(null);
  const [hasUsers, setHasUsers] = useState<boolean>(true);
  const [loading, setLoading] = useState<boolean>(true);

  const refreshStatus = useCallback(async () => {
    try {
      const status = await api.authStatus();
      setUser(status.user);
      setHasUsers(status.hasUsers);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshStatus();
  }, [refreshStatus]);

  const login = useCallback(async (email: string, password: string) => {
    const loggedIn = await api.login({ email, password });
    setUser(loggedIn);
    setHasUsers(true);
    return loggedIn;
  }, []);

  const registerFirstAdmin = useCallback(
    async (payload: {
      name: string;
      email: string;
      password: string;
      nip?: string;
      position?: string;
    }) => {
      const adminUser = await api.registerFirstAdmin(payload);
      setUser(adminUser);
      setHasUsers(true);
      return adminUser;
    },
    [],
  );

  const logout = useCallback(async () => {
    await api.logout();
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        hasUsers,
        loading,
        refreshStatus,
        login,
        registerFirstAdmin,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth harus digunakan di dalam AuthProvider.');
  }
  return ctx;
}
