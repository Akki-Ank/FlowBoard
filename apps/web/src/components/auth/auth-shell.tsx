"use client";

/**
 * Shared shell for every auth page: soft mesh backdrop, glass card, logo,
 * title/subtitle, and a footer link (e.g. "Don't have an account? Sign up").
 */
import Link from "next/link";
import { motion } from "framer-motion";
import { Logo } from "@/components/common/logo";
import { MeshGradient } from "@/components/marketing/mesh-gradient";

interface AuthShellProps {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  footer?: { text: string; linkText: string; href: string };
}

export function AuthShell({ title, subtitle, children, footer }: AuthShellProps) {
  return (
    <div className="relative flex min-h-dvh items-center justify-center px-4 py-12">
      <div className="absolute inset-0 -z-10">
        <MeshGradient className="opacity-40 dark:opacity-30" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_20%,var(--background)_80%)]" />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        className="w-full max-w-sm"
      >
        <div className="mb-8 flex justify-center">
          <Logo />
        </div>

        <div className="glass rounded-2xl p-7 shadow-[var(--shadow-lifted)]">
          <div className="mb-6 text-center">
            <h1 className="font-display text-xl font-semibold tracking-tight">{title}</h1>
            {subtitle ? <p className="mt-1.5 text-sm text-muted-foreground">{subtitle}</p> : null}
          </div>
          {children}
        </div>

        {footer ? (
          <p className="mt-6 text-center text-sm text-muted-foreground">
            {footer.text}{" "}
            <Link href={footer.href} className="font-medium text-primary hover:underline">
              {footer.linkText}
            </Link>
          </p>
        ) : null}
      </motion.div>
    </div>
  );
}
