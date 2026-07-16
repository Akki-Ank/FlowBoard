"use client";

/**
 * Hero — animated mesh gradient, floating glass shapes with mouse parallax,
 * aurora headline, magnetic CTAs, and a live-feeling board preview card.
 */
import Link from "next/link";
import { useRef, type ReactNode } from "react";
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
  type MotionValue,
} from "framer-motion";
import { ArrowRight, MousePointer2, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Magnetic } from "./magnetic";
import { MeshGradient } from "./mesh-gradient";

const EASE = [0.22, 1, 0.36, 1] as const;

function Parallax({
  mx,
  my,
  depth,
  className,
  children,
}: {
  mx: MotionValue<number>;
  my: MotionValue<number>;
  depth: number;
  className?: string;
  children?: ReactNode;
}) {
  const x = useTransform(mx, (value) => value * depth);
  const y = useTransform(my, (value) => value * depth);
  return (
    <motion.div style={{ x, y }} className={className} aria-hidden>
      {children}
    </motion.div>
  );
}

function PreviewSticky({ color, text, className, delay }: { color: string; text: string; className?: string; delay: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.8, rotate: -4 }}
      animate={{ opacity: 1, scale: 1, rotate: 0 }}
      transition={{ delay, duration: 0.5, ease: EASE }}
      className={`absolute flex size-20 items-center justify-center rounded-lg p-2 text-center text-[10px] font-medium leading-tight text-slate-800 shadow-md sm:size-24 sm:text-xs ${className}`}
      style={{ backgroundColor: color }}
    >
      {text}
    </motion.div>
  );
}

function PreviewCursor({ name, color, className, delay }: { name: string; color: string; className?: string; delay: number }) {
  const reducedMotion = useReducedMotion();
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={reducedMotion ? { opacity: 1 } : { opacity: 1, x: [0, 14, -8, 0], y: [0, -10, 6, 0] }}
      transition={{ delay, duration: 9, repeat: reducedMotion ? 0 : Infinity, ease: "easeInOut" }}
      className={`absolute z-10 ${className}`}
      aria-hidden
    >
      <MousePointer2 className="size-4" style={{ color, fill: color }} />
      <span
        className="ml-3 whitespace-nowrap rounded-full px-2 py-0.5 text-[10px] font-semibold text-white"
        style={{ backgroundColor: color }}
      >
        {name}
      </span>
    </motion.div>
  );
}

