"use client";

/**
 * Renders freehand/line/arrow/connector Konva primitives whose geometry lives
 * in absolute `data.points` and supports translate-drag.
 */
import { useRef } from "react";
import type Konva from "konva";
import { Arrow, Group, Line, Rect } from "react-konva";
import type { BoardObject } from "@flowboard/shared";
import { objectBounds } from "@/utils/board-geometry";
import type { PatchFn } from "./board-object-node";

export function LineLikeNode({
  object,
  interactive,
  selected,
  onSelect,
  onCommitPatch,
  setRef,
}: {
  object: BoardObject;
  interactive: boolean;
  selected: boolean;
  onSelect: (e: Konva.KonvaEventObject<MouseEvent | TouchEvent>) => void;
  onCommitPatch: PatchFn;
  setRef: (node: Konva.Node | null) => void;
}) {
  const points = object.data.points ?? [];
  const dragOrigin = useRef({ x: 0, y: 0 });

  const shared = {
    id: object.id,
    ref: setRef,
    points,
    stroke: object.data.stroke ?? "#1e293b",
    strokeWidth: object.data.strokeWidth ?? 2,
    opacity: object.data.opacity ?? 1,
    dash: object.data.dash ? [8, 6] : undefined,
    draggable: interactive && !object.locked,
    hitStrokeWidth: Math.max(16, object.data.strokeWidth ?? 2),
    onClick: onSelect,
    onTap: onSelect,
    onDragStart: (e: Konva.KonvaEventObject<DragEvent>) => {
      dragOrigin.current = { x: e.target.x(), y: e.target.y() };
    },
    onDragEnd: (e: Konva.KonvaEventObject<DragEvent>) => {
      const dx = e.target.x() - dragOrigin.current.x;
      const dy = e.target.y() - dragOrigin.current.y;
      e.target.position({ x: dragOrigin.current.x, y: dragOrigin.current.y });
      const nextPoints = points.map((value, index) => (index % 2 === 0 ? value + dx : value + dy));
      onCommitPatch(object.id, { data: { points: nextPoints } });
    },
  };

  const selectionOutline = selected ? (
    <Rect
      {...objectBounds(object)}
      stroke="#3b82f6"
      strokeWidth={1}
      dash={[4, 4]}
      listening={false}
      fillEnabled={false}
    />
  ) : null;

  if (object.type === "PEN" || object.type === "HIGHLIGHTER") {
    return (
      <Group>
        <Line
          {...shared}
          tension={0.4}
          lineCap="round"
          lineJoin="round"
          globalCompositeOperation={object.type === "HIGHLIGHTER" ? "multiply" : "source-over"}
        />
        {selectionOutline}
      </Group>
    );
  }

  return (
    <Group>
      <Arrow
        {...shared}
        pointerAtBeginning={object.data.startArrow ?? false}
        pointerLength={object.data.endArrow === false ? 0 : 10}
        pointerWidth={object.data.endArrow === false ? 0 : 10}
        fill={object.data.stroke ?? "#1e293b"}
      />
      {selectionOutline}
    </Group>
  );
}
