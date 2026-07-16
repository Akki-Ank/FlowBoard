import { Skeleton } from "@/components/ui/skeleton";

export function WorkspaceCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-2xl border bg-card shadow-sm">
      <Skeleton className="h-16 w-full rounded-none" />
      <div className="p-4">
        <Skeleton className="-mt-9 mb-2 size-12 rounded-xl border-4 border-card" />
        <Skeleton className="h-4 w-2/3 rounded" />
        <Skeleton className="mt-2 h-3 w-1/2 rounded" />
        <div className="mt-4 flex items-center justify-between">
          <Skeleton className="h-6 w-16 rounded-full" />
          <Skeleton className="h-3 w-10 rounded" />
        </div>
      </div>
    </div>
  );
}
