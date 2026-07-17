import type { BoardObject, BoardObjectType } from "@flowboard/shared";

/** Types whose geometry lives entirely in `data.points` rather than x/y/width/height. */
export const LINE_LIKE_TYPES: ReadonlySet<BoardObjectType> = new Set([
  "LINE",
  "ARROW",
  "CONNECTOR",
  "PEN",
  "HIGHLIGHTER",
]);

export function isLineLike(type: BoardObjectType): boolean {
  return LINE_LIKE_TYPES.has(type);
}

export interface Bounds {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** Axis-aligned bounding box in board space, ignoring rotation — used for selection outlines and marquee hit-testing. */
export function objectBounds(object: BoardObject): Bounds {
  if (isLineLike(object.type)) {
    const points = object.data.points ?? [];
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (let i = 0; i < points.length; i += 2) {
      const x = points[i];
      const y = points[i + 1];
      if (x === undefined || y === undefined) continue;
      minX = Math.min(minX, x);
      minY = Math.min(minY, y);
      maxX = Math.max(maxX, x);
      maxY = Math.max(maxY, y);
    }
    if (!Number.isFinite(minX)) return { x: object.x, y: object.y, width: 0, height: 0 };
    const pad = (object.data.strokeWidth ?? 2) + 4;
    return { x: minX - pad, y: minY - pad, width: maxX - minX + pad * 2, height: maxY - minY + pad * 2 };
  }
  return { x: object.x, y: object.y, width: object.width ?? 160, height: object.height ?? 120 };
}

export function rectsIntersect(a: Bounds, b: Bounds): boolean {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}
