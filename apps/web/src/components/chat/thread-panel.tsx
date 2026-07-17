"use client";

import { X } from "lucide-react";
import type { ChatMessageInfo, WorkspaceMemberInfo } from "@flowboard/shared";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Composer } from "./composer";
import { MessageItem } from "./message-item";
import { useChatChannel } from "@/hooks/use-chat";

interface ThreadPanelProps {
  workspaceId: string;
  parent: ChatMessageInfo;
  members: WorkspaceMemberInfo[];
  currentUserId: string;
  canModerate: boolean;
  onClose: () => void;
}

export function ThreadPanel({ workspaceId, parent, members, currentUserId, canModerate, onClose }: ThreadPanelProps) {
  const thread = useChatChannel(workspaceId, parent.id);

  return (
    <aside className="flex w-80 shrink-0 flex-col border-l bg-card/40">
      <div className="flex items-center justify-between border-b px-4 py-3">
        <h3 className="text-sm font-semibold">Thread</h3>
        <Button variant="ghost" size="icon-sm" onClick={onClose} aria-label="Close thread">
          <X className="size-4" />
        </Button>
      </div>

      <ScrollArea className="flex-1">
        <div className="p-2">
          <MessageItem
            message={parent}
            isAuthor={parent.author.id === currentUserId}
            canModerate={canModerate}
            onReact={() => undefined}
            onTogglePin={() => undefined}
            onDelete={() => undefined}
            showThreadAction={false}
          />
          <div className="my-2 border-t" />
          {thread.messages.map((message) => (
            <MessageItem
              key={message.id}
              message={message}
              isAuthor={message.author.id === currentUserId}
              canModerate={canModerate}
              onReact={(emoji) => void thread.react(message.id, emoji)}
              onTogglePin={() => void thread.togglePin(message.id, message.pinned)}
              onDelete={() => void thread.remove(message.id)}
              showThreadAction={false}
            />
          ))}
        </div>
      </ScrollArea>

      <Composer members={members} onSend={(body, mentions) => thread.send(body, mentions)} onTyping={() => undefined} placeholder="Reply…" />
    </aside>
  );
}
