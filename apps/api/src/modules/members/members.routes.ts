/**
 * Member management routes — docs/API.md §Members. Mounted at
 * /workspaces/:workspaceId/members (mergeParams carries the id through).
 */
import { Router } from "express";
import { transferOwnershipSchema, updateMemberRoleSchema } from "@flowboard/shared";
import { requireAuth, callerId } from "../../middleware/auth";
import { membership, requireWorkspace } from "../../middleware/rbac";
import { validate } from "../../middleware/validate";
import * as service from "./members.service";

export const membersRouter: Router = Router({ mergeParams: true });
membersRouter.use(requireAuth);

membersRouter.get("/", requireWorkspace("content.view"), async (req, res) => {
  res.json({ members: await service.listMembers(membership(req).workspaceId) });
});

membersRouter.patch(
  "/:targetUserId",
  requireWorkspace("workspace.manageRoles"),
  validate(updateMemberRoleSchema),
  async (req, res) => {
    const ctx = membership(req);
    await service.changeRole(
      callerId(req),
      ctx.role,
      ctx.workspaceId,
      req.params.targetUserId as string,
      req.body.role,
    );
    res.json({ ok: true });
  },
);

// Self-removal (leaving) needs only view rights; removing others needs manage rights.
membersRouter.delete("/:targetUserId", requireWorkspace("content.view"), async (req, res) => {
  const ctx = membership(req);
  await service.removeMember(callerId(req), ctx.role, ctx.workspaceId, req.params.targetUserId as string);
  res.json({ ok: true });
});

membersRouter.post(
  "/transfer-ownership",
  requireWorkspace("workspace.transferOwnership"),
  validate(transferOwnershipSchema),
  async (req, res) => {
    await service.transferOwnership(callerId(req), membership(req).workspaceId, req.body.userId);
    res.json({ ok: true });
  },
);
