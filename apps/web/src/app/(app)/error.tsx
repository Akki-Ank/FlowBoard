"use client";

import { RouteErrorView } from "@/components/common/route-fallbacks";

export default function AppError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <RouteErrorView
      title="This page hit a snag"
      description="Something went wrong loading this screen. Your other tabs and boards are unaffected."
      homeHref="/dashboard"
      homeLabel="Back to dashboard"
      onRetry={reset}
    />
  );
}
