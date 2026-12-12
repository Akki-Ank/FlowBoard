/**
 * Domain types shared between API responses and web client state.
 * These are the serialized (JSON) shapes — dates are ISO strings.
 */
import type {
  ActivityAction,
  BoardObjectType,
  NotificationType,
  OAuthProvider,
  Role,
  WorkspaceVisibility,
} from "../constants/index.js";

// ---------------------------------------------------------------------------
// Users & auth
// ---------------------------------------------------------------------------

export interface UserPreferences {
  theme: "light" | "dark" | "system";
  reducedMotion: boolean;
  language: string;
  notifications: {
    mentions: boolean;
    comments: boolean;
    invites: boolean;
    workspaceActivity: boolean;
  };
}

export const DEFAULT_USER_PREFERENCES: UserPreferences = {
  theme: "system",
  reducedMotion: false,
  language: "en",
  notifications: {
    mentions: true,
    comments: true,
    invites: true,
    workspaceActivity: true,
  },
};

export interface PublicUser {
  id: string;
  name: string;
  avatarUrl: string | null;
}

export interface CurrentUser extends PublicUser {
  email: string;
  bannerUrl: string | null;
  bio: string | null;
  emailVerified: boolean;
  hasPassword: boolean;
  preferences: UserPreferences;
  createdAt: string;
}

export interface UserStats {
  workspaces: number;
  boards: number;
  edits: number;
  comments: number;
}

export interface AuthResponse {
  user: CurrentUser;
  accessToken: string;
}

export interface SessionInfo {
  id: string;
  userAgent: string | null;
  ip: string | null;
  lastUsedAt: string;
  createdAt: string;
  current: boolean;
}

export interface ConnectedAccount {
  provider: OAuthProvider;
  connectedAt: string;
}

// ---------------------------------------------------------------------------
// Workspaces & members
// ---------------------------------------------------------------------------

export interface WorkspaceSummary {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  icon: string;
  themeColor: string;
  coverImageUrl: string | null;
  visibility: WorkspaceVisibility;
  myRole: Role;
  pinned: boolean;
  favorited: boolean;
  memberCount: number;
  boardCount: number;
  memberPreview: PublicUser[];
  lastActivityAt: string;
  archived: boolean;
  deletedAt: string | null;
  createdAt: string;
}

export interface WorkspaceDetail extends WorkspaceSummary {
  ownerId: string;
  joinCode: string | null; // only present for ADMIN+
  inviteToken: string | null; // only present for ADMIN+
}

export interface WorkspaceMemberInfo {
  user: PublicUser;
  role: Role;
  joinedAt: string;
  online: boolean;
}

export interface InvitePreview {
  workspaceId: string;
  name: string;
  icon: string;
  themeColor: string;
  memberCount: number;
  alreadyMember: boolean;
}

// ---------------------------------------------------------------------------
// Boards & canvas objects
// ---------------------------------------------------------------------------

export interface BoardBackground {
  color: string;
  grid: "dots" | "lines" | "none";
  gridSize: number;
}

export interface BoardSummary {
  id: string;
  workspaceId: string;
  title: string;
  description: string | null;
  icon: string | null;
  thumbnailUrl: string | null;
  createdBy: PublicUser | null;
  lastEditedAt: string;
  deletedAt: string | null;
  createdAt: string;
}

export interface BoardDetail extends BoardSummary {
  background: BoardBackground;
  objects: BoardObject[];
}

/**
 * Type-specific payload for a canvas object. A single permissive interface
 * (rather than a discriminated union) keeps partial patches mergeable for
 * property-level last-writer-wins sync.
 */
export interface BoardObjectData {
  // freehand / lines / connectors
  points?: number[];
  startObjectId?: string | null;
  endObjectId?: string | null;
  startArrow?: boolean;
  endArrow?: boolean;
  bend?: number;
  // text-bearing objects
  text?: string;
  fontSize?: number;
  fontFamily?: string;
  fontStyle?: string;
  align?: "left" | "center" | "right";
  textColor?: string;
  // fills & strokes
  fill?: string;
  stroke?: string;
  strokeWidth?: number;
  opacity?: number;
  cornerRadius?: number;
  dash?: boolean;
  // media
  url?: string;
  naturalWidth?: number;
  naturalHeight?: number;
  // sticky / frame
  color?: string;
  title?: string;
  // emoji stamp
  emoji?: string;
  // table
  rows?: number;
  cols?: number;
  cells?: string[][];
  columnWidths?: number[];
  rowHeights?: number[];
}

