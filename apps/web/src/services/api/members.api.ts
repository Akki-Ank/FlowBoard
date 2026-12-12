import type { Role, WorkspaceMemberInfo } from "@flowboard/shared";
import { api } from "./client";

export const membersApi = {
  async list(workspaceId: string): Promise<WorkspaceMemberInfo[]> {
    const { data } = await api.get<{ members: WorkspaceMemberInfo[] }>(
      `/workspaces/${workspaceId}/members`,
    );
    return data.members;
  },

  async changeRole(workspaceId: string, userId: string, role: Role): Promise<void> {
    await api.patch(`/workspaces/${workspaceId}/members/${userId}`, { role });
  },

  async remove(workspaceId: string, userId: string): Promise<void> {
    await api.delete(`/workspaces/${workspaceId}/members/${userId}`);
  },

  async transferOwnership(workspaceId: string, userId: string): Promise<void> {
    await api.post(`/workspaces/${workspaceId}/members/transfer-ownership`, { userId });
  },
};
