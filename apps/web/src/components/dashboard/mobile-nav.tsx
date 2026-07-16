"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Archive, Clock, Menu, Star, Trash2 } from "lucide-react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/common/logo";
import { cn } from "@/lib/utils";
import { useState } from "react";

const PIN_ICON_PATH = "M16 3l5 5-5.5 5.5L17 16l-5 5-1-5-5.5.5L11 11 6 6l5-1 3-2z";

const SECTIONS = [
  { key: "recent", label: "Recent", icon: Clock },
  { key: "pinned", label: "Pinned", icon: null },
  { key: "favorites", label: "Favorites", icon: Star },
  { key: "archived", label: "Archived", icon: Archive },
  { key: "trash", label: "Trash", icon: Trash2 },
] as const;

export function MobileNav() {
  const [open, setOpen] = useState(false);
  const searchParams = useSearchParams();
  const activeSection = searchParams.get("section") ?? "recent";

  return (
    <>
      <Button variant="ghost" size="icon" className="lg:hidden" aria-label="Open menu" onClick={() => setOpen(true)}>
        <Menu className="size-5" />
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-xs p-4">
          <DialogTitle className="sr-only">Navigation</DialogTitle>
          <div className="mb-4 px-1">
            <Logo />
          </div>
          <nav className="flex flex-col gap-0.5">
            {SECTIONS.map((section) => {
              const Icon = section.icon;
              const isActive = activeSection === section.key;
              return (
                <Link
                  key={section.key}
                  href={`/dashboard?section=${section.key}`}
                  onClick={() => setOpen(false)}
                  className={cn(
                    "flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors",
                    isActive ? "bg-accent text-accent-foreground" : "text-muted-foreground hover:bg-muted/60",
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
        </DialogContent>
      </Dialog>
    </>
  );
}
