/**
 * Zod validation schemas — used by React Hook Form on the client and by the
 * API's validate middleware on the server, so rules can never drift.
 */
import { z } from "zod";
import {
  BOARD_OBJECT_TYPES,
  BOARD_TEMPLATES,
  LIMITS,
  ROLES,
  WORKSPACE_THEME_COLORS,
  WORKSPACE_VISIBILITIES,
} from "../constants/index.js";

// ---------------------------------------------------------------------------
// Primitives
// ---------------------------------------------------------------------------

export const idSchema = z.string().min(8).max(64);
export const emailSchema = z.string().trim().toLowerCase().email().max(LIMITS.email.max);
export const passwordSchema = z
  .string()
  .min(LIMITS.password.min, `At least ${LIMITS.password.min} characters`)
  .max(LIMITS.password.max)
  .regex(/[a-z]/, "Include a lowercase letter")
  .regex(/[A-Z]/, "Include an uppercase letter")
  .regex(/[0-9]/, "Include a number");

export const cursorPaginationSchema = z.object({
  cursor: idSchema.optional(),
  limit: z.coerce.number().int().min(1).max(LIMITS.paginationMax).default(30),
});

const hexColor = z.string().regex(/^#[0-9a-fA-F]{6}$/, "Invalid color");
const httpUrl = z.string().url().max(2048);

// ---------------------------------------------------------------------------
// Auth
// ---------------------------------------------------------------------------

export const registerSchema = z.object({
  name: z.string().trim().min(LIMITS.name.min, "Name is required").max(LIMITS.name.max),
  email: emailSchema,
  password: passwordSchema,
});

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Password is required").max(LIMITS.password.max),
});

export const verifyEmailSchema = z.object({ token: z.string().min(16).max(256) });
export const forgotPasswordSchema = z.object({ email: emailSchema });
export const resetPasswordSchema = z.object({
  token: z.string().min(16).max(256),
  password: passwordSchema,
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().max(LIMITS.password.max).optional(),
  newPassword: passwordSchema,
});

// ---------------------------------------------------------------------------
// Users
// ---------------------------------------------------------------------------

export const userPreferencesSchema = z.object({
  theme: z.enum(["light", "dark", "system"]),
  reducedMotion: z.boolean(),
  language: z.string().min(2).max(10),
  notifications: z.object({
    mentions: z.boolean(),
    comments: z.boolean(),
    invites: z.boolean(),
    workspaceActivity: z.boolean(),
  }),
});

export const updateProfileSchema = z.object({
  name: z.string().trim().min(LIMITS.name.min).max(LIMITS.name.max).optional(),
  bio: z.string().trim().max(LIMITS.bio.max).nullable().optional(),
  avatarUrl: httpUrl.nullable().optional(),
  bannerUrl: httpUrl.nullable().optional(),
  preferences: userPreferencesSchema.partial().optional(),
});

export const deleteAccountSchema = z.object({
  password: z.string().max(LIMITS.password.max).optional(),
});

// ---------------------------------------------------------------------------
// Workspaces & members
// ---------------------------------------------------------------------------

export const createWorkspaceSchema = z.object({
  name: z.string().trim().min(LIMITS.workspaceName.min, "Give it a name").max(LIMITS.workspaceName.max),
  description: z.string().trim().max(LIMITS.workspaceDescription.max).optional(),
  icon: z.string().min(1).max(16).default("🌊"),
  themeColor: hexColor.default(WORKSPACE_THEME_COLORS[0]),
  visibility: z.enum(WORKSPACE_VISIBILITIES).default("PRIVATE"),
});

export const updateWorkspaceSchema = z.object({
  name: z.string().trim().min(LIMITS.workspaceName.min).max(LIMITS.workspaceName.max).optional(),
  description: z.string().trim().max(LIMITS.workspaceDescription.max).nullable().optional(),
  icon: z.string().min(1).max(16).optional(),
  themeColor: hexColor.optional(),
  coverImageUrl: httpUrl.nullable().optional(),
  visibility: z.enum(WORKSPACE_VISIBILITIES).optional(),
});

