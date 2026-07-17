"use client";

/**
 * The Konva Stage: viewport (pan/zoom), grid, objects, selection, and
 * pointer-driven tool dispatch. One "tool strategy" per branch in the
 * pointer handlers below, per docs/ARCHITECTURE.md §6.
 */
import { useCallback, useEffect, useMemo, useRef, useState, type MutableRefObject } from "react";
import Konva from "konva";
import { Layer, Stage, Transformer } from "react-konva";
import { ZOOM, type BoardBackground, type BoardObject, type BoardObjectType } from "@flowboard/shared";
import { signUpload, uploadToCloudinary } from "@/hooks/use-files";
import { defaultDataForType, useBoardStore, type BoardTool } from "@/stores/board-store";
import { usePresenceStore } from "@/stores/presence-store";
import { createObjectId, nextZIndex, sortedByZIndex } from "@/lib/board-ops";
import { isLineLike, objectBounds, rectsIntersect } from "@/lib/board-geometry";
import { BoardObjectNode } from "./objects/board-object-node";
import { GridLayer } from "./grid-layer";
import { CursorsLayer } from "./cursors-layer";
import { TextEditOverlay } from "./text-edit-overlay";
import { SelectionMenu, type SelectionMenuPosition } from "./selection-menu";

const SHAPE_TOOLS = new Set<BoardTool>(["RECT", "ELLIPSE", "DIAMOND", "TRIANGLE", "FRAME"]);
const LINE_TOOLS = new Set<BoardTool>(["LINE", "ARROW", "CONNECTOR"]);
const FREEHAND_TOOLS = new Set<BoardTool>(["PEN", "HIGHLIGHTER"]);
const CLICK_PLACE_SIZE: Partial<Record<BoardObjectType, { width: number; height: number }>> = {
  STICKY: { width: 200, height: 160 },
  TEXT: { width: 220, height: 32 },
  TABLE: { width: 300, height: 160 },
  EMOJI: { width: 64, height: 64 },
  IMAGE: { width: 240, height: 180 },
};

interface CanvasStageProps {
  boardId: string;
  workspaceId: string;
  background: BoardBackground;
  canEdit: boolean;
  sendOps: (ops: import("@flowboard/shared").BoardOp[]) => void;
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

  const objects = useBoardStore((state) => state.objects);
  const selectedIds = useBoardStore((state) => state.selectedIds);
  const tool = useBoardStore((state) => state.tool);
  const style = useBoardStore((state) => state.style);
  const viewport = useBoardStore((state) => state.viewport);
  const setSelection = useBoardStore((state) => state.setSelection);
  const setTool = useBoardStore((state) => state.setTool);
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

  const [draft, setDraft] = useState<BoardObject | null>(null);
  const [marquee, setMarquee] = useState<{ x: number; y: number; width: number; height: number } | null>(null);
  const [contextMenuPos, setContextMenuPos] = useState<SelectionMenuPosition | null>(null);
  const drawStart = useRef<{ x: number; y: number } | null>(null);
  const lastPenPoint = useRef<{ x: number; y: number } | null>(null);

  const registerNode = useCallback((id: string, node: Konva.Node | null) => {
    if (node) nodeRefs.current.set(id, node);
    else nodeRefs.current.delete(id);
  }, []);

  // Keep the Transformer bound to the current (resizable) selection.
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

  const pointerToBoard = useCallback((): { x: number; y: number } | null => {
    const stage = stageRef.current;
    if (!stage) return null;
    const pos = stage.getRelativePointerPosition();
    return pos ? { x: pos.x, y: pos.y } : null;
  }, []);

  const createAndPlace = useCallback(
    (type: BoardObjectType, x: number, y: number) => {
      const size = CLICK_PLACE_SIZE[type] ?? { width: 160, height: 120 };
      const object: BoardObject = {
        id: createObjectId(),
        boardId,
        type,
        x: x - size.width / 2,
        y: y - size.height / 2,
        rotation: 0,
        width: size.width,
        height: size.height,
        zIndex: nextZIndex(objects),
        groupId: null,
        frameId: null,
        locked: false,
        data: defaultDataForType(type, style),
        createdById: null,
        updatedAt: new Date().toISOString(),
      };
      sendOps([{ kind: "create", object }]);
      setSelection([object.id]);
      setTool("select");
      if (type === "TEXT" || type === "STICKY") setEditingText(object.id);
      return object;
    },
    [boardId, objects, style, sendOps, setSelection, setTool, setEditingText],
  );

