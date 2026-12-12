"use client";

/**
 * Client-side context stack: theme, TanStack Query, session bootstrap, toasts.
 */
import { useEffect, useState, type ReactNode } from "react";
import { ThemeProvider } from "next-themes";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "sonner";
import { refreshSession } from "@/services/api";
import { useAuthStore } from "@/stores/auth-store";

function makeQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        retry: 1,
        refetchOnWindowFocus: false,
      },
    },
  });
}

/** Attempts a silent cookie refresh once on boot to restore the session. */
function SessionBootstrap({ children }: { children: ReactNode }) {
  const status = useAuthStore((state) => state.status);

  useEffect(() => {
    if (status === "loading") void refreshSession();
  }, [status]);

  return <>{children}</>;
}

export function Providers({ children }: { children: ReactNode }) {
  const [queryClient] = useState(makeQueryClient);

  return (
    <ThemeProvider attribute="class" defaultTheme="dark" enableSystem disableTransitionOnChange>
      <QueryClientProvider client={queryClient}>
        <SessionBootstrap>{children}</SessionBootstrap>
        <Toaster
          position="bottom-right"
          toastOptions={{
            classNames: {
              toast: "!bg-popover !text-popover-foreground !border-border !shadow-lg !rounded-xl",
            },
          }}
        />
      </QueryClientProvider>
    </ThemeProvider>
  );
}
