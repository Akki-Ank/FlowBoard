"use client";

import { UserAvatar } from "@/components/ui/avatar";
import { usePresenceStore } from "@/stores/presence-store";

/** Who else is on this board right now — floating avatar stack, top-right. */
export function PresenceBar() {
  const users = usePresenceStore((state) => state.users);
  const list = Object.values(users);

  if (list.length === 0) return null;

  return (
    <div className="pointer-events-none absolute right-3 top-3 z-10 flex -space-x-2">
      {list.slice(0, 6).map(({ user }) => (
        <div
          key={user.id}
          className="pointer-events-auto rounded-full border-2 shadow-sm"
          style={{ borderColor: user.color }}
          title={user.name}
        >
          <UserAvatar user={user} className="size-8" />
        </div>
      ))}
      {list.length > 6 ? (
        <div className="flex size-8 items-center justify-center rounded-full border-2 border-background bg-muted text-xs font-medium shadow-sm">
          +{list.length - 6}
        </div>
      ) : null}
    </div>
  );
}
