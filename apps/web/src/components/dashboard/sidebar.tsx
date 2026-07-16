"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Archive, Clock, Search, Star, Trash2 } from "lucide-react";
import { Logo } from "@/components/common/logo";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useUiStore } from "@/stores/ui-store";

const PIN_ICON_PATH = "M16 3l5 5-5.5 5.5L17 16l-5 5-1-5-5.5.5L11 11 6 6l5-1 3-2z";

const SECTIONS = [
  { key: "recent", label: "Recent", icon: Clock },
  { key: "pinned", label: "Pinned", icon: null },
  { key: "favorites", label: "Favorites", icon: Star },
  { key: "archived", label: "Archived", icon: Archive },
  { key: "trash", label: "Trash", icon: Trash2 },
] as const;

export function Sidebar() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const activeSection = searchParams.get("section") ?? "recent";
  const setCommandPaletteOpen = useUiStore((state) => state.setCommandPaletteOpen);

  return (
    <aside className="hidden w-60 shrink-0 flex-col border-r bg-card/40 p-4 lg:flex">
      <div className="mb-6 px-1">
        <Logo />
      </div>

      <Button
        variant="outline"
        className="mb-4 justify-start text-muted-foreground"
        onClick={() => setCommandPaletteOpen(true)}
      >
        <Search className="size-4" />
        Search…
        <kbd className="ml-auto rounded border bg-muted px-1.5 py-0.5 font-mono text-[10px]">⌘K</kbd>
      </Button>

      <nav className="flex flex-col gap-0.5">
        {SECTIONS.map((section) => {
          const Icon = section.icon;
          const isActive = pathname === "/dashboard" && activeSection === section.key;
          return (
            <Link
              key={section.key}
              href={`/dashboard?section=${section.key}`}
              className={cn(
                "flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors",
                isActive ? "bg-accent text-accent-foreground" : "text-muted-foreground hover:bg-muted/60 hover:text-foreground",
              )}
            >
              {Icon ? (
                <Icon className="size-4" />
              ) : (
                <svg viewBox="0 0 24 24" className="size-4 fill-current">
                  <path d={PIN_ICON_PATH} />
                </svg>
              )}
              {section.label}
            </Link>
          );
        })}
      </nav>

      <div className="mt-auto px-1 pt-4 text-[11px] text-muted-foreground/70">
        <p>FlowBoard</p>
      </div>
    </aside>
  );
}
