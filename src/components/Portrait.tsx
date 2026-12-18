"use client";

import { useEffect, useRef } from "react";
import { useReducedMotion } from "@/lib/motion";

export type PortraitMode = "dots" | "ascii";

const SRC = "/about/portrait.png";
const RAMP = " .:-=+*";
// The photo is mostly solid ink, so full cells pick from a dense set to read as text, not texture.
const DENSE = "#%@&8$BWM0";
const NOISE = "/\\|_<>*+=#";
const GOLD = "#e9b44c";
const LIGHT = "#ecebe6";

type Ink = { w: number; h: number; dark: Float32Array };
let inkPromise: Promise<Ink> | null = null;

/** Loads the portrait once and turns it into a darkness map (1 = ink, 0 = paper). */
function loadInk(): Promise<Ink> {
  inkPromise ??= new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const c = document.createElement("canvas");
      c.width = img.naturalWidth;
      c.height = img.naturalHeight;
      const x = c.getContext("2d", { willReadFrequently: true })!;
      x.drawImage(img, 0, 0);
      const px = x.getImageData(0, 0, c.width, c.height).data;
      const dark = new Float32Array(c.width * c.height);
      for (let i = 0; i < dark.length; i++) dark[i] = 1 - px[i * 4] / 255;
      resolve({ w: c.width, h: c.height, dark });
    };
    img.onerror = reject;
    img.src = SRC;
  });
  return inkPromise;
}

/**
 * The portrait as a field of points (andreysol / christendijoux style halftone).
 * Points gather from a scatter of stars the first time the section is seen,
 * part around the pointer like light pushing through them, and can be shown
 * as dots or as ASCII characters.
 */
