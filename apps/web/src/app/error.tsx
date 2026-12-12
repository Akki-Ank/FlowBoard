"use client";

import { RouteErrorView } from "@/components/common/route-fallbacks";

export default function RootError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <RouteErrorView
      fullScreen
      description="An unexpected error occurred. Try again, or head back home."
      homeHref="/"
      homeLabel="Go home"
      onRetry={reset}
    />
  );
}
