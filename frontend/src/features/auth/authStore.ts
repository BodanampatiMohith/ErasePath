import { create } from 'zustand';

export interface AuthUser {
  id: number;
  email: string;
  role: 'ADMIN' | 'OPERATOR' | 'AUDITOR';
  organizationId: number;
}

interface AuthState {
  token: string | null;
  user: AuthUser | null;
  setAuth: (token: string, user: AuthUser) => void;
  clearAuth: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  token: null,
  user: null,
  setAuth: (token, user) => set({ token, user }),
  clearAuth: () => set({ token: null, user: null }),
}));
