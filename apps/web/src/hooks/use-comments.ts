"use client";

/** Board comment pins/threads: list + CRUD, kept fresh via comment:* socket events. */
import { useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { commentsApi } from "@/services/api";
import { getSocket } from "@/services/socket/client";

export function useComments(boardId: string) {
  return useQuery({
    queryKey: ["comments", boardId],
    queryFn: () => commentsApi.list(boardId),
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
    mutationFn: (input: { body: string; objectId?: string | null; x?: number | null; y?: number | null }) =>
      commentsApi.create(boardId, input),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ["comments", boardId] }),
  });
}

export function useReplyComment(boardId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ commentId, body }: { commentId: string; body: string }) =>
      commentsApi.reply(boardId, commentId, body),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ["comments", boardId] }),
  });
}

export function useSetCommentResolved(boardId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ commentId, resolved }: { commentId: string; resolved: boolean }) =>
      commentsApi.setResolved(boardId, commentId, resolved),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ["comments", boardId] }),
  });
}

export function useDeleteComment(boardId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (commentId: string) => commentsApi.remove(boardId, commentId),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ["comments", boardId] }),
  });
}
