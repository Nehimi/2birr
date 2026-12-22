import { createContext, useContext, useEffect, useState, useCallback } from "react";
import { api, setAuthToken, clearAuthToken } from "../lib/api.js";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    try {
      const data = await api.me();
      setUser(data.user);
    } catch {
      clearAuthToken();
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const login = async (phone, password) => {
    const data = await api.login({ phone, password });
    setAuthToken(data.token);
    setUser(data.user);
    return data.user;
  };

  const register = async (fullName, phone, password) => {
    const data = await api.register({ fullName, phone, password });
    setAuthToken(data.token);
    setUser(data.user);
    return data.user;
  };

  const logout = async () => {
    try {
      await api.logout();
    } finally {
      clearAuthToken();
      setUser(null);
    }
  };

  const updateWalletBalance = (walletBalance) => {
    setUser((prev) => (prev ? { ...prev, walletBalance } : prev));
  };

  return (
    <AuthContext.Provider
      value={{ user, loading, login, register, logout, refreshUser, updateWalletBalance }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
