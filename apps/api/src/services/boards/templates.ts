/**
 * Board templates — starter object sets for new boards.
 */
import { nanoid } from "nanoid";
import type { BoardObjectType, Prisma } from "@prisma/client";
import { STICKY_COLORS, type BoardTemplate } from "@flowboard/shared";

interface TemplateObject {
  type: BoardObjectType;
  x: number;
  y: number;
  width?: number;
  height?: number;
  zIndex: number;
  data: Prisma.InputJsonValue;
}

const STICKY = { width: 180, height: 180 };

function sticky(
  x: number,
  y: number,
  text: string,
  colorIndex: number,
  zIndex: number,
): TemplateObject {
  return {
    type: "STICKY",
    x,
    y,
    ...STICKY,
    zIndex,
    data: {
      text,
      color: STICKY_COLORS[colorIndex % STICKY_COLORS.length] as string,
      fontSize: 16,
    },
  };
}

function frame(
  x: number,
  y: number,
  width: number,
  height: number,
  title: string,
  zIndex: number,
): TemplateObject {
  return {
    type: "FRAME",
    x,
    y,
    width,
    height,
    zIndex,
    data: { title, fill: "rgba(255,255,255,0.03)" },
  };
}

function text(
  x: number,
  y: number,
  value: string,
  fontSize: number,
  zIndex: number,
): TemplateObject {
  return {
    type: "TEXT",
    x,
    y,
    width: 460,
    zIndex,
    data: { text: value, fontSize, textColor: "#E6E8F2", fontFamily: "Sora" },
  };
}

function shape(
  type: BoardObjectType,
  x: number,
  y: number,
  width: number,
  height: number,
  label: string,
  fill: string,
  zIndex: number,
): TemplateObject {
  return {
    type,
    x,
    y,
    width,
    height,
    zIndex,
    data: {
      text: label,
      fill,
      stroke: "#8B87FF",
      strokeWidth: 1.5,
      textColor: "#101116",
      fontSize: 15,
      cornerRadius: 10,
    },
  };
}

const TEMPLATES: Record<BoardTemplate, TemplateObject[]> = {
  blank: [],

  brainstorm: [
    text(-240, -320, "💡 Brainstorm", 32, 1),
    text(-240, -264, "One idea per sticky. Quantity over quality — sort later.", 15, 2),
    sticky(-240, -160, "First idea…", 0, 3),
    sticky(-20, -160, "Wild idea…", 1, 4),
    sticky(200, -160, "Obvious idea…", 2, 5),
    sticky(-240, 60, "What if…", 3, 6),
    sticky(-20, 60, "", 4, 7),
    sticky(200, 60, "", 0, 8),
  ],

  retro: [
    frame(-660, -260, 400, 560, "🌤 Went well", 1),
    frame(-220, -260, 400, 560, "🌧 Could improve", 2),
    frame(220, -260, 400, 560, "🚀 Action items", 3),
    sticky(-620, -180, "", 1, 4),
    sticky(-180, -180, "", 3, 5),
    sticky(260, -180, "", 2, 6),
  ],

  flowchart: [
    shape("ELLIPSE", -80, -320, 180, 70, "Start", "#4ADE80", 1),
    shape("RECT", -110, -180, 240, 80, "Do the thing", "#BFDBFE", 2),
    shape("DIAMOND", -100, -30, 220, 110, "Did it work?", "#FDE68A", 3),
    shape("RECT", -320, 160, 200, 80, "Fix it", "#FBCFE8", 4),
    shape("ELLIPSE", 120, 160, 180, 70, "Ship it 🎉", "#4ADE80", 5),
    {
      type: "CONNECTOR",
      x: 0,
      y: 0,
      zIndex: 6,
      data: { points: [10, -250, 10, -180], endArrow: true, stroke: "#8B87FF", strokeWidth: 2 },
    },
    {
      type: "CONNECTOR",
      x: 0,
      y: 0,
      zIndex: 7,
      data: { points: [10, -100, 10, -30], endArrow: true, stroke: "#8B87FF", strokeWidth: 2 },
    },
    {
      type: "CONNECTOR",
      x: 0,
      y: 0,
      zIndex: 8,
      data: { points: [-100, 25, -220, 160], endArrow: true, stroke: "#8B87FF", strokeWidth: 2 },
    },
    {
      type: "CONNECTOR",
      x: 0,
      y: 0,
      zIndex: 9,
      data: { points: [120, 25, 210, 160], endArrow: true, stroke: "#8B87FF", strokeWidth: 2 },
    },
  ],

  kanban: [
    frame(-700, -300, 420, 640, "📋 To do", 1),
    frame(-240, -300, 420, 640, "🔨 In progress", 2),
    frame(220, -300, 420, 640, "✅ Done", 3),
    sticky(-660, -220, "Break work into cards", 2, 4),
    sticky(-200, -220, "Drag cards between columns", 0, 5),
  ],

  mindmap: [
    shape("ELLIPSE", -110, -50, 220, 100, "Central topic", "#DDD6FE", 1),
    shape("RECT", -440, -220, 180, 64, "Branch A", "#BBF7D0", 2),
    shape("RECT", 260, -220, 180, 64, "Branch B", "#BFDBFE", 3),
    shape("RECT", -440, 140, 180, 64, "Branch C", "#FDE68A", 4),
    shape("RECT", 260, 140, 180, 64, "Branch D", "#FBCFE8", 5),
    {
      type: "CONNECTOR",
      x: 0,
      y: 0,
      zIndex: 6,
      data: { points: [-110, -10, -260, -180], stroke: "#8B87FF", strokeWidth: 2, bend: 0.2 },
    },
    {
      type: "CONNECTOR",
      x: 0,
      y: 0,
      zIndex: 7,
      data: { points: [110, -10, 260, -180], stroke: "#8B87FF", strokeWidth: 2, bend: -0.2 },
    },
    {
      type: "CONNECTOR",
      x: 0,
      y: 0,
      zIndex: 8,
      data: { points: [-110, 10, -260, 170], stroke: "#8B87FF", strokeWidth: 2, bend: -0.2 },
    },
    {
      type: "CONNECTOR",
      x: 0,
      y: 0,
      zIndex: 9,
      data: { points: [110, 10, 260, 170], stroke: "#8B87FF", strokeWidth: 2, bend: 0.2 },
    },
  ],
};

export function templateObjects(
  template: BoardTemplate | string,
  boardId: string,
  createdById: string,
): Prisma.BoardObjectCreateManyInput[] {
  const objects =
    TEMPLATES[(template as BoardTemplate) in TEMPLATES ? (template as BoardTemplate) : "blank"];
  return objects.map((object) => ({
    id: `tpl_${nanoid(20)}`,
    boardId,
    createdById,
    type: object.type,
    x: object.x,
    y: object.y,
    width: object.width ?? null,
    height: object.height ?? null,
    zIndex: object.zIndex,
    data: object.data,
  }));
}