  const handleImagePick = useCallback(
    (x: number, y: number) => {
      const input = document.createElement("input");
      input.type = "file";
      input.accept = "image/*";
      input.onchange = () => {
        const file = input.files?.[0];
        if (!file) return;
        void (async () => {
          const upload = await signUpload(workspaceId, file);
          const result = await uploadToCloudinary(file, upload);
          const aspect = result.width && result.height ? result.width / result.height : 4 / 3;
          const width = 320;
          const height = width / aspect;
          const object: BoardObject = {
            id: createObjectId(),
            boardId,
            type: "IMAGE",
            x: x - width / 2,
            y: y - height / 2,
            rotation: 0,
            width,
            height,
            zIndex: nextZIndex(objects),
            groupId: null,
            frameId: null,
            locked: false,
            data: { url: result.url, naturalWidth: result.width, naturalHeight: result.height },
            createdById: null,
            updatedAt: new Date().toISOString(),
          };
          sendOps([{ kind: "create", object }]);
          setSelection([object.id]);
        })().catch(() => undefined);
      };
      input.click();
      setTool("select");
    },
    [boardId, objects, workspaceId, sendOps, setSelection, setTool],
  );

  const handleStageMouseDown = useCallback(
    (e: Konva.KonvaEventObject<MouseEvent | TouchEvent>) => {
      const point = pointerToBoard();
      if (!point) return;
      const clickedOnEmpty = e.target === e.target.getStage();

      if (tool === "comment") {
        if (clickedOnEmpty) onPlaceComment?.(point.x, point.y);
        return;
      }
      if (!canEdit) return;

      if (tool === "select") {
        if (clickedOnEmpty) {
          setSelection([]);
          sendSelection([]);
          drawStart.current = point;
          setMarquee({ x: point.x, y: point.y, width: 0, height: 0 });
        }
        return;
      }

      if (tool === "IMAGE") {
        handleImagePick(point.x, point.y);
        return;
      }
      if (tool === "TEXT" || tool === "STICKY" || tool === "TABLE" || tool === "EMOJI") {
        createAndPlace(tool, point.x, point.y);
        return;
      }

      if (SHAPE_TOOLS.has(tool)) {
        drawStart.current = point;
        const object: BoardObject = {
          id: createObjectId(),
          boardId,
          type: tool as BoardObjectType,
          x: point.x,
          y: point.y,
          rotation: 0,
          width: 1,
          height: 1,
          zIndex: nextZIndex(objects),
          groupId: null,
          frameId: null,
          locked: false,
          data: defaultDataForType(tool as BoardObjectType, style),
          createdById: null,
          updatedAt: new Date().toISOString(),
        };
        setDraft(object);
        return;
      }

      if (LINE_TOOLS.has(tool) || FREEHAND_TOOLS.has(tool)) {
        lastPenPoint.current = point;
        const object: BoardObject = {
          id: createObjectId(),
          boardId,
          type: tool as BoardObjectType,
          x: 0,
          y: 0,
          rotation: 0,
          width: null,
          height: null,
          zIndex: nextZIndex(objects),
          groupId: null,
          frameId: null,
          locked: false,
          data: { ...defaultDataForType(tool as BoardObjectType, style), points: [point.x, point.y, point.x, point.y] },
          createdById: null,
          updatedAt: new Date().toISOString(),
        };
        setDraft(object);
      }
    },
    [tool, canEdit, pointerToBoard, onPlaceComment, setSelection, sendSelection, handleImagePick, createAndPlace, boardId, objects, style],
  );

