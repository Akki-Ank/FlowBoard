/**
 * API client. Attaches the in-memory access token, and on a 401 performs a
 * single-flight silent refresh (httpOnly cookie) before retrying once.
 */
import axios, { AxiosError, type InternalAxiosRequestConfig } from "axios";
import type { ApiErrorShape, AuthResponse } from "@flowboard/shared";
import { authStore, useAuthStore } from "@/stores/auth-store";

export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

export const api = axios.create({
  baseURL: `${API_URL}/api/v1`,
  withCredentials: true,
});

api.interceptors.request.use((config) => {
  const token = authStore.getToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

let refreshInFlight: Promise<string | null> | null = null;

/** Refresh the session; resolves the new access token or null when signed out. */
export async function refreshSession(): Promise<string | null> {
  refreshInFlight ??= axios
    .post<AuthResponse>(`${API_URL}/api/v1/auth/refresh`, null, { withCredentials: true })
    .then(({ data }) => {
      useAuthStore.getState().setSession(data.user, data.accessToken);
      return data.accessToken;
    })
    .catch(() => {
      authStore.clear();
      return null;
    })
    .finally(() => {
      refreshInFlight = null;
    });
  return refreshInFlight;
}

interface RetriableConfig extends InternalAxiosRequestConfig {
  _retried?: boolean;
}

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError<ApiErrorShape>) => {
    const config = error.config as RetriableConfig | undefined;
    const isAuthRoute = config?.url?.startsWith("/auth/");
    if (error.response?.status === 401 && config && !config._retried && !isAuthRoute) {
      config._retried = true;
      const token = await refreshSession();
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
        return api.request(config);
      }
    }
    return Promise.reject(error);
  },
);

/** Human-readable message from any API error, for toasts and form errors. */
export function apiErrorMessage(error: unknown): string {
  if (axios.isAxiosError<ApiErrorShape>(error)) {
    const data = error.response?.data;
    if (data && typeof data === "object" && "error" in data && data.error?.message) {
      return data.error.message;
    }
    if (error.code === "ERR_NETWORK") return "Can't reach the server — check your connection";
  }
  return "Something went wrong — please try again";
}
