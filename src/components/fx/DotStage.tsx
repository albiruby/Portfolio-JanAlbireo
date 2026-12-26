"use client";

import { useEffect, useRef } from "react";
import { cellHash } from "@/lib/ascii";

export type Inks = { fg: string; gold: string; blue: string };
export type Figure = (c: CanvasRenderingContext2D, ink: Inks, wide: number, font: string) => void;

/* Figures are drawn in a box about 40 by 30 units, centred on 0,0. Opacity becomes dot size. */

const box = (c: CanvasRenderingContext2D, color: string, tone: number, x: number, y: number, w: number, h: number, r = 0) => {
  c.globalAlpha = tone;
  c.fillStyle = color;
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  c.fill();
};
const disc = (c: CanvasRenderingContext2D, color: string, tone: number, x: number, y: number, r: number) => box(c, color, tone, x - r, y - r, r * 2, r * 2, r);
const poly = (c: CanvasRenderingContext2D, color: string, tone: number, points: [number, number][]) => {
  c.globalAlpha = tone;
  c.fillStyle = color;
  c.beginPath();
  points.forEach(([x, y]) => c.lineTo(x, y));
  c.closePath();
  c.fill();
};

const website: Figure = (c, { fg, gold, blue }) => {
  box(c, fg, 0.16, -20, -14, 40, 28, 2);
  box(c, fg, 0.5, -20, -14, 40, 5, 2);
  disc(c, gold, 1, -17, -11.5, 1.2);
  disc(c, blue, 1, -13.5, -11.5, 1.2);
  disc(c, fg, 1, -10, -11.5, 1.2);
  box(c, fg, 1, -17, -5, 15, 3);
  box(c, fg, 1, -17, -0.5, 11, 3);
  box(c, gold, 1, -17, 6, 8, 4, 2);
  box(c, blue, 0.45, 2, -6, 15, 17);
  poly(c, blue, 1, [[2, 11], [8, 0], [12, 6], [14, 3], [17, 11]]);
  disc(c, gold, 1, 13.5, -2, 1.8);
};

const watch: Figure = (c, { fg, gold, blue }) => {
  box(c, fg, 0.3, -5.5, -16, 11, 32, 2);
  box(c, fg, 0.8, 11, -1.5, 3, 3, 1);
  disc(c, fg, 1, 0, 0, 12);
  c.globalCompositeOperation = "destination-out";
  disc(c, fg, 1, 0, 0, 10.2);
  c.globalCompositeOperation = "source-over";
  disc(c, blue, 0.22, 0, 0, 9.4);
  c.globalAlpha = 1;
  c.lineCap = "round";
  c.strokeStyle = blue;
  c.lineWidth = 1.5;
  c.beginPath();
  c.arc(0, 0, 8, Math.PI * 0.75, Math.PI * 1.9);
  c.stroke();
  c.strokeStyle = gold;
  c.lineWidth = 1.9;
  c.beginPath();
  c.moveTo(0, -6);
  c.lineTo(0, 0);
  c.lineTo(4.4, 2.8);
  c.stroke();
};

const cube: Figure = (c, { fg, gold, blue }) => {
  const iso = (s: number, oy: number) => {
    const w = s * 0.87;
    const h = s * 0.5;
    poly(c, fg, 0.95, [[0, oy - h], [w, oy], [0, oy + h], [-w, oy]]);
    poly(c, gold, 1, [[-w, oy], [0, oy + h], [0, oy + h + s], [-w, oy + s]]);
    poly(c, blue, 0.75, [[w, oy], [0, oy + h], [0, oy + h + s], [w, oy + s]]);
  };
  iso(15, -7.5);
};

