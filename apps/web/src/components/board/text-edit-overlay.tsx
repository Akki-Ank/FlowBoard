"use client";

/**
 * A plain HTML textarea positioned over the Konva stage for editing
 * TEXT/STICKY/FRAME-title content — simpler and better-behaved (IME,
 * selection, caret) than any in-canvas text editing trick.
 */
import { useEffect, useRef } from "react";
import type { BoardOp } from "@flowboard/shared";
import { useBoardStore } from "@/stores/board-store";

export function TextEditOverlay({ sendOps }: { sendOps: (ops: BoardOp[]) => void }) {
  const editingTextId = useBoardStore((state) => state.editingTextId);
  const object = useBoardStore((state) => (state.editingTextId ? state.objects[state.editingTextId] : undefined));
  const viewport = useBoardStore((state) => state.viewport);
  const setEditingText = useBoardStore((state) => state.setEditingText);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (editingTextId) {
      const el = textareaRef.current;
      el?.focus();
      el?.select();
    }
  }, [editingTextId]);

  if (!editingTextId || !object) return null;

  const isFrame = object.type === "FRAME";
  const initialValue = isFrame ? (object.data.title ?? "") : (object.data.text ?? "");

  const commitAndClose = (value: string): void => {
    sendOps([{ kind: "update", id: object.id, patch: { data: isFrame ? { title: value } : { text: value } } }]);
    setEditingText(null);
  };

  const width = (object.width ?? 200) * viewport.scale;
  const height = isFrame ? 24 : (object.height ?? 60) * viewport.scale;
  const top = isFrame ? object.y - 24 : object.y;
  const left = viewport.x + object.x * viewport.scale;
  const topPx = viewport.y + top * viewport.scale;

  return (
    <textarea
      ref={textareaRef}
      defaultValue={initialValue}
      onBlur={(e) => commitAndClose(e.target.value)}
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          e.preventDefault();
          setEditingText(null);
        } else if (e.key === "Enter" && (e.metaKey || e.ctrlKey || isFrame)) {
          e.preventDefault();
          commitAndClose(e.currentTarget.value);
        }
      }}
      className="absolute resize-none overflow-hidden border-2 border-primary bg-white/95 px-2 py-1 leading-tight text-slate-900 shadow-lg outline-none dark:bg-slate-900/95 dark:text-slate-100"
      style={{
        left,
        top: topPx,
        width,
        height,
        fontSize: (object.type === "TEXT" ? (object.data.fontSize ?? 18) : (object.data.fontSize ?? 16)) * viewport.scale,
        borderRadius: object.type === "STICKY" ? 8 : 4,
      }}
    />
  );
}
