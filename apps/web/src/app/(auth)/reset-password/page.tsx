"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { passwordSchema } from "@flowboard/shared";
import { AuthShell } from "@/components/auth/auth-shell";
import { FormField } from "@/components/auth/form-field";
import { PasswordInput } from "@/components/auth/password-input";
import { Button } from "@/components/ui/button";
import { apiErrorMessage } from "@/services/api";
import { useResetPassword } from "@/hooks/use-auth-flows";

const formSchema = z
  .object({ password: passwordSchema, confirmPassword: z.string() })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords don't match",
    path: ["confirmPassword"],
  });
type FormInput = z.infer<typeof formSchema>;

function ResetPasswordForm() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token");
  const router = useRouter();
  const resetPassword = useResetPassword();
  const [formError, setFormError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormInput>({ resolver: zodResolver(formSchema) });

  const onSubmit = handleSubmit(async (values) => {
    if (!token) {
      setFormError("This reset link is missing its token — request a new one.");
      return;
    }
    setFormError(null);
    try {
      await resetPassword.mutateAsync({ token, password: values.password });
      toast.success("Password updated — sign in with your new password");
      router.replace("/login");
    } catch (error) {
      setFormError(apiErrorMessage(error));
    }
  });

  return (
    <AuthShell title="Set a new password" subtitle="Make it something you'll remember">
      {!token ? (
        <p className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
          This link is missing a reset token. Request a new one from the forgot password page.
        </p>
      ) : (
        <form onSubmit={onSubmit} noValidate className="space-y-4">
          <FormField label="New password" htmlFor="password" error={errors.password?.message}>
            <PasswordInput id="password" autoComplete="new-password" {...register("password")} />
          </FormField>
          <FormField label="Confirm password" htmlFor="confirmPassword" error={errors.confirmPassword?.message}>
            <PasswordInput id="confirmPassword" autoComplete="new-password" {...register("confirmPassword")} />
          </FormField>

          {formError ? <p className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">{formError}</p> : null}

          <Button type="submit" className="w-full" loading={resetPassword.isPending}>
            Update password
          </Button>
        </form>
      )}
    </AuthShell>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={null}>
      <ResetPasswordForm />
    </Suspense>
  );
}
