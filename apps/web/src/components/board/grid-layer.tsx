"use client";

import { Rect, Shape } from "react-konva";
import type Konva from "konva";
import type { BoardBackground } from "@flowboard/shared";
import type { BoardViewport } from "@/stores/board-store";

/** Draws only the dots/lines visible in the current viewport — infinite canvas, bounded draw cost. */
export function GridLayer({
  background,
  viewport,
  width,
  height,
}: {
  background: BoardBackground;
  viewport: BoardViewport;
  width: number;
  height: number;
}) {
  const left = -viewport.x / viewport.scale;
  const top = -viewport.y / viewport.scale;
  const right = left + width / viewport.scale;
  const bottom = top + height / viewport.scale;

  return (
    <>
      <Rect x={left} y={top} width={right - left} height={bottom - top} fill={background.color} listening={false} />
      {background.grid !== "none" ? (
        <Shape
          listening={false}
          sceneFunc={(ctx: Konva.Context) => {
            const size = background.gridSize;
            const startX = Math.floor(left / size) * size;
            const startY = Math.floor(top / size) * size;
            ctx.beginPath();
            if (background.grid === "dots") {
              const radius = Math.max(0.6, 1 / viewport.scale);
              for (let x = startX; x < right; x += size) {
                for (let y = startY; y < bottom; y += size) {
                  ctx.moveTo(x + radius, y);
                  ctx.arc(x, y, radius, 0, Math.PI * 2);
                }
              }
              ctx.fillStyle = "rgba(100, 116, 139, 0.5)";
              ctx.fill();
            } else {
              for (let x = startX; x < right; x += size) {
                ctx.moveTo(x, top);
                ctx.lineTo(x, bottom);
              }
              for (let y = startY; y < bottom; y += size) {
                ctx.moveTo(left, y);
                ctx.lineTo(right, y);
              }
              ctx.strokeStyle = "rgba(100, 116, 139, 0.25)";
              ctx.lineWidth = 1 / viewport.scale;
              ctx.stroke();
            }
          }}
        />
      ) : null}
    </>
  );
}
