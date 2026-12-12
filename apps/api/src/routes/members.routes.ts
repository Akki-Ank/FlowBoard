/**
 * Member management routes mounted at /api/v1/workspaces/:workspaceId/members.
 */
import { Router } from "express";
import { transferOwnershipSchema, updateMemberRoleSchema } from "@flowboard/shared";
import * as controller from "../controllers/members.controller";
import { requireAuth } from "../middleware/auth";
import { requireWorkspace } from "../middleware/rbac";
import { validate } from "../middleware/validate";

export const membersRouter: Router = Router({ mergeParams: true });
membersRouter.use(requireAuth);

membersRouter.get("/", requireWorkspace("content.view"), controller.listMembers);
membersRouter.patch(
  "/:targetUserId",
  requireWorkspace("workspace.manageRoles"),
  validate(updateMemberRoleSchema),
  controller.changeRole,
);
membersRouter.delete("/:targetUserId", requireWorkspace("content.view"), controller.removeMember);
membersRouter.post(
  "/transfer-ownership",
  requireWorkspace("workspace.transferOwnership"),
  validate(transferOwnershipSchema),
  controller.transferOwnership,
);
