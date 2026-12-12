"use client";

import { use, useState } from "react";
import { LayoutGrid, Plus } from "lucide-react";
import { can } from "@flowboard/shared";
import { toast } from "sonner";
import { EmptyState } from "@/components/dashboard/empty-state";
import { WorkspaceCardSkeleton } from "@/components/dashboard/workspace-card-skeleton";
import { Button } from "@/components/ui/button";
import { BoardCard } from "@/components/workspace/board-card";
import { CreateBoardDialog } from "@/components/workspace/create-board-dialog";
import { useDuplicateBoard, useTrashBoard, useWorkspaceBoards } from "@/hooks/use-boards";
import { useWorkspace } from "@/hooks/use-workspace";
import { apiErrorMessage } from "@/services/api";

export default function WorkspaceBoardsPage({
  params,
}: {
  params: Promise<{ workspaceId: string }>;
}) {
  const { workspaceId } = use(params);
  const { data: workspace } = useWorkspace(workspaceId);
  const { data: boards, isLoading } = useWorkspaceBoards(workspaceId);
  const duplicateBoard = useDuplicateBoard(workspaceId);
  const trashBoard = useTrashBoard(workspaceId);
  const [createOpen, setCreateOpen] = useState(false);

  if (!workspace) return null;
  const canEdit = can(workspace.myRole, "board.create");

  const onDuplicate = async (boardId: string): Promise<void> => {
    try {
      await duplicateBoard.mutateAsync(boardId);
      toast.success("Board duplicated");
    } catch (error) {
      toast.error(apiErrorMessage(error));
    }
  };

  const onDelete = async (boardId: string): Promise<void> => {
    try {
      await trashBoard.mutateAsync(boardId);
      toast.success("Board moved to trash");
    } catch (error) {
      toast.error(apiErrorMessage(error));
    }
  };

  return (
    <main className="flex-1 overflow-y-auto p-4 sm:p-6">
      <div className="mb-5 flex items-center justify-between">
        <h2 className="text-sm font-semibold text-muted-foreground">Boards</h2>
        {canEdit ? (
          <Button size="sm" variant="aurora" onClick={() => setCreateOpen(true)}>
            <Plus className="size-4" />
            New board
          </Button>
        ) : null}
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 6 }).map((_, index) => (
            <WorkspaceCardSkeleton key={index} />
          ))}
        </div>
      ) : !boards || boards.length === 0 ? (
        <EmptyState
          icon={LayoutGrid}
          title="No boards yet"
          description={
            canEdit
              ? "Create your first board to start sketching ideas together."
              : "Ask an editor to create the first board."
          }
          action={
            canEdit ? (
              <Button size="sm" onClick={() => setCreateOpen(true)}>
                <Plus className="size-4" />
                New board
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {boards.map((board, index) => (
            <BoardCard
              key={board.id}
              board={board}
              index={index}
              canEdit={canEdit}
              onDuplicate={onDuplicate}
              onDelete={onDelete}
            />
          ))}
        </div>
      )}

      <CreateBoardDialog workspaceId={workspaceId} open={createOpen} onOpenChange={setCreateOpen} />
    </main>
  );
}
