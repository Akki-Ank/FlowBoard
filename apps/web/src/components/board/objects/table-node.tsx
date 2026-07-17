"use client";

/**
 * TABLE renders as a Konva grid + cell text; editing happens in a small
 * modal (rather than an in-canvas overlay) since a table has many small
 * targets that would be fiddly to hit-test against the stage transform.
 */
import { useState } from "react";
import { Group, Line, Rect, Text } from "react-konva";
import type { BoardObject } from "@flowboard/shared";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { CommonNodeProps, PatchFn } from "./board-object-node";

export function TableNode({
  object,
  common,
  onCommitPatch,
}: {
  object: BoardObject;
  common: CommonNodeProps;
  onCommitPatch: PatchFn;
}) {
  const [editing, setEditing] = useState(false);
  const rows = object.data.rows ?? 3;
  const cols = object.data.cols ?? 3;
  const cells = object.data.cells ?? [];
  const width = common.width;
  const height = common.height;
  const cellW = width / cols;
  const cellH = height / rows;

  const gridLines = [];
  for (let r = 1; r < rows; r++) {
    gridLines.push(
      <Line key={`r${r}`} points={[0, r * cellH, width, r * cellH]} stroke="#cbd5e1" strokeWidth={1} listening={false} />,
    );
  }
  for (let c = 1; c < cols; c++) {
    gridLines.push(
      <Line key={`c${c}`} points={[c * cellW, 0, c * cellW, height]} stroke="#cbd5e1" strokeWidth={1} listening={false} />,
    );
  }

  return (
    <>
      <Group {...common} onDblClick={() => setEditing(true)}>
        <Rect width={width} height={height} fill="#ffffff" stroke="#94a3b8" strokeWidth={1} cornerRadius={4} />
        {gridLines}
        {Array.from({ length: rows }, (_, r) =>
          Array.from({ length: cols }, (_, c) => (
            <Text
              key={`${r}-${c}`}
              x={c * cellW + 6}
              y={r * cellH + 6}
              width={cellW - 12}
              height={cellH - 12}
              text={cells[r]?.[c] ?? ""}
              fontSize={13}
              fill="#1e293b"
              wrap="word"
              listening={false}
            />
          )),
        )}
      </Group>

      {editing ? (
        <TableEditDialog
          rows={rows}
          cols={cols}
          cells={cells}
          onClose={() => setEditing(false)}
          onSave={(nextCells) => {
            onCommitPatch(object.id, { data: { cells: nextCells } });
            setEditing(false);
          }}
        />
      ) : null}
    </>
  );
}

function TableEditDialog({
  rows,
  cols,
  cells,
  onClose,
  onSave,
}: {
  rows: number;
  cols: number;
  cells: string[][];
  onClose: () => void;
  onSave: (cells: string[][]) => void;
}) {
  const [draft, setDraft] = useState<string[][]>(() =>
    Array.from({ length: rows }, (_, r) => Array.from({ length: cols }, (_, c) => cells[r]?.[c] ?? "")),
  );

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Edit table</DialogTitle>
        </DialogHeader>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse">
            <tbody>
              {draft.map((row, r) => (
                <tr key={r}>
                  {row.map((value, c) => (
                    <td key={c} className="border p-0.5">
                      <input
                        value={value}
                        onChange={(e) => {
                          const next = draft.map((r2) => [...r2]);
                          next[r]![c] = e.target.value;
                          setDraft(next);
                        }}
                        className="w-full min-w-20 bg-transparent px-2 py-1.5 text-sm outline-none"
                      />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={() => onSave(draft)}>Save</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
