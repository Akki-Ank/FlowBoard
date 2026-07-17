"use client";

import { Crown } from "lucide-react";
import { assignableRoles, canManageRole, ROLES, type Role, type WorkspaceMemberInfo } from "@flowboard/shared";
import { UserAvatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

interface MemberRowProps {
  member: WorkspaceMemberInfo;
  isSelf: boolean;
  actorRole: Role;
  onChangeRole: (role: Role) => void;
  onRemove: () => void;
}

export function MemberRow({ member, isSelf, actorRole, onChangeRole, onRemove }: MemberRowProps) {
  const canManage = !isSelf && canManageRole(actorRole, member.role);
  const assignable = assignableRoles(actorRole);

  return (
    <div className="flex items-center justify-between gap-3 border-b py-3 last:border-b-0">
      <div className="flex min-w-0 items-center gap-3">
        <span className="relative">
          <UserAvatar user={member.user} />
          {member.online ? (
            <span className="absolute -right-0.5 -bottom-0.5 size-2.5 rounded-full border-2 border-card bg-[var(--aurora-c)]" />
          ) : null}
        </span>
        <div className="min-w-0">
          <p className="truncate text-sm font-medium">
            {member.user.name} {isSelf ? <span className="text-muted-foreground">(you)</span> : null}
          </p>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        {member.role === "OWNER" ? (
          <Badge variant="accent" className="gap-1">
            <Crown className="size-3" />
            Owner
          </Badge>
        ) : canManage && assignable.length > 0 ? (
          <Select value={member.role} onValueChange={(value) => onChangeRole(value as Role)}>
            <SelectTrigger className="h-8 w-28 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {ROLES.filter((role) => role !== "OWNER").map((role) => (
                <SelectItem key={role} value={role} disabled={!assignable.includes(role) && role !== member.role}>
                  {role.charAt(0) + role.slice(1).toLowerCase()}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        ) : (
          <Badge variant="secondary">{member.role.charAt(0) + member.role.slice(1).toLowerCase()}</Badge>
        )}

        {canManage || isSelf ? (
          <Button variant="ghost" size="sm" className="text-muted-foreground" onClick={onRemove}>
            {isSelf ? "Leave" : "Remove"}
          </Button>
        ) : null}
      </div>
    </div>
  );
}
