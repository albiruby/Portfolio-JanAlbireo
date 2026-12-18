"use client";

import { useEffect, useRef } from "react";
import { useReducedMotion } from "@/lib/motion";

const CELL = 12;
const REACH = 5;

/**
 * Halftone dots bloom under the pointer and shrink away behind it. The system cursor stays.
 * Off on touch screens, under reduced motion, and over anything that has its own pointer effect.
 */
export function HalftoneCursor() {
  const ref = useRef<HTMLCanvasElement>(null);
  const reduce = useReducedMotion();

  useEffect(() => {
    const c = ref.current;
    const ctx = c?.getContext("2d");
    if (!c || !ctx || reduce || !window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    let raf = 0;
    let color = "";
    const cells = new Map<number, number>();

    const size = () => {
      c.width = window.innerWidth;
      c.height = window.innerHeight;
      cells.clear();
    };
    const frame = () => {
      ctx.clearRect(0, 0, c.width, c.height);
      ctx.fillStyle = color;
      ctx.beginPath();
      for (const [key, heat] of cells) {
        const next = heat * 0.9;
        if (next < 0.03) {
          cells.delete(key);
          continue;
        }
        cells.set(key, next);
        const x = ((key % 4096) + 0.5) * CELL;
        const y = (Math.floor(key / 4096) + 0.5) * CELL;
        const r = Math.sqrt(next) * CELL * 0.42;
        ctx.moveTo(x + r, y);
        ctx.arc(x, y, r, 0, Math.PI * 2);
      }
      ctx.fill();
      raf = cells.size ? requestAnimationFrame(frame) : 0;
    };
    const onMove = (e: PointerEvent) => {
      const el = e.target as Element | null;
      if (el?.closest?.("[data-print], canvas, input, select, [data-no-halo]")) return;
      color = getComputedStyle(document.documentElement).getPropertyValue("--gold");
      const cx = e.clientX / CELL;
      const cy = e.clientY / CELL;
      for (let y = Math.floor(cy - REACH); y <= cy + REACH; y++) {
        for (let x = Math.floor(cx - REACH); x <= cx + REACH; x++) {
          if (x < 0 || y < 0) continue;
          const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy) / REACH;
          if (d >= 1) continue;
          const key = y * 4096 + x;
          cells.set(key, Math.max(cells.get(key) ?? 0, (1 - d) ** 2 * 0.8));
        }
      }
      if (!raf) raf = requestAnimationFrame(frame);
    };
    size();
    window.addEventListener("resize", size);
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", size);
      window.removeEventListener("pointermove", onMove);
    };
  }, [reduce]);

  return <canvas ref={ref} aria-hidden className="pointer-events-none fixed inset-0 z-[45] opacity-45" />;
}
