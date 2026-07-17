"use client";

/**
 * Realtime chat channel: paginated history (REST) merged live with
 * chat:new / chat:updated / chat:deleted / chat:typing socket events.
 * Sending goes through REST too — the server's domain-event fanout already
 * broadcasts the result to every connected client (including the sender).
 */
import { useCallback, useEffect, useState } from "react";
import type { ChatAttachment, ChatMessageInfo, PresenceUser } from "@flowboard/shared";
import { api } from "@/lib/api";
import { getSocket } from "@/lib/socket";

interface TypingUser extends PresenceUser {
  since: number;
}

export function useChatChannel(workspaceId: string, parentId: string | null = null) {
  const [messages, setMessages] = useState<ChatMessageInfo[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [loadedKey, setLoadedKey] = useState<string | null>(null);
  const [typingUsers, setTypingUsers] = useState<TypingUser[]>([]);
  const channelKey = `${workspaceId}:${parentId ?? ""}`;
  const loading = loadedKey !== channelKey;

  const fetchPage = useCallback(
    async (cursor?: string) => {
      const { data } = await api.get<{ items: ChatMessageInfo[]; nextCursor: string | null }>(
        `/workspaces/${workspaceId}/messages`,
        { params: { parentId: parentId ?? undefined, cursor, limit: 30 } },
      );
      return data;
    },
    [workspaceId, parentId],
  );

  useEffect(() => {
    let cancelled = false;
    void fetchPage().then((page) => {
      if (cancelled) return;
      setMessages(page.items);
      setNextCursor(page.nextCursor);
      setLoadedKey(channelKey);
    });
    return () => {
      cancelled = true;
    };
  }, [fetchPage, channelKey]);

  const loadMore = useCallback(async () => {
    if (!nextCursor) return;
    const page = await fetchPage(nextCursor);
    setMessages((prev) => [...page.items, ...prev]);
    setNextCursor(page.nextCursor);
  }, [fetchPage, nextCursor]);

  // --- Realtime ---------------------------------------------------------
  // Joins are idempotent and cheap; we don't leave on unmount because the
  // thread panel and the root channel can be mounted at the same time and
  // both need the workspace room to stay joined for the socket's lifetime.
  useEffect(() => {
    const socket = getSocket();
    socket.emit("workspace:join", { workspaceId }, () => undefined);

    const belongsHere = (message: ChatMessageInfo): boolean => (parentId ? message.parentId === parentId : message.parentId === null);

    const onNew = (message: ChatMessageInfo): void => {
      if (message.workspaceId !== workspaceId) return;
      if (belongsHere(message)) {
        setMessages((prev) => (prev.some((m) => m.id === message.id) ? prev : [...prev, message]));
      } else if (parentId === null && message.parentId) {
        // A reply landed while we're viewing the root channel — bump the parent's count.
        setMessages((prev) =>
          prev.map((m) => (m.id === message.parentId ? { ...m, replyCount: m.replyCount + 1 } : m)),
        );
      }
    };
    const onUpdated = (message: ChatMessageInfo): void => {
      if (message.workspaceId !== workspaceId || !belongsHere(message)) return;
      setMessages((prev) => prev.map((m) => (m.id === message.id ? message : m)));
    };
    const onDeleted = (payload: { workspaceId: string; messageId: string; parentId: string | null }): void => {
      if (payload.workspaceId !== workspaceId) return;
      if ((parentId ?? null) === (payload.parentId ?? null)) {
        setMessages((prev) => prev.filter((m) => m.id !== payload.messageId));
      }
    };
    const onTyping = (payload: { workspaceId: string; user: PresenceUser; isTyping: boolean }): void => {
      if (payload.workspaceId !== workspaceId) return;
      setTypingUsers((prev) => {
        const withoutUser = prev.filter((u) => u.id !== payload.user.id);
        return payload.isTyping ? [...withoutUser, { ...payload.user, since: Date.now() }] : withoutUser;
      });
    };

    socket.on("chat:new", onNew);
    socket.on("chat:updated", onUpdated);
    socket.on("chat:deleted", onDeleted);
    socket.on("chat:typing", onTyping);
    return () => {
      socket.off("chat:new", onNew);
      socket.off("chat:updated", onUpdated);
      socket.off("chat:deleted", onDeleted);
      socket.off("chat:typing", onTyping);
    };
  }, [workspaceId, parentId]);

  // Typing indicators expire after 4s of silence, independent of an explicit "stopped" event.
  useEffect(() => {
    const interval = setInterval(() => {
      setTypingUsers((prev) => prev.filter((u) => Date.now() - u.since < 4000));
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  const send = useCallback(
    async (body: string, mentions?: string[], attachments?: ChatAttachment[]) => {
      await api.post(`/workspaces/${workspaceId}/messages`, { body, parentId, mentions, attachments });
    },
    [workspaceId, parentId],
  );

  const setTyping = useCallback(
    (isTyping: boolean) => {
      getSocket().emit("chat:typing", { workspaceId, isTyping });
    },
    [workspaceId],
  );

  const edit = useCallback(async (messageId: string, body: string) => {
    await api.patch(`/workspaces/${workspaceId}/messages/${messageId}`, { body });
  }, [workspaceId]);

  const remove = useCallback(async (messageId: string) => {
    await api.delete(`/workspaces/${workspaceId}/messages/${messageId}`);
  }, [workspaceId]);

  const togglePin = useCallback(async (messageId: string, pinned: boolean) => {
    await api.post(`/workspaces/${workspaceId}/messages/${messageId}/${pinned ? "unpin" : "pin"}`);
  }, [workspaceId]);

  const react = useCallback(async (messageId: string, emoji: string) => {
    await api.post(`/workspaces/${workspaceId}/messages/${messageId}/reactions`, { emoji });
  }, [workspaceId]);

  return {
    messages,
    loading,
    hasMore: nextCursor !== null,
    loadMore,
    typingUsers,
    send,
    setTyping,
    edit,
    remove,
    togglePin,
    react,
  };
}
