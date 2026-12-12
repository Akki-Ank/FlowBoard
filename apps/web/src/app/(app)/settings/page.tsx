"use client";

import Link from "next/link";
import { ArrowLeft, Loader2 } from "lucide-react";
import { ConnectedAccountsSection } from "@/components/settings/connected-accounts-section";
import { DangerZoneSection } from "@/components/settings/danger-zone-section";
import { PasswordSection } from "@/components/settings/password-section";
import { PreferencesSection } from "@/components/settings/preferences-section";
import { SessionsSection } from "@/components/settings/sessions-section";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useMe } from "@/hooks/use-profile";

export default function SettingsPage() {
  const { data } = useMe();

  if (!data) {
    return (
      <div className="flex flex-1 items-center justify-center">
        <Loader2 className="size-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <main className="flex-1 overflow-y-auto px-4 py-6 sm:px-6">
      <div className="mx-auto max-w-2xl">
        <div className="mb-4 flex items-center gap-2">
          <Button variant="ghost" size="icon" asChild>
            <Link href="/dashboard" aria-label="Back to dashboard">
              <ArrowLeft className="size-4" />
            </Link>
          </Button>
          <h1 className="font-display text-lg font-semibold">Settings</h1>
        </div>

        <Tabs defaultValue="preferences">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="preferences">Preferences</TabsTrigger>
            <TabsTrigger value="security">Security</TabsTrigger>
            <TabsTrigger value="accounts">Accounts</TabsTrigger>
            <TabsTrigger value="danger">Danger zone</TabsTrigger>
          </TabsList>

          <TabsContent value="preferences" className="mt-4">
            <PreferencesSection preferences={data.user.preferences} />
          </TabsContent>
          <TabsContent value="security" className="mt-4 space-y-4">
            <PasswordSection hasPassword={data.user.hasPassword} />
            <SessionsSection />
          </TabsContent>
          <TabsContent value="accounts" className="mt-4">
            <ConnectedAccountsSection />
          </TabsContent>
          <TabsContent value="danger" className="mt-4">
            <DangerZoneSection hasPassword={data.user.hasPassword} />
          </TabsContent>
        </Tabs>
      </div>
    </main>
  );
}
