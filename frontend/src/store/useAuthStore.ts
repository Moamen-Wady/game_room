import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

interface AuthState {
  token: string | null;
  userId: string | null;
  role: 'user' | 'moderator' | 'admin' | null;
  setAuth: (token: string, userId: string, role: 'user' | 'moderator' | 'admin') => void;
  clearAuth: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      token: null,
      userId: null,
      role: null,
      setAuth: (token, userId, role) => set({ token, userId, role }),
      clearAuth: () => set({ token: null, userId: null, role: null }),
    }),
    { name: 'arcade-auth', storage: createJSONStorage(() => localStorage) }
  )
);