"use client";

/** Right-click context menu for the current selection: duplicate, delete, reorder, lock. */
import { useEffect, useRef } from "react";
import { Copy, Lock, MoveDown, MoveUp, Trash2, Unlock } from "lucide-react";
import type { BoardOp } from "@flowboard/shared";
import { bringToFront, duplicateObjects, sendToBack } from "@/utils/board-ops";
import { useBoardStore } from "@/stores/board-store";

export interface SelectionMenuPosition {
  x: number;
  y: number;
}

export function SelectionMenu({
  position,
  onClose,
  sendOps,
}: {
  position: SelectionMenuPosition | null;
  onClose: () => void;
  sendOps: (ops: BoardOp[]) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const selectedIds = useBoardStore((state) => state.selectedIds);
  const objects = useBoardStore((state) => state.objects);
  const setSelection = useBoardStore((state) => state.setSelection);

  useEffect(() => {
    if (!position) return;
    const onDown = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) onClose();
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("mousedown", onDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("mousedown", onDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [position, onClose]);

  if (!position || selectedIds.length === 0) return null;

  const allLocked = selectedIds.every((id) => objects[id]?.locked);
  const act = (fn: () => void) => {
    fn();
    onClose();
  };

  const items = [
    {
      label: "Duplicate",
      icon: Copy,
      onClick: () =>
        act(() => {
          const { ops, newIds } = duplicateObjects(objects, selectedIds);
          sendOps(ops);
          setSelection(newIds);
        }),
    },
    { label: "Bring to front", icon: MoveUp, onClick: () => act(() => sendOps(bringToFront(objects, selectedIds))) },
    { label: "Send to back", icon: MoveDown, onClick: () => act(() => sendOps(sendToBack(objects, selectedIds))) },
    {
      label: allLocked ? "Unlock" : "Lock",
      icon: allLocked ? Unlock : Lock,
      onClick: () =>
        act(() => sendOps(selectedIds.map((id) => ({ kind: "update" as const, id, patch: { locked: !allLocked } })))),
    },
    {
      label: "Delete",
      icon: Trash2,
      destructive: true,
      onClick: () =>
        act(() => {
          sendOps(selectedIds.map((id) => ({ kind: "delete" as const, id })));
          setSelection([]);
        }),
    },
  ];

  return (
    <div
      ref={ref}
      className="fixed z-50 min-w-44 rounded-lg border bg-popover p-1 text-popover-foreground shadow-lg"
      style={{ left: position.x, top: position.y }}
    >
      {items.map(({ label, icon: Icon, onClick, destructive }) => (
        <button
          key={label}
          onClick={onClick}
          className={`flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm hover:bg-muted ${destructive ? "text-destructive" : ""}`}
        >
          <Icon className="size-4" />
          {label}
        </button>
      ))}
    </div>
  );
}
