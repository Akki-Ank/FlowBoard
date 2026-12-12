"use client";

import { Suspense, use, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ChevronRight, FolderOpen, FolderPlus, Loader2, Upload } from "lucide-react";
import { toast } from "sonner";
import { can } from "@flowboard/shared";
import { EmptyState } from "@/components/dashboard/empty-state";
import { CreateFolderDialog } from "@/components/files/create-folder-dialog";
import { FileAssetTile, FolderTile } from "@/components/files/file-tile";
import { Button } from "@/components/ui/button";
import {
  useConfirmUpload,
  useDeleteFile,
  useDeleteFolder,
  useFolderContents,
} from "@/hooks/use-files";
import { useWorkspace } from "@/hooks/use-workspace";
import { apiErrorMessage, filesApi } from "@/services/api";

function FilesContent({ workspaceId }: { workspaceId: string }) {
  const { data: workspace } = useWorkspace(workspaceId);
  const router = useRouter();
  const searchParams = useSearchParams();
  const folderId = searchParams.get("folder");

  const { data, isLoading } = useFolderContents(workspaceId, folderId);
  const confirmUpload = useConfirmUpload(workspaceId, folderId);
  const deleteFolder = useDeleteFolder(workspaceId, folderId);
  const deleteFile = useDeleteFile(workspaceId, folderId);
  const [createFolderOpen, setCreateFolderOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!workspace) return null;
  const canManage = can(workspace.myRole, "file.manage");

  const navigateTo = (id: string | null): void => {
    router.push(id ? `?folder=${id}` : "?");
  };

  const uploadFiles = async (files: FileList | File[]): Promise<void> => {
    setUploading(true);
    let blocked = false;
    for (const file of Array.from(files)) {
      try {
        const upload = await filesApi.signUpload(workspaceId, file);
        const result = await filesApi.uploadToCloudinary(file, upload);
        await confirmUpload.mutateAsync({
          name: file.name,
          mimeType: file.type || "application/octet-stream",
          sizeBytes: file.size,
          cloudinaryPublicId: upload.publicId,
          url: result.url,
          width: result.width,
          height: result.height,
        });
      } catch (error) {
        if (!blocked) {
          toast.error(apiErrorMessage(error));
          blocked = true;
        }
      }
    }
    setUploading(false);
  };

  return (
    <main
      className="flex-1 overflow-y-auto p-4 sm:p-6"
      onDragOver={(event) => {
        event.preventDefault();
        if (canManage) setDragOver(true);
      }}
      onDragLeave={() => setDragOver(false)}
      onDrop={(event) => {
        event.preventDefault();
        setDragOver(false);
        if (canManage && event.dataTransfer.files.length > 0) void uploadFiles(event.dataTransfer.files);
      }}
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 text-sm text-muted-foreground">
          <button onClick={() => navigateTo(null)} className="font-medium hover:text-foreground">
            Files
          </button>
          {data?.breadcrumb.map((crumb) => (
            <span key={crumb.id} className="flex items-center gap-1">
              <ChevronRight className="size-3.5" />
              <button onClick={() => navigateTo(crumb.id)} className="hover:text-foreground">
                {crumb.name}
              </button>
            </span>
          ))}
        </div>

        {canManage ? (
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => setCreateFolderOpen(true)}>
              <FolderPlus className="size-4" />
              New folder
            </Button>
            <Button
              size="sm"
              variant="aurora"
              loading={uploading}
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload className="size-4" />
              Upload
            </Button>
            <input
              ref={fileInputRef}
              type="file"
              multiple
              className="hidden"
              onChange={(event) => {
                if (event.target.files) void uploadFiles(event.target.files);
                event.target.value = "";
              }}
            />
          </div>
        ) : null}
      </div>

      {isLoading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="size-5 animate-spin text-muted-foreground" />
        </div>
      ) : !data || (data.folders.length === 0 && data.files.length === 0) ? (
        <EmptyState
          icon={FolderOpen}
          title="This folder is empty"
          description={
            canManage ? "Drag files in, or use Upload to add your first file." : "No files here yet."
          }
          className={dragOver ? "border-primary bg-accent/40" : undefined}
        />
      ) : (
        <div
          className={`grid grid-cols-2 gap-3 rounded-xl sm:grid-cols-4 lg:grid-cols-6 ${dragOver ? "outline-dashed outline-2 outline-primary" : ""}`}
        >
          {data.folders.map((folder) => (
            <FolderTile
              key={folder.id}
              folder={folder}
              onOpen={() => navigateTo(folder.id)}
              onDelete={() => deleteFolder.mutate(folder.id)}
            />
          ))}
          {data.files.map((file) => (
            <FileAssetTile
              key={file.id}
              file={file}
              onDelete={() => deleteFile.mutate(file.id)}
            />
          ))}
        </div>
      )}

      <CreateFolderDialog
        workspaceId={workspaceId}
        folderId={folderId}
        open={createFolderOpen}
        onOpenChange={setCreateFolderOpen}
      />
    </main>
  );
}

export default function FilesPage({ params }: { params: Promise<{ workspaceId: string }> }) {
  const { workspaceId } = use(params);
  return (
    <Suspense fallback={null}>
      <FilesContent workspaceId={workspaceId} />
    </Suspense>
  );
}
