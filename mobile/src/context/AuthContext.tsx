import * as SecureStore from "expo-secure-store";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

import { fetchMe, login as loginRequest, signup as signupRequest } from "../api/auth";
import { ApiError } from "../api/client";
import type { User } from "../types/api";
import { clearReservationCache } from "../utils/reservationCache";

const TOKEN_STORAGE_KEY = "access_token";
// Zadnji znani podatki o uporabniku - brez signala ostane prijavljen in vidi svoje potrdilo.
const USER_STORAGE_KEY = "current_user";

interface AuthContextValue {
  token: string | null;
  user: User | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<User>;
  signup: (payload: { username: string; email: string; password: string }) => Promise<User>;
  logout: () => Promise<void>;
  updateUser: (user: User) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

async function readStoredUser(): Promise<User | null> {
  try {
    const text = await SecureStore.getItemAsync(USER_STORAGE_KEY);
    return text ? (JSON.parse(text) as User) : null;
  } catch {
    return null;
  }
}

function storeUser(user: User) {
  return SecureStore.setItemAsync(USER_STORAGE_KEY, JSON.stringify(user));
}

async function forgetSession() {
  await SecureStore.deleteItemAsync(TOKEN_STORAGE_KEY);
  await SecureStore.deleteItemAsync(USER_STORAGE_KEY);
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);
  // Dokler ne preberemo shranjenega žetona, aplikacija "nalaga".
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    async function restoreSession() {
      try {
        const stored = await SecureStore.getItemAsync(TOKEN_STORAGE_KEY);
        if (!stored) return;

        const cachedUser = await readStoredUser();
        if (cachedUser && !cancelled) {
          // Takoj pokažemo shranjeno prijavo, žeton pa preverimo v ozadju.
          setToken(stored);
          setUser(cachedUser);
          setIsLoading(false);
        }

        try {
          const me = await fetchMe(stored);
          // Če se je uporabnik med preverjanjem odjavil ali prijavil znova, odgovor zavržemo.
          if (cancelled || (await SecureStore.getItemAsync(TOKEN_STORAGE_KEY)) !== stored) return;
          await storeUser(me);
          setToken(stored);
          setUser(me);
        } catch (err) {
          // Sejo izbrišemo samo, če je strežnik žeton zavrnil (potekel/neveljaven).
          // Če strežnik ni dosegljiv (ni signala), ostane za naslednjič.
          if (err instanceof ApiError && err.status === 401) {
            if ((await SecureStore.getItemAsync(TOKEN_STORAGE_KEY)) !== stored) return;
            await forgetSession();
            setToken(null);
            setUser(null);
          }
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }
    restoreSession();
    return () => {
      cancelled = true;
    };
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const data = await loginRequest(email, password);
    const me = await fetchMe(data.access_token);
    await SecureStore.setItemAsync(TOKEN_STORAGE_KEY, data.access_token);
    await storeUser(me);
    setToken(data.access_token);
    setUser(me);
    return me;
  }, []);

  const signup = useCallback(
    async (payload: { username: string; email: string; password: string }) => {
      await signupRequest(payload);
      return login(payload.email, payload.password);
    },
    [login]
  );

  const logout = useCallback(async () => {
    await forgetSession();
    await clearReservationCache();
    setToken(null);
    setUser(null);
  }, []);

  const updateUser = useCallback((updated: User) => {
    setUser(updated);
    storeUser(updated).catch((err) => console.warn("Shranjevanje uporabnika ni uspelo:", err));
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({ token, user, isLoading, login, signup, logout, updateUser }),
    [token, user, isLoading, login, signup, logout, updateUser]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth mora biti uporabljen znotraj AuthProvider.");
  }
  return ctx;
}
