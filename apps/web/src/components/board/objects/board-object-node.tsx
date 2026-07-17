"use client";

/**
 * Renders one BoardObject as the right Konva primitive. Box-like types
 * (everything except LINE/ARROW/CONNECTOR/PEN/HIGHLIGHTER) share x/y/width/
 * height/rotation semantics and get full Transformer support; line-like
 * types live entirely in `data.points` and only support translate-drag.
 * See docs/ARCHITECTURE.md §6.
 */
import { useRef } from "react";
import type Konva from "konva";
import { Arrow, Group, Image as KonvaImage, Line, Rect, Shape, Text } from "react-konva";
import type { BoardObject } from "@flowboard/shared";
import { useHtmlImage } from "@/hooks/use-html-image";
import { isLineLike, objectBounds } from "@/lib/board-geometry";
import { TableNode } from "./table-node";

export type PatchFn = (id: string, patch: Partial<Omit<BoardObject, "id" | "boardId">>) => void;

export interface CommonNodeProps {
  id: string;
  ref: (node: Konva.Node | null) => void;
  x: number;
  y: number;
  rotation: number;
  width: number;
  height: number;
  draggable: boolean;
  onClick: (e: Konva.KonvaEventObject<MouseEvent>) => void;
  onTap: (e: Konva.KonvaEventObject<MouseEvent | TouchEvent>) => void;
  onDragMove: (e: Konva.KonvaEventObject<DragEvent>) => void;
  onDragEnd: (e: Konva.KonvaEventObject<DragEvent>) => void;
  onTransformEnd: (e: Konva.KonvaEventObject<Event>) => void;
}

interface BoardObjectNodeProps {
  object: BoardObject;
  interactive: boolean;
  selected: boolean;
  remoteDrag?: { x: number; y: number; rotation?: number } | null;
  onSelect: (e: Konva.KonvaEventObject<MouseEvent | TouchEvent>) => void;
  onCommitPatch: PatchFn;
  onDragLive: (id: string, x: number, y: number, rotation?: number) => void;
  onStartEditText: (id: string) => void;
  registerNode: (id: string, node: Konva.Node | null) => void;
}

function drawPolygon(ctx: Konva.Context, w: number, h: number, sides: "diamond" | "triangle"): void {
  ctx.beginPath();
  if (sides === "diamond") {
    ctx.moveTo(w / 2, 0);
    ctx.lineTo(w, h / 2);
    ctx.lineTo(w / 2, h);
    ctx.lineTo(0, h / 2);
  } else {
    ctx.moveTo(w / 2, 0);
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
  }
  ctx.closePath();
}

