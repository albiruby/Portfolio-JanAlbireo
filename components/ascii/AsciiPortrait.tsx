"use client";

import { useEffect, useRef, useState } from "react";
import {
  loadImage,
  optimizedSrc,
  prefersReducedMotion,
  readCssVar,
  sampleLuminance,
  sharpen,
} from "@/lib/raster";

// The portrait is a printed plate: dark ink on paper in both themes, so the dark hair
// and shirt that carry the likeness stay dense. Inverting for dark mode produced a weak negative.
const PLATE_INK = "#121211";
const PLATE_ACCENT = "#c22f17";

// Sparse to dense. Index 0 is blank paper.
const RAMP = " .'`,:;-~=+*cxoa#%&$@";
const NOISE = "#%&@$*+=-:/\\|<>?";

type AsciiPortraitProps = {
  src: string;
  alt: string;
  /** Focal point of the crop, 0..1. */
  focusX?: number;
  focusY?: number;
  /** Glyph size in CSS px; the grid adapts to the box. */
  fontSize?: number;
  /** Raises mid-tones before mapping to glyphs. */
  gamma?: number;
  /** >1 crops tighter around the focal point. */
  zoom?: number;
  /** Edge emphasis, 0 = off. */
  sharpness?: number;
  /** Fades the frame edges to paper so the subject stands alone. */
  vignette?: boolean;
  /** Called when the source image cannot be loaded. */
  onError?: () => void;
  className?: string;
};

/**
 * Renders a photo as monospace characters on a canvas. Characters resolve in on mount
 * and scramble into the accent colour around the pointer.
 */
