"use client";

import { use, useEffect, useRef, useState } from "react";
import { Loader2, MessagesSquare } from "lucide-react";
import { can } from "@flowboard/shared";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { EmptyState } from "@/components/dashboard/empty-state";
import { Composer } from "@/components/chat/composer";
import { MessageItem } from "@/components/chat/message-item";
import { ThreadPanel } from "@/components/chat/thread-panel";
import { useWorkspace } from "@/hooks/use-workspace";
import { useMembers } from "@/hooks/use-members";
import { useChatChannel } from "@/hooks/use-chat";
import { useAuthStore } from "@/stores/auth-store";

export default function ChatPage({ params }: { params: Promise<{ workspaceId: string }> }) {
  const { workspaceId } = use(params);
  const { data: workspace } = useWorkspace(workspaceId);
  const { data: members = [] } = useMembers(workspaceId);
  const currentUser = useAuthStore((state) => state.user);
  const chat = useChatChannel(workspaceId);
  const [threadId, setThreadId] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const wasAtBottom = useRef(true);

  useEffect(() => {
    if (wasAtBottom.current) bottomRef.current?.scrollIntoView({ block: "end" });
  }, [chat.messages.length]);

  // Derived, not stored: the thread panel always shows the live message
  // object (replies/reactions included) straight from the channel's cache.
  const thread = threadId ? (chat.messages.find((m) => m.id === threadId) ?? null) : null;

  if (!workspace) return null;
  const canModerate = can(workspace.myRole, "chat.moderate");

  return (
    <div className="flex flex-1 overflow-hidden">
      <div className="flex flex-1 flex-col overflow-hidden">
        <ScrollArea
          className="flex-1"
          onScrollCapture={(event) => {
            const el = event.currentTarget.querySelector("[data-radix-scroll-area-viewport]");
            if (!el) return;
            wasAtBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
          }}
        >
          <div className="mx-auto max-w-2xl p-3">
            {chat.hasMore ? (
              <div className="mb-2 flex justify-center">
                <Button variant="ghost" size="sm" onClick={() => void chat.loadMore()}>
                  Load earlier messages
                </Button>
              </div>
            ) : null}

            {chat.loading ? (
              <div className="flex justify-center py-10">
                <Loader2 className="size-5 animate-spin text-muted-foreground" />
              </div>
            ) : chat.messages.length === 0 ? (
              <EmptyState
                icon={MessagesSquare}
                title="No messages yet"
                description="Say hello — this is your workspace's shared channel."
                className="border-none"
              />
            ) : (
              chat.messages.map((message) => (
                <MessageItem
                  key={message.id}
                  message={message}
                  isAuthor={message.author.id === currentUser?.id}
                  canModerate={canModerate}
                  onReact={(emoji) => void chat.react(message.id, emoji)}
                  onTogglePin={() => void chat.togglePin(message.id, message.pinned)}
                  onDelete={() => void chat.remove(message.id)}
                  onOpenThread={() => setThreadId(message.id)}
                />
              ))
            )}

            {chat.typingUsers.length > 0 ? (
              <p className="px-2 py-1 text-xs italic text-muted-foreground">
                {chat.typingUsers.map((u) => u.name).join(", ")} {chat.typingUsers.length === 1 ? "is" : "are"} typing…
              </p>
            ) : null}
            <div ref={bottomRef} />
          </div>
        </ScrollArea>

        <div className="mx-auto w-full max-w-2xl">
          <Composer members={members} onSend={(body, mentions) => chat.send(body, mentions)} onTyping={chat.setTyping} />
        </div>
      </div>

      {thread ? (
        <ThreadPanel
          workspaceId={workspaceId}
          parent={thread}
          members={members}
          currentUserId={currentUser?.id ?? ""}
          canModerate={canModerate}
          onClose={() => setThreadId(null)}
        />
      ) : null}
    </div>
  );
}
