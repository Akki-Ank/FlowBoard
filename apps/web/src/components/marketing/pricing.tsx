"use client";

/**
 * Pricing — three tiers, the middle one lifted and highlighted. Purely
 * informational per PRD non-goals (no billing integration in v1).
 */
import Link from "next/link";
import { motion } from "framer-motion";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const EASE = [0.22, 1, 0.36, 1] as const;

const PLANS = [
  {
    name: "Free",
    price: "$0",
    period: "forever",
    description: "For small teams getting started.",
    features: ["Up to 3 workspaces", "Unlimited boards", "5 members per workspace", "7-day version history"],
    cta: "Start free",
    highlighted: false,
  },
  {
    name: "Team",
    price: "$12",
    period: "per editor / month",
    description: "For teams shipping together every day.",
    features: [
      "Unlimited workspaces",
      "Unlimited members",
      "90-day version history",
      "Guest access & invite links",
      "Priority realtime sync",
    ],
    cta: "Start free trial",
    highlighted: true,
  },
  {
    name: "Enterprise",
    price: "Custom",
    period: "billed annually",
    description: "For organizations with real scale.",
    features: ["SAML SSO", "Audit log export", "Dedicated support", "Custom data retention"],
    cta: "Talk to sales",
    highlighted: false,
  },
];

export function Pricing() {
  return (
    <section id="pricing" className="scroll-mt-24 py-20 sm:py-28" aria-labelledby="pricing-heading">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="mx-auto max-w-2xl text-center">
          <span className="text-xs font-semibold uppercase tracking-[0.2em] text-primary">Pricing</span>
          <h2 id="pricing-heading" className="mt-3 font-display text-3xl font-bold tracking-tight sm:text-4xl">
            Simple pricing, no surprises
          </h2>
          <p className="mt-3 text-muted-foreground">Start free. Upgrade when your team needs more room.</p>
        </div>

        <div className="mt-14 grid gap-6 md:grid-cols-3">
          {PLANS.map((plan, index) => (
            <motion.div
              key={plan.name}
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-60px" }}
              transition={{ duration: 0.5, delay: index * 0.1, ease: EASE }}
              className={cn(
                "relative flex flex-col rounded-2xl border p-7 shadow-sm",
                plan.highlighted
                  ? "border-transparent bg-card shadow-[var(--shadow-lifted)] md:-translate-y-4 md:scale-[1.03]"
                  : "bg-card",
              )}
            >
              {plan.highlighted ? (
                <div
                  aria-hidden
                  className="absolute inset-x-0 -top-px mx-auto h-px w-3/4 bg-[linear-gradient(90deg,transparent,var(--aurora-a),var(--aurora-b),transparent)]"
                />
              ) : null}
              {plan.highlighted ? (
                <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-[linear-gradient(100deg,var(--aurora-a),var(--aurora-b))] px-3 py-1 text-xs font-semibold text-white shadow-sm">
                  Most popular
                </span>
              ) : null}

              <h3 className="font-display text-lg font-semibold">{plan.name}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{plan.description}</p>

              <div className="mt-5 flex items-baseline gap-1.5">
                <span className="font-display text-4xl font-bold tracking-tight">{plan.price}</span>
                <span className="text-sm text-muted-foreground">{plan.period}</span>
              </div>

              <ul className="mt-6 flex-1 space-y-3">
                {plan.features.map((feature) => (
                  <li key={feature} className="flex items-start gap-2 text-sm">
                    <Check className="mt-0.5 size-4 shrink-0 text-[var(--aurora-c)]" />
                    <span>{feature}</span>
                  </li>
                ))}
              </ul>

              <Button variant={plan.highlighted ? "aurora" : "outline"} className="mt-7 w-full" asChild>
                <Link href="/register">{plan.cta}</Link>
              </Button>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
