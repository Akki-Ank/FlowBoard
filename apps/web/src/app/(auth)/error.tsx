"use client";

import { RouteErrorView } from "@/components/common/route-fallbacks";

export default function AuthError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <RouteErrorView
      fullScreen
      description="This page hit an unexpected error. Try again, or start over from login."
      homeHref="/login"
      homeLabel="Back to login"
      onRetry={reset}
    />
  );
}
