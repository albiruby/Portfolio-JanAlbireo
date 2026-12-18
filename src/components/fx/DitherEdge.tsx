"use client";

import { useEffect, useRef } from "react";
import { scrollState, useReducedMotion } from "@/lib/motion";
import { loopInView } from "@/lib/print";

// 8x8 ordered-dither thresholds.
const BAYER = [
  0, 32, 8, 40, 2, 34, 10, 42, 48, 16, 56, 24, 50, 18, 58, 26, 12, 44, 4, 36, 14, 46, 6, 38, 60, 28, 52, 20, 62, 30, 54,
  22, 3, 35, 11, 43, 1, 33, 9, 41, 51, 19, 59, 27, 49, 17, 57, 25, 15, 47, 7, 39, 13, 45, 5, 37, 63, 31, 55, 23, 61, 29,
  53, 21,
].map((v) => (v + 0.5) / 64);

const ROWS = 40;

/**
 * A curtain of dither hanging between two sections. It is short at rest and stretches with
 * scroll speed, breaking up into pixels at its ragged edge. `flip` hangs it upward.
 */
export function DitherEdge({ flip = false, className = "" }: { flip?: boolean; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const reduce = useReducedMotion();

  useEffect(() => {
    const c = ref.current;
    const ctx = c?.getContext("2d");
    if (!c || !ctx) return;
    let drop = 0;
    let drawn = -1;
    const draw = (t: number) => {
      const px = window.innerWidth < 768 ? 4 : 6;
      const cols = Math.ceil(c.clientWidth / px);
      if (c.width !== cols) c.width = cols;
      c.height = ROWS;
      ctx.fillStyle = getComputedStyle(c).getPropertyValue("--gold");
      for (let x = 0; x < cols; x++) {
        // Slow swell along the hem, so the edge is never a straight line.
        const hem = 0.75 + 0.25 * Math.sin(x * 0.045 + t * 0.6) * Math.sin(x * 0.017 - t * 0.35);
        const len = (9 + drop * (ROWS - 9)) * hem;
        for (let y = 0; y < len; y++) {
          if (1 - y / len > BAYER[(y % 8) * 8 + (x % 8)]) ctx.fillRect(x, y, 1, 1);
        }
      }
    };
    if (reduce) {
      draw(0);
      const ro = new ResizeObserver(() => draw(0));
      ro.observe(c);
      return () => ro.disconnect();
    }
    return loopInView(
      c,
      (t, dt) => {
        const want = Math.min(1, Math.abs(scrollState.velocity) / 70);
        drop += (want - drop) * Math.min(1, dt * (want > drop ? 14 : 3.2));
        // At rest the hem only drifts, so a few frames a second are enough.
        const key = drop > 0.01 ? t * 1000 : Math.floor(t * 8);
        if (key === drawn) return;
        drawn = key;
        draw(t);
      },
      40,
    );
  }, [reduce]);

  return (
    <canvas
      ref={ref}
      aria-hidden
      className={`pointer-events-none block h-[160px] w-full opacity-80 [image-rendering:pixelated] md:h-[240px] ${
        flip ? "-scale-y-100" : ""
      } ${className}`}
    />
  );
}
