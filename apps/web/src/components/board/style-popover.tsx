"use client";

import { STICKY_COLORS } from "@flowboard/shared";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useBoardStore } from "@/stores/board-store";
import { cn } from "@/utils";

const STROKE_COLORS = ["#1e293b", "#dc2626", "#16a34a", "#2563eb", "#d97706", "#ffffff"];
const FILL_COLORS = ["#60a5fa", "#f87171", "#4ade80", "#fbbf24", "#c084fc", "transparent"];
const EMOJIS = ["👍", "❤️", "🎉", "🔥", "⭐", "✅", "❓", "👀"];

export function StylePopover() {
  const tool = useBoardStore((state) => state.tool);
  const style = useBoardStore((state) => state.style);
  const setStyle = useBoardStore((state) => state.setStyle);

  if (tool === "EMOJI") {
    return (
      <Popover>
        <PopoverTrigger asChild>
          <Button variant="ghost" size="icon-sm" title="Choose emoji" aria-label="Choose emoji">
            <span className="text-base leading-none">{style.emoji}</span>
          </Button>
        </PopoverTrigger>
        <PopoverContent className="grid w-48 grid-cols-4 gap-1" align="start">
          {EMOJIS.map((emoji) => (
            <button
              key={emoji}
              className="rounded-md p-2 text-lg hover:bg-muted"
              onClick={() => setStyle({ emoji })}
            >
              {emoji}
            </button>
          ))}
        </PopoverContent>
      </Popover>
    );
  }

  if (tool === "STICKY") {
    return (
      <Popover>
        <PopoverTrigger asChild>
          <Button variant="ghost" size="icon-sm" title="Sticky color" aria-label="Sticky color">
            <span
              className="size-4 rounded-full border"
              style={{ backgroundColor: style.stickyColor }}
            />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="flex w-auto gap-1.5" align="start">
          {STICKY_COLORS.map((color) => (
            <button
              key={color}
              className={cn(
                "size-6 rounded-full border-2",
                style.stickyColor === color ? "border-primary" : "border-transparent",
              )}
              style={{ backgroundColor: color }}
              onClick={() => setStyle({ stickyColor: color })}
            />
          ))}
        </PopoverContent>
      </Popover>
    );
  }

  const showFill = ["RECT", "ELLIPSE", "DIAMOND", "TRIANGLE"].includes(tool);
  const showStroke = showFill || ["LINE", "ARROW", "CONNECTOR", "PEN"].includes(tool);
  if (!showFill && !showStroke) return null;

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon-sm" title="Style" aria-label="Style">
          <span className="relative block size-4">
            <span
              className="absolute inset-0 rounded-full border"
              style={{ backgroundColor: style.stroke }}
            />
          </span>
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-56 space-y-3" align="start">
        <div>
          <p className="mb-1.5 text-xs font-medium text-muted-foreground">Stroke</p>
          <div className="flex gap-1.5">
            {STROKE_COLORS.map((color) => (
              <button
                key={color}
                className={cn(
                  "size-6 rounded-full border-2",
                  style.stroke === color ? "border-primary" : "border-transparent",
                )}
                style={{ backgroundColor: color }}
                onClick={() => setStyle({ stroke: color })}
              />
            ))}
          </div>
        </div>
        {showFill ? (
          <div>
            <p className="mb-1.5 text-xs font-medium text-muted-foreground">Fill</p>
            <div className="flex gap-1.5">
              {FILL_COLORS.map((color) => (
                <button
                  key={color}
                  className={cn(
                    "size-6 rounded-full border-2",
                    style.fill === color ? "border-primary" : "border-transparent",
                    color === "transparent" &&
                      "bg-[conic-gradient(#e2e8f0_25%,white_0_50%,#e2e8f0_0_75%,white_0)] bg-[length:8px_8px]",
                  )}
                  style={color === "transparent" ? undefined : { backgroundColor: color }}
                  onClick={() => setStyle({ fill: color })}
                />
              ))}
            </div>
          </div>
        ) : null}
        <div>
          <p className="mb-1.5 text-xs font-medium text-muted-foreground">Stroke width</p>
          <input
            type="range"
            min={1}
            max={12}
            value={style.strokeWidth}
            onChange={(e) => setStyle({ strokeWidth: Number(e.target.value) })}
            className="w-full"
          />
        </div>
      </PopoverContent>
    </Popover>
  );
}
