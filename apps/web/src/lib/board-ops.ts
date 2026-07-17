/**
 * Pure helpers for applying/merging BoardOp batches against an object map.
 * Mirrors the server's LWW merge in apps/api/src/modules/boards/objects.service.ts
 * so local optimistic state and remote-applied state never diverge in shape.
 */
import type { BoardObject, BoardOp } from "@flowboard/shared";
import { isLineLike } from "./board-geometry";

export type BoardObjectMap = Record<string, BoardObject>;

export function mergeObjectPatch(
  prev: BoardObject,
  patch: Partial<Omit<BoardObject, "id" | "boardId">>,
): BoardObject {
  const { data, ...rest } = patch;
  return {
    ...prev,
    ...rest,
    data: data ? { ...prev.data, ...data } : prev.data,
    updatedAt: new Date().toISOString(),
  };
}

/** Applies ops to a copy of the map, returning the new map. No history bookkeeping. */
export function applyOpsToMap(objects: BoardObjectMap, ops: BoardOp[]): BoardObjectMap {
  const next = { ...objects };
  for (const op of ops) {
    switch (op.kind) {
      case "create":
        next[op.object.id] = op.object;
        break;
      case "update": {
        const prev = next[op.id];
        if (!prev) break;
        next[op.id] = mergeObjectPatch(prev, op.patch);
        break;
      }
      case "delete":
        delete next[op.id];
        break;
      case "reorder": {
        const prev = next[op.id];
        if (!prev) break;
        next[op.id] = { ...prev, zIndex: op.zIndex };
        break;
      }
    }
  }
  return next;
}

/** Computes the inverse of `ops` against the pre-mutation `objects` map (for undo). */
export function invertOps(objects: BoardObjectMap, ops: BoardOp[]): BoardOp[] {
  const inverse: BoardOp[] = [];
  const scratch = { ...objects };
  for (const op of ops) {
    switch (op.kind) {
      case "create":
        inverse.push({ kind: "delete", id: op.object.id });
        scratch[op.object.id] = op.object;
        break;
      case "update": {
        const prev = scratch[op.id];
        if (!prev) break;
        const prevPatch: Partial<Omit<BoardObject, "id" | "boardId">> = {};
        for (const key of Object.keys(op.patch) as (keyof typeof op.patch)[]) {
          if (key === "data" && op.patch.data) {
            const prevData: Record<string, unknown> = {};
            for (const dataKey of Object.keys(op.patch.data)) {
              prevData[dataKey] = (prev.data as Record<string, unknown>)[dataKey];
            }
            prevPatch.data = prevData;
          } else {
            (prevPatch as Record<string, unknown>)[key] = (prev as unknown as Record<string, unknown>)[key];
          }
        }
        inverse.push({ kind: "update", id: op.id, patch: prevPatch });
        scratch[op.id] = mergeObjectPatch(prev, op.patch);
        break;
      }
      case "delete": {
        const prev = scratch[op.id];
        if (prev) inverse.push({ kind: "create", object: prev });
        delete scratch[op.id];
        break;
      }
      case "reorder": {
        const prev = scratch[op.id];
        if (prev) {
          inverse.push({ kind: "reorder", id: op.id, zIndex: prev.zIndex });
          scratch[op.id] = { ...prev, zIndex: op.zIndex };
        }
        break;
      }
    }
  }
  return inverse.reverse();
}

export function sortedByZIndex(objects: BoardObjectMap): BoardObject[] {
  return Object.values(objects).sort((a, b) => a.zIndex - b.zIndex || a.id.localeCompare(b.id));
}

export function nextZIndex(objects: BoardObjectMap): number {
  let max = 0;
  for (const object of Object.values(objects)) max = Math.max(max, object.zIndex);
  return max + 1;
}

export function createObjectId(): string {
  return crypto.randomUUID();
}

/** Clones the given objects with fresh ids, offset by (20,20) for box-like shapes. */
export function duplicateObjects(objects: BoardObjectMap, ids: string[]): { ops: BoardOp[]; newIds: string[] } {
  const ops: BoardOp[] = [];
  const newIds: string[] = [];
  let z = nextZIndex(objects);
  for (const id of ids) {
    const source = objects[id];
    if (!source) continue;
    const newId = createObjectId();
    const lineLike = isLineLike(source.type);
    ops.push({
      kind: "create",
      object: {
        ...source,
        id: newId,
        x: lineLike ? source.x : source.x + 20,
        y: lineLike ? source.y : source.y + 20,
        zIndex: z++,
        data: lineLike ? { ...source.data, points: (source.data.points ?? []).map((v) => v + 20) } : source.data,
      },
    });
    newIds.push(newId);
  }
  return { ops, newIds };
}

export function bringToFront(objects: BoardObjectMap, ids: string[]): BoardOp[] {
  let z = nextZIndex(objects);
  return ids.map((id) => ({ kind: "reorder" as const, id, zIndex: z++ }));
}

export function sendToBack(objects: BoardObjectMap, ids: string[]): BoardOp[] {
  let min = 0;
  for (const object of Object.values(objects)) min = Math.min(min, object.zIndex);
  return ids.map((id, index) => ({ kind: "reorder" as const, id, zIndex: min - ids.length + index }));
}