export const joinByCodeSchema = z.object({
  code: z
    .string()
    .trim()
    .toUpperCase()
    .length(LIMITS.joinCodeLength, `Codes are ${LIMITS.joinCodeLength} characters`),
});

export const updateMemberRoleSchema = z.object({
  role: z.enum(ROLES).refine((r) => r !== "OWNER", "Use transfer-ownership instead"),
});

export const transferOwnershipSchema = z.object({ userId: idSchema });

// ---------------------------------------------------------------------------
// Boards & objects
// ---------------------------------------------------------------------------

export const boardBackgroundSchema = z.object({
  color: hexColor,
  grid: z.enum(["dots", "lines", "none"]),
  gridSize: z.number().int().min(8).max(200),
});

export const createBoardSchema = z.object({
  title: z.string().trim().min(LIMITS.boardTitle.min, "Title is required").max(LIMITS.boardTitle.max),
  description: z.string().trim().max(300).optional(),
  template: z.enum(BOARD_TEMPLATES).default("blank"),
});

export const updateBoardSchema = z.object({
  title: z.string().trim().min(LIMITS.boardTitle.min).max(LIMITS.boardTitle.max).optional(),
  description: z.string().trim().max(300).nullable().optional(),
  icon: z.string().max(16).nullable().optional(),
  thumbnailUrl: z.string().max(300000).nullable().optional(), // data-URL thumbnails allowed
  background: boardBackgroundSchema.optional(),
});

export const boardObjectDataSchema = z
  .object({
    points: z.array(z.number()).max(20000),
    startObjectId: idSchema.nullable(),
    endObjectId: idSchema.nullable(),
    startArrow: z.boolean(),
    endArrow: z.boolean(),
    bend: z.number().min(-1).max(1),
    text: z.string().max(10000),
    fontSize: z.number().min(6).max(400),
    fontFamily: z.string().max(60),
    fontStyle: z.string().max(30),
    align: z.enum(["left", "center", "right"]),
    textColor: z.string().max(30),
    fill: z.string().max(30),
    stroke: z.string().max(30),
    strokeWidth: z.number().min(0).max(60),
    opacity: z.number().min(0).max(1),
    cornerRadius: z.number().min(0).max(200),
    dash: z.boolean(),
    url: httpUrl,
    naturalWidth: z.number().positive(),
    naturalHeight: z.number().positive(),
    color: z.string().max(30),
    title: z.string().max(120),
    emoji: z.string().max(16),
    rows: z.number().int().min(1).max(50),
    cols: z.number().int().min(1).max(20),
    cells: z.array(z.array(z.string().max(2000))),
    columnWidths: z.array(z.number().positive()),
    rowHeights: z.array(z.number().positive()),
  })
  .partial();

export const boardObjectSchema = z.object({
  id: idSchema,
  boardId: idSchema,
  type: z.enum(BOARD_OBJECT_TYPES),
  x: z.number().finite(),
  y: z.number().finite(),
  rotation: z.number().finite().default(0),
  width: z.number().finite().nullable().default(null),
  height: z.number().finite().nullable().default(null),
  zIndex: z.number().int().default(0),
  groupId: idSchema.nullable().default(null),
  frameId: idSchema.nullable().default(null),
  locked: z.boolean().default(false),
  data: boardObjectDataSchema.default({}),
});

export const boardOpSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("create"), object: boardObjectSchema }),
  z.object({
    kind: z.literal("update"),
    id: idSchema,
    patch: boardObjectSchema.omit({ id: true, boardId: true }).partial(),
  }),
  z.object({ kind: z.literal("delete"), id: idSchema }),
  z.object({ kind: z.literal("reorder"), id: idSchema, zIndex: z.number().int() }),
]);

export const boardOpsSchema = z.object({
  boardId: idSchema,
  ops: z.array(boardOpSchema).min(1).max(LIMITS.objectsPerOpBatch),
});

