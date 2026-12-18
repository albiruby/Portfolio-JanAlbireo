"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";
import { useReducedMotion } from "@/lib/motion";
import { getPlate, loadPlate, print, sizeCanvas, themeInks, type PrintMode } from "@/lib/print";

const TRAIL_W = 64;

/**
 * An image run through the print engine in the inks of the current page theme.
 * It arrives in coarse blocks that sharpen, and the pointer paints `trailMode` into it.
 * The real <Image> stays underneath for screen readers, search and browsers without WebGL2.
 */
export function PrintImage({
  src,
  alt,
  mode = "dots",
  trailMode = "photo",
  cell = 5,
  hue = 0,
  warm = 0,
  contrast = 1.25,
  brightness = 0.04,
  invert = false,
  fit = "cover",
  anchor = 0.5,
  sizes,
  priority,
  className = "",
}: {
  src: string;
  alt: string;
  mode?: PrintMode;
  trailMode?: PrintMode;
  /** Cell size in CSS pixels. */
  cell?: number;
  hue?: number;
  warm?: number;
  contrast?: number;
  brightness?: number;
  invert?: boolean;
  fit?: "cover" | "contain";
  anchor?: number;
  sizes: string;
  priority?: boolean;
  className?: string;
}) {
  const host = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const reduce = useReducedMotion();

  useEffect(() => {
    const box = host.current;
    const c = canvas.current;
    const ctx = c?.getContext("2d");
    if (!box || !c || !ctx) return;

    const inks = themeInks(box);
    const trail = document.createElement("canvas");
    const tctx = trail.getContext("2d", { willReadFrequently: true })!;
    let alive = true;
    let raf = 0;
    let visible = false;
    let shown = false;
    let px = reduce ? 1 : 12;
    let last = 0;
    let hotUntil = 0;
    let at: { x: number; y: number } | null = null;

    const draw = () => {
      const plate = getPlate(src);
      if (!plate) return;
      const dpr = sizeCanvas(c);
      const ok = print(ctx, plate, {
        ...inks,
        mode,
        trailMode,
        cell: Math.max(2, Math.round(cell * dpr)),
        px,
        hue,
        warm,
        contrast,
        brightness,
        invert,
        fit,
        anchor,
        trail: performance.now() < hotUntil ? trail : null,
      });
      if (ok && !shown) {
        shown = true;
        c.style.opacity = "1";
      }
    };

    const frame = (now: number) => {
      raf = 0;
      if (!alive) return;
      // Timed, not counted in frames, so slow devices sharpen just as fast.
      const dt = last ? Math.min(0.25, (now - last) / 1000) : 0.016;
      last = now;
      if (shown && px > 1) px = Math.max(1, px - dt * 15);
      if (now < hotUntil) {
        tctx.globalCompositeOperation = "source-over";
        tctx.fillStyle = `rgb(0 0 0 / ${1 - Math.exp(-dt * 4.7)})`;
        tctx.fillRect(0, 0, trail.width, trail.height);
        if (at) {
          const r = trail.width * 0.17;
          const g = tctx.createRadialGradient(at.x, at.y, 0, at.x, at.y, r);
          g.addColorStop(0, "rgb(255 255 255 / 0.5)");
          g.addColorStop(1, "rgb(255 255 255 / 0)");
          tctx.fillStyle = g;
          tctx.fillRect(at.x - r, at.y - r, r * 2, r * 2);
        }
      }
      draw();
      if (visible && (px > 1 || now < hotUntil + 60)) raf = requestAnimationFrame(frame);
      else last = 0;
    };
    const wake = () => {
      if (!raf && alive) raf = requestAnimationFrame(frame);
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      const r = box.getBoundingClientRect();
      if (performance.now() > hotUntil) {
        trail.width = TRAIL_W;
        trail.height = Math.max(8, Math.round((TRAIL_W * r.height) / r.width));
        tctx.fillStyle = "#000";
        tctx.fillRect(0, 0, trail.width, trail.height);
      }
      at = { x: ((e.clientX - r.left) / r.width) * trail.width, y: ((e.clientY - r.top) / r.height) * trail.height };
      hotUntil = performance.now() + 1500;
      wake();
    };
    const onLeave = () => {
      at = null;
    };

    const io = new IntersectionObserver(
      ([e]) => {
        visible = e.isIntersecting;
        if (!visible) return;
        loadPlate(src).then(wake, () => {});
      },
      { rootMargin: "60px" },
    );
    io.observe(box);
    const ro = new ResizeObserver(() => {
      if (shown) wake();
    });
    ro.observe(box);
    box.addEventListener("pointermove", onMove);
    box.addEventListener("pointerleave", onLeave);
    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      box.removeEventListener("pointermove", onMove);
      box.removeEventListener("pointerleave", onLeave);
    };
  }, [src, mode, trailMode, cell, hue, warm, contrast, brightness, invert, fit, anchor, reduce]);

  return (
    <div ref={host} data-print className={`print-host absolute inset-0 ${className}`}>
      <Image
        src={src}
        alt={alt}
        fill
        sizes={sizes}
        priority={priority}
        // Until the print is ready the picture waits in grey, so it never flashes in full colour.
        className={`${fit === "cover" ? "object-cover" : "object-contain"} ${mode === "photo" ? "" : "grayscale"}`}
        style={{ objectPosition: `50% ${anchor * 100}%` }}
      />
      <canvas ref={canvas} aria-hidden className="absolute inset-0 h-full w-full opacity-0 transition-opacity duration-300" />
    </div>
  );
}
