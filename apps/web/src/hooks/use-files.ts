"use client";

/** Workspace file manager: folder contents, Cloudinary signed uploads, CRUD. */
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { FileAssetInfo, FileFolderInfo, SignedUploadParams } from "@flowboard/shared";
import { api } from "@/lib/api";

interface FolderContents {
  folders: FileFolderInfo[];
  files: FileAssetInfo[];
  breadcrumb: FileFolderInfo[];
}

export function useFolderContents(workspaceId: string, folderId: string | null) {
  return useQuery({
    queryKey: ["files", workspaceId, folderId],
    queryFn: async () => {
      const { data } = await api.get<FolderContents>(`/workspaces/${workspaceId}/files`, {
        params: { folderId: folderId ?? undefined },
      });
      return data;
    },
    enabled: Boolean(workspaceId),
  });
}

export function useCreateFolder(workspaceId: string, folderId: string | null) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (name: string) => {
      const { data } = await api.post<{ folder: FileFolderInfo }>(`/workspaces/${workspaceId}/folders`, {
        name,
        parentId: folderId,
      });
      return data.folder;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["files", workspaceId, folderId] });
    },
  });
}

export function useDeleteFolder(workspaceId: string, folderId: string | null) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (targetFolderId: string) => {
      await api.delete(`/workspaces/${workspaceId}/folders/${targetFolderId}`);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["files", workspaceId, folderId] });
    },
  });
}

export function useDeleteFile(workspaceId: string, folderId: string | null) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (fileId: string) => {
      await api.delete(`/workspaces/${workspaceId}/files/${fileId}`);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["files", workspaceId, folderId] });
    },
  });
}

/** Signs an upload; throws a friendly error when Cloudinary isn't configured (503 UPLOADS_DISABLED). */
export async function signUpload(
  workspaceId: string,
  file: File,
): Promise<SignedUploadParams> {
  const { data } = await api.post<{ upload: SignedUploadParams }>(`/workspaces/${workspaceId}/files/sign`, {
    filename: file.name,
    mimeType: file.type || "application/octet-stream",
    sizeBytes: file.size,
  });
  return data.upload;
}

export async function uploadToCloudinary(file: File, upload: SignedUploadParams): Promise<{ url: string; width?: number; height?: number }> {
  const form = new FormData();
  form.append("file", file);
  form.append("api_key", upload.apiKey);
  form.append("timestamp", String(upload.timestamp));
  form.append("signature", upload.signature);
  form.append("folder", upload.folder);
  form.append("public_id", upload.publicId);

  const response = await fetch(`https://api.cloudinary.com/v1_1/${upload.cloudName}/auto/upload`, {
    method: "POST",
    body: form,
  });
  if (!response.ok) throw new Error("Upload to Cloudinary failed");
  const json = (await response.json()) as { secure_url: string; width?: number; height?: number };
  return { url: json.secure_url, width: json.width, height: json.height };
}

export function useConfirmUpload(workspaceId: string, folderId: string | null) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: {
      name: string;
      mimeType: string;
      sizeBytes: number;
      cloudinaryPublicId: string;
      url: string;
      width?: number;
      height?: number;
    }) => {
      const { data } = await api.post<{ file: FileAssetInfo }>(`/workspaces/${workspaceId}/files`, {
        ...input,
        folderId,
      });
      return data.file;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["files", workspaceId, folderId] });
    },
  });
}
