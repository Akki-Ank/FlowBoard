"use client";

/**
 * Global ⌘K search across workspaces, boards, and members.
 */
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Building2, FileText, Users } from "lucide-react";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { useSearch } from "@/hooks/use-search";
import { useUiStore } from "@/stores/ui-store";

export function CommandPalette() {
  const open = useUiStore((state) => state.commandPaletteOpen);
  const setOpen = useUiStore((state) => state.setCommandPaletteOpen);
  const [query, setQuery] = useState("");
  const { data: results, isFetching } = useSearch(query);
  const router = useRouter();

  const go = (path: string): void => {
    setOpen(false);
    setQuery("");
    router.push(path);
  };

  const hasResults =
    results && (results.workspaces.length > 0 || results.boards.length > 0 || results.members.length > 0);

  return (
    <CommandDialog open={open} onOpenChange={setOpen}>
      <CommandInput
        placeholder="Search workspaces, boards, people…"
        value={query}
        onValueChange={setQuery}
        // eslint-disable-next-line jsx-a11y/no-autofocus -- this is a modal launched by explicit user action (⌘K); focusing the search field is the expected behavior
        autoFocus
      />
      <CommandList>
        {query.trim().length === 0 ? (
          <CommandEmpty>Start typing to search FlowBoard.</CommandEmpty>
        ) : isFetching ? (
          <CommandEmpty>Searching…</CommandEmpty>
        ) : !hasResults ? (
          <CommandEmpty>No results for &ldquo;{query}&rdquo;.</CommandEmpty>
        ) : (
          <>
            {results.workspaces.length > 0 ? (
              <CommandGroup heading="Workspaces">
                {results.workspaces.map((workspace) => (
                  <CommandItem key={workspace.id} value={workspace.id} onSelect={() => go(`/w/${workspace.id}`)}>
                    <Building2 />
                    <span>{workspace.name}</span>
                  </CommandItem>
                ))}
              </CommandGroup>
            ) : null}
            {results.boards.length > 0 ? (
              <CommandGroup heading="Boards">
                {results.boards.map((board) => (
                  <CommandItem key={board.id} value={board.id} onSelect={() => go(`/b/${board.id}`)}>
                    <FileText />
                    <span>{board.title}</span>
                    <span className="ml-auto text-xs text-muted-foreground">{board.workspaceName}</span>
                  </CommandItem>
                ))}
              </CommandGroup>
            ) : null}
            {results.members.length > 0 ? (
              <CommandGroup heading="People">
                {results.members.map((member) => (
                  <CommandItem
                    key={`${member.workspaceId}-${member.id}`}
                    value={`${member.id}-${member.workspaceId}`}
                    onSelect={() => go(`/w/${member.workspaceId}/members`)}
                  >
                    <Users />
                    <span>{member.name}</span>
                    <span className="ml-auto text-xs text-muted-foreground">{member.workspaceName}</span>
                  </CommandItem>
                ))}
              </CommandGroup>
            ) : null}
          </>
        )}
      </CommandList>
    </CommandDialog>
  );
}