const gamepad: Figure = (c, { fg, gold, blue }) => {
  poly(c, fg, 0.6, [[-17, -4], [-20, 11], [-15, 13], [-8, 5], [8, 5], [15, 13], [20, 11], [17, -4]]);
  box(c, fg, 0.6, -17, -9, 34, 14, 6);
  c.globalCompositeOperation = "destination-out";
  box(c, fg, 1, -13.2, -3.6, 8.4, 3.2);
  box(c, fg, 1, -10.6, -6.2, 3.2, 8.4);
  disc(c, fg, 1, 9, -2, 5.2);
  c.globalCompositeOperation = "source-over";
  box(c, blue, 1, -12.4, -2.9, 6.8, 1.8);
  box(c, blue, 1, -9.9, -5.4, 1.8, 6.8);
  disc(c, gold, 1, 9, -5, 1.4);
  disc(c, blue, 1, 6, -2, 1.4);
  disc(c, gold, 1, 12, -2, 1.4);
  disc(c, blue, 1, 9, 1, 1.4);
};

/** A greeting that ends in the gold star. */
const hello: Figure = (c, { fg, gold }, wide, font) => {
  c.font = `800 10px ${font}`;
  const text = c.measureText("Hello").width;
  const full = text + 5;
  const k = Math.min(wide / full, 2.2);
  c.scale(k, k);
  c.globalAlpha = 1;
  c.fillStyle = fg;
  c.textBaseline = "middle";
  c.fillText("Hello", -full / 2, 0);
  disc(c, gold, 1, full / 2 - 1.6, 2.2, 1.6);
};

/** The name with its gold and blue stars, as wide as the stage allows. */
const name: Figure = (c, { fg, gold, blue }, wide, font) => {
  c.font = `800 10px ${font}`;
  const text = c.measureText("Albireo").width;
  const full = text + 11;
  const k = Math.min(wide / full, 2.2);
  c.scale(k, k);
  disc(c, gold, 1, -full / 2 + 2.6, 0.6, 2.6);
  disc(c, blue, 1, -full / 2 + 7.2, 0.6, 1.5);
  c.globalAlpha = 1;
  c.fillStyle = fg;
  c.textBaseline = "middle";
  c.fillText("Albireo", -full / 2 + 11, 0);
};

export const FIGURES: Figure[] = [hello, website, watch, cube, gamepad, name];
/** Seconds for the dots to turn from one figure into the next. */
const TURN = 0.4;
const SAMPLES = 4;

type Plate = { size: Float32Array; color: string[] };

/** Draws a figure small and reads it back as one dot size and one colour per cell. */
function plate(figure: Figure, cols: number, rows: number, ink: Inks, font: string): Plate {
  const size = new Float32Array(cols * rows);
  const color = new Array<string>(cols * rows).fill("");
  const canvas = document.createElement("canvas");
  canvas.width = cols * SAMPLES;
  canvas.height = rows * SAMPLES;
  const c = canvas.getContext("2d", { willReadFrequently: true });
  if (!c) return { size, color };
  const unit = Math.min(cols / 44, rows / 34);
  c.translate(canvas.width / 2, canvas.height / 2);
  c.scale(unit * SAMPLES, unit * SAMPLES);
  figure(c, ink, (cols / unit) * 0.94, font);
  const px = c.getImageData(0, 0, canvas.width, canvas.height).data;
  for (let y = 0; y < rows; y++)
    for (let x = 0; x < cols; x++) {
      let r = 0;
      let g = 0;
      let b = 0;
      let a = 0;
      for (let sy = 0; sy < SAMPLES; sy++)
        for (let sx = 0; sx < SAMPLES; sx++) {
          const i = ((y * SAMPLES + sy) * canvas.width + x * SAMPLES + sx) * 4;
          const w = px[i + 3];
          r += px[i] * w;
          g += px[i + 1] * w;
          b += px[i + 2] * w;
          a += w;
        }
      if (!a) continue;
      const cell = y * cols + x;
      size[cell] = Math.sqrt(a / (255 * SAMPLES * SAMPLES));
      color[cell] = `rgb(${Math.round(r / a)} ${Math.round(g / a)} ${Math.round(b / a)})`;
    }
  return { size, color };
}

