"use client";

/**
 * The canvas document: objects + selection + tool state + undo/redo.
 * Kept outside React Query (per docs/ARCHITECTURE.md §4) since ops land at
 * up to 30/s — components subscribe to narrow slices via selectors.
 *
 * `commit` is the only path that grows history; `applyRemote` (incoming
 * socket ops) and `hydrate` (initial load / version restore) never do,
 * since undo must only ever unwind the local user's own edits.
 */
import { create } from "zustand";
import type { BoardObject, BoardObjectType, BoardOp } from "@flowboard/shared";
import { applyOpsToMap, invertOps, type BoardObjectMap } from "@/utils/board-ops";

/** Tool ids reuse `BoardObjectType` names directly for anything that places an object. */
export type BoardTool = "select" | "pan" | "comment" | "eraser" | BoardObjectType;

export interface BoardStyle {
  stroke: string;
  fill: string;
  strokeWidth: number;
  fontSize: number;
  stickyColor: string;
  emoji: string;
}

export const DEFAULT_BOARD_STYLE: BoardStyle = {
  stroke: "#1e293b",
  fill: "#60a5fa",
  strokeWidth: 2,
  fontSize: 18,
  stickyColor: "#fef08a",
  emoji: "\u{1F44D}",
};

interface HistoryEntry {
  do: BoardOp[];
  undo: BoardOp[];
}

const HISTORY_LIMIT = 100;

export interface BoardViewport {
  x: number;
  y: number;
  scale: number;
}

const DEFAULT_VIEWPORT: BoardViewport = { x: 0, y: 0, scale: 1 };

interface BoardState {
  boardId: string | null;
  objects: BoardObjectMap;
  selectedIds: string[];
  tool: BoardTool;
  style: BoardStyle;
  past: HistoryEntry[];
  future: HistoryEntry[];
  editingTextId: string | null;
  viewport: BoardViewport;

  hydrate: (boardId: string, objects: BoardObject[]) => void;
  reset: () => void;
  setTool: (tool: BoardTool) => void;
  setStyle: (patch: Partial<BoardStyle>) => void;
  setSelection: (ids: string[]) => void;
  setEditingText: (id: string | null) => void;
  setViewport: (patch: Partial<BoardViewport>) => void;

  /** Local optimistic edit: applies immediately and grows undo history. */
  commit: (ops: BoardOp[]) => void;
  /** Remote op batch from another client: applies without touching history. */
  applyRemote: (ops: BoardOp[]) => void;
  undo: () => BoardOp[] | null;
  redo: () => BoardOp[] | null;
}

export const useBoardStore = create<BoardState>((set, get) => ({
  boardId: null,
  objects: {},
  selectedIds: [],
  tool: "select",
  style: DEFAULT_BOARD_STYLE,
  past: [],
  future: [],
  editingTextId: null,
  viewport: DEFAULT_VIEWPORT,

  hydrate: (boardId, objects) => {
    const map: BoardObjectMap = {};
    for (const object of objects) map[object.id] = object;
    set({ boardId, objects: map, selectedIds: [], past: [], future: [], editingTextId: null });
  },

  reset: () =>
    set({
      boardId: null,
      objects: {},
      selectedIds: [],
      past: [],
      future: [],
      editingTextId: null,
      tool: "select",
      viewport: DEFAULT_VIEWPORT,
    }),

  setTool: (tool) => set({ tool, selectedIds: tool === "select" ? get().selectedIds : [] }),
  setStyle: (patch) => set((state) => ({ style: { ...state.style, ...patch } })),
  setSelection: (ids) => set({ selectedIds: ids }),
  setEditingText: (id) => set({ editingTextId: id }),
  setViewport: (patch) => set((state) => ({ viewport: { ...state.viewport, ...patch } })),

  commit: (ops) => {
    if (ops.length === 0) return;
    const state = get();
    const undoOps = invertOps(state.objects, ops);
    const nextObjects = applyOpsToMap(state.objects, ops);
    const past = [...state.past, { do: ops, undo: undoOps }].slice(-HISTORY_LIMIT);
    set({ objects: nextObjects, past, future: [] });
  },

  applyRemote: (ops) => {
    set((state) => ({ objects: applyOpsToMap(state.objects, ops) }));
  },

  undo: () => {
    const state = get();
    const entry = state.past[state.past.length - 1];
    if (!entry) return null;
    set({
      objects: applyOpsToMap(state.objects, entry.undo),
      past: state.past.slice(0, -1),
      future: [...state.future, entry],
    });
    return entry.undo;
  },

  redo: () => {
    const state = get();
    const entry = state.future[state.future.length - 1];
    if (!entry) return null;
    set({
      objects: applyOpsToMap(state.objects, entry.do),
      future: state.future.slice(0, -1),
      past: [...state.past, entry],
    });
    return entry.do;
  },
}));

export function defaultDataForType(type: BoardObjectType, style: BoardStyle): BoardObject["data"] {
  switch (type) {
    case "STICKY":
      return { text: "", color: style.stickyColor, fontSize: 16, align: "left" };
    case "TEXT":
      return { text: "Text", fontSize: style.fontSize, fontFamily: "Inter", align: "left", textColor: style.stroke };
    case "RECT":
    case "DIAMOND":
    case "TRIANGLE":
      return { fill: style.fill, stroke: style.stroke, strokeWidth: style.strokeWidth, cornerRadius: type === "RECT" ? 4 : 0 };
    case "ELLIPSE":
      return { fill: style.fill, stroke: style.stroke, strokeWidth: style.strokeWidth };
    case "FRAME":
      return { title: "Frame", fill: "#ffffff" };
    case "LINE":
    case "ARROW":
    case "CONNECTOR":
      return {
        points: [],
        stroke: style.stroke,
        strokeWidth: style.strokeWidth,
        startArrow: false,
        endArrow: type !== "LINE",
        startObjectId: null,
        endObjectId: null,
      };
    case "PEN":
      return { points: [], stroke: style.stroke, strokeWidth: style.strokeWidth };
    case "HIGHLIGHTER":
      return { points: [], stroke: "#fde047", strokeWidth: 16, opacity: 0.4 };
    case "TABLE":
      return { rows: 3, cols: 3, cells: Array.from({ length: 3 }, () => Array.from({ length: 3 }, () => "")) };
    case "EMOJI":
      return { emoji: style.emoji };
    case "IMAGE":
      return { url: "" };
    default:
      return {};
  }
}
