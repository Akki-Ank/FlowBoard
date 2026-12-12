"use client";

import { OAUTH_PROVIDERS } from "@flowboard/shared";
import { Button } from "@/components/ui/button";
import { useConnectedAccounts, useUnlinkAccount } from "@/hooks/use-profile";
import { authApi } from "@/services/api";
import { timeAgo } from "@/utils";

const PROVIDER_LABEL: Record<string, string> = { GOOGLE: "Google", GITHUB: "GitHub" };

export function ConnectedAccountsSection() {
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
                <Button
                  variant="ghost"
                  size="sm"
                  loading={unlink.isPending}
                  onClick={() => unlink.mutate(provider)}
                >
                  Disconnect
                </Button>
              ) : (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    authApi.startOAuth(provider.toLowerCase() as "google" | "github", "/settings")
                  }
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
