"use client";

import { useState } from "react";
import Link from "next/link";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { ArrowLeft, Camera, CheckCircle2, Loader2 } from "lucide-react";
import { updateProfileSchema, type UpdateProfileInput } from "@flowboard/shared";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useMe, useUpdateProfile } from "@/hooks/use-profile";
import { apiErrorMessage, filesApi, usersApi } from "@/services/api";
import { initials } from "@/utils";
import { pickImageFile } from "@/utils/image-picker";

function useImageUpload(onUploaded: (url: string) => void) {
  const [uploading, setUploading] = useState(false);
  const pick = (): void => {
    pickImageFile(async (file) => {
      setUploading(true);
      try {
        const upload = await usersApi.signAvatarUpload();
        const result = await filesApi.uploadToCloudinary(file, upload);
        onUploaded(result.url);
      } catch (error) {
        toast.error(apiErrorMessage(error));
      } finally {
        setUploading(false);
      }
    });
  };
  return { pick, uploading };
}

export default function ProfilePage() {
  const { data } = useMe();
  const updateProfile = useUpdateProfile();

  const avatarUpload = useImageUpload((url) => updateProfile.mutate({ avatarUrl: url }));
  const bannerUpload = useImageUpload((url) => updateProfile.mutate({ bannerUrl: url }));

  const {
    register,
    handleSubmit,
    formState: { errors, isDirty },
  } = useForm<Pick<UpdateProfileInput, "name" | "bio">>({
    resolver: zodResolver(updateProfileSchema.pick({ name: true, bio: true })),
    values: data ? { name: data.user.name, bio: data.user.bio ?? "" } : undefined,
  });

  if (!data) {
    return (
      <div className="flex flex-1 items-center justify-center">
        <Loader2 className="size-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  const { user, stats } = data;

  const onSubmit = handleSubmit(async (values) => {
    try {
      await updateProfile.mutateAsync(values);
      toast.success("Profile updated");
    } catch (error) {
      toast.error(apiErrorMessage(error));
    }
  });

  return (
    <main className="flex-1 overflow-y-auto px-4 py-6 sm:px-6">
      <div className="mx-auto max-w-2xl">
        <div className="mb-4 flex items-center gap-2">
          <Button variant="ghost" size="icon" asChild>
            <Link href="/dashboard" aria-label="Back to dashboard">
              <ArrowLeft className="size-4" />
            </Link>
          </Button>
          <h1 className="font-display text-lg font-semibold">Profile</h1>
        </div>

        <div className="overflow-hidden rounded-2xl border bg-card">
          <button
            type="button"
            onClick={bannerUpload.pick}
            className="group relative flex h-32 w-full items-center justify-center bg-gradient-to-br from-primary/30 to-sky-400/30 bg-cover bg-center"
            style={user.bannerUrl ? { backgroundImage: `url(${user.bannerUrl})` } : undefined}
            aria-label="Change banner image"
          >
            <span className="flex items-center gap-1.5 rounded-full bg-black/50 px-3 py-1.5 text-xs font-medium text-white opacity-0 transition-opacity group-hover:opacity-100">
              {bannerUpload.uploading ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <Camera className="size-3.5" />
              )}
              Change banner
            </span>
          </button>

          <div className="px-5 pb-5">
            <button
              type="button"
              onClick={avatarUpload.pick}
              className="group relative -mt-10 block rounded-full ring-4 ring-card"
              aria-label="Change avatar"
            >
              <Avatar className="size-20">
                {user.avatarUrl ? <AvatarImage src={user.avatarUrl} alt={user.name} /> : null}
                <AvatarFallback className="text-xl">{initials(user.name)}</AvatarFallback>
              </Avatar>
              <span className="absolute inset-0 flex items-center justify-center rounded-full bg-black/40 opacity-0 transition-opacity group-hover:opacity-100">
                {avatarUpload.uploading ? (
                  <Loader2 className="size-4 animate-spin text-white" />
                ) : (
                  <Camera className="size-4 text-white" />
                )}
              </span>
            </button>

            <div className="mt-3 flex items-center gap-2 text-sm text-muted-foreground">
              <span>{user.email}</span>
              {user.emailVerified ? (
                <span className="inline-flex items-center gap-1 text-xs text-emerald-600 dark:text-emerald-400">
                  <CheckCircle2 className="size-3.5" /> Verified
                </span>
              ) : null}
            </div>

            <form onSubmit={onSubmit} noValidate className="mt-4 space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="profile-name">Name</Label>
                <Input id="profile-name" aria-invalid={Boolean(errors.name)} {...register("name")} />
                <p className="min-h-[1.1rem] text-xs text-destructive">
                  {errors.name?.message ?? ""}
                </p>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="profile-bio">Bio</Label>
                <Textarea
                  id="profile-bio"
                  rows={3}
                  placeholder="Say something about yourself…"
                  {...register("bio")}
                />
                <p className="min-h-[1.1rem] text-xs text-destructive">
                  {errors.bio?.message ?? ""}
                </p>
              </div>
              <Button type="submit" loading={updateProfile.isPending} disabled={!isDirty}>
                Save changes
              </Button>
            </form>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-4 gap-3">
          {[
            { label: "Workspaces", value: stats.workspaces },
            { label: "Boards", value: stats.boards },
            { label: "Edits", value: stats.edits },
            { label: "Comments", value: stats.comments },
          ].map((stat) => (
            <div key={stat.label} className="rounded-xl border bg-card p-3 text-center">
              <p className="font-display text-xl font-semibold">{stat.value}</p>
              <p className="text-xs text-muted-foreground">{stat.label}</p>
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}
