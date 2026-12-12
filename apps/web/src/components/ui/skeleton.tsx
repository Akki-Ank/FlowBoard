import { cn } from "@/utils";

/** Branded skeleton block — shimmering placeholder for loading states. */
function Skeleton({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div aria-hidden className={cn("skeleton-shimmer rounded-lg", className)} {...props} />;
}

export { Skeleton };
