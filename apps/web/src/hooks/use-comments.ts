"use client";

/** Board comment pins/threads: list + CRUD, kept fresh via comment:* socket events. */
import { useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { CommentInfo } from "@flowboard/shared";
import { api } from "@/lib/api";
import { getSocket } from "@/lib/socket";

export function useComments(boardId: string) {
  return useQuery({
    queryKey: ["comments", boardId],
    queryFn: async () => {
      const { data } = await api.get<{ comments: CommentInfo[] }>(`/boards/${boardId}/comments`);
      return data.comments;
    },
    enabled: Boolean(boardId),
  });
}

export function useCommentSocket(boardId: string): void {
  const queryClient = useQueryClient();
  useEffect(() => {
    if (!boardId) return;
    const socket = getSocket();
    const invalidate = (payload: { boardId: string }): void => {
      if (payload.boardId !== boardId) return;
      void queryClient.invalidateQueries({ queryKey: ["comments", boardId] });
    };
    socket.on("comment:new", invalidate);
    socket.on("comment:updated", invalidate);
    socket.on("comment:deleted", invalidate);
    return () => {
      socket.off("comment:new", invalidate);
      socket.off("comment:updated", invalidate);
      socket.off("comment:deleted", invalidate);
    };
  }, [boardId, queryClient]);
}

export function useCreateComment(boardId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: { body: string; objectId?: string | null; x?: number | null; y?: number | null }) => {
      const { data } = await api.post<{ comment: CommentInfo }>(`/boards/${boardId}/comments`, input);
      return data.comment;
    },
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ["comments", boardId] }),
  });
}

export function useReplyComment(boardId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ commentId, body }: { commentId: string; body: string }) => {
      const { data } = await api.post<{ comment: CommentInfo }>(`/boards/${boardId}/comments/${commentId}/replies`, {
        body,
      });
      return data.comment;
    },
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ["comments", boardId] }),
  });
}

export function useSetCommentResolved(boardId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ commentId, resolved }: { commentId: string; resolved: boolean }) => {
      await api.post(`/boards/${boardId}/comments/${commentId}/${resolved ? "resolve" : "unresolve"}`);
    },
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ["comments", boardId] }),
  });
}

export function useDeleteComment(boardId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (commentId: string) => {
      await api.delete(`/boards/${boardId}/comments/${commentId}`);
    },
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ["comments", boardId] }),
  });
}
