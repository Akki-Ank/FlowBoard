"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import type { WorkspaceDetail } from "@flowboard/shared";
import { ThemeToggle } from "@/components/common/theme-toggle";
import { NotificationsPopover } from "@/components/dashboard/notifications-popover";
import { UserMenu } from "@/components/dashboard/user-menu";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export function WorkspaceHeader({ workspace }: { workspace: WorkspaceDetail }) {
  return (
    <header className="flex h-16 shrink-0 items-center justify-between px-4 sm:px-6">
      <div className="flex min-w-0 items-center gap-3">
        <Button variant="ghost" size="icon" asChild>
          <Link href="/dashboard" aria-label="Back to dashboard">
            <ArrowLeft className="size-4" />
          </Link>
        </Button>
        <span
          className="flex size-8 shrink-0 items-center justify-center rounded-lg text-base"
          style={{ backgroundColor: `${workspace.themeColor}22` }}
        >
          {workspace.icon}
        </span>
        <h1 className="truncate font-display text-base font-semibold">{workspace.name}</h1>
        <Badge variant="secondary" className="hidden sm:inline-flex">
          {workspace.myRole.charAt(0) + workspace.myRole.slice(1).toLowerCase()}
        </Badge>
      </div>
      <div className="flex items-center gap-1.5">
        <ThemeToggle />
        <NotificationsPopover />
        <UserMenu />
      </div>
    </header>
  );
}
