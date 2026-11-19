import { createContext, useContext, useEffect, useState } from "react";

import { fetchMe, login as loginRequest, signup as signupRequest } from "../api/auth.js";

const AuthContext = createContext(null);

const TOKEN_STORAGE_KEY = "access_token";

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_STORAGE_KEY));
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(Boolean(token));

  useEffect(() => {
    if (!token) {
      setIsLoading(false);
      return;
    }
    fetchMe(token)
      .then(setUser)
      .catch(() => {
        setToken(null);
        setUser(null);
        localStorage.removeItem(TOKEN_STORAGE_KEY);
      })
      .finally(() => setIsLoading(false));
  }, [token]);

  async function login(email, password) {
    const data = await loginRequest(email, password);
    localStorage.setItem(TOKEN_STORAGE_KEY, data.access_token);
    setToken(data.access_token);
    const me = await fetchMe(data.access_token);
    setUser(me);
    return me;
  }

  async function signup(payload) {
    await signupRequest(payload);
    return login(payload.email, payload.password);
  }

  function logout() {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    setToken(null);
    setUser(null);
  }

  const value = { token, user, isLoading, login, signup, logout, updateUser: setUser };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth mora biti uporabljen znotraj AuthProvider.");
  }
  return ctx;
}
