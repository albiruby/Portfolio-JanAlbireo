"use client";

import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "@/lib/motion";
import { cellHash, glyph, measureGrid } from "@/lib/ascii";
import { loopInView } from "@/lib/print";

const TAU = Math.PI * 2;

/** Each shape gives a tone for a point. y runs from -1 to 1 and x uses the same unit, so shapes are never stretched. */
const SHAPES: ((x: number, y: number, t: number) => number)[] = [
  // Double helix: two strands, the near one brighter, joined by rungs.
  (x, y, t) => {
    const a = x * 2.4 + t;
    let v = 0;
    for (let k = 0; k < 2; k++) {
      const p = a + k * Math.PI;
      const d = Math.abs(y - Math.sin(p) * 0.62);
      v = Math.max(v, (1 - d / 0.2) * (0.62 + 0.38 * Math.cos(p)));
    }
    const rung = Math.abs(((a * 2.2) / TAU) % 1) < 0.16 && Math.abs(y) < Math.abs(Math.sin(a)) * 0.62;
    return Math.max(v, rung ? 0.26 : 0);
  },
  // A turning gem: facets light up as they face the viewer.
  (x, y, t) => {
    const r = Math.abs(x) + Math.abs(y);
    if (r > 0.94) return 0;
    const w = 0.94 - Math.abs(y);
    const u = Math.asin(Math.max(-1, Math.min(1, x / w)));
    const facet = Math.floor(((u + t * 0.7) / TAU) * 8);
    return 0.25 + 0.7 * Math.abs(Math.sin(facet * 2.4)) * (0.55 + 0.45 * Math.cos(u)) + (y < 0 ? 0.1 : 0);
  },
  // Crossing swells.
  (x, y, t) => {
    const s = Math.sin(x * 1.8 + t) * 0.28 + Math.sin(x * 4 - t * 1.4) * 0.1;
    const d = y - s;
    return d < 0 ? 0 : Math.max(0, 0.95 - d * 1.1) * (0.6 + 0.4 * Math.sin(d * 24 - t * 2));
  },
];

const HOLD = 5;
const TURN = 1.4;

/** The word as a tone map of the grid, set in the page's display font. */
function wordMap(word: string, cols: number, rows: number, ratio: number, el: Element) {
  const c = document.createElement("canvas");
  const K = 4;
  c.width = cols * K;
  c.height = Math.max(1, Math.round((rows * K) / ratio));
  const ctx = c.getContext("2d", { willReadFrequently: true })!;
  const family = getComputedStyle(el).getPropertyValue("--font-body") || "sans-serif";
  ctx.font = `800 100px ${family}`;
  const size = Math.min((c.width * 0.9 * 100) / ctx.measureText(word).width, c.height * 0.95);
  ctx.font = `800 ${size}px ${family}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#fff";
  ctx.fillText(word, c.width / 2, c.height / 2);
  const px = ctx.getImageData(0, 0, c.width, c.height).data;
  const map = new Float32Array(cols * rows);
  for (let y = 0; y < rows; y++) {
    const sy = Math.min(c.height - 1, Math.floor(((y + 0.5) / rows) * c.height));
    for (let x = 0; x < cols; x++) map[y * cols + x] = px[(sy * c.width + x * K + K / 2) * 4 + 3] / 255;
  }
  return map;
}

/**
 * Plain text that keeps changing shape: helix, gem, swell. A click spells `word`.
 * It is one <pre>, no canvas, so it stays sharp at any zoom and follows the page colour.
 */
export function AsciiMorph({ word, className = "" }: { word: string; className?: string }) {
  const box = useRef<HTMLButtonElement>(null);
  const pre = useRef<HTMLPreElement>(null);
  const [spelled, setSpelled] = useState(false);
  const spell = useRef(false);
  const reduce = useReducedMotion();

  useEffect(() => {
    const b = box.current;
    const p = pre.current;
    if (!b || !p) return;
    let grid = measureGrid(p, b);
    let map = wordMap(word, grid.cols, grid.rows, grid.ratio, b);
    const pointer = { x: -9, y: -9, heat: 0 };
    let spelling = 0;

    const draw = (t: number) => {
      const { cols, rows, ratio } = grid;
      const span = t % (HOLD * SHAPES.length);
      const i = Math.floor(span / HOLD);
      const turn = Math.max(0, (span - i * HOLD - (HOLD - TURN)) / TURN);
      const A = SHAPES[i];
      const B = SHAPES[(i + 1) % SHAPES.length];
      const tall = rows / (cols * ratio);
      let out = "";
      for (let y = 0; y < rows; y++) {
        const v = ((y + 0.5) / rows) * 2 - 1;
        for (let x = 0; x < cols; x++) {
          const u = ((x + 0.5) / cols) * 2 - 1;
          const h = cellHash(x, y);
          // Cells turn over in a ragged sweep from left to right.
          const key = ((x + 0.5) / cols) * 0.6 + h * 0.4;
          let tone = (key < turn ? B : A)(u / tall, v, t);
          if (key < spelling) tone = map[y * cols + x] * (0.72 + 0.28 * Math.sin(x * 0.2 + y * 0.5 + t * 3));
          const d = Math.hypot((x - pointer.x) * ratio, y - pointer.y) / 7;
          if (d < 1) tone += (1 - d) * pointer.heat * (0.35 + h * 0.6);
          out += glyph(tone);
        }
        out += "\n";
      }
      p.textContent = out;
    };
    const resize = () => {
      grid = measureGrid(p, b);
      map = wordMap(word, grid.cols, grid.rows, grid.ratio, b);
      if (reduce) {
        spelling = 1;
        draw(0);
      }
    };
    const ro = new ResizeObserver(resize);
    ro.observe(b);
    // The word is drawn in a web font, so it is rebuilt once that font is in.
    let alive = true;
    document.fonts.ready.then(() => alive && resize());
    const move = (e: PointerEvent) => {
      const r = b.getBoundingClientRect();
      pointer.x = ((e.clientX - r.left) / r.width) * grid.cols;
      pointer.y = ((e.clientY - r.top) / r.height) * grid.rows;
      pointer.heat = 1;
    };
    b.addEventListener("pointermove", move);
    const stop = reduce
      ? () => {}
      : loopInView(
          b,
          (t, dt) => {
            spelling += ((spell.current ? 1.01 : 0) - spelling) * Math.min(1, dt * 4);
            pointer.heat *= Math.exp(-dt * 1.6);
            draw(t);
          },
          24,
        );
    return () => {
      alive = false;
      stop();
      ro.disconnect();
      b.removeEventListener("pointermove", move);
    };
  }, [word, reduce]);

  return (
    <button
      ref={box}
      type="button"
      data-no-halo
      aria-pressed={spelled}
      aria-label={`ASCII animation. Press to spell ${word}`}
      onClick={() => {
        spell.current = !spelled;
        setSpelled(!spelled);
      }}
      className={`relative block w-full overflow-hidden text-left ${className}`}
    >
      <pre
        ref={pre}
        aria-hidden
        className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden font-mono text-[8px] leading-[10px] md:text-[11px] md:leading-[13px]"
      />
    </button>
  );
}
