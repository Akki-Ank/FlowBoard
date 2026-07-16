"use client";

import { Suspense, type ReactNode } from "react";
import { Sidebar } from "@/components/dashboard/sidebar";
import { CommandPalette } from "@/components/dashboard/command-palette";
import { useRequireAuth } from "@/hooks/use-auth-flows";
import { useSocketConnection } from "@/hooks/use-socket-connection";
import { useCommandPaletteShortcut } from "@/hooks/use-command-palette-shortcut";

export default function AppLayout({ children }: { children: ReactNode }) {
  const { status } = useRequireAuth();
  useSocketConnection();
  useCommandPaletteShortcut();

  if (status !== "authenticated") return null;

  return (
    <div className="flex h-dvh overflow-hidden bg-background">
      <Suspense fallback={null}>
        <Sidebar />
      </Suspense>
      <div className="flex min-w-0 flex-1 flex-col">{children}</div>
      <CommandPalette />
    </div>
  );
}