export function AsciiPortrait({
  src,
  alt,
  focusX = 0.5,
  focusY = 0.25,
  fontSize = 9,
  gamma = 1.15,
  zoom = 1,
  sharpness = 0.6,
  vignette = false,
  onError,
  className = "",
}: AsciiPortraitProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);
  const onErrorRef = useRef(onError);
  useEffect(() => {
    onErrorRef.current = onError;
  });

  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let cancelled = false;
    let raf = 0;
    let img: HTMLImageElement | null = null;
    let cols = 0;
    let rows = 0;
    let cellW = 0;
    let cellH = 0;
    let glyphs: Uint8Array = new Uint8Array(0); // ramp index per cell
    let order: Float32Array = new Float32Array(0); // reveal threshold per cell
    let revealStart = 0;
    const reduced = prefersReducedMotion();
    const pointer = { x: -9999, y: -9999, active: false };
    const fontFamily = readCssVar("--font-code", canvas) || "monospace";
    const ink = PLATE_INK;
    const accent = PLATE_ACCENT;

    const build = () => {
      if (!img) return;
      const rect = wrap.getBoundingClientRect();
      if (rect.width < 10 || rect.height < 10) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(rect.width * dpr);
      canvas.height = Math.round(rect.height * dpr);
      canvas.style.width = `${rect.width}px`;
      canvas.style.height = `${rect.height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      cellW = fontSize * 0.6;
      cellH = fontSize * 1.08;
      cols = Math.max(8, Math.floor(rect.width / cellW));
      rows = Math.max(8, Math.floor(rect.height / cellH));
      // Re-centre the grid in the box.
      cellW = rect.width / cols;
      cellH = rect.height / rows;

      const lum = sharpen(
        sampleLuminance(img, cols, rows, cellW / cellH, focusX, focusY, zoom),
        cols,
        rows,
        sharpness
      );
      glyphs = new Uint8Array(cols * rows);
      order = new Float32Array(cols * rows);
      const last = RAMP.length - 1;
      for (let i = 0; i < lum.length; i++) {
        // Light theme: dark pixels get dense glyphs. Dark theme: bright pixels do.
        let v = 1 - lum[i];
        const row = Math.floor(i / cols);
        if (vignette) {
          // Elliptical falloff centred slightly above the middle (head and shoulders).
          const nx = ((i % cols) / cols - 0.5) / 0.5;
          const ny = (row / rows - 0.45) / 0.62;
          const d = Math.sqrt(nx * nx + ny * ny);
          const keep = 1 - Math.min(1, Math.max(0, (d - 0.62) / 0.4));
          v *= keep * keep;
        }
        // Drop the faintest tones to blank paper so the background stays quiet.
        const floored = Math.max(0, (v - 0.12) / 0.88);
        const shaped = Math.pow(Math.min(1, floored), gamma);
        glyphs[i] = Math.round(shaped * last);
        // Top-to-bottom sweep with jitter, like a slow print head.
        order[i] = (row / rows) * 0.7 + Math.random() * 0.3;
      }
    };

    const draw = (now: number) => {
      const w = cols * cellW;
      const h = rows * cellH;
      ctx.clearRect(0, 0, w, h);
      ctx.font = `${fontSize}px ${fontFamily}`;
      ctx.textBaseline = "top";

      const progress = reduced ? 1 : Math.min(1, (now - revealStart) / 1400);
      const radius = 70;
      let animating = progress < 1;

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const i = r * cols + c;
          const g = glyphs[i];
          if (g === 0) continue;
          const x = c * cellW;
          const y = r * cellH;

          if (order[i] > progress) {
            // Not printed yet: a faint flicker just ahead of the sweep.
            if (order[i] - progress < 0.08) {
              ctx.fillStyle = accent;
              ctx.fillText(NOISE[(Math.random() * NOISE.length) | 0], x, y);
            }
            continue;
          }

          if (pointer.active) {
            const dx = x - pointer.x;
            const dy = y - pointer.y;
            const d2 = dx * dx + dy * dy;
            if (d2 < radius * radius) {
              const falloff = 1 - Math.sqrt(d2) / radius;
              if (Math.random() < falloff * 0.9) {
                ctx.fillStyle = accent;
                ctx.fillText(NOISE[(Math.random() * NOISE.length) | 0], x, y);
                animating = true;
                continue;
              }
            }
          }

          ctx.fillStyle = ink;
          ctx.fillText(RAMP[g], x, y);
        }
      }

      if (animating && !cancelled) raf = requestAnimationFrame(draw);
      else raf = 0;
    };

    const kick = () => {
      if (!raf && !cancelled) raf = requestAnimationFrame(draw);
    };

    const onMove = (e: PointerEvent) => {
      if (reduced || e.pointerType === "touch") return;
      const rect = canvas.getBoundingClientRect();
      pointer.x = e.clientX - rect.left;
      pointer.y = e.clientY - rect.top;
      pointer.active = true;
      kick();
    };
    const onLeave = () => {
      pointer.active = false;
      kick();
    };

    const ro = new ResizeObserver(() => {
      build();
      kick();
    });

    loadImage(optimizedSrc(src, 640))
      .then((loaded) => {
        if (cancelled) return;
        img = loaded;
        build();
        setReady(true);
        revealStart = performance.now();
        kick();
        ro.observe(wrap);
      })
      .catch(() => {
        if (!cancelled) onErrorRef.current?.();
      });

    wrap.addEventListener("pointermove", onMove);
    wrap.addEventListener("pointerleave", onLeave);

    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      ro.disconnect();
      wrap.removeEventListener("pointermove", onMove);
      wrap.removeEventListener("pointerleave", onLeave);
    };
  }, [src, focusX, focusY, fontSize, gamma, zoom, sharpness, vignette]);

  return (
    <div ref={wrapRef} className={`relative h-full w-full bg-[#f4f2ec] ${className}`}>
      <canvas ref={canvasRef} role="img" aria-label={alt} className="absolute inset-0" />
      {!ready && (
        <p className="meta absolute inset-0 flex items-center justify-center text-[#5e5c56]" aria-hidden="true">
          RENDERING GLYPHS
        </p>
      )}
    </div>
  );
}
