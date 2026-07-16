"use client";

/**
 * Soft glow that trails the pointer across the marketing page. Pointer-events
 * pass straight through; hidden on touch devices and under reduced motion.
 */
import { motion, useMotionValue, useReducedMotion, useSpring } from "framer-motion";
import { useEffect, useState } from "react";

export function CursorGlow() {
  const reducedMotion = useReducedMotion();
  const [enabled, setEnabled] = useState(false);
  const x = useMotionValue(-400);
  const y = useMotionValue(-400);
  const springX = useSpring(x, { stiffness: 120, damping: 20, mass: 0.4 });
  const springY = useSpring(y, { stiffness: 120, damping: 20, mass: 0.4 });

  useEffect(() => {
    if (reducedMotion) return;
    if (!window.matchMedia("(pointer: fine)").matches) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- gating on a browser capability that can't be read during render
    setEnabled(true);
    const onMove = (event: PointerEvent): void => {
      x.set(event.clientX - 200);
      y.set(event.clientY - 200);
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, [reducedMotion, x, y]);

  if (!enabled) return null;

  return (
    <motion.div
      aria-hidden
      className="pointer-events-none fixed left-0 top-0 z-0 size-[400px] rounded-full opacity-40 blur-3xl"
      style={{
        x: springX,
        y: springY,
        background:
          "radial-gradient(circle, color-mix(in srgb, var(--aurora-a) 26%, transparent), transparent 65%)",
      }}
    />
  );
}
