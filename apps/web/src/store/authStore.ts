import { create } from "zustand";
import { authAPI } from "../lib/services";
import { User } from "../types";
import { useCartStore } from "./cartStore";

interface AuthStore {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
  _restored: boolean;
  setUser: (user: User | null) => void;
  logout: () => Promise<void>;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  restoreFromStorage: () => Promise<void>;
}

export const useAuthStore = create<AuthStore>((set, get) => ({
  user: null,
  isAuthenticated: false,
  isLoading: false,
  error: null,
  _restored: false,
  setUser: (user) => {
    set({ user, isAuthenticated: !!user });
    if (typeof window !== "undefined") {
      if (user) {
        localStorage.setItem("user", JSON.stringify(user));
      } else {
        localStorage.removeItem("user");
      }
    }
  },
  logout: async () => {
    await authAPI.logout().catch(() => undefined);
    set({ user: null, isAuthenticated: false, _restored: false });
    useCartStore.getState().clearCart();
    if (typeof window !== "undefined") {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
    }
  },
  setLoading: (loading) => set({ isLoading: loading }),
  setError: (error) => set({ error }),
  restoreFromStorage: async () => {
    // Only run once per session
    if (get()._restored) return;
    set({ _restored: true });

    if (typeof window === "undefined") return;

    const stored = localStorage.getItem("user");

    // No stored user → definitely a guest, skip the network call entirely
    if (!stored) return;

    // Optimistically restore from localStorage while we verify with the server
    try {
      set({ user: JSON.parse(stored), isAuthenticated: true });
    } catch {
      localStorage.removeItem("user");
      return;
    }

    // Validate the session cookie is still valid
    try {
      const user = await authAPI.getMe();
      set({ user, isAuthenticated: true });
      localStorage.setItem("user", JSON.stringify(user));
      localStorage.removeItem("token");
    } catch {
      // Session expired / invalid — clear everything
      set({ user: null, isAuthenticated: false });
      localStorage.removeItem("token");
      localStorage.removeItem("user");
    }
  },
}));
