"use client";

import { Group, Label, Tag, Text as KonvaText, Path } from "react-konva";
import { usePresenceStore } from "@/stores/presence-store";

const CURSOR_PATH = "M0 0 L0 16 L4.5 12.5 L7.5 18.5 L10 17.2 L7 11.2 L12 11 Z";

/** Remote collaborators' pointers, drawn in board space so they pan/zoom with the canvas. */
export function CursorsLayer() {
  const cursors = usePresenceStore((state) => state.cursors);
  const users = usePresenceStore((state) => state.users);

  return (
    <>
      {Object.entries(cursors).map(([userId, pos]) => {
        const presence = users[userId];
        if (!presence) return null;
        return (
          <Group key={userId} x={pos.x} y={pos.y} listening={false}>
            <Path data={CURSOR_PATH} fill={presence.user.color} stroke="white" strokeWidth={1} />
            <Label x={12} y={14}>
              <Tag fill={presence.user.color} cornerRadius={4} />
              <KonvaText text={presence.user.name} fontSize={11} fill="white" padding={4} />
            </Label>
          </Group>
        );
      })}
    </>
  );
}
