"use client";

import {
  ArrowRight,
  Circle,
  Diamond,
  Eraser,
  Frame as FrameIcon,
  Hand,
  Highlighter,
  Image as ImageIcon,
  MessageSquarePlus,
  Minus,
  MousePointer2,
  Pencil,
  Redo2,
  Smile,
  Spline,
  Square,
  StickyNote,
  Table as TableIcon,
  Triangle,
  Type,
  Undo2,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Separator } from "@/components/ui/separator";
import { ZOOM } from "@flowboard/shared";
import { useBoardStore, type BoardTool } from "@/stores/board-store";

const STROKE_COLORS = ["#1e293b", "#dc2626", "#16a34a", "#2563eb", "#d97706", "#ffffff"];
const FILL_COLORS = ["#60a5fa", "#f87171", "#4ade80", "#fbbf24", "#c084fc", "transparent"];
const STICKY_COLORS = ["#fef08a", "#fecaca", "#bbf7d0", "#bfdbfe", "#f5d0fe", "#fed7aa"];
const EMOJIS = ["\u{1F44D}", "\u{2764}\u{FE0F}", "\u{1F389}", "\u{1F525}", "\u{2B50}", "\u{2705}", "\u{2753}", "\u{1F440}"];

interface ToolButton {
  tool: BoardTool;
  icon: typeof MousePointer2;
  label: string;
}

const PRIMARY_TOOLS: ToolButton[] = [
  { tool: "select", icon: MousePointer2, label: "Select (V)" },
  { tool: "pan", icon: Hand, label: "Pan (H)" },
  { tool: "eraser", icon: Eraser, label: "Eraser (E)" },
];

const SHAPE_TOOLS: ToolButton[] = [
  { tool: "RECT", icon: Square, label: "Rectangle (R)" },
  { tool: "ELLIPSE", icon: Circle, label: "Ellipse (O)" },
  { tool: "DIAMOND", icon: Diamond, label: "Diamond" },
  { tool: "TRIANGLE", icon: Triangle, label: "Triangle" },
  { tool: "FRAME", icon: FrameIcon, label: "Frame (F)" },
];

const LINE_TOOLS: ToolButton[] = [
  { tool: "LINE", icon: Minus, label: "Line" },
  { tool: "ARROW", icon: ArrowRight, label: "Arrow (A)" },
  { tool: "CONNECTOR", icon: Spline, label: "Connector" },
];

const DRAW_TOOLS: ToolButton[] = [
  { tool: "PEN", icon: Pencil, label: "Pen (P)" },
  { tool: "HIGHLIGHTER", icon: Highlighter, label: "Highlighter" },
];

const CONTENT_TOOLS: ToolButton[] = [
  { tool: "STICKY", icon: StickyNote, label: "Sticky note (S)" },
  { tool: "TEXT", icon: Type, label: "Text (T)" },
  { tool: "IMAGE", icon: ImageIcon, label: "Image" },
  { tool: "TABLE", icon: TableIcon, label: "Table" },
  { tool: "EMOJI", icon: Smile, label: "Emoji" },
];

function ToolButtonGroup({ tools }: { tools: ToolButton[] }) {
  const tool = useBoardStore((state) => state.tool);
  const setTool = useBoardStore((state) => state.setTool);
  return (
    <div className="flex items-center gap-0.5">
      {tools.map(({ tool: t, icon: Icon, label }) => (
        <Button
          key={t}
          variant={tool === t ? "secondary" : "ghost"}
          size="icon-sm"
          title={label}
          aria-label={label}
          onClick={() => setTool(t)}
        >
          <Icon className="size-4" />
        </Button>
      ))}
    </div>
  );
}

function StylePopover() {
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
            <span className="size-4 rounded-full border" style={{ backgroundColor: style.stickyColor }} />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="flex w-auto gap-1.5" align="start">
          {STICKY_COLORS.map((color) => (
            <button
              key={color}
              className={cn("size-6 rounded-full border-2", style.stickyColor === color ? "border-primary" : "border-transparent")}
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
            <span className="absolute inset-0 rounded-full border" style={{ backgroundColor: style.stroke }} />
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
                className={cn("size-6 rounded-full border-2", style.stroke === color ? "border-primary" : "border-transparent")}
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
                    color === "transparent" && "bg-[conic-gradient(#e2e8f0_25%,white_0_50%,#e2e8f0_0_75%,white_0)] bg-[length:8px_8px]",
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

export function BoardToolbar({
  canEdit,
  onUndo,
  onRedo,
}: {
  canEdit: boolean;
  onUndo: () => void;
  onRedo: () => void;
}) {
  const viewport = useBoardStore((state) => state.viewport);
  const setViewport = useBoardStore((state) => state.setViewport);
  const setTool = useBoardStore((state) => state.setTool);
  const tool = useBoardStore((state) => state.tool);
  const canUndo = useBoardStore((state) => state.past.length > 0);
  const canRedo = useBoardStore((state) => state.future.length > 0);

  const zoom = (factor: number) => setViewport({ scale: Math.min(ZOOM.max, Math.max(ZOOM.min, viewport.scale * factor)) });

  return (
    <div className="pointer-events-none absolute inset-x-0 top-3 z-10 flex justify-center">
      <div className="pointer-events-auto flex items-center gap-1 rounded-xl border bg-card/95 p-1.5 shadow-lg backdrop-blur">
        <ToolButtonGroup tools={PRIMARY_TOOLS} />
        {canEdit ? (
          <>
            <Separator orientation="vertical" className="mx-1 h-6" />
            <ToolButtonGroup tools={SHAPE_TOOLS} />
            <Separator orientation="vertical" className="mx-1 h-6" />
            <ToolButtonGroup tools={LINE_TOOLS} />
            <Separator orientation="vertical" className="mx-1 h-6" />
            <ToolButtonGroup tools={DRAW_TOOLS} />
            <Separator orientation="vertical" className="mx-1 h-6" />
            <ToolButtonGroup tools={CONTENT_TOOLS} />
            <Separator orientation="vertical" className="mx-1 h-6" />
            <StylePopover />
          </>
        ) : null}
        <Separator orientation="vertical" className="mx-1 h-6" />
        <Button
          variant="ghost"
          size="icon-sm"
          title="Add comment (C)"
          aria-label="Add comment"
          onClick={() => (tool === "comment" ? setTool("select") : setTool("comment"))}
          className={cn(tool === "comment" && "bg-secondary")}
        >
          <MessageSquarePlus className="size-4" />
        </Button>
        <Separator orientation="vertical" className="mx-1 h-6" />
        <Button variant="ghost" size="icon-sm" title="Undo (Ctrl+Z)" disabled={!canUndo} onClick={onUndo}>
          <Undo2 className="size-4" />
        </Button>
        <Button variant="ghost" size="icon-sm" title="Redo (Ctrl+Shift+Z)" disabled={!canRedo} onClick={onRedo}>
          <Redo2 className="size-4" />
        </Button>
        <Separator orientation="vertical" className="mx-1 h-6" />
        <Button variant="ghost" size="icon-sm" title="Zoom out" onClick={() => zoom(1 / ZOOM.step)}>
          <ZoomOut className="size-4" />
        </Button>
        <span className="w-10 text-center text-xs tabular-nums text-muted-foreground">{Math.round(viewport.scale * 100)}%</span>
        <Button variant="ghost" size="icon-sm" title="Zoom in" onClick={() => zoom(ZOOM.step)}>
          <ZoomIn className="size-4" />
        </Button>
      </div>
    </div>
  );
}
