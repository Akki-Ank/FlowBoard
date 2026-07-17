"use client";

import { useMemo, useRef, useState } from "react";
import { Send } from "lucide-react";
import type { WorkspaceMemberInfo } from "@flowboard/shared";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { UserAvatar } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";

interface ComposerProps {
  members: WorkspaceMemberInfo[];
  onSend: (body: string, mentions: string[]) => Promise<void>;
  onTyping: (isTyping: boolean) => void;
  placeholder?: string;
}

export function Composer({ members, onSend, onTyping, placeholder = "Message the workspace…" }: ComposerProps) {
  const [value, setValue] = useState("");
  const [sending, setSending] = useState(false);
  const [mentionQuery, setMentionQuery] = useState<string | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const typingTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);

  const mentionCandidates = useMemo(() => {
    if (mentionQuery === null) return [];
    const query = mentionQuery.toLowerCase();
    return members.filter((m) => m.user.name.toLowerCase().includes(query)).slice(0, 6);
  }, [members, mentionQuery]);

  const notifyTyping = (): void => {
    onTyping(true);
    if (typingTimeout.current) clearTimeout(typingTimeout.current);
    typingTimeout.current = setTimeout(() => onTyping(false), 2500);
  };

  const handleChange = (event: React.ChangeEvent<HTMLTextAreaElement>): void => {
    const text = event.target.value;
    setValue(text);
    notifyTyping();

    const cursor = event.target.selectionStart;
    const uptoCursor = text.slice(0, cursor);
    const match = /@([\w-]*)$/.exec(uptoCursor);
    setMentionQuery(match ? (match[1] ?? "") : null);
  };

  const insertMention = (name: string): void => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    const cursor = textarea.selectionStart;
    const uptoCursor = value.slice(0, cursor);
    const replaced = uptoCursor.replace(/@([\w-]*)$/, `@${name} `);
    const next = replaced + value.slice(cursor);
    setValue(next);
    setMentionQuery(null);
    requestAnimationFrame(() => textarea.focus());
  };

  const submit = async (): Promise<void> => {
    const trimmed = value.trim();
    if (!trimmed || sending) return;
    setSending(true);
    onTyping(false);
    if (typingTimeout.current) clearTimeout(typingTimeout.current);

    const mentions = members
      .filter((m) => trimmed.includes(`@${m.user.name}`))
      .map((m) => m.user.id);

    try {
      await onSend(trimmed, mentions);
      setValue("");
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="relative border-t p-3">
      {mentionCandidates.length > 0 ? (
        <div className="absolute bottom-full left-3 mb-1 w-56 rounded-xl border bg-popover p-1 shadow-[var(--shadow-soft)]">
          {mentionCandidates.map((member) => (
            <button
              key={member.user.id}
              onClick={() => insertMention(member.user.name)}
              className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm hover:bg-muted"
            >
              <UserAvatar user={member.user} className="size-6" />
              {member.user.name}
            </button>
          ))}
        </div>
      ) : null}

      <div className="flex items-end gap-2">
        <Textarea
          ref={textareaRef}
          value={value}
          onChange={handleChange}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey && mentionCandidates.length === 0) {
              event.preventDefault();
              void submit();
            }
          }}
          placeholder={placeholder}
          rows={1}
          className={cn("max-h-32 min-h-[2.5rem] flex-1 resize-none py-2")}
        />
        <Button size="icon" variant="aurora" disabled={!value.trim() || sending} onClick={() => void submit()}>
          <Send className="size-4" />
        </Button>
      </div>
    </div>
  );
}
