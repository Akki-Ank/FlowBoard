"use client";

import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { api } from "@/lib/api";

function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function ExportMenu({ boardId, title, getPngDataUrl }: { boardId: string; title: string; getPngDataUrl: () => string | null }) {
  const safeName = title.replace(/[^\w\- ]/g, "") || "board";

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon-sm" title="Export" aria-label="Export">
          <Download className="size-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem
          onSelect={() => {
            const dataUrl = getPngDataUrl();
            if (!dataUrl) return;
            const a = document.createElement("a");
            a.href = dataUrl;
            a.download = `${safeName}.png`;
            a.click();
          }}
        >
          Export as PNG
        </DropdownMenuItem>
        <DropdownMenuItem
          onSelect={() => {
            void api.get(`/boards/${boardId}/export`).then(({ data }) => {
              const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
              downloadBlob(blob, `${safeName}.flowboard.json`);
            });
          }}
        >
          Export as JSON
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
