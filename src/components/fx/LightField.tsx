"use client";

import { useEffect, useRef } from "react";
import { useReducedMotion } from "@/lib/motion";
import { loopInView, printField, sizeCanvas, themeInks, hexToRgb } from "@/lib/print";

/** Folds of light in halftone dots, drifting behind a section and parting around the pointer. */
export function LightField({ className = "" }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const reduce = useReducedMotion();

  useEffect(() => {
    const c = ref.current;
    const ctx = c?.getContext("2d");
    if (!c || !ctx) return;
    const { paper, accent } = themeInks(c);
    const blue = hexToRgb(getComputedStyle(c).getPropertyValue("--blue"));
    const goal: [number, number] = [0.72, 0.35];
    const at: [number, number] = [0.72, 0.35];
    const draw = (time: number) => {
      const dpr = sizeCanvas(c, 1);
      printField(ctx, { cell: 9 * dpr, time, pointer: at, ink: accent, paper, accent: blue });
    };
    if (reduce) {
      draw(6);
      const ro = new ResizeObserver(() => draw(6));
      ro.observe(c);
      return () => ro.disconnect();
    }
    const move = (e: PointerEvent) => {
      const r = c.getBoundingClientRect();
      goal[0] = (e.clientX - r.left) / r.width;
      goal[1] = (e.clientY - r.top) / r.height;
    };
    window.addEventListener("pointermove", move, { passive: true });
    const stop = loopInView(
      c,
      (t, dt) => {
        const k = Math.min(1, dt * 3);
        at[0] += (goal[0] - at[0]) * k;
        at[1] += (goal[1] - at[1]) * k;
        draw(t);
      },
      40,
    );
    return () => {
      stop();
      window.removeEventListener("pointermove", move);
    };
  }, [reduce]);

  return <canvas ref={ref} aria-hidden className={`pointer-events-none absolute inset-0 h-full w-full ${className}`} />;
}
