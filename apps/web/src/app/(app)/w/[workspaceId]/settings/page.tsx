"use client";

import { use, useState } from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { can, updateWorkspaceSchema, type UpdateWorkspaceInput } from "@flowboard/shared";
import { AlertTriangle } from "lucide-react";
import { ThemeColorPicker } from "@/components/common/theme-color-picker";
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { InvitePanel } from "@/components/workspace/invite-panel";
import { useUpdateWorkspace, useWorkspace } from "@/hooks/use-workspace";
import { useTrashWorkspace } from "@/hooks/use-workspaces";
import { apiErrorMessage } from "@/services/api";

export default function WorkspaceSettingsPage({
  params,
}: {
  params: Promise<{ workspaceId: string }>;
}) {
  const { workspaceId } = use(params);
  const { data: workspace } = useWorkspace(workspaceId);
  const updateWorkspace = useUpdateWorkspace(workspaceId);
  const trashWorkspace = useTrashWorkspace();
  const router = useRouter();
  const [themeColor, setThemeColor] = useState<string | null>(null);
  const [visibility, setVisibility] = useState<UpdateWorkspaceInput["visibility"] | null>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isDirty },
  } = useForm<UpdateWorkspaceInput>({
    resolver: zodResolver(updateWorkspaceSchema),
    values: workspace ? { name: workspace.name, description: workspace.description ?? "" } : undefined,
  });

  if (!workspace) return null;
  if (!can(workspace.myRole, "workspace.editSettings")) {
    return (
      <main className="flex flex-1 items-center justify-center">
        <p className="text-sm text-muted-foreground">
          You don&rsquo;t have access to this workspace&rsquo;s settings.
        </p>
      </main>
    );
  }

  const onSubmit = handleSubmit(async (values) => {
    try {
      await updateWorkspace.mutateAsync({
        ...values,
        ...(themeColor ? { themeColor } : {}),
        ...(visibility ? { visibility } : {}),
      });
      setThemeColor(null);
      setVisibility(null);
      toast.success("Workspace settings saved");
    } catch (error) {
      toast.error(apiErrorMessage(error));
    }
  });

  const onDelete = async (): Promise<void> => {
    try {
      await trashWorkspace.mutateAsync(workspaceId);
      toast.success("Workspace moved to trash");
      router.push("/dashboard");
    } catch (error) {
      toast.error(apiErrorMessage(error));
    }
  };

  return (
    <main className="flex-1 overflow-y-auto p-4 sm:p-6">
      <div className="mx-auto max-w-2xl space-y-6">
        <form onSubmit={onSubmit} noValidate className="space-y-4 rounded-2xl border bg-card p-5">
          <h3 className="font-medium">General</h3>

          <div className="space-y-1.5">
            <Label htmlFor="settings-name">Name</Label>
            <Input id="settings-name" aria-invalid={Boolean(errors.name)} {...register("name")} />
            <p className="min-h-[1.1rem] text-xs text-destructive">{errors.name?.message ?? ""}</p>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="settings-description">Description</Label>
            <Textarea id="settings-description" rows={2} {...register("description")} />
          </div>

          <ThemeColorPicker
            value={themeColor ?? workspace.themeColor}
            onChange={setThemeColor}
            ringOffsetClass="ring-offset-card"
          />

          <div className="space-y-1.5">
            <Label>Visibility</Label>
            <Select
              defaultValue={workspace.visibility}
              onValueChange={(value) => setVisibility(value as UpdateWorkspaceInput["visibility"])}
            >
              <SelectTrigger className="w-56">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="PRIVATE">Private — invite only</SelectItem>
                <SelectItem value="INVITE_ONLY">Invite only — visible link works</SelectItem>
                <SelectItem value="PUBLIC">Public — anyone signed in can view</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <Button
            type="submit"
            loading={updateWorkspace.isPending}
            disabled={!isDirty && !themeColor && !visibility}
          >
            Save changes
          </Button>
        </form>

        <InvitePanel workspace={workspace} />

        {workspace.myRole === "OWNER" ? (
          <div className="rounded-2xl border border-destructive/30 bg-destructive/5 p-5">
            <h3 className="flex items-center gap-2 font-medium text-destructive">
              <AlertTriangle className="size-4" />
              Danger zone
            </h3>
            <p className="mt-1 text-sm text-muted-foreground">
              Moves this workspace to trash. It can be restored within 30 days, then it&rsquo;s gone for good.
            </p>
            <Button variant="destructive" size="sm" className="mt-3" onClick={() => setDeleteOpen(true)}>
              Delete workspace
            </Button>
          </div>
        ) : null}
      </div>

      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Delete {workspace.name}?</DialogTitle>
            <DialogDescription>
              This moves the workspace to trash for 30 days before permanent deletion. Members will lose access immediately.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteOpen(false)}>
              Cancel
            </Button>
            <Button variant="destructive" loading={trashWorkspace.isPending} onClick={onDelete}>
              Delete workspace
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </main>
  );
}
