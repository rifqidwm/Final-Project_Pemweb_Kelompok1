import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { api, tokenStore } from '../lib/api';
import type { Role, User } from '../lib/types';

type AuthRes = { token: string; user: User };
export type DaftarInput = { nama: string; email: string; password: string; nrpNip: string; departemenId: number };

type AuthValue = {
  user: User | null;
  ready: boolean;
  login: (email: string, password: string) => Promise<User>;
  register: (body: DaftarInput) => Promise<User>;
  logout: () => void;
  refresh: () => Promise<User | null>;
  setUser: (u: User | null) => void;
};

const AuthContext = createContext<AuthValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);

  const refresh = useCallback(async () => {
    if (!tokenStore.get()) {
      setUser(null);
      setReady(true);
      return null;
    }
    try {
      const { user: u } = await api<{ user: User }>('/auth/me');
      setUser(u);
      return u;
    } catch {
      setUser(null);
      return null;
    } finally {
      setReady(true);
    }
  }, []);

  useEffect(() => {
    refresh();
    const onLogout = () => setUser(null);
    window.addEventListener('setorin:logout', onLogout);
    return () => window.removeEventListener('setorin:logout', onLogout);
  }, [refresh]);

  const login = useCallback(async (email: string, password: string) => {
    const res = await api<AuthRes>('/auth/login', { method: 'POST', body: { email, password } });
    tokenStore.set(res.token);
    setUser(res.user);
    return res.user;
  }, []);

  const register = useCallback(async (body: DaftarInput) => {
    const res = await api<AuthRes>('/auth/register', { method: 'POST', body });
    tokenStore.set(res.token);
    setUser(res.user);
    return res.user;
  }, []);

  const logout = useCallback(() => {
    tokenStore.set(null);
    setUser(null);
  }, []);

  const value = useMemo<AuthValue>(() => ({ user, ready, login, register, logout, refresh, setUser }), [user, ready, login, register, logout, refresh]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = (): AuthValue => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth harus di dalam AuthProvider');
  return ctx;
};

export const homeFor = (role?: Role): string => (role === 'ADMIN' ? '/admin' : role === 'TENANT' ? '/kasir' : '/app');
