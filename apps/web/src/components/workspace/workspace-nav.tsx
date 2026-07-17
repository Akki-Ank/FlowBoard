"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { can, type Role } from "@flowboard/shared";
import { cn } from "@/lib/utils";

interface WorkspaceNavProps {
  workspaceId: string;
  role: Role;
}

export function WorkspaceNav({ workspaceId, role }: WorkspaceNavProps) {
  const pathname = usePathname();
  const base = `/w/${workspaceId}`;

  const tabs = [
    { href: base, label: "Boards", match: (p: string) => p === base },
    { href: `${base}/chat`, label: "Chat", match: (p: string) => p.startsWith(`${base}/chat`) },
    { href: `${base}/files`, label: "Files", match: (p: string) => p.startsWith(`${base}/files`) },
    { href: `${base}/members`, label: "Members", match: (p: string) => p.startsWith(`${base}/members`) },
    ...(can(role, "workspace.editSettings")
      ? [{ href: `${base}/settings`, label: "Settings", match: (p: string) => p.startsWith(`${base}/settings`) }]
      : []),
  ];

  return (
    <nav className="flex gap-1 border-b px-4 sm:px-6">
      {tabs.map((tab) => {
        const active = tab.match(pathname);
        return (
          <Link
            key={tab.href}
            href={tab.href}
            className={cn(
              "relative px-3 py-3 text-sm font-medium transition-colors",
              active ? "text-foreground" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {tab.label}
            {active ? <span className="absolute inset-x-3 -bottom-px h-0.5 rounded-full bg-primary" /> : null}
          </Link>
        );
      })}
    </nav>
  );
}