export function Hero() {
  const sectionRef = useRef<HTMLElement>(null);
  const reducedMotion = useReducedMotion();
  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const mx = useSpring(rawX, { stiffness: 60, damping: 20 });
  const my = useSpring(rawY, { stiffness: 60, damping: 20 });

  const onPointerMove = (event: React.PointerEvent): void => {
    if (reducedMotion) return;
    const rect = sectionRef.current?.getBoundingClientRect();
    if (!rect) return;
    rawX.set(((event.clientX - rect.left) / rect.width - 0.5) * 2);
    rawY.set(((event.clientY - rect.top) / rect.height - 0.5) * 2);
  };

  return (
    <section
      ref={sectionRef}
      onPointerMove={onPointerMove}
      className="relative overflow-hidden pb-20 pt-32 sm:pb-28 sm:pt-40"
      aria-labelledby="hero-heading"
    >
      {/* Backdrop layers */}
      <div className="absolute inset-0 -z-10">
        <MeshGradient className="opacity-70 dark:opacity-50" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_30%,var(--background)_85%)]" />
      </div>

      {/* Floating translucent shapes on parallax layers */}
      <Parallax mx={mx} my={my} depth={-18} className="absolute left-[8%] top-24 hidden lg:block">
        <div className="glass size-24 rounded-3xl motion-safe:animate-float" style={{ animationDelay: "0.2s" }} />
      </Parallax>
      <Parallax mx={mx} my={my} depth={26} className="absolute right-[10%] top-36 hidden lg:block">
        <div className="glass size-16 rounded-full motion-safe:animate-float" style={{ animationDelay: "1.4s" }} />
      </Parallax>
      <Parallax mx={mx} my={my} depth={-30} className="absolute bottom-40 right-[22%] hidden lg:block">
        <div
          className="glass size-14 rotate-45 rounded-2xl motion-safe:animate-float"
          style={{ animationDelay: "2.6s" }}
        />
      </Parallax>

      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="mx-auto max-w-3xl text-center">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: EASE }}
          >
            <span className="glass inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-medium text-muted-foreground">
              <span className="relative flex size-2">
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-[var(--aurora-c)] opacity-60" />
                <span className="relative inline-flex size-2 rounded-full bg-[var(--aurora-c)]" />
              </span>
              Realtime collaboration, reimagined
            </span>
          </motion.div>

          <motion.h1
            id="hero-heading"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.08, ease: EASE }}
            className="mt-6 font-display text-4xl font-bold leading-[1.08] tracking-tight sm:text-6xl"
          >
            Where teams
            <br />
            <span className="aurora-text">think together</span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.16, ease: EASE }}
            className="mx-auto mt-6 max-w-xl text-balance text-base text-muted-foreground sm:text-lg"
          >
            An infinite canvas with live cursors, sticky notes, flowcharts, and chat — fast enough to keep
            up with your best ideas, and beautiful enough to present them.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.24, ease: EASE }}
            className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row"
          >
            <Magnetic>
              <Button variant="aurora" size="lg" asChild>
                <Link href="/register">
                  Start free — no card needed
                  <ArrowRight />
                </Link>
              </Button>
            </Magnetic>
            <Magnetic strength={0.2}>
              <Button variant="outline" size="lg" asChild>
                <a href="#features">
                  <Play />
                  See it in action
                </a>
              </Button>
            </Magnetic>
          </motion.div>
        </div>

        {/* Board preview */}
        <motion.div
          initial={{ opacity: 0, y: 40, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.7, delay: 0.35, ease: EASE }}
          className="relative mx-auto mt-16 max-w-4xl"
        >
          <div className="glass relative overflow-hidden rounded-2xl p-2 shadow-[var(--shadow-lifted)] sm:rounded-3xl">
            <div className="relative h-72 overflow-hidden rounded-xl bg-[#101116] sm:h-96 sm:rounded-2xl">
              {/* dot grid */}
              <div
                className="absolute inset-0 opacity-40"
                style={{
                  backgroundImage: "radial-gradient(rgba(230,232,242,0.18) 1px, transparent 1px)",
                  backgroundSize: "22px 22px",
                }}
              />
              {/* frame */}
              <div className="absolute left-6 top-6 rounded-lg border border-dashed border-white/15 px-24 py-3 sm:left-10 sm:top-10">
                <span className="text-[10px] font-semibold uppercase tracking-widest text-white/40">
                  Sprint ideas
                </span>
              </div>

              <PreviewSticky color="#FDE68A" text="Ship the new onboarding" className="left-10 top-24 sm:left-16 sm:top-28" delay={0.6} />
              <PreviewSticky color="#BBF7D0" text="Realtime cursors ✨" className="left-36 top-40 sm:left-52 sm:top-44" delay={0.75} />
              <PreviewSticky color="#BFDBFE" text="Infinite canvas" className="right-24 top-20 sm:right-40 sm:top-24" delay={0.9} />
              <PreviewSticky color="#FBCFE8" text="Export to PNG" className="right-8 bottom-10 sm:right-16 sm:bottom-16" delay={1.05} />

              {/* connector line */}
              <svg className="absolute inset-0 size-full" aria-hidden>
                <path
                  d="M 170 190 C 240 170, 300 140, 380 120"
                  stroke="rgba(139,135,255,0.7)"
                  strokeWidth="2"
                  fill="none"
                  strokeDasharray="6 6"
                />
              </svg>

              <PreviewCursor name="Mira" color="#37C8FF" className="left-[42%] top-[30%]" delay={1.1} />
              <PreviewCursor name="Devon" color="#4ADE80" className="left-[20%] top-[64%]" delay={1.3} />
              <PreviewCursor name="Sam" color="#FFB86B" className="left-[68%] top-[52%]" delay={1.5} />
            </div>
          </div>
          {/* glow under the card */}
          <div
            aria-hidden
            className="absolute -inset-x-8 -bottom-10 -z-10 h-32 rounded-[50%] opacity-50 blur-3xl"
            style={{ background: "linear-gradient(100deg, var(--aurora-a), var(--aurora-b), var(--aurora-c))" }}
          />
        </motion.div>
      </div>
    </section>
  );
}
