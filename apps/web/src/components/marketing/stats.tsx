"use client";

/**
 * Animated statistics — counters ease up when scrolled into view.
 */
import { useEffect, useRef, useState } from "react";
import { motion, useInView, useReducedMotion } from "framer-motion";

const STATS = [
  { value: 12_000, suffix: "+", label: "boards created every week" },
  { value: 98, suffix: "%", label: "of sessions stay under 50 ms sync" },
  { value: 40, suffix: "+", label: "canvas tools and templates" },
  { value: 4.9, suffix: "/5", label: "average rating from teams", decimals: 1 },
];

function Counter({ value, suffix, decimals = 0 }: { value: number; suffix: string; decimals?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: "-80px" });
  const reducedMotion = useReducedMotion();
  const [display, setDisplay] = useState(reducedMotion ? value : 0);

  useEffect(() => {
    if (!inView) return;
    if (reducedMotion) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time sync once the element scrolls into view, not a render-derivable value
      setDisplay(value);
      return;
    }
    const duration = 1400;
    const start = performance.now();
    let raf = 0;
    const tick = (now: number): void => {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(value * eased);
      if (progress < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [inView, value, reducedMotion]);

  return (
    <span ref={ref} className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
      {display.toLocaleString("en-US", { maximumFractionDigits: decimals, minimumFractionDigits: decimals })}
      <span className="aurora-text">{suffix}</span>
    </span>
  );
}

export function Stats() {
  return (
    <section className="border-y bg-subtle/50 py-14" aria-label="FlowBoard by the numbers">
      <div className="mx-auto grid max-w-6xl grid-cols-2 gap-8 px-4 sm:px-6 lg:grid-cols-4">
        {STATS.map((stat, index) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-60px" }}
            transition={{ duration: 0.45, delay: index * 0.08, ease: [0.22, 1, 0.36, 1] }}
            className="flex flex-col items-center gap-2 text-center"
          >
            <Counter value={stat.value} suffix={stat.suffix} decimals={stat.decimals} />
            <span className="max-w-[200px] text-sm text-muted-foreground">{stat.label}</span>
          </motion.div>
        ))}
      </div>
    </section>
  );
}
