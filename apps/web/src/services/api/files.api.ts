import type { FileAssetInfo, FileFolderInfo, SignedUploadParams } from "@flowboard/shared";
import { api } from "./client";

export interface FolderContents {
  folders: FileFolderInfo[];
  files: FileAssetInfo[];
  breadcrumb: FileFolderInfo[];
}

export const filesApi = {
  async listContents(workspaceId: string, folderId: string | null): Promise<FolderContents> {
    const { data } = await api.get<FolderContents>(`/workspaces/${workspaceId}/files`, {
      params: { folderId: folderId ?? undefined },
    });
    return data;
  },

  async createFolder(
    workspaceId: string,
    name: string,
    parentId: string | null,
  ): Promise<FileFolderInfo> {
    const { data } = await api.post<{ folder: FileFolderInfo }>(
      `/workspaces/${workspaceId}/folders`,
      { name, parentId },
    );
    return data.folder;
  },

  async deleteFolder(workspaceId: string, targetFolderId: string): Promise<void> {
    await api.delete(`/workspaces/${workspaceId}/folders/${targetFolderId}`);
  },

  async deleteFile(workspaceId: string, fileId: string): Promise<void> {
    await api.delete(`/workspaces/${workspaceId}/files/${fileId}`);
  },

  async signUpload(workspaceId: string, file: File): Promise<SignedUploadParams> {
    const { data } = await api.post<{ upload: SignedUploadParams }>(
      `/workspaces/${workspaceId}/files/sign`,
      {
        filename: file.name,
        mimeType: file.type || "application/octet-stream",
        sizeBytes: file.size,
      },
    );
    return data.upload;
  },

  async uploadToCloudinary(
    file: File,
    upload: SignedUploadParams,
  ): Promise<{ url: string; width?: number; height?: number }> {
    const form = new FormData();
    form.append("file", file);
    form.append("api_key", upload.apiKey);
    form.append("timestamp", String(upload.timestamp));
    form.append("signature", upload.signature);
    form.append("folder", upload.folder);
    form.append("public_id", upload.publicId);

    const response = await fetch(
      `https://api.cloudinary.com/v1_1/${upload.cloudName}/auto/upload`,
      { method: "POST", body: form },
    );
    if (!response.ok) throw new Error("Upload to Cloudinary failed");
    const json = (await response.json()) as {
      secure_url: string;
      width?: number;
      height?: number;
    };
    return { url: json.secure_url, width: json.width, height: json.height };
  },

  async confirmUpload(
    workspaceId: string,
    input: {
      name: string;
      mimeType: string;
      sizeBytes: number;
      cloudinaryPublicId: string;
      url: string;
      width?: number;
      height?: number;
      folderId: string | null;
    },
  ): Promise<FileAssetInfo> {
    const { data } = await api.post<{ file: FileAssetInfo }>(
      `/workspaces/${workspaceId}/files`,
      input,
    );
    return data.file;
  },
};
