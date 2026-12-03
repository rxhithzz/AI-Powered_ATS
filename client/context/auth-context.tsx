"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { api, getAuthToken, setAuthToken } from "@/lib/api";
import { Role, User } from "@/lib/types";

interface AuthContextType {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<User>;
  register: (email: string, password: string, role: Role, name?: string) => Promise<User>;
  logout: () => void;
  setUser: React.Dispatch<React.SetStateAction<User | null>>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [token, setTokenState] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // On mount, restore token from localStorage and fetch /auth/me
  useEffect(() => {
    async function loadUser() {
      const currentToken = getAuthToken();
      if (!currentToken) {
        setIsLoading(false);
        return;
      }

      setTokenState(currentToken);
      try {
        const fetchedUser = await api.auth.getMe();
        setUser(fetchedUser);
      } catch (err: unknown) {
        console.warn("Failed to fetch current user on load:", err);
        setAuthToken(null);
        setTokenState(null);
        setUser(null);
        if ((err as { status?: number })?.status === 401) {
          router.push("/login");
        }
      } finally {
        setIsLoading(false);
      }
    }

    loadUser();
  }, [router]);

  const login = async (email: string, password: string): Promise<User> => {
    setIsLoading(true);
    try {
      const response = await api.auth.login(email, password);
      setTokenState(response.token);
      setUser(response.user);
      return response.user;
    } finally {
      setIsLoading(false);
    }
  };

  const register = async (
    email: string,
    password: string,
    role: Role,
    name?: string
  ): Promise<User> => {
    setIsLoading(true);
    try {
      const response = await api.auth.register(email, password, role, name);
      setTokenState(response.token);
      setUser(response.user);
      return response.user;
    } finally {
      setIsLoading(false);
    }
  };

  const logout = () => {
    api.auth.logout();
    setTokenState(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isLoading,
        login,
        register,
        logout,
        setUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}

