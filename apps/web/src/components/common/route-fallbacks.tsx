"use client";

import Link from "next/link";
import { AlertTriangle, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/dashboard/empty-state";
import { cn } from "@/utils";

interface RouteErrorViewProps {
  title?: string;
  description: string;
  homeHref?: string;
  homeLabel?: string;
  fullScreen?: boolean;
  onRetry: () => void;
}

export function RouteErrorView({
  title = "Something went wrong",
  description,
  homeHref = "/",
  homeLabel = "Go home",
  fullScreen = false,
  onRetry,
}: RouteErrorViewProps) {
  return (
    <div className={cn("flex items-center justify-center p-6", fullScreen ? "min-h-dvh" : "flex-1")}>
      <EmptyState
        icon={AlertTriangle}
        title={title}
        description={description}
        className="border-none"
        action={
          <div className="flex gap-2">
            <Button onClick={onRetry}>Try again</Button>
            <Button variant="outline" asChild>
              <Link href={homeHref}>{homeLabel}</Link>
            </Button>
          </div>
        }
      />
    </div>
  );
}

export function RouteLoadingView({ fullScreen = false }: { fullScreen?: boolean }) {
  return (
    <div className={cn("flex items-center justify-center", fullScreen ? "min-h-dvh" : "flex-1")}>
      <Loader2 className="size-6 animate-spin text-muted-foreground" />
    </div>
  );
}
