/**
 * Platform-wide constants shared by the web app and the API.
 * Values here are the single source of truth — never redefine them locally.
 */

export const APP_NAME = "FlowBoard";

/** Member roles, strongest first. Mirrors the Prisma `Role` enum. */
export const ROLES = ["OWNER", "ADMIN", "EDITOR", "VIEWER", "GUEST"] as const;
export type Role = (typeof ROLES)[number];

export const WORKSPACE_VISIBILITIES = ["PRIVATE", "PUBLIC", "INVITE_ONLY"] as const;
export type WorkspaceVisibility = (typeof WORKSPACE_VISIBILITIES)[number];

export const OAUTH_PROVIDERS = ["GOOGLE", "GITHUB"] as const;
export type OAuthProvider = (typeof OAUTH_PROVIDERS)[number];

export const BOARD_OBJECT_TYPES = [
  "STICKY",
  "TEXT",
  "RECT",
  "ELLIPSE",
  "DIAMOND",
  "TRIANGLE",
  "LINE",
  "ARROW",
  "CONNECTOR",
  "PEN",
  "HIGHLIGHTER",
  "FRAME",
  "IMAGE",
  "TABLE",
  "EMOJI",
] as const;
export type BoardObjectType = (typeof BOARD_OBJECT_TYPES)[number];

export const NOTIFICATION_TYPES = [
  "INVITE",
  "MENTION",
  "COMMENT",
  "COMMENT_REPLY",
  "ROLE_CHANGE",
  "WORKSPACE_JOIN",
] as const;
export type NotificationType = (typeof NOTIFICATION_TYPES)[number];

export const ACTIVITY_ACTIONS = [
  "WORKSPACE_CREATED",
  "WORKSPACE_UPDATED",
  "MEMBER_JOINED",
  "MEMBER_LEFT",
  "MEMBER_REMOVED",
  "ROLE_CHANGED",
  "OWNERSHIP_TRANSFERRED",
  "BOARD_CREATED",
  "BOARD_RENAMED",
  "BOARD_DELETED",
  "BOARD_RESTORED",
  "BOARD_DUPLICATED",
  "VERSION_RESTORED",
  "FILE_UPLOADED",
  "FILE_DELETED",
  "FOLDER_CREATED",
  "MESSAGE_PINNED",
  "COMMENT_RESOLVED",
] as const;
export type ActivityAction = (typeof ACTIVITY_ACTIONS)[number];

/** Limits enforced by both client validation and server. */
export const LIMITS = {
  name: { min: 1, max: 80 },
  email: { max: 254 },
  password: { min: 8, max: 128 },
  bio: { max: 280 },
  workspaceName: { min: 2, max: 60 },
  workspaceDescription: { max: 300 },
  boardTitle: { min: 1, max: 100 },
  messageBody: { min: 1, max: 4000 },
  commentBody: { min: 1, max: 2000 },
  fileName: { min: 1, max: 120 },
  fileSizeBytes: 15 * 1024 * 1024, // 15 MB
  objectsPerOpBatch: 100,
  boardVersionsKept: 50,
  trashRetentionDays: 30,
  joinCodeLength: 8,
  paginationMax: 100,
} as const;

/** Board templates available from the dashboard and board creation modal. */
export const BOARD_TEMPLATES = [
  "blank",
  "brainstorm",
  "retro",
  "flowchart",
  "kanban",
  "mindmap",
] as const;
export type BoardTemplate = (typeof BOARD_TEMPLATES)[number];

export interface BoardTemplateMeta {
  id: BoardTemplate;
  label: string;
  shortLabel: string;
  emoji: string;
  colors: readonly [string, string];
}

export const BOARD_TEMPLATE_LIST: readonly BoardTemplateMeta[] = [
  { id: "blank", label: "Blank board", shortLabel: "Blank", emoji: "⬜", colors: ["#9CA3AF", "#D1D5DB"] },
  { id: "brainstorm", label: "Brainstorm", shortLabel: "Brainstorm", emoji: "💡", colors: ["#FDE68A", "#FBBF24"] },
  { id: "retro", label: "Retro", shortLabel: "Retro", emoji: "🌤", colors: ["#BBF7D0", "#4ADE80"] },
  { id: "flowchart", label: "Flowchart", shortLabel: "Flowchart", emoji: "🔀", colors: ["#BFDBFE", "#60A5FA"] },
  { id: "kanban", label: "Kanban", shortLabel: "Kanban", emoji: "📋", colors: ["#FBCFE8", "#F472B6"] },
  { id: "mindmap", label: "Mind map", shortLabel: "Mind map", emoji: "🧠", colors: ["#DDD6FE", "#A78BFA"] },
] as const;

/** Shared sticky-note palette for templates and the canvas toolbar. */
export const STICKY_COLORS = [
  "#FDE68A",
  "#BBF7D0",
  "#BFDBFE",
  "#FBCFE8",
  "#DDD6FE",
  "#FED7AA",
] as const;

/** Workspace theme accent choices (marketing-grade gradients derive from these). */
export const WORKSPACE_THEME_COLORS = [
  "#6E62FF", // iris (default)
  "#37C8FF", // sky
  "#4ADE80", // mint
  "#FFB86B", // amber
  "#F472B6", // rose
  "#A78BFA", // violet
] as const;

/** Deterministic collaborator cursor color from a user id. */
export function collaboratorColor(userId: string): string {
  let hash = 0;
  for (let i = 0; i < userId.length; i += 1) {
    hash = (hash * 31 + userId.charCodeAt(i)) | 0;
  }
  const hue = ((hash % 360) + 360) % 360;
  return `hsl(${hue} 70% 55%)`;
}

/** Canvas interaction tuning shared by client throttles and server expectations. */
export const REALTIME_TUNING = {
  cursorHz: 30,
  dragBroadcastHz: 30,
  autosaveDebounceMs: 2000,
  versionSnapshotIntervalMs: 2 * 60 * 1000,
  presenceTtlSeconds: 60,
} as const;

export const ZOOM = { min: 0.1, max: 4, step: 1.06 } as const;
