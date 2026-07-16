"use client";

import { Bell, Check } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { ScrollArea } from "@/components/ui/scroll-area";
import { UserAvatar } from "@/components/ui/avatar";
import {
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
  useNotifications,
  useNotificationSocket,
  useUnreadCount,
} from "@/hooks/use-notifications";
import { timeAgo } from "@/lib/utils";

export function NotificationsPopover() {
  useNotificationSocket();
  const { data: count = 0 } = useUnreadCount();
  const { data: notifications, isLoading } = useNotifications();
  const markRead = useMarkNotificationRead();
  const markAllRead = useMarkAllNotificationsRead();

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" aria-label={`Notifications${count > 0 ? ` (${count} unread)` : ""}`}>
          <span className="relative">
            <Bell className="size-[18px]" />
            {count > 0 ? (
              <span className="absolute -right-1.5 -top-1.5 flex size-4 items-center justify-center rounded-full bg-primary text-[9px] font-bold text-primary-foreground">
                {count > 9 ? "9+" : count}
              </span>
            ) : null}
          </span>
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 p-0">
        <div className="flex items-center justify-between border-b px-4 py-3">
          <h3 className="text-sm font-semibold">Notifications</h3>
          {count > 0 ? (
            <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={() => markAllRead.mutate()}>
              <Check className="size-3.5" />
              Mark all read
            </Button>
          ) : null}
        </div>
        <ScrollArea className="h-80">
          {isLoading ? (
            <p className="p-4 text-sm text-muted-foreground">Loading…</p>
          ) : !notifications || notifications.length === 0 ? (
            <div className="flex flex-col items-center gap-2 py-12 text-center">
              <Bell className="size-8 text-muted-foreground/40" />
              <p className="text-sm text-muted-foreground">You&rsquo;re all caught up</p>
            </div>
          ) : (
            <ul>
              {notifications.map((notification) => (
                <li key={notification.id}>
                  <button
                    onClick={() => !notification.read && markRead.mutate(notification.id)}
                    className="flex w-full items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-muted/60"
                  >
                    {notification.actor ? (
                      <UserAvatar user={notification.actor} className="mt-0.5 size-7" />
                    ) : (
                      <span className="mt-0.5 flex size-7 items-center justify-center rounded-full bg-accent">
                        <Bell className="size-3.5 text-accent-foreground" />
                      </span>
                    )}
                    <span className="flex-1">
                      <span className="flex items-center gap-1.5">
                        <span className="text-sm font-medium">{notification.title}</span>
                        {!notification.read ? <Badge variant="default" className="size-1.5 rounded-full p-0" /> : null}
                      </span>
                      <span className="mt-0.5 block text-xs text-muted-foreground">{notification.body}</span>
                      <span className="mt-1 block text-[11px] text-muted-foreground/70">
                        {timeAgo(notification.createdAt)}
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </ScrollArea>
      </PopoverContent>
    </Popover>
  );
}