export const createVersionSchema = z.object({ label: z.string().trim().max(60).optional() });

// ---------------------------------------------------------------------------
// Comments
// ---------------------------------------------------------------------------

export const createCommentSchema = z.object({
  body: z.string().trim().min(LIMITS.commentBody.min).max(LIMITS.commentBody.max),
  objectId: idSchema.nullable().optional(),
  x: z.number().finite().nullable().optional(),
  y: z.number().finite().nullable().optional(),
});

export const updateCommentSchema = z.object({
  body: z.string().trim().min(LIMITS.commentBody.min).max(LIMITS.commentBody.max),
});

// ---------------------------------------------------------------------------
// Chat
// ---------------------------------------------------------------------------

export const chatAttachmentSchema = z.object({
  url: httpUrl,
  name: z.string().min(1).max(LIMITS.fileName.max),
  mimeType: z.string().min(3).max(100),
  sizeBytes: z.number().int().positive().max(LIMITS.fileSizeBytes),
  width: z.number().int().positive().optional(),
  height: z.number().int().positive().optional(),
});

export const sendMessageSchema = z.object({
  body: z.string().trim().min(LIMITS.messageBody.min, "Say something").max(LIMITS.messageBody.max),
  parentId: idSchema.nullable().optional(),
  attachments: z.array(chatAttachmentSchema).max(5).optional(),
  mentions: z.array(idSchema).max(20).optional(),
});

export const editMessageSchema = z.object({
  body: z.string().trim().min(LIMITS.messageBody.min).max(LIMITS.messageBody.max),
});

export const reactionSchema = z.object({ emoji: z.string().min(1).max(16) });

// ---------------------------------------------------------------------------
// Files
// ---------------------------------------------------------------------------

export const signUploadSchema = z.object({
  filename: z.string().min(1).max(LIMITS.fileName.max),
  mimeType: z.string().min(3).max(100),
  sizeBytes: z.number().int().positive().max(LIMITS.fileSizeBytes, "File is too large (15 MB max)"),
});

export const confirmUploadSchema = z.object({
  name: z.string().min(1).max(LIMITS.fileName.max),
  mimeType: z.string().min(3).max(100),
  sizeBytes: z.number().int().positive().max(LIMITS.fileSizeBytes),
  cloudinaryPublicId: z.string().min(1).max(255),
  url: httpUrl,
  width: z.number().int().positive().optional(),
  height: z.number().int().positive().optional(),
  folderId: idSchema.nullable().optional(),
});

export const updateFileSchema = z.object({
  name: z.string().min(1).max(LIMITS.fileName.max).optional(),
  folderId: idSchema.nullable().optional(),
});

export const createFolderSchema = z.object({
  name: z.string().trim().min(1, "Folder name is required").max(LIMITS.fileName.max),
  parentId: idSchema.nullable().optional(),
});

export const updateFolderSchema = z.object({
  name: z.string().trim().min(1).max(LIMITS.fileName.max).optional(),
  parentId: idSchema.nullable().optional(),
});

// ---------------------------------------------------------------------------
// Search
// ---------------------------------------------------------------------------

export const searchSchema = z.object({ q: z.string().trim().min(1).max(100) });

// Inferred input types the web forms use directly.
export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
export type CreateWorkspaceInput = z.infer<typeof createWorkspaceSchema>;
export type UpdateWorkspaceInput = z.infer<typeof updateWorkspaceSchema>;
export type JoinByCodeInput = z.infer<typeof joinByCodeSchema>;
export type CreateBoardInput = z.infer<typeof createBoardSchema>;
export type UpdateBoardInput = z.infer<typeof updateBoardSchema>;
export type SendMessageInput = z.infer<typeof sendMessageSchema>;
export type CreateCommentInput = z.infer<typeof createCommentSchema>;
export type CreateFolderInput = z.infer<typeof createFolderSchema>;
