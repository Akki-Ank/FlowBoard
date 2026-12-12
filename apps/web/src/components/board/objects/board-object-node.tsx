"use client";

/**
 * Renders one BoardObject as the appropriate Konva primitive.
 */
import type Konva from "konva";
import { Group, Image as KonvaImage, Rect, Shape, Text } from "react-konva";
import type { BoardObject } from "@flowboard/shared";
import { useHtmlImage } from "@/hooks/use-html-image";
import { isLineLike } from "@/utils/board-geometry";
import { LineLikeNode } from "./line-like-node";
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

function drawPolygon(
  ctx: Konva.Context,
  w: number,
  h: number,
  sides: "diamond" | "triangle",
): void {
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
            drawPolygon(
              ctx,
              shape.width(),
              shape.height(),
              object.type === "DIAMOND" ? "diamond" : "triangle",
            );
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
          text={object.data.emoji ?? "👍"}
          fontSize={Math.min(width, height) * 0.8}
          align="center"
          verticalAlign="middle"
        />
      );
    default:
      return null;
  }
}
