/**
 * Role-based access control — the single permission matrix used by API
 * middleware (enforcement) and web UI (affordances). See docs/PRD.md §4.2.
 */
import type { Role } from "../constants/index.js";

/** Higher number = more power. */
const ROLE_WEIGHT: Record<Role, number> = {
  OWNER: 5,
  ADMIN: 4,
  EDITOR: 3,
  VIEWER: 2,
  GUEST: 1,
};

export type Permission =
  | "workspace.delete"
  | "workspace.transferOwnership"
  | "workspace.editSettings"
  | "workspace.manageMembers"
  | "workspace.manageRoles"
  | "workspace.rotateJoinCode"
  | "board.create"
  | "board.edit"
  | "board.delete"
  | "canvas.edit"
  | "chat.send"
  | "chat.moderate"
  | "comment.create"
  | "comment.resolve"
  | "file.upload"
  | "file.manage"
  | "content.view";

/** Minimum role required for each permission. */
const MINIMUM_ROLE: Record<Permission, Role> = {
  "workspace.delete": "OWNER",
  "workspace.transferOwnership": "OWNER",
  "workspace.editSettings": "ADMIN",
  "workspace.manageMembers": "ADMIN",
  "workspace.manageRoles": "ADMIN",
  "workspace.rotateJoinCode": "ADMIN",
  "board.create": "EDITOR",
  "board.edit": "EDITOR",
  "board.delete": "EDITOR",
  "canvas.edit": "EDITOR",
  "chat.send": "VIEWER",
  "chat.moderate": "EDITOR",
  "comment.create": "VIEWER",
  "comment.resolve": "EDITOR",
  "file.upload": "EDITOR",
  "file.manage": "EDITOR",
  "content.view": "GUEST",
};

/** True when `role` grants `permission`. */
export function can(role: Role, permission: Permission): boolean {
  return ROLE_WEIGHT[role] >= ROLE_WEIGHT[MINIMUM_ROLE[permission]];
}

/** True when `role` is at least as powerful as `minimum`. */
export function roleAtLeast(role: Role, minimum: Role): boolean {
  return ROLE_WEIGHT[role] >= ROLE_WEIGHT[minimum];
}

/**
 * Whether `actor` may change `target`'s role. Admins manage roles below
 * admin; only the owner touches admins. Nobody assigns or edits OWNER —
 * that goes through ownership transfer.
 */
export function canManageRole(actor: Role, target: Role): boolean {
  if (target === "OWNER") return false;
  if (actor === "OWNER") return true;
  return actor === "ADMIN" && ROLE_WEIGHT[target] < ROLE_WEIGHT.ADMIN;
}

/** Roles an actor may assign to others. */
export function assignableRoles(actor: Role): Role[] {
  if (actor === "OWNER") return ["ADMIN", "EDITOR", "VIEWER", "GUEST"];
  if (actor === "ADMIN") return ["EDITOR", "VIEWER", "GUEST"];
  return [];
}
