"use client";

import { useTheme } from "next-themes";
import { Monitor, Moon, Sun } from "lucide-react";
import type { UserPreferences } from "@flowboard/shared";
import { Switch } from "@/components/ui/switch";
import { useUpdateProfile } from "@/hooks/use-profile";
import { cn } from "@/utils";

export function PreferencesSection({ preferences }: { preferences: UserPreferences }) {
  const updateProfile = useUpdateProfile();
  const { setTheme } = useTheme();

  const setNotification = (key: keyof typeof preferences.notifications, value: boolean): void => {
    updateProfile.mutate({
      preferences: { notifications: { ...preferences.notifications, [key]: value } },
    });
  };

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border bg-card p-5">
        <h3 className="mb-3 font-medium">Appearance</h3>
        <div className="flex gap-2">
          {(
            [
              { value: "light", label: "Light", icon: Sun },
              { value: "dark", label: "Dark", icon: Moon },
              { value: "system", label: "System", icon: Monitor },
            ] as const
          ).map(({ value, label, icon: Icon }) => (
            <button
              key={value}
              type="button"
              onClick={() => {
                setTheme(value);
                updateProfile.mutate({ preferences: { theme: value } });
              }}
              aria-pressed={preferences.theme === value}
              className={cn(
                "flex flex-1 flex-col items-center gap-1.5 rounded-xl border py-3 text-xs font-medium transition-colors",
                preferences.theme === value
                  ? "border-primary bg-primary/5 text-primary"
                  : "hover:bg-muted/60",
              )}
            >
              <Icon className="size-4" />
              {label}
            </button>
          ))}
        </div>
        <div className="mt-4 flex items-center justify-between">
          <div>
            <p className="text-sm font-medium">Reduced motion</p>
            <p className="text-xs text-muted-foreground">Minimize animations across the app.</p>
          </div>
          <Switch
            checked={preferences.reducedMotion}
            onCheckedChange={(checked) =>
              updateProfile.mutate({ preferences: { reducedMotion: checked } })
            }
          />
        </div>
      </div>

      <div className="rounded-2xl border bg-card p-5">
        <h3 className="mb-3 font-medium">Notifications</h3>
        <div className="space-y-3">
          {(
            [
              { key: "mentions", label: "Mentions", description: "When someone @mentions you in chat" },
              { key: "comments", label: "Comments", description: "Replies and resolutions on your comments" },
              { key: "invites", label: "Invites", description: "Workspace invitations" },
              { key: "workspaceActivity", label: "Workspace activity", description: "General workspace updates" },
            ] as const
          ).map(({ key, label, description }) => (
            <div key={key} className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium">{label}</p>
                <p className="text-xs text-muted-foreground">{description}</p>
              </div>
              <Switch
                checked={preferences.notifications[key]}
                onCheckedChange={(checked) => setNotification(key, checked)}
              />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