export function BoardObjectNode({
  object,
  interactive,
  selected,
  remoteDrag,
  onSelect,
  onCommitPatch,
  onDragLive,
  onStartEditText,
  registerNode,
}: BoardObjectNodeProps) {
  const image = useHtmlImage(object.type === "IMAGE" ? object.data.url : undefined);
  const setRef = (node: Konva.Node | null): void => registerNode(object.id, node);

  if (isLineLike(object.type)) {
    return (
      <LineLikeNode
        object={object}
        interactive={interactive}
        selected={selected}
        onSelect={onSelect}
        onCommitPatch={onCommitPatch}
        setRef={setRef}
      />
    );
  }

  const x = remoteDrag?.x ?? object.x;
  const y = remoteDrag?.y ?? object.y;
  const rotation = remoteDrag?.rotation ?? object.rotation;
  const width = object.width ?? 160;
  const height = object.height ?? 120;

  const common: CommonNodeProps = {
    id: object.id,
    ref: setRef,
    x,
    y,
    rotation,
    width,
    height,
    draggable: interactive && !object.locked,
    onClick: onSelect,
    onTap: onSelect,
    onDragMove: (e) => onDragLive(object.id, e.target.x(), e.target.y()),
    onDragEnd: (e) => onCommitPatch(object.id, { x: e.target.x(), y: e.target.y() }),
    onTransformEnd: (e) => {
      const node = e.target;
      const scaleX = node.scaleX();
      const scaleY = node.scaleY();
      node.scaleX(1);
      node.scaleY(1);
      onCommitPatch(object.id, {
        x: node.x(),
        y: node.y(),
        rotation: node.rotation(),
        width: Math.max(8, width * scaleX),
        height: Math.max(8, height * scaleY),
      });
    },
  };

  switch (object.type) {
    case "RECT":
      return (
        <Rect
          {...common}
          fill={object.data.fill ?? "#60a5fa"}
          stroke={object.data.stroke ?? "#1e293b"}
          strokeWidth={object.data.strokeWidth ?? 2}
          cornerRadius={object.data.cornerRadius ?? 0}
          opacity={object.data.opacity ?? 1}
        />
      );
    case "ELLIPSE":
      return (
        <Shape
          {...common}
          fill={object.data.fill ?? "#60a5fa"}
          stroke={object.data.stroke ?? "#1e293b"}
          strokeWidth={object.data.strokeWidth ?? 2}
          opacity={object.data.opacity ?? 1}
          sceneFunc={(ctx, shape) => {
            const w = shape.width();
            const h = shape.height();
            ctx.beginPath();
            ctx.ellipse(w / 2, h / 2, w / 2, h / 2, 0, 0, Math.PI * 2);
            ctx.closePath();
            ctx.fillStrokeShape(shape);
          }}
        />
      );
    case "DIAMOND":
    case "TRIANGLE":
      return (
        <Shape
          {...common}
          fill={object.data.fill ?? "#60a5fa"}
          stroke={object.data.stroke ?? "#1e293b"}
          strokeWidth={object.data.strokeWidth ?? 2}
          opacity={object.data.opacity ?? 1}
          sceneFunc={(ctx, shape) => {
            drawPolygon(ctx, shape.width(), shape.height(), object.type === "DIAMOND" ? "diamond" : "triangle");
            ctx.fillStrokeShape(shape);
          }}
        />
      );
    case "FRAME":
      return (
        <Group>
          <Rect
            {...common}
            fill={object.data.fill ?? "#ffffff"}
            stroke="#94a3b8"
            strokeWidth={1}
            dash={[6, 4]}
            onDblClick={() => onStartEditText(object.id)}
          />
          <Text
            x={x}
            y={y - 22}
            width={width}
            text={object.data.title || "Frame"}
            fontSize={13}
            fill="#64748b"
            listening={false}
          />
        </Group>
      );
    case "STICKY":
      return (
        <Group>
          <Rect
            {...common}
            fill={object.data.color ?? "#fef08a"}
            cornerRadius={8}
            shadowColor="black"
            shadowOpacity={0.15}
            shadowBlur={6}
            shadowOffsetY={2}
            onDblClick={() => onStartEditText(object.id)}
          />
          <Text
            x={x + 10}
            y={y + 10}
            width={width - 20}
            height={height - 20}
            text={object.data.text ?? ""}
            fontSize={object.data.fontSize ?? 16}
            fill="#1e293b"
            align={object.data.align ?? "left"}
            wrap="word"
            listening={false}
          />
        </Group>
      );
    case "TEXT":
      return (
        <Text
          {...common}
          text={object.data.text ?? ""}
          fontSize={object.data.fontSize ?? 18}
          fontFamily={object.data.fontFamily ?? "Inter"}
          fontStyle={object.data.fontStyle ?? "normal"}
          fill={object.data.textColor ?? "#1e293b"}
          align={object.data.align ?? "left"}
          wrap="word"
          onDblClick={() => onStartEditText(object.id)}
        />
      );
    case "IMAGE":
      return image ? (
        <KonvaImage {...common} image={image} opacity={object.data.opacity ?? 1} />
      ) : (
        <Rect {...common} fill="#e2e8f0" stroke="#cbd5e1" dash={[4, 4]} />
      );
    case "TABLE":
      return <TableNode object={object} common={common} onCommitPatch={onCommitPatch} />;
    case "EMOJI":
      return (
        <Text
          {...common}
          text={object.data.emoji ?? "\u{1F44D}"}
          fontSize={Math.min(width, height) * 0.8}
          align="center"
          verticalAlign="middle"
        />
      );
    default:
      return null;
  }
}

/** Freehand/line/arrow/connector: geometry lives in absolute `data.points`; drag translates the whole path. */
function LineLikeNode({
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
