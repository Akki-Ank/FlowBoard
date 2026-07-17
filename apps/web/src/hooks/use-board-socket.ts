"use client";

/**
 * Joins a board's socket room, hydrates the live object set, relays local
 * edits/cursor/selection over the wire, and merges remote ops into
 * `boardStore`. One instance per mounted board page.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import type { BoardObject, BoardOp, ServerToClientEvents } from "@flowboard/shared";
import { REALTIME_TUNING } from "@flowboard/shared";
import { api } from "@/lib/api";
import { getSocket } from "@/lib/socket";
import { throttle } from "@/lib/utils";
import { useAuthStore } from "@/stores/auth-store";
import { useBoardStore } from "@/stores/board-store";
import { usePresenceStore } from "@/stores/presence-store";

export type BoardConnectionStatus = "connecting" | "ready" | "error";

export function useBoardSocket(boardId: string) {
  const [readyForBoard, setReadyForBoard] = useState<string | null>(null);
  const [errorForBoard, setErrorForBoard] = useState<string | null>(null);
  const status: BoardConnectionStatus = errorForBoard === boardId ? "error" : readyForBoard === boardId ? "ready" : "connecting";
  const currentUserId = useAuthStore((state) => state.user?.id);
  const hydrate = useBoardStore((state) => state.hydrate);
  const commit = useBoardStore((state) => state.commit);
  const applyRemote = useBoardStore((state) => state.applyRemote);
  const storeUndo = useBoardStore((state) => state.undo);
  const storeRedo = useBoardStore((state) => state.redo);
  const reset = useBoardStore((state) => state.reset);

  useEffect(() => {
    let active = true;
    const socket = getSocket();

    socket.emit("board:join", { boardId }, (ack) => {
      if (!active) return;
      if (!ack.ok) {
        setErrorForBoard(boardId);
        return;
      }
      usePresenceStore.getState().setInitial(ack.presence ?? []);
      void api
        .get<{ objects: BoardObject[] }>(`/boards/${boardId}/objects`)
        .then(({ data }) => {
          if (!active) return;
          hydrate(boardId, data.objects);
          setReadyForBoard(boardId);
        })
        .catch(() => active && setErrorForBoard(boardId));
    });

    const onApplied: ServerToClientEvents["objects:applied"] = (payload) => {
      if (payload.boardId !== boardId || payload.userId === currentUserId) return;
      applyRemote(payload.ops);
      // The op that just landed supersedes any in-flight drag preview for the same object.
      for (const op of payload.ops) {
        if (op.kind === "update" || op.kind === "delete") usePresenceStore.getState().clearDrag(op.id);
      }
    };
    const onDrag: ServerToClientEvents["objects:drag"] = (payload) => {
      if (payload.boardId !== boardId || payload.userId === currentUserId) return;
      usePresenceStore.getState().setDrag(payload.id, { x: payload.x, y: payload.y, rotation: payload.rotation });
    };
    const onCursor: ServerToClientEvents["cursor:update"] = (payload) => {
      if (payload.boardId !== boardId || payload.userId === currentUserId) return;
      usePresenceStore.getState().setCursor(payload.userId, payload.x, payload.y);
    };
    const onSelectionUpdate: ServerToClientEvents["selection:update"] = (payload) => {
      if (payload.boardId !== boardId || payload.userId === currentUserId) return;
      usePresenceStore.getState().setSelection(payload.userId, payload.objectIds);
    };
    const onPresenceJoin: ServerToClientEvents["presence:join"] = (payload) => {
      if (payload.room !== `board:${boardId}`) return;
      usePresenceStore.getState().upsertUser(payload.user);
    };
    const onPresenceLeave: ServerToClientEvents["presence:leave"] = (payload) => {
      if (payload.room !== `board:${boardId}`) return;
      usePresenceStore.getState().removeUser(payload.userId);
    };

    socket.on("objects:applied", onApplied);
    socket.on("objects:drag", onDrag);
    socket.on("cursor:update", onCursor);
    socket.on("selection:update", onSelectionUpdate);
    socket.on("presence:join", onPresenceJoin);
    socket.on("presence:leave", onPresenceLeave);

    return () => {
      active = false;
      socket.off("objects:applied", onApplied);
      socket.off("objects:drag", onDrag);
      socket.off("cursor:update", onCursor);
      socket.off("selection:update", onSelectionUpdate);
      socket.off("presence:join", onPresenceJoin);
      socket.off("presence:leave", onPresenceLeave);
      socket.emit("board:leave", { boardId });
      reset();
      usePresenceStore.getState().reset();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- store actions are stable references from zustand
  }, [boardId, currentUserId]);

  const sendOps = useCallback(
    (ops: BoardOp[]) => {
      if (ops.length === 0) return;
      commit(ops);
      getSocket().emit("objects:op", { boardId, ops });
    },
    [boardId, commit],
  );

  const undo = useCallback(() => {
    const ops = storeUndo();
    if (ops) getSocket().emit("objects:op", { boardId, ops });
  }, [boardId, storeUndo]);

  const redo = useCallback(() => {
    const ops = storeRedo();
    if (ops) getSocket().emit("objects:op", { boardId, ops });
  }, [boardId, storeRedo]);

  const sendCursorRef = useRef(
    throttle((x: number, y: number) => {
      getSocket().emit("cursor:move", { boardId, x, y });
    }, 1000 / REALTIME_TUNING.cursorHz),
  );
  const sendDragRef = useRef(
    throttle((id: string, x: number, y: number, rotation?: number) => {
      getSocket().emit("objects:drag", { boardId, id, x, y, rotation });
    }, 1000 / REALTIME_TUNING.dragBroadcastHz),
  );

  const sendCursor = useCallback((x: number, y: number) => sendCursorRef.current(x, y), []);
  const sendDrag = useCallback(
    (id: string, x: number, y: number, rotation?: number) => sendDragRef.current(id, x, y, rotation),
    [],
  );
  const sendSelection = useCallback(
    (objectIds: string[]) => getSocket().emit("selection:change", { boardId, objectIds }),
    [boardId],
  );

  return { status, sendOps, undo, redo, sendCursor, sendDrag, sendSelection };
}
