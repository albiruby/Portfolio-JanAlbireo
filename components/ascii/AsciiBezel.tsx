"use client";

import { useEffect, useRef, useState } from "react";
import { prefersReducedMotion, readCssVar } from "@/lib/raster";

const RAMP = ".,-~:;=!*#$@";

type AsciiBezelProps = {
  label: string;
  hint: string;
  className?: string;
};

/**
 * A watch bezel (a torus) rendered in ASCII glyphs. Drag it, use the arrow keys, or
 * scroll past it to turn it. It only moves while you act on it, then settles.
 */
export function AsciiBezel({ label, hint, className = "" }: AsciiBezelProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [grabbing, setGrabbing] = useState(false);

  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!wrap || !canvas || !ctx) return;

    const reduced = prefersReducedMotion();
    let a = 1.05; // tilt around the x axis
    let b = 0.35; // spin around the z axis
    let va = 0;
    let vb = 0;
    let raf = 0;
    let w = 0;
    let h = 0;
    const fontSize = 11;
    const cellW = fontSize * 0.62;

    const draw = () => {
      const cols = Math.floor(w / cellW);
      const rows = Math.floor(h / fontSize);
      if (cols < 4 || rows < 4) return;
      const out = new Int8Array(cols * rows).fill(-1);
      const zbuf = new Float32Array(cols * rows);
      const R1 = 0.42; // tube radius: thin, like a bezel ring
      const R2 = 1.6;
      const K2 = 6;
      const K1 = (Math.min(cols * cellW, rows * fontSize) * K2 * 0.36) / (R1 + R2);
      const cA = Math.cos(a), sA = Math.sin(a), cB = Math.cos(b), sB = Math.sin(b);

      for (let th = 0; th < 6.283; th += 0.09) {
        const ct = Math.cos(th), st = Math.sin(th);
        for (let ph = 0; ph < 6.283; ph += 0.025) {
          const cp = Math.cos(ph), sp = Math.sin(ph);
          const cx = R2 + R1 * ct;
          const cy = R1 * st;
          const x = cx * (cB * cp + sA * sB * sp) - cy * cA * sB;
          const y = cx * (sB * cp - sA * cB * sp) + cy * cA * cB;
          const z = K2 + cA * cx * sp + cy * sA;
          const ooz = 1 / z;
          const px = Math.floor(cols / 2 + (K1 * ooz * x) / cellW);
          const py = Math.floor(rows / 2 - (K1 * ooz * y) / fontSize);
          if (px < 0 || py < 0 || px >= cols || py >= rows) continue;
          const lum = cp * ct * sB - cA * ct * sp - sA * st + cB * (cA * st - ct * sA * sp);
          const i = py * cols + px;
          if (ooz > zbuf[i]) {
            zbuf[i] = ooz;
            out[i] = lum > 0 ? Math.min(RAMP.length - 1, Math.floor(lum * 8)) : 0;
          }
        }
      }

      const ink = readCssVar("--ink", canvas);
      const accent = readCssVar("--accent", canvas);
      ctx.clearRect(0, 0, w, h);
      ctx.font = `${fontSize}px ${readCssVar("--nf-mono", canvas) || "monospace"}`;
      ctx.textBaseline = "top";
      const ox = (w - cols * cellW) / 2;
      const oy = (h - rows * fontSize) / 2;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const v = out[r * cols + c];
          if (v < 0) continue;
          // The brightest facets take the accent plate, the rest print in ink.
          ctx.fillStyle = v >= RAMP.length - 3 ? accent : ink;
          ctx.fillText(RAMP[v], ox + c * cellW, oy + r * fontSize);
        }
      }
    };

    const step = () => {
      a += va;
      b += vb;
      va *= 0.94;
      vb *= 0.94;
      draw();
      raf = Math.abs(va) + Math.abs(vb) > 0.0005 ? requestAnimationFrame(step) : 0;
    };
    const kick = (da: number, db: number) => {
      if (reduced) {
        a += da * 8;
        b += db * 8;
        draw();
        return;
      }
      va += da;
      vb += db;
      if (!raf) raf = requestAnimationFrame(step);
    };

    const resize = () => {
      const rect = wrap.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = rect.width;
      h = rect.height;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw();
    };
    const ro = new ResizeObserver(resize);
    ro.observe(wrap);

    // Pointer drag with inertia.
    let dragging = false;
    let lx = 0;
    let ly = 0;
    const onDown = (e: PointerEvent) => {
      dragging = true;
      lx = e.clientX;
      ly = e.clientY;
      canvas.setPointerCapture(e.pointerId);
      setGrabbing(true);
    };
    const onMove = (e: PointerEvent) => {
      if (!dragging) return;
      const dx = e.clientX - lx;
      const dy = e.clientY - ly;
      lx = e.clientX;
      ly = e.clientY;
      kick(dy * 0.0016, dx * 0.0022);
    };
    const onUp = () => {
      dragging = false;
      setGrabbing(false);
    };
    canvas.addEventListener("pointerdown", onDown);
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerup", onUp);
    canvas.addEventListener("pointercancel", onUp);

    // Scrolling past it turns it a little, so the page itself winds the bezel.
    let lastY = window.scrollY;
    let visible = false;
    const io = new IntersectionObserver((entries) => {
      visible = entries.some((en) => en.isIntersecting);
    });
    io.observe(wrap);
    const onScroll = () => {
      const dy = window.scrollY - lastY;
      lastY = window.scrollY;
      if (visible && !reduced) kick(0, dy * 0.00025);
    };
    window.addEventListener("scroll", onScroll, { passive: true });

    // Keyboard: arrows turn it when focused.
    const onKey = (e: KeyboardEvent) => {
      const map: Record<string, [number, number]> = {
        ArrowLeft: [0, -0.03],
        ArrowRight: [0, 0.03],
        ArrowUp: [-0.03, 0],
        ArrowDown: [0.03, 0],
      };
      const d = map[e.key];
      if (!d) return;
      e.preventDefault();
      kick(d[0], d[1]);
    };
    canvas.addEventListener("keydown", onKey);

    // Redraw on theme change so glyph colours follow the palette.
    const mo = new MutationObserver(draw);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      mo.disconnect();
      window.removeEventListener("scroll", onScroll);
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointercancel", onUp);
      canvas.removeEventListener("keydown", onKey);
    };
  }, []);

  return (
    <figure className={`border border-ink bg-surface ${className}`}>
      <div className="flex items-center justify-between gap-3 border-b border-ink px-3 py-2">
        <span className="meta text-ink">{label}</span>
        <span className="meta text-muted">{hint}</span>
      </div>
      <div ref={wrapRef} className="relative aspect-square w-full">
        <canvas
          ref={canvasRef}
          tabIndex={0}
          role="img"
          aria-label="A watch bezel drawn in ASCII characters. Drag or use the arrow keys to rotate it."
          data-cursor="grab"
          className={`absolute inset-0 h-full w-full touch-none ${grabbing ? "cursor-grabbing" : "cursor-grab"}`}
        />
      </div>
    </figure>
  );
}
