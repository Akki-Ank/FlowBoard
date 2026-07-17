"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import {
  AlertTriangle,
  ArrowLeft,
  Download,
  Laptop,
  Loader2,
  Monitor,
  Moon,
  Sun,
} from "lucide-react";
import {
  changePasswordSchema,
  OAUTH_PROVIDERS,
  type ChangePasswordInput,
} from "@flowboard/shared";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { apiErrorMessage } from "@/lib/api";
import { cn, timeAgo } from "@/lib/utils";
import { startOAuth } from "@/hooks/use-auth";
import {
  downloadDataExport,
  useChangePassword,
  useConnectedAccounts,
  useDeleteAccount,
  useMe,
  useUnlinkAccount,
  useUpdateProfile,
} from "@/hooks/use-profile";
import { useRevokeOtherSessions, useRevokeSession, useSessions } from "@/hooks/use-sessions";

const PROVIDER_LABEL: Record<string, string> = { GOOGLE: "Google", GITHUB: "GitHub" };

export default function SettingsPage() {
  const { data } = useMe();

  if (!data) {
    return (
      <div className="flex flex-1 items-center justify-center">
        <Loader2 className="size-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <main className="flex-1 overflow-y-auto px-4 py-6 sm:px-6">
      <div className="mx-auto max-w-2xl">
        <div className="mb-4 flex items-center gap-2">
          <Button variant="ghost" size="icon" asChild>
            <Link href="/dashboard" aria-label="Back to dashboard">
              <ArrowLeft className="size-4" />
            </Link>
          </Button>
          <h1 className="font-display text-lg font-semibold">Settings</h1>
        </div>

        <Tabs defaultValue="preferences">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="preferences">Preferences</TabsTrigger>
            <TabsTrigger value="security">Security</TabsTrigger>
            <TabsTrigger value="accounts">Accounts</TabsTrigger>
            <TabsTrigger value="danger">Danger zone</TabsTrigger>
          </TabsList>

          <TabsContent value="preferences" className="mt-4">
            <PreferencesSection preferences={data.user.preferences} />
          </TabsContent>
          <TabsContent value="security" className="mt-4 space-y-4">
            <PasswordSection hasPassword={data.user.hasPassword} />
            <SessionsSection />
          </TabsContent>
          <TabsContent value="accounts" className="mt-4">
            <ConnectedAccountsSection />
          </TabsContent>
          <TabsContent value="danger" className="mt-4">
            <DangerZoneSection hasPassword={data.user.hasPassword} />
          </TabsContent>
        </Tabs>
      </div>
    </main>
  );
}

function PreferencesSection({ preferences }: { preferences: import("@flowboard/shared").UserPreferences }) {
  const updateProfile = useUpdateProfile();
  const { setTheme } = useTheme();

  const setNotification = (key: keyof typeof preferences.notifications, value: boolean): void => {
    updateProfile.mutate({ preferences: { notifications: { ...preferences.notifications, [key]: value } } });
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
                preferences.theme === value ? "border-primary bg-primary/5 text-primary" : "hover:bg-muted/60",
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
            onCheckedChange={(checked) => updateProfile.mutate({ preferences: { reducedMotion: checked } })}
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
              <Switch checked={preferences.notifications[key]} onCheckedChange={(checked) => setNotification(key, checked)} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function PasswordSection({ hasPassword }: { hasPassword: boolean }) {
  const changePassword = useChangePassword();
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ChangePasswordInput>({ resolver: zodResolver(changePasswordSchema) });

  const onSubmit = handleSubmit(async (values) => {
    try {
      await changePassword.mutateAsync(values);
      toast.success(hasPassword ? "Password changed" : "Password set");
      reset();
    } catch (error) {
      toast.error(apiErrorMessage(error));
    }
  });

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4 rounded-2xl border bg-card p-5">
      <h3 className="font-medium">{hasPassword ? "Change password" : "Set a password"}</h3>
      {!hasPassword ? (
        <p className="text-xs text-muted-foreground">
          You signed up with a connected account. Set a password so you can also sign in with your email.
        </p>
      ) : null}
      {hasPassword ? (
        <div className="space-y-1.5">
          <Label htmlFor="current-password">Current password</Label>
          <Input id="current-password" type="password" {...register("currentPassword")} />
          <p className="min-h-[1.1rem] text-xs text-destructive">{errors.currentPassword?.message ?? ""}</p>
        </div>
      ) : null}
      <div className="space-y-1.5">
        <Label htmlFor="new-password">New password</Label>
        <Input id="new-password" type="password" {...register("newPassword")} />
        <p className="min-h-[1.1rem] text-xs text-destructive">{errors.newPassword?.message ?? ""}</p>
      </div>
      <Button type="submit" loading={changePassword.isPending}>
        {hasPassword ? "Update password" : "Set password"}
      </Button>
    </form>
  );
}

function SessionsSection() {
  const { data: sessions = [] } = useSessions();
  const revokeSession = useRevokeSession();
  const revokeOthers = useRevokeOtherSessions();

  return (
    <div className="rounded-2xl border bg-card p-5">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="font-medium">Active sessions</h3>
        {sessions.length > 1 ? (
          <Button variant="ghost" size="sm" onClick={() => revokeOthers.mutate()} loading={revokeOthers.isPending}>
            Log out other sessions
          </Button>
        ) : null}
      </div>
      <div className="space-y-2">
        {sessions.map((session) => (
          <div key={session.id} className="flex items-center justify-between gap-2 rounded-xl border p-3">
            <div className="flex items-center gap-3">
              <Laptop className="size-4 text-muted-foreground" />
              <div>
                <p className="text-sm font-medium">
                  {session.userAgent?.slice(0, 60) ?? "Unknown device"}
                  {session.current ? <span className="ml-2 text-xs text-primary">This device</span> : null}
                </p>
                <p className="text-xs text-muted-foreground">
                  {session.ip ?? "Unknown IP"} · last used {timeAgo(session.lastUsedAt)}
                </p>
              </div>
            </div>
            {!session.current ? (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => revokeSession.mutate(session.id)}
                loading={revokeSession.isPending}
              >
                Revoke
              </Button>
            ) : null}
          </div>
        ))}
      </div>
    </div>
  );
}

function ConnectedAccountsSection() {
  const { data: accounts = [] } = useConnectedAccounts();
  const unlink = useUnlinkAccount();

  return (
    <div className="rounded-2xl border bg-card p-5">
      <h3 className="mb-3 font-medium">Connected accounts</h3>
      <div className="space-y-2">
        {OAUTH_PROVIDERS.map((provider) => {
          const connected = accounts.find((a) => a.provider === provider);
          return (
            <div key={provider} className="flex items-center justify-between rounded-xl border p-3">
              <div>
                <p className="text-sm font-medium">{PROVIDER_LABEL[provider] ?? provider}</p>
                <p className="text-xs text-muted-foreground">
                  {connected ? `Connected ${timeAgo(connected.connectedAt)}` : "Not connected"}
                </p>
              </div>
              {connected ? (
                <Button variant="ghost" size="sm" loading={unlink.isPending} onClick={() => unlink.mutate(provider)}>
                  Disconnect
                </Button>
              ) : (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => startOAuth(provider.toLowerCase() as "google" | "github", "/settings")}
                >
                  Connect
                </Button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function DangerZoneSection({ hasPassword }: { hasPassword: boolean }) {
  const router = useRouter();
  const deleteAccount = useDeleteAccount();
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [password, setPassword] = useState("");
  const [exporting, setExporting] = useState(false);

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border bg-card p-5">
        <h3 className="font-medium">Export your data</h3>
        <p className="mt-1 text-sm text-muted-foreground">
          Download a copy of your profile, workspaces, comments, and messages as JSON.
        </p>
        <Button
          variant="secondary"
          size="sm"
          className="mt-3"
          loading={exporting}
          onClick={async () => {
            setExporting(true);
            try {
              await downloadDataExport();
            } catch (error) {
              toast.error(apiErrorMessage(error));
            } finally {
              setExporting(false);
            }
          }}
        >
          <Download className="size-4" />
          Export data
        </Button>
      </div>

      <div className="rounded-2xl border border-destructive/30 bg-destructive/5 p-5">
        <h3 className="flex items-center gap-2 font-medium text-destructive">
          <AlertTriangle className="size-4" />
          Delete account
        </h3>
        <p className="mt-1 text-sm text-muted-foreground">
          Permanently deletes your account and removes you from every workspace. Workspaces you own are deleted too — transfer
          ownership first if you want them to survive.
        </p>
        <Button variant="destructive" size="sm" className="mt-3" onClick={() => setDeleteOpen(true)}>
          Delete my account
        </Button>
      </div>

      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Delete your account?</DialogTitle>
            <DialogDescription>This can&rsquo;t be undone.</DialogDescription>
          </DialogHeader>
          {hasPassword ? (
            <div className="space-y-1.5">
              <Label htmlFor="delete-password">Confirm your password</Label>
              <Input id="delete-password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
            </div>
          ) : null}
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              loading={deleteAccount.isPending}
              disabled={hasPassword && !password}
              onClick={async () => {
                try {
                  await deleteAccount.mutateAsync(hasPassword ? password : undefined);
                  router.push("/login");
                } catch (error) {
                  toast.error(apiErrorMessage(error));
                }
              }}
            >
              Delete account
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
