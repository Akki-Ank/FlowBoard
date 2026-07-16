/**
 * In-process domain event bus. REST services publish here; the socket
 * gateway subscribes and relays to the right rooms. This keeps HTTP modules
 * free of any Socket.IO knowledge (and testable without it).
 */
import { EventEmitter } from "node:events";
import type {
  ActivityEntry,
  BoardBackground,
  ChatMessageInfo,
  CommentInfo,
  NotificationInfo,
} from "@flowboard/shared";

export interface DomainEventMap {
  "notification:new": { userId: string; notification: NotificationInfo };
  "activity:new": ActivityEntry;
  "chat:new": ChatMessageInfo;
  "chat:updated": ChatMessageInfo;
  "chat:deleted": { workspaceId: string; messageId: string; parentId: string | null };
  "comment:new": CommentInfo;
  "comment:updated": CommentInfo;
  "comment:deleted": { boardId: string; commentId: string };
  "board:meta": { boardId: string; workspaceId: string; title?: string; background?: BoardBackground; deleted?: boolean };
}

class DomainEvents {
  private readonly emitter = new EventEmitter();

  constructor() {
    this.emitter.setMaxListeners(30);
  }

  emit<K extends keyof DomainEventMap>(event: K, payload: DomainEventMap[K]): void {
    this.emitter.emit(event, payload);
  }

  on<K extends keyof DomainEventMap>(event: K, listener: (payload: DomainEventMap[K]) => void): void {
    this.emitter.on(event, listener);
  }
}

export const domainEvents = new DomainEvents();
