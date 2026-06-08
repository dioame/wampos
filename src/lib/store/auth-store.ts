"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface AuthUser {
  id: string;
  name: string;
  role: string;
}

interface AuthState {
  user: AuthUser | null;
  sessionOpen: boolean;
  setUser: (user: AuthUser | null) => void;
  setSessionOpen: (open: boolean) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      sessionOpen: false,
      setUser: (user) => set({ user }),
      setSessionOpen: (sessionOpen) => set({ sessionOpen }),
      logout: () => set({ user: null, sessionOpen: false }),
    }),
    { name: "wampos-auth" },
  ),
);
