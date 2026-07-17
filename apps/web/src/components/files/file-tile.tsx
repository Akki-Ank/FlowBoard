"use client";

import { File, FileImage, FileText, Folder, MoreHorizontal, Trash2 } from "lucide-react";
import type { FileAssetInfo, FileFolderInfo } from "@flowboard/shared";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { formatBytes } from "@/lib/utils";

function fileIcon(mimeType: string, className: string) {
  if (mimeType.startsWith("image/")) return <FileImage className={className} />;
  if (mimeType === "application/pdf") return <FileText className={className} />;
  return <File className={className} />;
}

export function FolderTile({ folder, onOpen, onDelete }: { folder: FileFolderInfo; onOpen: () => void; onDelete: () => void }) {
  return (
    <div className="group relative flex flex-col items-center gap-2 rounded-xl border bg-card p-4 transition-colors hover:bg-muted/40">
      <button onClick={onOpen} className="flex flex-col items-center gap-2">
        <Folder className="size-9 fill-muted-foreground/20 text-muted-foreground" />
        <span className="max-w-full truncate text-xs font-medium">{folder.name}</span>
        <span className="text-[10px] text-muted-foreground">{folder.itemCount} items</span>
      </button>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="secondary"
            size="icon-sm"
            className="absolute right-1.5 top-1.5 opacity-0 transition-opacity group-hover:opacity-100"
            aria-label={`Options for ${folder.name}`}
          >
            <MoreHorizontal className="size-3.5" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem destructive onSelect={onDelete}>
            <Trash2 className="size-4" />
            Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}

export function FileAssetTile({ file, onDelete }: { file: FileAssetInfo; onDelete: () => void }) {
  return (
    <div className="group relative flex flex-col items-center gap-2 rounded-xl border bg-card p-4 transition-colors hover:bg-muted/40">
      <a href={file.url} target="_blank" rel="noreferrer" className="flex flex-col items-center gap-2">
        {file.mimeType.startsWith("image/") ? (
          // eslint-disable-next-line @next/next/no-img-element -- arbitrary user-uploaded Cloudinary assets, not a static/optimizable set
          <img src={file.url} alt={file.name} className="size-9 rounded-md object-cover" />
        ) : (
          fileIcon(file.mimeType, "size-9 text-muted-foreground")
        )}
        <span className="max-w-full truncate text-xs font-medium">{file.name}</span>
        <span className="text-[10px] text-muted-foreground">{formatBytes(file.sizeBytes)}</span>
      </a>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="secondary"
            size="icon-sm"
            className="absolute right-1.5 top-1.5 opacity-0 transition-opacity group-hover:opacity-100"
            aria-label={`Options for ${file.name}`}
          >
            <MoreHorizontal className="size-3.5" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem destructive onSelect={onDelete}>
            <Trash2 className="size-4" />
            Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
