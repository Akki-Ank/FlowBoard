"use client";

import { useEffect } from "react";
import { useUiStore } from "@/stores/ui-store";

/** Global ⌘K / Ctrl+K to toggle the command palette from anywhere in the app shell. */
export function useCommandPaletteShortcut(): void {
  const setOpen = useUiStore((state) => state.setCommandPaletteOpen);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key.toLowerCase() === "k" && (event.metaKey || event.ctrlKey)) {
        event.preventDefault();
        setOpen(true);
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [setOpen]);
}
