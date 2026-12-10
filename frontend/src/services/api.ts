import axios from 'axios';
import { useAuthStore } from '../features/auth/authStore';

export const api = axios.create({
  baseURL: '/api/v1',
  withCredentials: true,
  timeout: 10_000,
});

api.interceptors.request.use((config) => {
  const token = useAuthStore.getState().token;
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

let refreshing: Promise<string | null> | null = null;

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config;
    if (error.response?.status === 401 && !original._retry) {
      original._retry = true;
      if (!refreshing) {
        refreshing = api.post('/auth/refresh')
          .then((res) => {
            const { accessToken, user } = res.data;
            useAuthStore.getState().setAuth(accessToken, user);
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
