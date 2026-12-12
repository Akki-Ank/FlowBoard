"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { changePasswordSchema, type ChangePasswordInput } from "@flowboard/shared";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useChangePassword } from "@/hooks/use-profile";
import { apiErrorMessage } from "@/services/api";

export function PasswordSection({ hasPassword }: { hasPassword: boolean }) {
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
          <p className="min-h-[1.1rem] text-xs text-destructive">
            {errors.currentPassword?.message ?? ""}
          </p>
        </div>
      ) : null}
      <div className="space-y-1.5">
        <Label htmlFor="new-password">New password</Label>
        <Input id="new-password" type="password" {...register("newPassword")} />
        <p className="min-h-[1.1rem] text-xs text-destructive">
          {errors.newPassword?.message ?? ""}
        </p>
      </div>
      <Button type="submit" loading={changePassword.isPending}>
        {hasPassword ? "Update password" : "Set password"}
      </Button>
    </form>
  );
}
