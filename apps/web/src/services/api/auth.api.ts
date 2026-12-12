import type {
  AuthResponse,
  ForgotPasswordInput,
  LoginInput,
  RegisterInput,
  ResetPasswordInput,
  SessionInfo,
} from "@flowboard/shared";
import { api, API_URL } from "./client";

export const authApi = {
  async login(input: LoginInput): Promise<AuthResponse> {
    const { data } = await api.post<AuthResponse>("/auth/login", input);
    return data;
  },

  async register(input: RegisterInput): Promise<AuthResponse> {
    const { data } = await api.post<AuthResponse>("/auth/register", input);
    return data;
  },

  async logout(): Promise<void> {
    await api.post("/auth/logout");
  },

  async forgotPassword(input: ForgotPasswordInput): Promise<void> {
    await api.post("/auth/forgot-password", input);
  },

  async resetPassword(input: ResetPasswordInput): Promise<void> {
    await api.post("/auth/reset-password", input);
  },

  async verifyEmail(token: string): Promise<void> {
    await api.post("/auth/verify-email", { token });
  },

  async resendVerification(): Promise<void> {
    await api.post("/auth/resend-verification");
  },

  async listSessions(): Promise<SessionInfo[]> {
    const { data } = await api.get<{ sessions: SessionInfo[] }>("/auth/sessions");
    return data.sessions;
  },

  async revokeSession(sessionId: string): Promise<void> {
    await api.delete(`/auth/sessions/${sessionId}`);
  },

  async revokeOtherSessions(): Promise<void> {
    await api.delete("/auth/sessions");
  },

  startOAuth(provider: "google" | "github", redirect = "/dashboard"): void {
    window.location.href = `${API_URL}/api/v1/auth/${provider}?redirect=${encodeURIComponent(redirect)}`;
  },
};
