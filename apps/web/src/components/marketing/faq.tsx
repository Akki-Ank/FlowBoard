"use client";

/**
 * FAQ — accessible accordion built directly on the <details> element so it
 * works without JS and keeps native keyboard semantics.
 */
import { motion } from "framer-motion";
import { ChevronDown } from "lucide-react";

const FAQS = [
  {
    q: "Is there a limit to how many people can be on a board at once?",
    a: "No hard limit — FlowBoard's realtime layer is built on Socket.IO rooms with a Redis adapter, so presence and sync scale horizontally across server instances.",
  },
  {
    q: "Can I export my boards?",
    a: "Yes. Every board can be exported as PNG, SVG, PDF, or raw JSON, so your work is never locked in.",
  },
  {
    q: "What happens if I delete a workspace or board by mistake?",
    a: "Deleted workspaces and boards go to Trash for 30 days before permanent removal, and owners can restore them anytime in that window.",
  },
  {
    q: "Do guests need an account to view a board?",
    a: "Workspaces can be public, invite-only, or private. Invite links and join codes let teammates hop in with the right role in one click.",
  },
  {
    q: "Is my data encrypted?",
    a: "All traffic is encrypted in transit (HTTPS/WSS), refresh tokens are stored hashed, and access is enforced by a real role-based permission system on every request.",
  },
];

export function FAQ() {
  return (
    <section id="faq" className="scroll-mt-24 bg-subtle/50 py-20 sm:py-28" aria-labelledby="faq-heading">
      <div className="mx-auto max-w-3xl px-4 sm:px-6">
        <div className="text-center">
          <span className="text-xs font-semibold uppercase tracking-[0.2em] text-primary">FAQ</span>
          <h2 id="faq-heading" className="mt-3 font-display text-3xl font-bold tracking-tight sm:text-4xl">
            Questions, answered
          </h2>
        </div>

        <div className="mt-12 space-y-3">
          {FAQS.map((item, index) => (
            <motion.details
              key={item.q}
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-40px" }}
              transition={{ duration: 0.4, delay: index * 0.05 }}
              className="group rounded-xl border bg-card px-5 py-4 open:shadow-sm"
            >
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-medium marker:content-none">
                {item.q}
                <ChevronDown className="size-4 shrink-0 text-muted-foreground transition-transform duration-200 group-open:rotate-180" />
              </summary>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{item.a}</p>
            </motion.details>
          ))}
        </div>
      </div>
    </section>
  );
}
