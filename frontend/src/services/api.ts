import axios from 'axios';
import { useAuthStore } from '../features/auth/authStore';

export const api = axios.create({
  baseURL: '/api/v1',
  withCredentials: true,
  timeout: 10_000,
});

api.interceptors.request.use((config) => {
  const { token, isDemoMode } = useAuthStore.getState();
  // Don't add a fake "Bearer demo" header — the backend would reject it
  if (token && !isDemoMode) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

let refreshing: Promise<string | null> | null = null;

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config as typeof error.config & { _retry?: boolean };
    const { isDemoMode } = useAuthStore.getState();

    // Never auto-refresh for auth routes themselves (avoids infinite loop)
    // or when already retried, or in demo mode
    const isAuthRoute = (original.url as string | undefined)?.includes('/auth/');
    if (isAuthRoute || original._retry || isDemoMode) {
      return Promise.reject(error);
    }

    if (error.response?.status === 401) {
      original._retry = true;
      if (!refreshing) {
        refreshing = api.post('/auth/refresh')
          .then((res) => {
            const { accessToken, user } = res.data as { accessToken: string; user: ReturnType<typeof useAuthStore.getState>['user'] };
            if (accessToken && user) useAuthStore.getState().setAuth(accessToken, user);
            return accessToken as string;
          })
          .catch(() => {
            useAuthStore.getState().clearAuth();
            return null;
          })
          .finally(() => { refreshing = null; });
      }
      const newToken = await refreshing;
      if (newToken) {
        original.headers.Authorization = `Bearer ${newToken}`;
        return api(original);
      }
    }
    return Promise.reject(error);
  },
);
