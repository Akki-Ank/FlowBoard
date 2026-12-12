/**
 * Bridges in-process domain events emitted by REST services to Socket.IO rooms.
 */
import { roomFor } from "@flowboard/shared";
import { domainEvents } from "../utils/events";
import type { Gateway } from "./room-access";

export function bridgeDomainEvents(io: Gateway): void {
  domainEvents.on("notification:new", ({ userId, notification }) => {
    io.to(roomFor.user(userId)).emit("notification:new", notification);
  });
  domainEvents.on("activity:new", (entry) => {
    io.to(roomFor.workspace(entry.workspaceId)).emit("activity:new", entry);
  });
  domainEvents.on("chat:new", (message) => {
    io.to(roomFor.workspace(message.workspaceId)).emit("chat:new", message);
  });
  domainEvents.on("chat:updated", (message) => {
    io.to(roomFor.workspace(message.workspaceId)).emit("chat:updated", message);
  });
  domainEvents.on("chat:deleted", (payload) => {
    io.to(roomFor.workspace(payload.workspaceId)).emit("chat:deleted", payload);
  });
  domainEvents.on("comment:new", (comment) => {
    io.to(roomFor.board(comment.boardId)).emit("comment:new", comment);
  });
  domainEvents.on("comment:updated", (comment) => {
    io.to(roomFor.board(comment.boardId)).emit("comment:updated", comment);
  });
  domainEvents.on("comment:deleted", (payload) => {
    io.to(roomFor.board(payload.boardId)).emit("comment:deleted", payload);
  });
  domainEvents.on("board:meta", ({ workspaceId: _workspaceId, ...payload }) => {
    io.to(roomFor.board(payload.boardId)).emit("board:meta", payload);
  });
}
