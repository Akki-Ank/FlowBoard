/**
 * Board room socket handlers: room join/leave, presence, cursors, selection,
 * mid-drag previews, and persisted canvas ops.
 */
import { boardOpsSchema, can, roomFor, type BoardOp, type PresenceUser } from "@flowboard/shared";
import { applyOps } from "../services/boards/objects.service";
import {
  boardPresenceState,
  joinBoardPresence,
  leaveBoardPresence,
  updateBoardSelection,
} from "./presence";
import { boardContext, type AppSocket, type Gateway } from "./room-access";

export function registerBoardHandlers(
  io: Gateway,
  socket: AppSocket,
  presenceMe: PresenceUser,
): void {
  const joinedBoards = new Set<string>();

  socket.on("board:join", async ({ boardId }, ack) => {
    const ctx = await boardContext(presenceMe.id, boardId);
    if (!ctx) {
      ack({ ok: false, error: "not a member" });
      return;
    }
    await socket.join(roomFor.board(boardId));
    joinedBoards.add(boardId);
    await joinBoardPresence(boardId, socket.id, presenceMe);
    const presence = await boardPresenceState(boardId);
    socket.to(roomFor.board(boardId)).emit("presence:join", {
      room: roomFor.board(boardId),
      user: presenceMe,
    });
    ack({ ok: true, presence });
  });

  const leaveBoard = async (boardId: string): Promise<void> => {
    await socket.leave(roomFor.board(boardId));
    joinedBoards.delete(boardId);
    const fullyLeft = await leaveBoardPresence(boardId, socket.id, presenceMe.id);
    if (fullyLeft) {
      socket.to(roomFor.board(boardId)).emit("presence:leave", {
        room: roomFor.board(boardId),
        userId: presenceMe.id,
      });
    }
  };

  socket.on("board:leave", ({ boardId }) => void leaveBoard(boardId));

  socket.on("cursor:move", ({ boardId, x, y }) => {
    if (!joinedBoards.has(boardId)) return;
    socket.volatile.to(roomFor.board(boardId)).emit("cursor:update", {
      boardId,
      userId: presenceMe.id,
      x,
      y,
    });
  });

  socket.on("selection:change", ({ boardId, objectIds }) => {
    if (!joinedBoards.has(boardId)) return;
    void updateBoardSelection(boardId, presenceMe.id, objectIds);
    socket.to(roomFor.board(boardId)).emit("selection:update", {
      boardId,
      userId: presenceMe.id,
      objectIds,
    });
  });

  socket.on("objects:op", async (payload, ack) => {
    try {
      const parsed = boardOpsSchema.parse(payload);
      const boardId = parsed.boardId;
      const ops = parsed.ops as unknown as BoardOp[];
      if (!joinedBoards.has(boardId)) throw new Error("join the board first");
      const ctx = await boardContext(presenceMe.id, boardId);
      if (!ctx || !can(ctx.role, "canvas.edit")) throw new Error("no canvas edit permission");
      await applyOps(boardId, presenceMe.id, ops);
      socket.to(roomFor.board(boardId)).emit("objects:applied", {
        boardId,
        userId: presenceMe.id,
        ops,
        serverTime: new Date().toISOString(),
      });
      ack?.({ ok: true });
    } catch (error) {
      ack?.({ ok: false, error: error instanceof Error ? error.message : "op failed" });
    }
  });

  socket.on("objects:drag", ({ boardId, id, x, y, rotation }) => {
    if (!joinedBoards.has(boardId)) return;
    socket.volatile.to(roomFor.board(boardId)).emit("objects:drag", {
      boardId,
      userId: presenceMe.id,
      id,
      x,
      y,
      rotation,
    });
  });

  socket.on("disconnect", () => {
    void (async () => {
      for (const boardId of joinedBoards) {
        const fullyLeft = await leaveBoardPresence(boardId, socket.id, presenceMe.id);
        if (fullyLeft) {
          io.to(roomFor.board(boardId)).emit("presence:leave", {
            room: roomFor.board(boardId),
            userId: presenceMe.id,
          });
        }
      }
    })();
  });
}
