import { create } from 'zustand';

export interface AuthUser {
  id: number;
  email: string;
  role: 'ADMIN' | 'OPERATOR' | 'AUDITOR';
  organizationId: number;
}

const DEMO_USER: AuthUser = { id: 0, email: 'demo@local', role: 'ADMIN', organizationId: 0 };

interface AuthState {
  token: string | null;
  user: AuthUser | null;
  isDemoMode: boolean;
  setAuth: (token: string, user: AuthUser) => void;
  clearAuth: () => void;
  enterDemoMode: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  token: null,
  user: null,
  isDemoMode: false,
  setAuth: (token, user) => set({ token, user, isDemoMode: false }),
  clearAuth: () => set({ token: null, user: null, isDemoMode: false }),
  enterDemoMode: () => set({ token: 'demo', user: DEMO_USER, isDemoMode: true }),
}));
