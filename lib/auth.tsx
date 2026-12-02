"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { api, LOGOUT_EVENT, tokenStore } from "./api";
import type { AuthPayload, User } from "./types";

interface AuthState {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<User>;
  registerUser: (body: RegisterUserBody) => Promise<User>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

export interface RegisterUserBody {
  name: string;
  email: string;
  phone: string;
  password: string;
  sessionPreference: "ONLINE" | "IN_PERSON" | "BOTH";
}

const Ctx = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let off = false;
    async function boot() {
      if (!tokenStore.get()) {
        setLoading(false);
        return;
      }
      try {
        const me = await api.get<User>("/auth/me");
        if (!off) setUser(me);
      } catch {
        tokenStore.clear();
      } finally {
        if (!off) setLoading(false);
      }
    }
    boot();
    const onLogout = () => setUser(null);
    window.addEventListener(LOGOUT_EVENT, onLogout);
    return () => {
      off = true;
      window.removeEventListener(LOGOUT_EVENT, onLogout);
    };
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const res = await api.post<AuthPayload>("/auth/login", { email, password }, false);
    tokenStore.set({ accessToken: res.accessToken, refreshToken: res.refreshToken });
    setUser(res.user);
    return res.user;
  }, []);

  const registerUser = useCallback(async (body: RegisterUserBody) => {
    const res = await api.post<AuthPayload>("/auth/register", body, false);
    tokenStore.set({ accessToken: res.accessToken, refreshToken: res.refreshToken });
    setUser(res.user);
    return res.user;
  }, []);

  const logout = useCallback(async () => {
    try {
      await api.post("/auth/logout");
    } catch {
      /* حتى لو فشل الطلب نُنهي الجلسة محلياً */
    }
    tokenStore.clear();
    setUser(null);
  }, []);

  const refreshUser = useCallback(async () => {
    const me = await api.get<User>("/auth/me");
    setUser(me);
  }, []);

  const value = useMemo(
    () => ({ user, loading, login, registerUser, logout, refreshUser }),
    [user, loading, login, registerUser, logout, refreshUser],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth(): AuthState {
  const v = useContext(Ctx);
  if (!v) throw new Error("useAuth must be used inside AuthProvider");
  return v;
}
