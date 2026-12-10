"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { useAppContext } from "@/components/Providers";
import { loadImage, optimizedSrc, prefersReducedMotion, readCssVar, sampleLuminance } from "@/lib/raster";

type HalftoneImageProps = {
  src: string;
  alt: string;
  sizes: string;
  /** Focal point used by both the photo and the dot screen, 0..1. */
  focusX?: number;
  focusY?: number;
  /** Dot pitch in CSS px. */
  pitch?: number;
  tone?: "ink" | "accent";
  priority?: boolean;
};

/**
 * A colour photo that "comes off the press": when it first scrolls into view a halftone
 * plate of the same image covers it, then a scan bar wipes the plate away top to bottom.
 * After that the photo stays plainly visible. Reduced motion skips the plate entirely.
 */
export function HalftoneImage({
  src,
  alt,
  sizes,
  focusX = 0.5,
  focusY = 0.5,
  pitch = 6,
  tone = "ink",
  priority = false,
}: HalftoneImageProps) {
  const { theme } = useAppContext();
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  // plate: halftone covers the photo; printing: the wipe is running; done: photo only.
  const [stage, setStage] = useState<"plate" | "printing" | "done">("plate");

  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Reduced motion: the plate is hidden by CSS, so there is nothing to print.
    if (prefersReducedMotion()) return;

    let cancelled = false;
    let timer = 0;
    let img: HTMLImageElement | null = null;
    const darkMode = theme === "dark";

    const draw = () => {
      if (!img) return;
      const rect = wrap.getBoundingClientRect();
      if (rect.width < 10 || rect.height < 10) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(rect.width * dpr);
      canvas.height = Math.round(rect.height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const cols = Math.ceil(rect.width / pitch);
      const rows = Math.ceil(rect.height / pitch);
      const lum = sampleLuminance(img, cols, rows, 1, focusX, focusY);

      ctx.fillStyle = readCssVar("--surface", canvas);
      ctx.fillRect(0, 0, rect.width, rect.height);
      ctx.fillStyle = readCssVar(tone === "accent" ? "--accent" : "--ink", canvas);

      const maxR = pitch * 0.62;
      for (let r = 0; r < rows; r++) {
        // Offset alternate rows for a classic 45-degree screen.
        const shift = r % 2 ? pitch / 2 : 0;
        for (let c = 0; c < cols; c++) {
          const v = darkMode ? lum[r * cols + c] : 1 - lum[r * cols + c];
          const radius = Math.sqrt(v) * maxR;
          if (radius < 0.35) continue;
          ctx.beginPath();
          ctx.arc(c * pitch + pitch / 2 + shift, r * pitch + pitch / 2, radius, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    };

    const ro = new ResizeObserver(draw);
    const io = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        io.disconnect();
        loadImage(optimizedSrc(src, 384))
          .then((loaded) => {
            if (cancelled) return;
            img = loaded;
            draw();
            ro.observe(wrap);
            // Hold the plate briefly so the print reads, then run the wipe once.
            timer = window.setTimeout(() => setStage("printing"), 260);
          })
          .catch(() => {
            // Without a dot screen the colour photo underneath simply shows.
            if (!cancelled) setStage("done");
          });
      },
      { rootMargin: "0px 0px -12% 0px" }
    );
    io.observe(wrap);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      io.disconnect();
      ro.disconnect();
    };
  }, [src, focusX, focusY, pitch, tone, theme]);

  const printing = stage === "printing";

  return (
    <div ref={wrapRef} className="absolute inset-0 overflow-hidden bg-surface">
      <Image
        src={src}
        alt={alt}
        fill
        sizes={sizes}
        priority={priority}
        className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.035]"
        style={{ objectPosition: `${focusX * 100}% ${focusY * 100}%` }}
      />
      {/* A fine dot screen over the photo keeps the print texture without hiding it. */}
      <div aria-hidden="true" className="print-screen pointer-events-none absolute inset-0" />
      {stage !== "done" && (
        <>
          <canvas
            ref={canvasRef}
            aria-hidden="true"
            onTransitionEnd={() => setStage("done")}
            className="absolute inset-0 h-full w-full bg-surface transition-[clip-path] motion-reduce:hidden duration-[1100ms] ease-[cubic-bezier(.6,0,.2,1)]"
            style={{ clipPath: printing ? "inset(100% 0 0 0)" : "inset(0 0 0 0)" }}
          />
          <span
            aria-hidden="true"
            className="absolute inset-x-0 h-[3px] bg-accent motion-reduce:hidden transition-[top,opacity] duration-[1100ms] ease-[cubic-bezier(.6,0,.2,1)]"
            style={{ top: printing ? "100%" : "0%", opacity: printing ? 1 : 0 }}
          />
        </>
      )}
    </div>
  );
}