  const handleStageMouseMove = useCallback(() => {
    const point = pointerToBoard();
    if (!point) return;
    sendCursor(point.x, point.y);

    if (marquee && drawStart.current) {
      const x = Math.min(drawStart.current.x, point.x);
      const y = Math.min(drawStart.current.y, point.y);
      setMarquee({ x, y, width: Math.abs(point.x - drawStart.current.x), height: Math.abs(point.y - drawStart.current.y) });
      return;
    }

    if (draft && SHAPE_TOOLS.has(tool) && drawStart.current) {
      const x = Math.min(drawStart.current.x, point.x);
      const y = Math.min(drawStart.current.y, point.y);
      setDraft({ ...draft, x, y, width: Math.abs(point.x - drawStart.current.x), height: Math.abs(point.y - drawStart.current.y) });
      return;
    }

    if (draft && LINE_TOOLS.has(tool)) {
      const points = draft.data.points ?? [];
      setDraft({ ...draft, data: { ...draft.data, points: [points[0] ?? point.x, points[1] ?? point.y, point.x, point.y] } });
      return;
    }

    if (draft && FREEHAND_TOOLS.has(tool)) {
      const last = lastPenPoint.current;
      if (last && Math.hypot(point.x - last.x, point.y - last.y) < 3) return;
      lastPenPoint.current = point;
      setDraft({ ...draft, data: { ...draft.data, points: [...(draft.data.points ?? []), point.x, point.y] } });
    }
  }, [draft, marquee, tool, pointerToBoard, sendCursor]);

  const handleStageMouseUp = useCallback(() => {
    if (marquee) {
      if (marquee.width > 4 || marquee.height > 4) {
        const hits = ordered.filter((object) => rectsIntersect(objectBounds(object), marquee)).map((o) => o.id);
        setSelection(hits);
        sendSelection(hits);
      }
      setMarquee(null);
      drawStart.current = null;
      return;
    }

    if (draft) {
      const isZeroSize = !isLineLike(draft.type) && (draft.width ?? 0) < 3 && (draft.height ?? 0) < 3;
      if (!isZeroSize) {
        sendOps([{ kind: "create", object: draft }]);
        setSelection([draft.id]);
        sendSelection([draft.id]);
      }
      setDraft(null);
      drawStart.current = null;
      lastPenPoint.current = null;
      if (SHAPE_TOOLS.has(tool) || LINE_TOOLS.has(tool)) setTool("select");
    }
  }, [draft, marquee, ordered, tool, sendOps, setSelection, sendSelection, setTool]);

  const handleWheel = useCallback(
    (e: Konva.KonvaEventObject<WheelEvent>) => {
      e.evt.preventDefault();
      const stage = stageRef.current;
      if (!stage) return;
      const pointer = stage.getPointerPosition();
      if (!pointer) return;
      const oldScale = viewport.scale;
      const direction = e.evt.deltaY > 0 ? -1 : 1;
      const newScale = Math.min(ZOOM.max, Math.max(ZOOM.min, direction > 0 ? oldScale * ZOOM.step : oldScale / ZOOM.step));
      const mousePointTo = { x: (pointer.x - viewport.x) / oldScale, y: (pointer.y - viewport.y) / oldScale };
      setViewport({
        scale: newScale,
        x: pointer.x - mousePointTo.x * newScale,
        y: pointer.y - mousePointTo.y * newScale,
      });
    },
    [viewport, setViewport],
  );

  const makeSelectHandler = useCallback(
    (objectId: string) => (e: Konva.KonvaEventObject<MouseEvent | TouchEvent>) => {
      if (tool !== "select") {
        if (tool === "eraser" && canEdit) sendOps([{ kind: "delete", id: objectId }]);
        return;
      }
      const additive = "shiftKey" in e.evt && e.evt.shiftKey;
      const next = additive
        ? selectedIds.includes(objectId)
          ? selectedIds.filter((id) => id !== objectId)
          : [...selectedIds, objectId]
        : [objectId];
      setSelection(next);
      sendSelection(next);
    },
    [tool, canEdit, selectedIds, sendOps, setSelection, sendSelection],
  );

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
          if (canEdit && selectedIds.length > 0) setContextMenuPos({ x: e.evt.clientX, y: e.evt.clientY });
        }}
        style={{ cursor: tool === "pan" ? "grab" : tool === "select" ? "default" : "crosshair" }}
      >
        <Layer listening={false}>
          <GridLayer background={background} viewport={viewport} width={size.width} height={size.height} />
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
            boundBoxFunc={(oldBox, newBox) => (newBox.width < 8 || newBox.height < 8 ? oldBox : newBox)}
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
      <SelectionMenu position={contextMenuPos} onClose={() => setContextMenuPos(null)} sendOps={sendOps} />
    </div>
  );
}
