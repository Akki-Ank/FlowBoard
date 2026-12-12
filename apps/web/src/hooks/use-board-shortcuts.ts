"use client";

/** Keyboard shortcuts for the board: tool switching, undo/redo, delete, duplicate, nudge. */
import { useEffect } from "react";
import type { BoardOp } from "@flowboard/shared";
import { useBoardStore, type BoardTool } from "@/stores/board-store";
import { isLineLike } from "@/utils/board-geometry";
import { duplicateObjects } from "@/utils/board-ops";

const TOOL_KEYS: Record<string, BoardTool> = {
  v: "select",
  h: "pan",
  e: "eraser",
  s: "STICKY",
  t: "TEXT",
  r: "RECT",
  o: "ELLIPSE",
  a: "ARROW",
  p: "PEN",
  f: "FRAME",
  c: "comment",
};

function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable;
}

export function useBoardShortcuts({
  canEdit,
  sendOps,
  undo,
  redo,
}: {
  canEdit: boolean;
  sendOps: (ops: BoardOp[]) => void;
  undo: () => void;
  redo: () => void;
}) {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (isTypingTarget(e.target) || useBoardStore.getState().editingTextId) return;
      const meta = e.metaKey || e.ctrlKey;
      const { selectedIds, objects, setSelection, setTool } = useBoardStore.getState();

      if (meta && e.key.toLowerCase() === "z") {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
        return;
      }
      if (meta && e.key.toLowerCase() === "y") {
        e.preventDefault();
        redo();
        return;
      }
      if (!canEdit) return;

      if (meta && e.key.toLowerCase() === "d" && selectedIds.length > 0) {
        e.preventDefault();
        const { ops, newIds } = duplicateObjects(objects, selectedIds);
        sendOps(ops);
        setSelection(newIds);
        return;
      }

      if ((e.key === "Delete" || e.key === "Backspace") && selectedIds.length > 0) {
        e.preventDefault();
        sendOps(selectedIds.map((id) => ({ kind: "delete", id })));
        setSelection([]);
        return;
      }

      if (e.key === "Escape") {
        setSelection([]);
        setTool("select");
        return;
      }

      if (e.key.startsWith("Arrow") && selectedIds.length > 0) {
        e.preventDefault();
        const step = e.shiftKey ? 10 : 1;
        const dx = e.key === "ArrowLeft" ? -step : e.key === "ArrowRight" ? step : 0;
        const dy = e.key === "ArrowUp" ? -step : e.key === "ArrowDown" ? step : 0;
        const ops: BoardOp[] = selectedIds
          .map((id) => objects[id])
          .filter((o): o is NonNullable<typeof o> => Boolean(o))
          .map((object) =>
            isLineLike(object.type)
              ? {
                  kind: "update" as const,
                  id: object.id,
                  patch: {
                    data: {
                      points: (object.data.points ?? []).map((v, i) =>
                        i % 2 === 0 ? v + dx : v + dy,
                      ),
                    },
                  },
                }
              : {
                  kind: "update" as const,
                  id: object.id,
                  patch: { x: object.x + dx, y: object.y + dy },
                },
          );
        sendOps(ops);
        return;
      }

      const tool = TOOL_KEYS[e.key.toLowerCase()];
      if (tool && !meta) setTool(tool);
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [canEdit, sendOps, undo, redo]);
}
