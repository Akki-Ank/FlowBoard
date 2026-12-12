"use client";

/**
 * The Konva Stage: viewport, resize observer, layered canvas rendering
 * (grid -> objects + transformer -> marquee + cursors), and context overlays.
 */
import { useCallback, useEffect, useMemo, useRef, useState, type MutableRefObject } from "react";
import type Konva from "konva";
import { Layer, Stage, Transformer } from "react-konva";
import type { BoardBackground, BoardOp } from "@flowboard/shared";
import { useBoardStore } from "@/stores/board-store";
import { usePresenceStore } from "@/stores/presence-store";
import { isLineLike } from "@/utils/board-geometry";
import { sortedByZIndex } from "@/utils/board-ops";
import { CursorsLayer } from "./cursors-layer";
import { GridLayer } from "./grid-layer";
import { BoardObjectNode } from "./objects/board-object-node";
import { SelectionMenu, type SelectionMenuPosition } from "./selection-menu";
import { TextEditOverlay } from "./text-edit-overlay";
import { useCanvasTools } from "./use-canvas-tools";

interface CanvasStageProps {
  boardId: string;
  workspaceId: string;
  background: BoardBackground;
  canEdit: boolean;
  sendOps: (ops: BoardOp[]) => void;
  sendCursor: (x: number, y: number) => void;
  sendDrag: (id: string, x: number, y: number, rotation?: number) => void;
  sendSelection: (ids: string[]) => void;
  onPlaceComment?: (x: number, y: number) => void;
  exportRef?: MutableRefObject<(() => string | null) | null>;
}

export function CanvasStage({
  boardId,
  workspaceId,
  background,
  canEdit,
  sendOps,
  sendCursor,
  sendDrag,
  sendSelection,
  onPlaceComment,
  exportRef,
}: CanvasStageProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<Konva.Stage>(null);
  const transformerRef = useRef<Konva.Transformer>(null);
  const nodeRefs = useRef(new Map<string, Konva.Node>());
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [contextMenuPos, setContextMenuPos] = useState<SelectionMenuPosition | null>(null);

  const objects = useBoardStore((state) => state.objects);
  const selectedIds = useBoardStore((state) => state.selectedIds);
  const tool = useBoardStore((state) => state.tool);
  const viewport = useBoardStore((state) => state.viewport);
  const setViewport = useBoardStore((state) => state.setViewport);
  const setEditingText = useBoardStore((state) => state.setEditingText);

  const ordered = useMemo(() => sortedByZIndex(objects), [objects]);
  const remoteDrags = usePresenceStore((state) => state.drags);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (entry) setSize({ width: entry.contentRect.width, height: entry.contentRect.height });
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!exportRef) return;
    exportRef.current = () => stageRef.current?.toDataURL({ pixelRatio: 2 }) ?? null;
    return () => {
      exportRef.current = null;
    };
  }, [exportRef]);

  const registerNode = useCallback((id: string, node: Konva.Node | null) => {
    if (node) nodeRefs.current.set(id, node);
    else nodeRefs.current.delete(id);
  }, []);

  useEffect(() => {
    const transformer = transformerRef.current;
    if (!transformer) return;
    const nodes = selectedIds
      .filter((id) => !isLineLike(objects[id]?.type ?? "RECT"))
      .map((id) => nodeRefs.current.get(id))
      .filter((node): node is Konva.Node => Boolean(node));
    transformer.nodes(tool === "select" ? nodes : []);
    transformer.getLayer()?.batchDraw();
  }, [selectedIds, objects, tool, ordered]);

  const {
    draft,
    marquee,
    handleStageMouseDown,
    handleStageMouseMove,
    handleStageMouseUp,
    handleWheel,
    makeSelectHandler,
  } = useCanvasTools({
    stageRef,
    boardId,
    workspaceId,
    canEdit,
    ordered,
    sendOps,
    sendCursor,
    sendSelection,
    onPlaceComment,
  });

  return (
    <div ref={containerRef} className="relative h-full w-full overflow-hidden bg-muted/20">
      <Stage
        ref={stageRef}
        width={size.width}
        height={size.height}
        x={viewport.x}
        y={viewport.y}
        scaleX={viewport.scale}
        scaleY={viewport.scale}
        draggable={tool === "pan"}
        onDragEnd={(e) => {
          if (tool === "pan") setViewport({ x: e.target.x(), y: e.target.y() });
        }}
        onMouseDown={handleStageMouseDown}
        onTouchStart={handleStageMouseDown}
        onMouseMove={handleStageMouseMove}
        onTouchMove={handleStageMouseMove}
        onMouseUp={handleStageMouseUp}
        onTouchEnd={handleStageMouseUp}
        onWheel={handleWheel}
        onContextMenu={(e) => {
          e.evt.preventDefault();
          if (canEdit && selectedIds.length > 0) {
            setContextMenuPos({ x: e.evt.clientX, y: e.evt.clientY });
          }
        }}
        style={{ cursor: tool === "pan" ? "grab" : tool === "select" ? "default" : "crosshair" }}
      >
        <Layer listening={false}>
          <GridLayer
            background={background}
            viewport={viewport}
            width={size.width}
            height={size.height}
          />
        </Layer>
        <Layer>
          {ordered.map((object) => (
            <BoardObjectNode
              key={object.id}
              object={object}
              interactive={canEdit && tool === "select"}
              selected={selectedIds.includes(object.id)}
              remoteDrag={remoteDrags[object.id] ?? null}
              onSelect={makeSelectHandler(object.id)}
              onCommitPatch={(id, patch) => sendOps([{ kind: "update", id, patch }])}
              onDragLive={sendDrag}
              onStartEditText={setEditingText}
              registerNode={registerNode}
            />
          ))}
          {draft ? (
            <BoardObjectNode
              object={draft}
              interactive={false}
              selected={false}
              onSelect={() => undefined}
              onCommitPatch={() => undefined}
              onDragLive={() => undefined}
              onStartEditText={() => undefined}
              registerNode={() => undefined}
            />
          ) : null}
          <Transformer
            ref={transformerRef}
            rotateEnabled
            flipEnabled={false}
            boundBoxFunc={(oldBox, newBox) =>
              newBox.width < 8 || newBox.height < 8 ? oldBox : newBox
            }
          />
        </Layer>
        <Layer listening={false}>
          {marquee ? (
            <BoardObjectNode
              object={{
                id: "__marquee",
                boardId,
                type: "RECT",
                x: marquee.x,
                y: marquee.y,
                rotation: 0,
                width: marquee.width,
                height: marquee.height,
                zIndex: 0,
                groupId: null,
                frameId: null,
                locked: true,
                data: { fill: "rgba(59,130,246,0.08)", stroke: "#3b82f6", strokeWidth: 1 },
                createdById: null,
                updatedAt: "",
              }}
              interactive={false}
              selected={false}
              onSelect={() => undefined}
              onCommitPatch={() => undefined}
              onDragLive={() => undefined}
              onStartEditText={() => undefined}
              registerNode={() => undefined}
            />
          ) : null}
          <CursorsLayer />
        </Layer>
      </Stage>
      <TextEditOverlay sendOps={sendOps} />
      <SelectionMenu
        position={contextMenuPos}
        onClose={() => setContextMenuPos(null)}
        sendOps={sendOps}
      />
    </div>
  );
}
