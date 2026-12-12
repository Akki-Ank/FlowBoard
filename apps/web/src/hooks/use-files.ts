"use client";

/** Workspace file manager hooks. */
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { filesApi } from "@/services/api";

export function useFolderContents(workspaceId: string, folderId: string | null) {
  return useQuery({
    queryKey: ["files", workspaceId, folderId],
    queryFn: () => filesApi.listContents(workspaceId, folderId),
    enabled: Boolean(workspaceId),
  });
}

export function useCreateFolder(workspaceId: string, folderId: string | null) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (name: string) => filesApi.createFolder(workspaceId, name, folderId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["files", workspaceId, folderId] });
    },
  });
}

export function useDeleteFolder(workspaceId: string, folderId: string | null) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (targetFolderId: string) => filesApi.deleteFolder(workspaceId, targetFolderId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["files", workspaceId, folderId] });
    },
  });
}

export function useDeleteFile(workspaceId: string, folderId: string | null) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (fileId: string) => filesApi.deleteFile(workspaceId, fileId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["files", workspaceId, folderId] });
    },
  });
}

export function useConfirmUpload(workspaceId: string, folderId: string | null) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: {
      name: string;
      mimeType: string;
      sizeBytes: number;
      cloudinaryPublicId: string;
      url: string;
      width?: number;
      height?: number;
    }) => filesApi.confirmUpload(workspaceId, { ...input, folderId }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["files", workspaceId, folderId] });
    },
  });
}
