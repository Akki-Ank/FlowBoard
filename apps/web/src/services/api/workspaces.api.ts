import type {
  ActivityEntry,
  CreateWorkspaceInput,
  InvitePreview,
  Paginated,
  UpdateWorkspaceInput,
  WorkspaceDetail,
  WorkspaceSummary,
} from "@flowboard/shared";
import { api } from "./client";

export type WorkspaceFilter = "active" | "archived" | "trash";
export type WorkspaceToggleField = "pin" | "favorite" | "archive";

const RESPONSE_FIELD: Record<WorkspaceToggleField, string> = {
  pin: "pinned",
  favorite: "favorited",
  archive: "archived",
};

export const workspacesApi = {
  async list(filter: WorkspaceFilter): Promise<WorkspaceSummary[]> {
    const { data } = await api.get<{ workspaces: WorkspaceSummary[] }>("/workspaces", {
      params: { filter },
    });
    return data.workspaces;
  },

  async get(workspaceId: string): Promise<WorkspaceDetail> {
    const { data } = await api.get<{ workspace: WorkspaceDetail }>(`/workspaces/${workspaceId}`);
    return data.workspace;
  },

  async create(input: CreateWorkspaceInput): Promise<WorkspaceDetail> {
    const { data } = await api.post<{ workspace: WorkspaceDetail }>("/workspaces", input);
    return data.workspace;
  },

  async update(workspaceId: string, input: UpdateWorkspaceInput): Promise<WorkspaceDetail> {
    const { data } = await api.patch<{ workspace: WorkspaceDetail }>(
      `/workspaces/${workspaceId}`,
      input,
    );
    return data.workspace;
  },

  async joinByCode(code: string): Promise<WorkspaceDetail> {
    const { data } = await api.post<{ workspace: WorkspaceDetail }>("/workspaces/join", { code });
    return data.workspace;
  },

  async toggleFlag(workspaceId: string, field: WorkspaceToggleField): Promise<boolean> {
    const { data } = await api.post<Record<string, boolean>>(`/workspaces/${workspaceId}/${field}`);
    return Boolean(data[RESPONSE_FIELD[field]]);
  },

  async restore(workspaceId: string): Promise<void> {
    await api.post(`/workspaces/${workspaceId}/restore`);
  },

  async deletePermanently(workspaceId: string): Promise<void> {
    await api.delete(`/workspaces/${workspaceId}/permanent`);
  },

  async trash(workspaceId: string): Promise<void> {
    await api.delete(`/workspaces/${workspaceId}`);
  },

  async rotateJoinCode(
    workspaceId: string,
  ): Promise<{ joinCode: string; inviteToken: string }> {
    const { data } = await api.post<{ joinCode: string; inviteToken: string }>(
      `/workspaces/${workspaceId}/join-code/rotate`,
    );
    return data;
  },

  async getActivity(workspaceId: string, limit = 30): Promise<ActivityEntry[]> {
    const { data } = await api.get<Paginated<ActivityEntry>>(
      `/workspaces/${workspaceId}/activity`,
      { params: { limit } },
    );
    return data.items;
  },

  async previewInvite(token: string): Promise<InvitePreview> {
    const { data } = await api.get<InvitePreview>(`/workspaces/invite/${token}`);
    return data;
  },

  async acceptInvite(token: string): Promise<WorkspaceDetail> {
    const { data } = await api.post<{ workspace: WorkspaceDetail }>(
      `/workspaces/invite/${token}/accept`,
    );
    return data.workspace;
  },
};