/** A field of small dots that swell into one figure after another. `figure` picks which one. */
export function DotStage({ figure, className = "" }: { figure: number; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const want = useRef(figure);

  useEffect(() => {
    want.current = figure;
  }, [figure]);

  useEffect(() => {
    const canvas = ref.current;
    const c = canvas?.getContext("2d");
    if (!canvas || !c) return;
    let live = true;
    let raf = 0;
    let cols = 0;
    let rows = 0;
    let cell = 12;
    let left = 0;
    let top = 0;
    let dpr = 1;
    let plates: Plate[] = [];
    let field: HTMLCanvasElement | null = null;
    let from = -1;
    let to = want.current;
    let turned = 0;
    let last = performance.now();

    const build = () => {
      if (!live) return;
      const { clientWidth: w, clientHeight: h } = canvas;
      if (!w || !h) return;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      cell = w < 768 ? 7.5 : Math.max(10, Math.min(13, h / 50));
      cols = Math.floor(w / cell);
      rows = Math.floor(h / cell);
      left = (w - cols * cell) / 2;
      top = (h - rows * cell) / 2;
      const css = getComputedStyle(canvas);
      const ink = { fg: css.getPropertyValue("--fg").trim(), gold: css.getPropertyValue("--gold").trim(), blue: css.getPropertyValue("--blue").trim() };
      plates = FIGURES.map((f) => plate(f, cols, rows, ink, css.fontFamily));
      // The resting dots never change, so they are drawn once.
      field = document.createElement("canvas");
      field.width = canvas.width;
      field.height = canvas.height;
      const f = field.getContext("2d");
      if (!f) return;
      f.scale(dpr, dpr);
      f.fillStyle = ink.fg;
      f.globalAlpha = 0.13;
      for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) f.fillRect(left + (x + 0.5) * cell - 0.75, top + (y + 0.5) * cell - 0.75, 1.5, 1.5);
    };

    const draw = (now: number) => {
      raf = requestAnimationFrame(draw);
      if (!plates.length || !field) return;
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      if (want.current !== to) {
        from = to;
        to = want.current;
        turned = 0;
      }
      turned = Math.min(1, turned + dt / TURN);
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.clearRect(0, 0, canvas.width, canvas.height);
      c.drawImage(field, 0, 0);
      c.scale(dpr, dpr);
      const A = plates[from];
      const B = plates[to];
      const t = now / 1000;
      for (let y = 0; y < rows; y++)
        for (let x = 0; x < cols; x++) {
          const i = y * cols + x;
          const a = A ? A.size[i] : 0;
          const b = B.size[i];
          if (!a && !b) continue;
          // Dots turn over in a ragged sweep from left to right, shrinking before they grow again.
          const k = Math.max(0, Math.min(1, (turned * 1.6 - (x / cols) * 0.35 - cellHash(x, y) * 0.25) / 1));
          const same = A && a && b && A.color[i] === B.color[i];
          const s = same ? a + (b - a) * k : k < 0.5 ? a * (1 - k * 2) : b * (k * 2 - 1);
          if (s < 0.03) continue;
          const r = s * cell * 0.47 * (0.94 + 0.06 * Math.sin(t * 5 + x * 0.3 + y * 0.22));
          c.fillStyle = k < 0.5 && a ? A!.color[i] : B.color[i] || A!.color[i];
          c.beginPath();
          c.arc(left + (x + 0.5) * cell, top + (y + 0.5) * cell, r, 0, Math.PI * 2);
          c.fill();
        }
    };

    const ro = new ResizeObserver(build);
    ro.observe(canvas);
    // The name is set in a web font, so it is built again once that font is in.
    void document.fonts.ready.then(build);
    raf = requestAnimationFrame(draw);
    return () => {
      live = false;
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, []);

  return <canvas ref={ref} aria-hidden className={`block h-full w-full ${className}`} />;
}
