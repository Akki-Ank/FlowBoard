"use client";

/**
 * Ephemeral board presence: who's here, their cursor, their selection, and
 * any object they're mid-drag on. Deliberately separate from `boardStore` —
 * this churns at up to 30Hz and must never touch undo history.
 */
import { create } from "zustand";
import type { BoardPresence, PresenceUser } from "@flowboard/shared";

interface RemoteDrag {
  x: number;
  y: number;
  rotation?: number;
}

interface PresenceState {
  users: Record<string, BoardPresence>;
  cursors: Record<string, { x: number; y: number }>;
  drags: Record<string, RemoteDrag>;

  setInitial: (presence: BoardPresence[]) => void;
  upsertUser: (user: PresenceUser) => void;
  removeUser: (userId: string) => void;
  setCursor: (userId: string, x: number, y: number) => void;
  setSelection: (userId: string, objectIds: string[]) => void;
  setDrag: (objectId: string, drag: RemoteDrag) => void;
  clearDrag: (objectId: string) => void;
  reset: () => void;
}

export const usePresenceStore = create<PresenceState>((set) => ({
  users: {},
  cursors: {},
  drags: {},

  setInitial: (presence) =>
    set(() => {
      const users: Record<string, BoardPresence> = {};
      for (const entry of presence) users[entry.user.id] = entry;
      return { users };
    }),

  upsertUser: (user) =>
    set((state) => ({
      users: {
        ...state.users,
        [user.id]: { user, selection: state.users[user.id]?.selection ?? [] },
      },
    })),

  removeUser: (userId) =>
    set((state) => {
      const users = { ...state.users };
      const cursors = { ...state.cursors };
      delete users[userId];
      delete cursors[userId];
      return { users, cursors };
    }),

  setCursor: (userId, x, y) => set((state) => ({ cursors: { ...state.cursors, [userId]: { x, y } } })),

  setSelection: (userId, objectIds) =>
    set((state) => {
      const existing = state.users[userId];
      if (!existing) return state;
      return { users: { ...state.users, [userId]: { ...existing, selection: objectIds } } };
    }),

  setDrag: (objectId, drag) => set((state) => ({ drags: { ...state.drags, [objectId]: drag } })),

  clearDrag: (objectId) =>
    set((state) => {
      const drags = { ...state.drags };
      delete drags[objectId];
      return { drags };
    }),

  reset: () => set({ users: {}, cursors: {}, drags: {} }),
}));
