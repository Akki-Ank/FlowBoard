/**
 * Workspace room and chat socket handlers.
 */
import { can, roomFor, sendMessageSchema, type PresenceUser } from "@flowboard/shared";
import { sendMessage } from "../services/collaboration/chat.service";
import { membershipRole, type AppSocket } from "./room-access";

export function registerChatHandlers(socket: AppSocket, presenceMe: PresenceUser): void {
  socket.on("workspace:join", async ({ workspaceId }, ack) => {
    const role = await membershipRole(presenceMe.id, workspaceId);
    if (!role) {
      ack({ ok: false, error: "not a member" });
      return;
    }
    await socket.join(roomFor.workspace(workspaceId));
    socket.to(roomFor.workspace(workspaceId)).emit("presence:join", {
      room: roomFor.workspace(workspaceId),
      user: presenceMe,
    });
    ack({ ok: true });
  });

  socket.on("workspace:leave", ({ workspaceId }) => {
    void socket.leave(roomFor.workspace(workspaceId));
    socket.to(roomFor.workspace(workspaceId)).emit("presence:leave", {
      room: roomFor.workspace(workspaceId),
      userId: presenceMe.id,
    });
  });

  socket.on("chat:send", async (payload, ack) => {
    try {
      const input = sendMessageSchema.parse(payload);
      const role = await membershipRole(presenceMe.id, payload.workspaceId);
      if (!role || !can(role, "chat.send")) throw new Error("no chat permission");
      const message = await sendMessage(presenceMe.id, payload.workspaceId, input);
      ack({ ok: true, message });
    } catch (error) {
      ack({ ok: false, error: error instanceof Error ? error.message : "send failed" });
    }
  });

  socket.on("chat:typing", ({ workspaceId, isTyping }) => {
    socket.volatile.to(roomFor.workspace(workspaceId)).emit("chat:typing", {
      workspaceId,
      user: presenceMe,
      isTyping,
    });
  });
}