export interface BoardObject {
  id: string;
  boardId: string;
  type: BoardObjectType;
  x: number;
  y: number;
  rotation: number;
  width: number | null;
  height: number | null;
  zIndex: number;
  groupId: string | null;
  frameId: string | null;
  locked: boolean;
  data: BoardObjectData;
  createdById: string | null;
  updatedAt: string;
}

/** Realtime operation — the unit of canvas sync. */
export type BoardOp =
  | { kind: "create"; object: BoardObject }
  | { kind: "update"; id: string; patch: Partial<Omit<BoardObject, "id" | "boardId">> }
  | { kind: "delete"; id: string }
  | { kind: "reorder"; id: string; zIndex: number };

export interface BoardVersionInfo {
  id: string;
  label: string | null;
  objectCount: number;
  createdBy: PublicUser | null;
  createdAt: string;
}

// ---------------------------------------------------------------------------
// Comments
// ---------------------------------------------------------------------------

export interface CommentReplyInfo {
  id: string;
  author: PublicUser;
  body: string;
  createdAt: string;
}

export interface CommentInfo {
  id: string;
  boardId: string;
  author: PublicUser;
  objectId: string | null;
  x: number | null;
  y: number | null;
  body: string;
  resolved: boolean;
  replies: CommentReplyInfo[];
  createdAt: string;
  updatedAt: string;
}

// ---------------------------------------------------------------------------
// Chat
// ---------------------------------------------------------------------------

export interface ChatAttachment {
  url: string;
  name: string;
  mimeType: string;
  sizeBytes: number;
  width?: number;
  height?: number;
}

export interface ReactionInfo {
  emoji: string;
  count: number;
  reactedByMe: boolean;
}

export interface ChatMessageInfo {
  id: string;
  workspaceId: string;
  author: PublicUser;
  body: string;
  parentId: string | null;
  replyCount: number;
  attachments: ChatAttachment[];
  mentions: string[];
  reactions: ReactionInfo[];
  pinned: boolean;
  editedAt: string | null;
  createdAt: string;
}

// ---------------------------------------------------------------------------
// Files
// ---------------------------------------------------------------------------

export interface FileFolderInfo {
  id: string;
  workspaceId: string;
  name: string;
  parentId: string | null;
  itemCount: number;
  createdAt: string;
}

export interface FileAssetInfo {
  id: string;
  workspaceId: string;
  folderId: string | null;
  uploader: PublicUser | null;
  name: string;
  mimeType: string;
  sizeBytes: number;
  url: string;
  width: number | null;
  height: number | null;
  createdAt: string;
}

export interface SignedUploadParams {
  cloudName: string;
  apiKey: string;
  timestamp: number;
  signature: string;
  folder: string;
  publicId: string;
}

// ---------------------------------------------------------------------------
// Notifications & activity
// ---------------------------------------------------------------------------

export interface NotificationInfo {
  id: string;
  type: NotificationType;
  title: string;
  body: string;
  link: string | null;
  actor: PublicUser | null;
  read: boolean;
  createdAt: string;
}

export interface ActivityEntry {
  id: string;
  workspaceId: string;
  actor: PublicUser | null;
  action: ActivityAction;
  targetType: string | null;
  targetId: string | null;
  meta: Record<string, unknown>;
  createdAt: string;
}

// ---------------------------------------------------------------------------
// Presence & search
// ---------------------------------------------------------------------------

export interface PresenceUser {
  id: string;
  name: string;
  avatarUrl: string | null;
  color: string;
}

export interface SearchResults {
  workspaces: Pick<WorkspaceSummary, "id" | "name" | "slug" | "icon" | "themeColor">[];
  boards: (Pick<BoardSummary, "id" | "workspaceId" | "title" | "icon"> & { workspaceName: string })[];
  members: (PublicUser & { workspaceId: string; workspaceName: string })[];
}

export interface Paginated<T> {
  items: T[];
  nextCursor: string | null;
}

export interface ApiSuccessResponse<T> {
  success: true;
  data: T;
  message: string;
}

export interface ApiErrorShape {
  success: false;
  data: null;
  message: string;
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
}

export type ApiResponse<T> = ApiSuccessResponse<T> | ApiErrorShape;
