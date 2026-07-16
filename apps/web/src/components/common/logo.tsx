import Link from "next/link";
import { cn } from "@/lib/utils";

/** FlowBoard brand mark — an aurora "flow ribbon" in a rounded square. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        "relative inline-flex size-7 items-center justify-center overflow-hidden rounded-[9px]",
        "bg-[linear-gradient(135deg,var(--aurora-a),var(--aurora-b)_60%,var(--aurora-c))]",
        className,
      )}
    >
      <svg viewBox="0 0 24 24" fill="none" className="size-4/6 text-white">
        <path
          d="M3 15c3.5 0 4.5-6 8-6s4.5 6 8 6"
          stroke="currentColor"
          strokeWidth="2.6"
          strokeLinecap="round"
        />
        <path
          d="M3 9c3.5 0 4.5 6 8 6s4.5-6 8-6"
          stroke="currentColor"
          strokeWidth="2.6"
          strokeLinecap="round"
          opacity="0.55"
        />
      </svg>
    </span>
  );
}

export function Logo({ className, href = "/" }: { className?: string; href?: string }) {
  return (
    <Link
      href={href}
      className={cn("inline-flex items-center gap-2 font-display text-lg font-bold tracking-tight", className)}
    >
      <LogoMark />
      FlowBoard
    </Link>
  );
}
