"use client";

import { Plus, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/common/theme-toggle";
import { MobileNav } from "./mobile-nav";
import { NotificationsPopover } from "./notifications-popover";
import { UserMenu } from "./user-menu";

interface TopbarProps {
  title: string;
  onCreateWorkspace: () => void;
  onJoinWorkspace: () => void;
}

export function Topbar({ title, onCreateWorkspace, onJoinWorkspace }: TopbarProps) {
  return (
    <header className="flex h-16 shrink-0 items-center justify-between border-b px-4 sm:px-6">
      <div className="flex items-center gap-2">
        <MobileNav />
        <h1 className="font-display text-lg font-semibold">{title}</h1>
      </div>
      <div className="flex items-center gap-1.5">
        <Button variant="ghost" size="sm" onClick={onJoinWorkspace}>
          <UserPlus className="size-4" />
          <span className="hidden sm:inline">Join</span>
        </Button>
        <Button size="sm" variant="aurora" onClick={onCreateWorkspace}>
          <Plus className="size-4" />
          New workspace
        </Button>
        <ThemeToggle />
        <NotificationsPopover />
        <UserMenu />
      </div>
    </header>
  );
}