export function Portrait({
  mode,
  className = "",
  dotColor = GOLD,
  hotColor = LIGHT,
}: {
  mode: PortraitMode;
  className?: string;
  /** Dot colour, and the colour of dots near the pointer. */
  dotColor?: string;
  hotColor?: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const introDone = useRef(false);
  const reduce = useReducedMotion();

  useEffect(() => {
    const canvas = canvasRef.current;
    const wrap = canvas?.parentElement;
    if (!canvas || !wrap) return;
    const ctx = canvas.getContext("2d")!;
    const mono =
      getComputedStyle(document.body).getPropertyValue("--font-data").trim() || "monospace";

    let ink: Ink | null = null;
    let W = 0;
    let H = 0;
    let cell = 4;
    let n = 0;
    // Per point: target, current offset, scatter start, darkness, stagger.
    let tx = new Float32Array(0);
    let ty = tx, ox = tx, oy = tx, sx = tx, sy = tx, dk = tx, lag = tx;

    let raf = 0;
    let running = false;
    let inView = false;
    let intro = introDone.current || reduce ? 1 : 0;
    let introStart = 0;
    let lastT = 0;
    const ptr = { x: 0, y: 0, on: false };

    const build = () => {
      if (!ink) return;
      const rect = wrap.getBoundingClientRect();
      W = rect.width;
      H = rect.height;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const cols = mode === "dots" ? 92 : 46;
      cell = W / cols;
      const rows = Math.floor(H / cell);
      const sxImg = ink.w / cols;
      const syImg = ink.h / rows;

      const list: number[] = [];
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          // Box-average the ink under this cell so edges get partial tones.
          const x0 = Math.floor(c * sxImg);
          const y0 = Math.floor(r * syImg);
          const x1 = Math.max(x0 + 1, Math.floor((c + 1) * sxImg));
          const y1 = Math.max(y0 + 1, Math.floor((r + 1) * syImg));
          let sum = 0;
          let cnt = 0;
          for (let y = y0; y < y1 && y < ink.h; y++)
            for (let x = x0; x < x1 && x < ink.w; x++) {
              sum += ink.dark[y * ink.w + x];
              cnt++;
            }
          const d = cnt ? sum / cnt : 0;
          if (d > 0.07) list.push((c + 0.5) * cell, (r + 0.5) * cell, d);
        }
      }

      n = list.length / 3;
      tx = new Float32Array(n);
      ty = new Float32Array(n);
      ox = new Float32Array(n);
      oy = new Float32Array(n);
      sx = new Float32Array(n);
      sy = new Float32Array(n);
      dk = new Float32Array(n);
      lag = new Float32Array(n);
      const reach = Math.max(W, H) * 0.9;
      for (let i = 0; i < n; i++) {
        tx[i] = list[i * 3];
        ty[i] = list[i * 3 + 1];
        dk[i] = list[i * 3 + 2];
        // Scatter: points start spread out like a star field and fly home.
        const a = Math.random() * Math.PI * 2;
        const rr = reach * (0.35 + Math.random() * 0.65);
        sx[i] = Math.cos(a) * rr;
        sy[i] = Math.sin(a) * rr;
        lag[i] = (ty[i] / H) * 0.35 + Math.random() * 0.15;
        if (intro >= 1 && !reduce) {
          // Switching style: a small jolt so the new style visibly re-forms.
          ox[i] = (Math.random() - 0.5) * cell * 6;
          oy[i] = (Math.random() - 0.5) * cell * 6;
        }
      }
      ctx.font = `600 ${cell * 1.15}px ${mono}, monospace`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
    };

    const ease = (t: number) => 1 - Math.pow(1 - Math.min(Math.max(t, 0), 1), 3);

    const draw = (now: number) => {
      ctx.clearRect(0, 0, W, H);
      const R = Math.max(W, H) * 0.16;
      const R2 = R * R;
      let motion = 0;

      if (mode === "dots") {
        const base = new Path2D();
        const lit = new Path2D();
        for (let i = 0; i < n; i++) {
          let x = tx[i];
          let y = ty[i];
          let hot = false;
          if (!reduce) {
            let px = 0;
            let py = 0;
            if (ptr.on) {
              const dx = x - ptr.x;
              const dy = y - ptr.y;
              const d2 = dx * dx + dy * dy;
              if (d2 < R2) {
                const d = Math.sqrt(d2) || 1;
                const f = (1 - d / R) ** 2 * cell * 5;
                px = (dx / d) * f;
                py = (dy / d) * f;
                hot = d < R * 0.75;
              }
            }
            ox[i] += (px - ox[i]) * 0.16;
            oy[i] += (py - oy[i]) * 0.16;
            motion = Math.max(motion, Math.abs(ox[i] - px) + Math.abs(oy[i] - py));
            const k = 1 - ease((intro - lag[i]) / 0.55);
            x += ox[i] + sx[i] * k;
            y += oy[i] + sy[i] * k;
          }
          const r = cell * 0.5 * Math.sqrt(dk[i]);
          const p = hot ? lit : base;
          p.moveTo(x + r, y);
          p.arc(x, y, r, 0, Math.PI * 2);
        }
        ctx.fillStyle = dotColor;
        ctx.fill(base);
        ctx.fillStyle = hotColor;
        ctx.fill(lit);
      } else {
        for (let i = 0; i < n; i++) {
          let x = tx[i];
          let y = ty[i];
          let ch =
            dk[i] > 0.82
              ? DENSE[(i * 7 + ((tx[i] * 13) | 0)) % DENSE.length]
              : RAMP[Math.max(1, Math.round((dk[i] / 0.82) * (RAMP.length - 1)))];
          let hot = false;
          if (!reduce) {
            let px = 0;
            let py = 0;
            if (ptr.on) {
              const dx = x - ptr.x;
              const dy = y - ptr.y;
              const d2 = dx * dx + dy * dy;
              if (d2 < R2) {
                const d = Math.sqrt(d2) || 1;
                const f = (1 - d / R) ** 2 * cell * 3;
                px = (dx / d) * f;
                py = (dy / d) * f;
                hot = d < R * 0.75;
                // Characters near the pointer flicker through noise glyphs.
                if (hot && (((now / 60) | 0) + i) % 3 === 0) ch = NOISE[(i + ((now / 90) | 0)) % NOISE.length];
              }
            }
            ox[i] += (px - ox[i]) * 0.16;
            oy[i] += (py - oy[i]) * 0.16;
            motion = Math.max(motion, Math.abs(ox[i] - px) + Math.abs(oy[i] - py));
            const k = 1 - ease((intro - lag[i]) / 0.55);
            x += ox[i] + sx[i] * k;
            y += oy[i] + sy[i] * k;
          }
          ctx.fillStyle = hot ? hotColor : dotColor;
          ctx.fillText(ch, x, y);
        }
      }
      return motion;
    };

    const frame = (now: number) => {
      if (introStart && intro < 1) {
        intro = Math.min(1, (now - introStart) / 1900);
        if (intro >= 1) introDone.current = true;
      }
      const motion = draw(now);
      lastT = now;
      // Stop the loop once everything is home and the pointer is away.
      if (inView && (intro < 1 || ptr.on || motion > 0.05)) {
        raf = requestAnimationFrame(frame);
      } else running = false;
    };

    const kick = () => {
      if (reduce) return void draw(lastT);
      if (running || !inView) return;
      running = true;
      raf = requestAnimationFrame(frame);
    };

    const io = new IntersectionObserver(
      ([e]) => {
        inView = e.isIntersecting;
        if (inView && intro < 1 && !introStart) introStart = performance.now();
        kick();
      },
      { threshold: 0.2 },
    );

    const ro = new ResizeObserver(() => {
      build();
      if (reduce || !running) draw(lastT);
      kick();
    });

    const move = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      ptr.x = e.clientX - r.left;
      ptr.y = e.clientY - r.top;
      ptr.on = true;
      kick();
    };
    const leave = () => {
      ptr.on = false;
      kick();
    };

    let alive = true;
    loadInk()
      .then((v) => {
        if (!alive) return;
        ink = v;
        build();
        io.observe(wrap);
        ro.observe(wrap);
        draw(0);
        if (!reduce) {
          canvas.addEventListener("pointermove", move);
          canvas.addEventListener("pointerdown", move);
          canvas.addEventListener("pointerleave", leave);
          canvas.addEventListener("pointercancel", leave);
        }
      })
      .catch(() => {});

    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerdown", move);
      canvas.removeEventListener("pointerleave", leave);
      canvas.removeEventListener("pointercancel", leave);
    };
  }, [mode, reduce, dotColor, hotColor]);

  return (
    <div className={`relative ${className}`}>
      <canvas
        ref={canvasRef}
        role="img"
        aria-label="Portrait of Jan Albireo, drawn in gold points"
        className="absolute inset-0 h-full w-full touch-pan-y"
      />
    </div>
  );
}
