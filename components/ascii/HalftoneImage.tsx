"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import { useAppContext } from "@/components/Providers";
import { loadImage, optimizedSrc, readCssVar, sampleLuminance } from "@/lib/raster";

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
 * A photo printed as a halftone dot screen. The colour original sits underneath and
 * shows through when the nearest `.group` ancestor is hovered or focused.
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

  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let cancelled = false;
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
          })
          .catch(() => {
            // Without a dot screen the colour photo underneath simply shows.
            canvas.style.display = "none";
          });
      },
      { rootMargin: "200px" }
    );
    io.observe(wrap);

    return () => {
      cancelled = true;
      io.disconnect();
      ro.disconnect();
    };
  }, [src, focusX, focusY, pitch, tone, theme]);

  return (
    <div ref={wrapRef} className="absolute inset-0 overflow-hidden bg-surface">
      <Image
        src={src}
        alt={alt}
        fill
        sizes={sizes}
        priority={priority}
        className="object-cover"
        style={{ objectPosition: `${focusX * 100}% ${focusY * 100}%` }}
      />
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="absolute inset-0 h-full w-full transition-opacity duration-300 ease-out group-hover:opacity-0 group-focus-visible:opacity-0"
      />
    </div>
  );
}
