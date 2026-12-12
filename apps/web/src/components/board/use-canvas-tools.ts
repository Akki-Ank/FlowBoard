"use client";

/**
 * Pointer-driven whiteboard tool strategies (select/marquee, shape draw,
 * line/connector, freehand pen/highlighter, click-place, image upload, zoom).
 */
import { useCallback, useRef, useState, type RefObject } from "react";
import type Konva from "konva";
import { ZOOM, type BoardObject, type BoardObjectType, type BoardOp } from "@flowboard/shared";
import { filesApi } from "@/services/api";
import { defaultDataForType, useBoardStore, type BoardTool } from "@/stores/board-store";
import { isLineLike, objectBounds, rectsIntersect } from "@/utils/board-geometry";
import { createObjectId, nextZIndex } from "@/utils/board-ops";
import { pickImageFile } from "@/utils/image-picker";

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

interface UseCanvasToolsOptions {
  stageRef: RefObject<Konva.Stage | null>;
  boardId: string;
  workspaceId: string;
  canEdit: boolean;
  ordered: BoardObject[];
  sendOps: (ops: BoardOp[]) => void;
  sendCursor: (x: number, y: number) => void;
  sendSelection: (ids: string[]) => void;
  onPlaceComment?: (x: number, y: number) => void;
}

export function useCanvasTools({
  stageRef,
  boardId,
  workspaceId,
  canEdit,
  ordered,
  sendOps,
  sendCursor,
  sendSelection,
  onPlaceComment,
}: UseCanvasToolsOptions) {
  const objects = useBoardStore((state) => state.objects);
  const selectedIds = useBoardStore((state) => state.selectedIds);
  const tool = useBoardStore((state) => state.tool);
  const style = useBoardStore((state) => state.style);
  const viewport = useBoardStore((state) => state.viewport);
  const setSelection = useBoardStore((state) => state.setSelection);
  const setTool = useBoardStore((state) => state.setTool);
  const setViewport = useBoardStore((state) => state.setViewport);
  const setEditingText = useBoardStore((state) => state.setEditingText);

  const [draft, setDraft] = useState<BoardObject | null>(null);
  const [marquee, setMarquee] = useState<{
    x: number;
    y: number;
    width: number;
    height: number;
  } | null>(null);
  const drawStart = useRef<{ x: number; y: number } | null>(null);
  const lastPenPoint = useRef<{ x: number; y: number } | null>(null);

  const pointerToBoard = useCallback((): { x: number; y: number } | null => {
    const pos = stageRef.current?.getRelativePointerPosition();
    return pos ? { x: pos.x, y: pos.y } : null;
  }, [stageRef]);

  const createAndPlace = useCallback(
    (type: BoardObjectType, x: number, y: number) => {
      const box = CLICK_PLACE_SIZE[type] ?? { width: 160, height: 120 };
      const object: BoardObject = {
        id: createObjectId(),
        boardId,
        type,
        x: x - box.width / 2,
        y: y - box.height / 2,
        rotation: 0,
        width: box.width,
        height: box.height,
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
    },
    [boardId, objects, style, sendOps, setSelection, setTool, setEditingText],
  );

  const handleImagePick = useCallback(
    (x: number, y: number) => {
      pickImageFile(async (file) => {
        try {
          const upload = await filesApi.signUpload(workspaceId, file);
          const result = await filesApi.uploadToCloudinary(file, upload);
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
        } catch {
          // Upload failures are surfaced via API/Cloudinary configuration.
        }
      });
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
        setDraft({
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
        });
        return;
      }

      if (LINE_TOOLS.has(tool) || FREEHAND_TOOLS.has(tool)) {
        lastPenPoint.current = point;
        setDraft({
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
          data: {
            ...defaultDataForType(tool as BoardObjectType, style),
            points: [point.x, point.y, point.x, point.y],
          },
          createdById: null,
          updatedAt: new Date().toISOString(),
        });
      }
    },
    [
      tool,
      canEdit,
      pointerToBoard,
      onPlaceComment,
      setSelection,
      sendSelection,
      handleImagePick,
      createAndPlace,
      boardId,
      objects,
      style,
    ],
  );

  const handleStageMouseMove = useCallback(() => {
    const point = pointerToBoard();
    if (!point) return;
    sendCursor(point.x, point.y);

    if (marquee && drawStart.current) {
      setMarquee({
        x: Math.min(drawStart.current.x, point.x),
        y: Math.min(drawStart.current.y, point.y),
        width: Math.abs(point.x - drawStart.current.x),
        height: Math.abs(point.y - drawStart.current.y),
      });
      return;
    }

    if (draft && SHAPE_TOOLS.has(tool) && drawStart.current) {
      setDraft({
        ...draft,
        x: Math.min(drawStart.current.x, point.x),
        y: Math.min(drawStart.current.y, point.y),
        width: Math.abs(point.x - drawStart.current.x),
        height: Math.abs(point.y - drawStart.current.y),
      });
      return;
    }

    if (draft && LINE_TOOLS.has(tool)) {
      const points = draft.data.points ?? [];
      setDraft({
        ...draft,
        data: {
          ...draft.data,
          points: [points[0] ?? point.x, points[1] ?? point.y, point.x, point.y],
        },
      });
      return;
    }

    if (draft && FREEHAND_TOOLS.has(tool)) {
      const last = lastPenPoint.current;
      if (last && Math.hypot(point.x - last.x, point.y - last.y) < 3) return;
      lastPenPoint.current = point;
      setDraft({
        ...draft,
        data: { ...draft.data, points: [...(draft.data.points ?? []), point.x, point.y] },
      });
    }
  }, [draft, marquee, tool, pointerToBoard, sendCursor]);

  const handleStageMouseUp = useCallback(() => {
    if (marquee) {
      if (marquee.width > 4 || marquee.height > 4) {
        const hits = ordered
          .filter((object) => rectsIntersect(objectBounds(object), marquee))
          .map((o) => o.id);
        setSelection(hits);
        sendSelection(hits);
      }
      setMarquee(null);
      drawStart.current = null;
      return;
    }

    if (draft) {
      const isZeroSize =
        !isLineLike(draft.type) && (draft.width ?? 0) < 3 && (draft.height ?? 0) < 3;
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
      const newScale = Math.min(
        ZOOM.max,
        Math.max(ZOOM.min, direction > 0 ? oldScale * ZOOM.step : oldScale / ZOOM.step),
      );
      const mousePointTo = {
        x: (pointer.x - viewport.x) / oldScale,
        y: (pointer.y - viewport.y) / oldScale,
      };
      setViewport({
        scale: newScale,
        x: pointer.x - mousePointTo.x * newScale,
        y: pointer.y - mousePointTo.y * newScale,
      });
    },
    [stageRef, viewport, setViewport],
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

  return {
    draft,
    marquee,
    handleStageMouseDown,
    handleStageMouseMove,
    handleStageMouseUp,
    handleWheel,
    makeSelectHandler,
  };
}
