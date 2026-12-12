"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { AlertTriangle, Download } from "lucide-react";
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
import { useDeleteAccount } from "@/hooks/use-profile";
import { apiErrorMessage, usersApi } from "@/services/api";
import { downloadBlob } from "@/utils/download";

export function DangerZoneSection({ hasPassword }: { hasPassword: boolean }) {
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
              const blob = await usersApi.exportAccountBlob();
              downloadBlob(blob, "flowboard-export.json");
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
              <Input
                id="delete-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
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
