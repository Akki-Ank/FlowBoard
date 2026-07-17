"use client";

import { Lock, Unlock, Trash2 } from "lucide-react";
import type { BoardOp } from "@flowboard/shared";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import { sortedByZIndex } from "@/lib/board-ops";
import { useBoardStore } from "@/stores/board-store";

const TYPE_LABEL: Record<string, string> = {
  STICKY: "Sticky note",
  TEXT: "Text",
  RECT: "Rectangle",
  ELLIPSE: "Ellipse",
  DIAMOND: "Diamond",
  TRIANGLE: "Triangle",
  LINE: "Line",
  ARROW: "Arrow",
  CONNECTOR: "Connector",
  PEN: "Drawing",
  HIGHLIGHTER: "Highlight",
  FRAME: "Frame",
  IMAGE: "Image",
  TABLE: "Table",
  EMOJI: "Emoji",
};

function objectLabel(object: ReturnType<typeof sortedByZIndex>[number]): string {
  if (object.type === "STICKY" && object.data.text) return object.data.text.slice(0, 40);
  if (object.type === "TEXT" && object.data.text) return object.data.text.slice(0, 40);
  if (object.type === "FRAME" && object.data.title) return object.data.title;
  return TYPE_LABEL[object.type] ?? object.type;
}

export function LayersPanel({ sendOps }: { sendOps: (ops: BoardOp[]) => void }) {
  const objects = useBoardStore((state) => state.objects);
  const selectedIds = useBoardStore((state) => state.selectedIds);
  const setSelection = useBoardStore((state) => state.setSelection);
  const ordered = [...sortedByZIndex(objects)].reverse();

  return (
    <div className="flex h-full w-56 flex-col border-l bg-card">
      <div className="border-b px-3 py-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        Layers ({ordered.length})
      </div>
      <ScrollArea className="flex-1">
        <div className="flex flex-col gap-0.5 p-1.5">
          {ordered.map((object) => {
            const selected = selectedIds.includes(object.id);
            return (
              <div
                key={object.id}
                role="button"
                tabIndex={0}
                onClick={() => setSelection([object.id])}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setSelection([object.id]);
                  }
                }}
                className={cn(
                  "group flex items-center justify-between rounded-md px-2 py-1.5 text-sm",
                  selected ? "bg-secondary" : "hover:bg-muted/60",
                )}
              >
                <span className="truncate">{objectLabel(object)}</span>
                <span className="flex shrink-0 items-center gap-0.5 opacity-0 group-hover:opacity-100">
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    className="size-6"
                    title={object.locked ? "Unlock" : "Lock"}
                    onClick={(e) => {
                      e.stopPropagation();
                      sendOps([{ kind: "update", id: object.id, patch: { locked: !object.locked } }]);
                    }}
                  >
                    {object.locked ? <Lock className="size-3.5" /> : <Unlock className="size-3.5" />}
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    className="size-6"
                    title="Delete"
                    onClick={(e) => {
                      e.stopPropagation();
                      sendOps([{ kind: "delete", id: object.id }]);
                      setSelection(selectedIds.filter((id) => id !== object.id));
                    }}
                  >
                    <Trash2 className="size-3.5" />
                  </Button>
                </span>
              </div>
            );
          })}
          {ordered.length === 0 ? <p className="px-2 py-4 text-center text-xs text-muted-foreground">Nothing on the board yet</p> : null}
        </div>
      </ScrollArea>
    </div>
  );
}
