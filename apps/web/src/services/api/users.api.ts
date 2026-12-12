import type {
  ChangePasswordInput,
  ConnectedAccount,
  CurrentUser,
  OAuthProvider,
  SignedUploadParams,
  UpdateProfileInput,
  UserStats,
} from "@flowboard/shared";
import { api } from "./client";

export const usersApi = {
  async getMe(): Promise<{ user: CurrentUser; stats: UserStats }> {
    const { data } = await api.get<{ user: CurrentUser; stats: UserStats }>("/users/me");
    return data;
  },

  async updateProfile(input: UpdateProfileInput): Promise<CurrentUser> {
    const { data } = await api.patch<{ user: CurrentUser }>("/users/me", input);
    return data.user;
  },

  async changePassword(input: ChangePasswordInput): Promise<void> {
    await api.patch("/users/me/password", input);
  },

  async listConnectedAccounts(): Promise<ConnectedAccount[]> {
    const { data } = await api.get<{ accounts: ConnectedAccount[] }>("/users/me/oauth");
    return data.accounts;
  },

  async unlinkAccount(provider: OAuthProvider): Promise<void> {
    await api.delete(`/users/me/oauth/${provider.toLowerCase()}`);
  },

  async deleteAccount(password?: string): Promise<void> {
    await api.delete("/users/me", { data: { password } });
  },

  async exportAccountBlob(): Promise<Blob> {
    const { data } = await api.get<Blob>("/users/me/export", { responseType: "blob" });
    return data;
  },

  async signAvatarUpload(): Promise<SignedUploadParams> {
    const { data } = await api.post<{ upload: SignedUploadParams }>("/users/me/avatar/sign");
    return data.upload;
  },
};
