"use client";

import { use, type ReactNode } from "react";
import Link from "next/link";
import { AlertTriangle, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { WorkspaceHeader } from "@/components/workspace/workspace-header";
import { WorkspaceNav } from "@/components/workspace/workspace-nav";
import { useWorkspace } from "@/hooks/use-workspace";

export default function WorkspaceLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ workspaceId: string }>;
}) {
  const { workspaceId } = use(params);
  const { data: workspace, isLoading, isError } = useWorkspace(workspaceId);

  if (isLoading) {
    return (
      <div className="flex flex-1 items-center justify-center">
        <Loader2 className="size-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (isError || !workspace) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-3 text-center">
        <AlertTriangle className="size-8 text-muted-foreground" />
        <div>
          <h2 className="font-medium">Workspace not found</h2>
          <p className="mt-1 text-sm text-muted-foreground">It may have been deleted, or you don&rsquo;t have access.</p>
        </div>
        <Button asChild>
          <Link href="/dashboard">Back to dashboard</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col overflow-hidden">
      <WorkspaceHeader workspace={workspace} />
      <WorkspaceNav workspaceId={workspaceId} role={workspace.myRole} />
      <div className="flex flex-1 flex-col overflow-hidden">{children}</div>
    </div>
  );
}
