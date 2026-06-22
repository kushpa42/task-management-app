import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { api, getToken, setToken } from "./api";
import type { AuthResponse } from "./types";

interface AuthState {
  user: { id: string; email: string } | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string) => Promise<void>;
  logout: () => void;
}

const AuthCtx = createContext<AuthState | undefined>(undefined);

function decodeUserFromToken(token: string): { id: string; email: string } | null {
  try {
    const payload = JSON.parse(atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")));
    if (typeof payload.sub === "string" && typeof payload.email === "string") {
      const expSec = typeof payload.exp === "number" ? payload.exp : 0;
      if (expSec && expSec * 1000 < Date.now()) return null;
      return { id: payload.sub, email: payload.email };
    }
    return null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthState["user"]>(() => {
    const t = getToken();
    return t ? decodeUserFromToken(t) : null;
  });
  const [isLoading, setLoading] = useState(false);

  useEffect(() => {
    const t = getToken();
    if (t && !decodeUserFromToken(t)) {
      setToken(null);
      setUser(null);
    }
  }, []);

  const handle = useCallback((auth: AuthResponse) => {
    setToken(auth.token);
    setUser({ id: auth.userId, email: auth.email });
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    setLoading(true);
    try { handle(await api.login(email, password)); } finally { setLoading(false); }
  }, [handle]);

  const register = useCallback(async (email: string, password: string) => {
    setLoading(true);
    try { handle(await api.register(email, password)); } finally { setLoading(false); }
  }, [handle]);

  const logout = useCallback(() => {
    setToken(null);
    setUser(null);
  }, []);

  const value = useMemo(() => ({ user, isLoading, login, register, logout }), [user, isLoading, login, register, logout]);
  return <AuthCtx.Provider value={value}>{children}</AuthCtx.Provider>;
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthCtx);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
