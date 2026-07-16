"use client";

import { Suspense, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { AnimatePresence } from "framer-motion";
import { Archive, Clock, Star, Trash2 } from "lucide-react";
import type { BoardTemplate, WorkspaceSummary } from "@flowboard/shared";
import { Topbar } from "@/components/dashboard/topbar";
import { WorkspaceCard } from "@/components/dashboard/workspace-card";
import { WorkspaceCardSkeleton } from "@/components/dashboard/workspace-card-skeleton";
import { EmptyState } from "@/components/dashboard/empty-state";
import { TemplatesRow } from "@/components/dashboard/templates-row";
import { CreateWorkspaceDialog } from "@/components/dashboard/create-workspace-dialog";
import { JoinWorkspaceDialog } from "@/components/dashboard/join-workspace-dialog";
import { useWorkspaces } from "@/hooks/use-workspaces";

type Section = "recent" | "pinned" | "favorites" | "archived" | "trash";

const SECTION_META: Record<Section, { title: string; icon: typeof Clock; empty: string }> = {
  recent: { title: "Recent workspaces", icon: Clock, empty: "Create your first workspace to get started." },
  pinned: { title: "Pinned", icon: Clock, empty: "Pin a workspace to keep it close at hand." },
  favorites: { title: "Favorites", icon: Star, empty: "Star a workspace to favorite it." },
  archived: { title: "Archived", icon: Archive, empty: "Archived workspaces show up here." },
  trash: { title: "Trash", icon: Trash2, empty: "Deleted workspaces are kept here for 30 days." },
};

function DashboardContent() {
  const searchParams = useSearchParams();
  const section = (searchParams.get("section") as Section | null) ?? "recent";
  const meta = SECTION_META[section];

  const serverFilter = section === "archived" ? "archived" : section === "trash" ? "trash" : "active";
  const { data: workspaces, isLoading } = useWorkspaces(serverFilter);

  const filtered = useMemo<WorkspaceSummary[]>(() => {
    if (!workspaces) return [];
    if (section === "pinned") return workspaces.filter((w) => w.pinned);
    if (section === "favorites") return workspaces.filter((w) => w.favorited);
    return workspaces;
  }, [workspaces, section]);

  const [createOpen, setCreateOpen] = useState(false);
  const [joinOpen, setJoinOpen] = useState(false);
  const [pendingTemplate, setPendingTemplate] = useState<BoardTemplate | null>(null);

  return (
    <>
      <Topbar title={meta.title} onCreateWorkspace={() => setCreateOpen(true)} onJoinWorkspace={() => setJoinOpen(true)} />

      <main className="flex-1 overflow-y-auto p-4 sm:p-6">
        {section === "recent" ? (
          <section className="mb-8">
            <h2 className="mb-3 text-sm font-semibold text-muted-foreground">Start from a template</h2>
            <TemplatesRow
              onSelect={(template) => {
                setPendingTemplate(template);
                setCreateOpen(true);
              }}
            />
          </section>
        ) : null}

        {isLoading ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {Array.from({ length: 8 }).map((_, index) => (
              <WorkspaceCardSkeleton key={index} />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={meta.icon}
            title={`No workspaces in ${meta.title.toLowerCase()}`}
            description={meta.empty}
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            <AnimatePresence>
              {filtered.map((workspace, index) => (
                <WorkspaceCard key={workspace.id} workspace={workspace} index={index} />
              ))}
            </AnimatePresence>
          </div>
        )}
      </main>

      <CreateWorkspaceDialog
        open={createOpen}
        onOpenChange={(open) => {
          setCreateOpen(open);
          if (!open) setPendingTemplate(null);
        }}
        initialTemplate={pendingTemplate}
      />
      <JoinWorkspaceDialog open={joinOpen} onOpenChange={setJoinOpen} />
    </>
  );
}

export default function DashboardPage() {
  return (
    <Suspense fallback={null}>
      <DashboardContent />
    </Suspense>
  );
}
