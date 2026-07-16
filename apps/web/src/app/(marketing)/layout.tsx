import type { ReactNode } from "react";
import { Navbar } from "@/components/marketing/navbar";
import { Footer } from "@/components/marketing/footer";
import { CursorGlow } from "@/components/marketing/cursor-glow";

export default function MarketingLayout({ children }: { children: ReactNode }) {
  return (
    <div className="relative">
      <CursorGlow />
      <Navbar />
      <main className="relative z-10">{children}</main>
      <Footer />
    </div>
  );
}
