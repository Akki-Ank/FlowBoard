"use client";

import { use, useState } from "react";
import { Crown, Loader2 } from "lucide-react";
import { can, type Role } from "@flowboard/shared";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { InvitePanel } from "@/components/workspace/invite-panel";
import { MemberRow } from "@/components/workspace/member-row";
import { TransferOwnershipDialog } from "@/components/workspace/transfer-ownership-dialog";
import { useWorkspace } from "@/hooks/use-workspace";
import { useChangeRole, useMembers, useRemoveMember } from "@/hooks/use-members";
import { apiErrorMessage } from "@/services/api";
import { useAuthStore } from "@/stores/auth-store";

export default function MembersPage({ params }: { params: Promise<{ workspaceId: string }> }) {
  const { workspaceId } = use(params);
  const { data: workspace } = useWorkspace(workspaceId);
  const { data: members, isLoading } = useMembers(workspaceId);
  const changeRole = useChangeRole(workspaceId);
  const removeMember = useRemoveMember(workspaceId);
  const currentUser = useAuthStore((state) => state.user);
  const [transferOpen, setTransferOpen] = useState(false);

  if (!workspace) return null;

  const isAdmin = can(workspace.myRole, "workspace.manageMembers");

  const onChangeRole = async (userId: string, role: Role): Promise<void> => {
    try {
      await changeRole.mutateAsync({ userId, role });
    } catch (error) {
      toast.error(apiErrorMessage(error));
    }
  };

  const onRemove = async (userId: string, isSelf: boolean): Promise<void> => {
    try {
      await removeMember.mutateAsync(userId);
      toast.success(isSelf ? "You left the workspace" : "Member removed");
    } catch (error) {
      toast.error(apiErrorMessage(error));
    }
  };

  return (
    <main className="flex-1 overflow-y-auto p-4 sm:p-6">
      <div className="mx-auto max-w-2xl space-y-6">
        {isAdmin ? <InvitePanel workspace={workspace} /> : null}

        <div className="rounded-2xl border bg-card p-5">
          <div className="mb-2 flex items-center justify-between">
            <h3 className="font-medium">
              Members {members ? <span className="text-muted-foreground">({members.length})</span> : null}
            </h3>
            {workspace.myRole === "OWNER" ? (
              <Button variant="ghost" size="sm" onClick={() => setTransferOpen(true)}>
                <Crown className="size-3.5" />
                Transfer ownership
              </Button>
            ) : null}
          </div>

          {isLoading ? (
            <div className="flex justify-center py-8">
              <Loader2 className="size-5 animate-spin text-muted-foreground" />
            </div>
          ) : (
            <div>
              {members?.map((member) => (
                <MemberRow
                  key={member.user.id}
                  member={member}
                  isSelf={member.user.id === currentUser?.id}
                  actorRole={workspace.myRole}
                  onChangeRole={(role) => onChangeRole(member.user.id, role)}
                  onRemove={() => onRemove(member.user.id, member.user.id === currentUser?.id)}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {members ? (
        <TransferOwnershipDialog
          workspaceId={workspaceId}
          members={members}
          open={transferOpen}
          onOpenChange={setTransferOpen}
        />
      ) : null}
    </main>
  );
}
