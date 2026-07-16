/**
 * Auth session state. The access token lives only here (in memory) — never
 * in localStorage — and is refreshed via the httpOnly cookie flow.
 */
import { create } from "zustand";
import type { CurrentUser } from "@flowboard/shared";

export type AuthStatus = "loading" | "authenticated" | "guest";

interface AuthState {
  status: AuthStatus;
  user: CurrentUser | null;
  accessToken: string | null;
  setSession: (user: CurrentUser, accessToken: string) => void;
  setUser: (user: CurrentUser) => void;
  setAccessToken: (token: string) => void;
  clear: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  status: "loading",
  user: null,
  accessToken: null,
  setSession: (user, accessToken) => set({ status: "authenticated", user, accessToken }),
  setUser: (user) => set({ user }),
  setAccessToken: (accessToken) => set({ accessToken }),
  clear: () => set({ status: "guest", user: null, accessToken: null }),
}));

/** Non-hook accessors for the api client and socket layer. */
export const authStore = {
  getToken: (): string | null => useAuthStore.getState().accessToken,
  setToken: (token: string): void => useAuthStore.getState().setAccessToken(token),
  clear: (): void => useAuthStore.getState().clear(),
};
