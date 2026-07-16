"use client";

/**
 * Features — a bento grid where each card carries a small living vignette.
 */
import { motion, useReducedMotion } from "framer-motion";
import {
  GitBranch,
  History,
  MessageSquare,
  MousePointer2,
  Shapes,
  ShieldCheck,
  Sparkles,
  Zap,
} from "lucide-react";
import { cn } from "@/lib/utils";

const EASE = [0.22, 1, 0.36, 1] as const;

function Card({
  className,
  icon: Icon,
  title,
  body,
  children,
  index,
}: {
  className?: string;
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  body: string;
  children?: React.ReactNode;
  index: number;
}) {
  return (
    <motion.article
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.5, delay: (index % 3) * 0.08, ease: EASE }}
      className={cn(
        "group relative overflow-hidden rounded-2xl border bg-card p-6 shadow-sm transition-shadow duration-300 hover:shadow-[var(--shadow-soft)]",
        className,
      )}
    >
      <div className="mb-4 inline-flex rounded-xl bg-accent p-2.5 text-accent-foreground transition-transform duration-300 group-hover:scale-110">
        <Icon className="size-5" />
      </div>
      <h3 className="font-display text-lg font-semibold">{title}</h3>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{body}</p>
      {children}
    </motion.article>
  );
}

/** Vignette: two cursors chasing each other inside the realtime card. */
function CursorsVignette() {
  const reducedMotion = useReducedMotion();
  return (
    <div className="relative mt-6 h-24 overflow-hidden rounded-xl bg-muted/60" aria-hidden>
      <motion.div
        className="absolute"
        initial={{ x: 20, y: 20 }}
        animate={reducedMotion ? undefined : { x: [20, 120, 60, 20], y: [20, 40, 70, 20] }}
        transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
      >
        <MousePointer2 className="size-4 text-[var(--aurora-b)]" style={{ fill: "var(--aurora-b)" }} />
      </motion.div>
      <motion.div
        className="absolute"
        initial={{ x: 180, y: 60 }}
        animate={reducedMotion ? undefined : { x: [180, 90, 200, 180], y: [60, 24, 44, 60] }}
        transition={{ duration: 9, repeat: Infinity, ease: "easeInOut" }}
      >
        <MousePointer2 className="size-4 text-[var(--aurora-c)]" style={{ fill: "var(--aurora-c)" }} />
      </motion.div>
      <div className="absolute bottom-3 left-3 flex -space-x-1.5">
        {["#6E62FF", "#37C8FF", "#4ADE80", "#FFB86B"].map((color) => (
          <span key={color} className="size-5 rounded-full border-2 border-card" style={{ backgroundColor: color }} />
        ))}
      </div>
    </div>
  );
}

/** Vignette: sticky notes sliding into a neat row. */
function StickiesVignette() {
  return (
    <div className="mt-6 flex gap-2" aria-hidden>
      {["#FDE68A", "#BBF7D0", "#BFDBFE", "#FBCFE8"].map((color, index) => (
        <motion.span
          key={color}
          initial={{ opacity: 0, y: 12, rotate: -6 }}
          whileInView={{ opacity: 1, y: 0, rotate: index % 2 ? 2 : -2 }}
          viewport={{ once: true }}
          transition={{ delay: 0.3 + index * 0.1, duration: 0.4, ease: EASE }}
          className="h-14 flex-1 rounded-md shadow-sm transition-transform duration-200 hover:-translate-y-1"
          style={{ backgroundColor: color }}
        />
      ))}
    </div>
  );
}

export function Features() {
  return (
    <section id="features" className="scroll-mt-24 py-20 sm:py-28" aria-labelledby="features-heading">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="mx-auto max-w-2xl text-center">
          <motion.span
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            className="text-xs font-semibold uppercase tracking-[0.2em] text-primary"
          >
            Everything on one canvas
          </motion.span>
          <motion.h2
            id="features-heading"
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5, ease: EASE }}
            className="mt-3 font-display text-3xl font-bold tracking-tight sm:text-4xl"
          >
            Built for the way ideas actually happen
          </motion.h2>
        </div>

        <div className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Card
            index={0}
            icon={MousePointer2}
            title="Multiplayer that feels instant"
            body="Live cursors, selections, and presence for everyone on the board — synced in milliseconds over websockets."
            className="lg:row-span-2"
          >
            <CursorsVignette />
          </Card>
          <Card
            index={1}
            icon={Shapes}
            title="Every tool you reach for"
            body="Sticky notes, shapes, frames, connectors, tables, freehand ink, images, and emoji — with snap-to-grid and smart alignment."
          >
            <StickiesVignette />
          </Card>
          <Card
            index={2}
            icon={MessageSquare}
            title="Talk where you work"
            body="Workspace chat with threads and mentions, plus comments pinned right to the canvas."
          />
          <Card
            index={3}
            icon={GitBranch}
            title="Flowcharts & mind maps"
            body="Connectors that stay attached while you rearrange. Diagram templates get you started in one click."
          />
          <Card
            index={4}
            icon={History}
            title="Version history"
            body="Autosaved snapshots and named checkpoints. Rewind any board without fear — restoring makes a backup first."
          />
          <Card
            index={5}
            icon={ShieldCheck}
            title="Roles that scale"
            body="Owner, admin, editor, viewer, and guest — a real permission system enforced end to end."
          />
          <Card
            index={6}
            icon={Zap}
            title="Fast at any size"
            body="A rendering pipeline tuned for hundreds of objects at 60 fps, with throttled sync that never floods the wire."
          />
          <Card
            index={7}
            icon={Sparkles}
            title="Exports that look great"
            body="Ship your board as PNG, SVG, PDF, or JSON — pixel-perfect for decks, docs, and handoffs."
          />
        </div>
      </div>
    </section>
  );
}
