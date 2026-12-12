"use client";

/**
 * Realtime chat channel: paginated history (REST) merged live with socket events.
 */
import { useCallback, useEffect, useState } from "react";
import type { ChatAttachment, ChatMessageInfo, PresenceUser } from "@flowboard/shared";
import { chatApi } from "@/services/api";
import { getSocket } from "@/services/socket/client";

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
    (cursor?: string) => chatApi.list(workspaceId, { parentId, cursor, limit: 30 }),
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

  useEffect(() => {
    const socket = getSocket();
    socket.emit("workspace:join", { workspaceId }, () => undefined);

    const belongsHere = (message: ChatMessageInfo): boolean =>
      parentId ? message.parentId === parentId : message.parentId === null;

    const onNew = (message: ChatMessageInfo): void => {
      if (message.workspaceId !== workspaceId) return;
      if (belongsHere(message)) {
        setMessages((prev) => (prev.some((m) => m.id === message.id) ? prev : [...prev, message]));
      } else if (parentId === null && message.parentId) {
        setMessages((prev) =>
          prev.map((m) => (m.id === message.parentId ? { ...m, replyCount: m.replyCount + 1 } : m)),
        );
      }
    };
    const onUpdated = (message: ChatMessageInfo): void => {
      if (message.workspaceId !== workspaceId || !belongsHere(message)) return;
      setMessages((prev) => prev.map((m) => (m.id === message.id ? message : m)));
    };
    const onDeleted = (payload: {
      workspaceId: string;
      messageId: string;
      parentId: string | null;
    }): void => {
      if (payload.workspaceId !== workspaceId) return;
      if ((parentId ?? null) === (payload.parentId ?? null)) {
        setMessages((prev) => prev.filter((m) => m.id !== payload.messageId));
      }
    };
    const onTyping = (payload: {
      workspaceId: string;
      user: PresenceUser;
      isTyping: boolean;
    }): void => {
      if (payload.workspaceId !== workspaceId) return;
      setTypingUsers((prev) => {
        const withoutUser = prev.filter((u) => u.id !== payload.user.id);
        return payload.isTyping
          ? [...withoutUser, { ...payload.user, since: Date.now() }]
          : withoutUser;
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

  useEffect(() => {
    const interval = setInterval(() => {
      setTypingUsers((prev) => prev.filter((u) => Date.now() - u.since < 4000));
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  const send = useCallback(
    (body: string, mentions?: string[], attachments?: ChatAttachment[]) =>
      chatApi.send(workspaceId, { body, parentId, mentions, attachments }),
    [workspaceId, parentId],
  );

  const setTyping = useCallback(
    (isTyping: boolean) => {
      getSocket().emit("chat:typing", { workspaceId, isTyping });
    },
    [workspaceId],
  );

  const edit = useCallback(
    (messageId: string, body: string) => chatApi.edit(workspaceId, messageId, body),
    [workspaceId],
  );

  const remove = useCallback(
    (messageId: string) => chatApi.remove(workspaceId, messageId),
    [workspaceId],
  );

  const togglePin = useCallback(
    (messageId: string, pinned: boolean) => chatApi.togglePin(workspaceId, messageId, pinned),
    [workspaceId],
  );

  const react = useCallback(
    (messageId: string, emoji: string) => chatApi.toggleReaction(workspaceId, messageId, emoji),
    [workspaceId],
  );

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
