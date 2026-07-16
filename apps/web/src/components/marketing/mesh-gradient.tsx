"use client";

/**
 * Animated mesh gradient — five slow-orbiting radial blobs on a canvas.
 * Pauses offscreen (IntersectionObserver) and freezes on reduced motion.
 */
import { useEffect, useRef } from "react";
import { useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";

interface Blob {
  hue: [number, number, number];
  baseX: number;
  baseY: number;
  radius: number;
  speed: number;
  phase: number;
  drift: number;
}

const BLOBS: Blob[] = [
  { hue: [110, 98, 255], baseX: 0.22, baseY: 0.28, radius: 0.42, speed: 0.28, phase: 0.0, drift: 0.1 },
  { hue: [55, 200, 255], baseX: 0.78, baseY: 0.24, radius: 0.36, speed: 0.22, phase: 2.1, drift: 0.12 },
  { hue: [74, 222, 128], baseX: 0.7, baseY: 0.78, radius: 0.34, speed: 0.19, phase: 4.0, drift: 0.09 },
  { hue: [255, 184, 107], baseX: 0.3, baseY: 0.82, radius: 0.3, speed: 0.24, phase: 1.2, drift: 0.08 },
  { hue: [167, 139, 250], baseX: 0.5, baseY: 0.5, radius: 0.46, speed: 0.16, phase: 5.3, drift: 0.14 },
];

export function MeshGradient({ className }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const context = canvas.getContext("2d");
    if (!context) return;

    let raf = 0;
    let visible = true;
    let width = 0;
    let height = 0;

    const resize = (): void => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      width = rect.width;
      height = rect.height;
      canvas.width = Math.round(rect.width * dpr);
      canvas.height = Math.round(rect.height * dpr);
      context.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const paint = (t: number): void => {
      context.clearRect(0, 0, width, height);
      context.globalCompositeOperation = "lighter";
      for (const blob of BLOBS) {
        const angle = t * blob.speed + blob.phase;
        const x = (blob.baseX + Math.cos(angle) * blob.drift) * width;
        const y = (blob.baseY + Math.sin(angle * 1.3) * blob.drift) * height;
        const radius = blob.radius * Math.max(width, height);
        const gradient = context.createRadialGradient(x, y, 0, x, y, radius);
        const [r, g, b] = blob.hue;
        gradient.addColorStop(0, `rgba(${r}, ${g}, ${b}, 0.35)`);
        gradient.addColorStop(1, "rgba(0, 0, 0, 0)");
        context.fillStyle = gradient;
        context.fillRect(0, 0, width, height);
      }
      context.globalCompositeOperation = "source-over";
    };

    const loop = (now: number): void => {
      if (visible) paint(now / 1000);
      raf = requestAnimationFrame(loop);
    };

    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    const io = new IntersectionObserver(([entry]) => {
      visible = entry?.isIntersecting ?? true;
    });
    io.observe(canvas);

    if (reducedMotion) {
      paint(2.5); // a single pleasant static frame
    } else {
      raf = requestAnimationFrame(loop);
    }

    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
      io.disconnect();
    };
  }, [reducedMotion]);

  return <canvas ref={canvasRef} aria-hidden className={cn("size-full", className)} />;
}
