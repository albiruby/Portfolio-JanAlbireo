"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { Palette, Play, Stop, Trash } from "@phosphor-icons/react";
import { KEYS, KEY_ROWS, closeKeys, playKey } from "@/lib/keys";
import { useReducedMotion } from "@/lib/motion";

/** Background first, then the inks. The colours are the ones this page already uses. */
const PALETTES = [
  ["#151518", "#ff5fa8", "#f2f0f4", "#7fd0ff"],
  ["#ff5fa8", "#151518", "#fff4f9", "#7a1145"],
  ["#f2f0f4", "#151518", "#d42a78", "#2b7fb3"],
] as const;

const LIFE = 1100;
const MOST_SHAPES = 28;
const MOST_NOTES = 96;

/** A short tune that the stage plays without sound until someone touches it. Null is a rest. */
const DEMO = [..."QETUT_ADGA_ZXZC_WRYIY_SFHF_VBN_"].map((k) => (k === "_" ? null : KEYS.indexOf(k)));
const DEMO_BEAT = 340;

/** Shapes that stand on the stage from the start when motion is reduced. They have no time of birth. */
const STILL = [..."WYSFN"].map((k, i) => ({ key: KEYS.indexOf(k), born: Infinity, seed: 0.15 + i * 0.17 }));

type Mark = { key: number; born: number; seed: number };
type Pen = { c: CanvasRenderingContext2D; w: number; h: number; s: number; p: number; out: number; x: number; y: number; seed: number; letter: string; font: string };

const TAU = Math.PI * 2;
/** A repeatable random number, so a shape keeps its form from frame to frame. */
const rnd = (seed: number, i: number) => {
  const v = Math.sin(seed * 91.7 + i * 47.3) * 43758.5;
  return v - Math.floor(v);
};
const dot = (c: CanvasRenderingContext2D, x: number, y: number, r: number) => {
  if (r <= 0.2) return;
  c.moveTo(x + r, y);
  c.arc(x, y, r, 0, TAU);
};

/** Nine shapes. `p` grows from 0 to 1 and `out` is how much of the shape is left. */
const DRAW: ((pen: Pen) => void)[] = [
  // a ring of dots
  ({ c, s, p, out, x, y }) => {
    c.beginPath();
    for (let i = 0; i < 28; i++) dot(c, x + Math.cos((i / 28) * TAU + p) * s * 0.42 * p, y + Math.sin((i / 28) * TAU + p) * s * 0.42 * p, s * 0.026 * out);
    c.fill();
  },
  // bars that cross the stage
  ({ c, w, h, p, out, seed }) => {
    const n = 9;
    const flip = seed > 0.5;
    for (let i = 0; i < n; i++) {
      const q = Math.min(1, Math.max(0, p * 1.5 - (i / n) * 0.5));
      const len = w * q;
      const thick = (h / n) * 0.55 * out;
      c.fillRect(flip ? w - len : 0, (i + 0.5) * (h / n) - thick / 2, len, thick);
    }
  },
  // a halftone sun
  ({ c, s, p, out, x, y }) => {
    const step = s * 0.052;
    const size = s * 0.36 * p;
    c.beginPath();
    for (let i = -8; i <= 8; i++)
      for (let j = -8; j <= 8; j++) {
        const d = Math.hypot(i, j) * step;
        if (d < size) dot(c, x + i * step, y + j * step, step * 0.62 * (1 - d / (size + 1)) * Math.min(1, out * 1.6));
      }
    c.fill();
  },
  // the letter itself
  ({ c, w, h, s, p, out, letter, font }) => {
    c.globalAlpha = Math.min(1, out * 1.8);
    c.font = `700 ${s * (0.55 + 0.35 * p)}px ${font}`;
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillText(letter, w / 2, h / 2 + s * 0.03);
  },
  // a zigzag that draws itself
  ({ c, w, h, s, p, out, seed }) => {
    const n = 14;
    c.lineWidth = s * 0.035 * out;
    c.lineJoin = "bevel";
    c.beginPath();
    for (let i = 0; i <= n * p; i++) c.lineTo(w * (0.06 + (0.88 * i) / n), h * (0.2 + seed * 0.5) + (i % 2 ? 1 : 0) * s * 0.16);
    c.stroke();
  },
  // paper squares thrown outward
  ({ c, s, p, out, x, y, seed }) => {
    for (let i = 0; i < 22; i++) {
      const a = rnd(seed, i) * TAU;
      const d = s * (0.1 + rnd(seed, i + 50) * 0.5) * p;
      const size = s * 0.05 * (0.5 + rnd(seed, i + 90)) * out;
      c.save();
      c.translate(x + Math.cos(a) * d, y + Math.sin(a) * d + s * 0.12 * p * p);
      c.rotate(a + p * 4);
      c.fillRect(-size / 2, -size / 2, size, size);
      c.restore();
    }
  },
  // a turning polygon
  ({ c, s, p, out, x, y, seed }) => {
    const sides = 3 + Math.floor(seed * 4);
    c.lineWidth = s * 0.06 * out;
    c.beginPath();
    for (let i = 0; i < sides; i++) {
      const a = (i / sides) * TAU + p * 2.4;
      c.lineTo(x + Math.cos(a) * s * 0.3 * p, y + Math.sin(a) * s * 0.3 * p);
    }
    c.closePath();
    c.stroke();
  },
  // arcs like a radio signal
  ({ c, s, p, out, x, y, seed }) => {
    c.lineWidth = s * 0.022 * out;
    for (let i = 1; i <= 5; i++) {
      const q = Math.max(0, p * 1.4 - i * 0.08);
      c.beginPath();
      c.arc(x, y, s * 0.08 * i, seed * TAU, seed * TAU + Math.min(1, q) * TAU * 0.6);
      c.stroke();
    }
  },
  // a wave
  ({ c, w, h, s, p, out, seed }) => {
    c.lineWidth = s * 0.03 * out;
    c.beginPath();
    for (let i = 0; i <= 80 * p; i++) c.lineTo((w * i) / 80, h * (0.25 + seed * 0.5) + Math.sin(i * 0.35 + seed * 9) * s * 0.11 * out);
    c.stroke();
  },
];

/** Left keys draw on the left, right keys on the right, the way they sit on a keyboard. */
function spot(key: number): [x: number, y: number] {
  let i = key;
  for (let row = 0; row < KEY_ROWS.length; row++) {
    const n = KEY_ROWS[row].length;
    if (i < n) return [(i + 1) / (n + 1), 0.28 + row * 0.22];
    i -= n;
  }
  return [0.5, 0.5];
}

/** One letter, one sound and one shape. Works with a keyboard, a mouse or a finger. */
export function KeyStage() {
  const reduce = useReducedMotion();
  const canvas = useRef<HTMLCanvasElement>(null);
  const marks = useRef<Mark[]>([]);
  const frame = useRef(0);
  const paint = useRef<() => void>(() => {});
  const notes = useRef<{ key: number; at: number }[]>([]);
  const timers = useRef<number[]>([]);
  const [palette, setPalette] = useState(0);
  const [count, setCount] = useState(0);
  const [replaying, setReplaying] = useState(false);
  const [lit, setLit] = useState<number | null>(null);

  useEffect(() => {
    const el = canvas.current!;
    const c = el.getContext("2d")!;
    const [paper, ...inks] = PALETTES[palette];
    const font = getComputedStyle(el).fontFamily;
    const draw = () => {
      frame.current = 0;
      const now = performance.now();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const w = el.clientWidth;
      const h = el.clientHeight;
      if (el.width !== Math.round(w * dpr) || el.height !== Math.round(h * dpr)) {
        el.width = Math.round(w * dpr);
        el.height = Math.round(h * dpr);
      }
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      c.fillStyle = paper;
      c.fillRect(0, 0, w, h);
      marks.current = marks.current.filter((m) => now - m.born < LIFE);
      for (const m of marks.current) {
        const t = Math.max(0, now - m.born) / LIFE;
        const [x, y] = spot(m.key);
        c.save();
        c.fillStyle = c.strokeStyle = inks[m.key % inks.length];
        // With reduced motion the finished shape only fades.
        if (reduce) c.globalAlpha = 1 - t;
        DRAW[m.key % DRAW.length]({
          c, w, h, x: x * w, y: y * h, seed: m.seed, letter: KEYS[m.key], font,
          s: Math.min(w, h * 1.4),
          p: reduce ? 1 : 1 - (1 - Math.min(1, t * 1.7)) ** 3,
          out: reduce ? 1 : 1 - Math.max(0, (t - 0.45) / 0.55) ** 2,
        });
        c.restore();
      }
      if (marks.current.some((m) => m.born < Infinity)) frame.current = requestAnimationFrame(draw);
    };
    paint.current = () => {
      if (!frame.current) frame.current = requestAnimationFrame(draw);
    };
    paint.current();
    const size = new ResizeObserver(() => paint.current());
    size.observe(el);
    return () => {
      size.disconnect();
      cancelAnimationFrame(frame.current);
      frame.current = 0;
    };
  }, [palette, reduce]);

  useEffect(
    () => () => {
      timers.current.forEach(clearTimeout);
      closeKeys();
    },
    [],
  );

  const [touched, setTouched] = useState(false);
  useEffect(() => {
    const el = canvas.current;
    if (touched || !el) return;
    if (reduce) {
      marks.current = STILL;
      paint.current();
      return;
    }
    const add = (key: number) => {
      marks.current = [...marks.current, { key, born: performance.now(), seed: Math.random() }].slice(-MOST_SHAPES);
      paint.current();
      setLit(key);
    };
    let i = 0;
    let timer = 0;
    const io = new IntersectionObserver(([e]) => {
      window.clearInterval(timer);
      if (!e.isIntersecting) return;
      timer = window.setInterval(() => {
        const key = DEMO[i++ % DEMO.length];
        if (key !== null && !document.hidden) add(key);
      }, DEMO_BEAT);
    });
    io.observe(el);
    return () => {
      io.disconnect();
      window.clearInterval(timer);
    };
  }, [touched, reduce]);

  const show = (key: number) => {
    playKey(key);
    marks.current = [...marks.current.filter((m) => m.born < Infinity), { key, born: performance.now(), seed: Math.random() }].slice(-MOST_SHAPES);
    paint.current();
    setLit(key);
  };
  const stop = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    setReplaying(false);
  };
  const press = (key: number) => {
    if (replaying) stop();
    setTouched(true);
    notes.current = [...notes.current, { key, at: performance.now() }].slice(-MOST_NOTES);
    setCount(notes.current.length);
    show(key);
  };
  const replay = () => {
    if (replaying) return stop();
    const list = notes.current;
    if (!list.length) return;
    setReplaying(true);
    // Long pauses are shortened, so a tune does not wait for a coffee break.
    let at = 0;
    timers.current = list.map((n, i) => {
      if (i) at += Math.min(900, n.at - list[i - 1].at);
      return window.setTimeout(() => show(n.key), at);
    });
    timers.current.push(window.setTimeout(stop, at + LIFE));
  };
  const clear = () => {
    stop();
    notes.current = [];
    setCount(0);
  };
  const nextColours = () => setPalette((i) => (i + 1) % PALETTES.length);

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
    // Space keeps its normal job on buttons.
    if (e.key === " " && e.target === canvas.current) {
      e.preventDefault();
      nextColours();
      return;
    }
    const key = e.key.length === 1 ? KEYS.indexOf(e.key.toUpperCase()) : -1;
    if (key >= 0) press(key);
  };

  const button = "inline-flex items-center gap-2 rounded-full border border-line px-4 py-2.5 text-sm transition-colors hover:border-fg/50 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50";

  return (
    <div onKeyDown={onKeyDown}>
      <canvas
        ref={canvas}
        tabIndex={0}
        role="application"
        aria-label="Drawing stage. Press the letter keys to play sounds and shapes, and space to change the colours."
        onPointerDown={(e) => {
          // A touch or click on the stage plays the key nearest to it.
          const r = e.currentTarget.getBoundingClientRect();
          const px = (e.clientX - r.left) / r.width;
          const py = (e.clientY - r.top) / r.height;
          let best = 0;
          let near = Infinity;
          for (let i = 0; i < KEYS.length; i++) {
            const [x, y] = spot(i);
            const d = (x - px) ** 2 + (y - py) ** 2;
            if (d < near) {
              near = d;
              best = i;
            }
          }
          press(best);
        }}
        className="block aspect-[4/3] w-full cursor-pointer touch-manipulation rounded-lg border border-line font-display md:aspect-[21/9]"
      />
      <div role="group" aria-label="Keys" className="mt-4 space-y-1.5">
        {KEY_ROWS.map((row, r) => (
          <div key={row} className="flex justify-center gap-1 sm:gap-1.5">
            {[...row].map((letter) => {
              const key = KEYS.indexOf(letter);
              return (
                <button
                  key={letter}
                  type="button"
                  aria-label={`${letter}, ${["melody", "bass", "drum"][r]}`}
                  // Pointers play on the way down, like an instrument. Keyboard clicks have no pointer.
                  onPointerDown={() => press(key)}
                  onClick={(e) => e.detail === 0 && press(key)}
                  className={`h-11 min-w-0 max-w-16 flex-1 touch-manipulation rounded-md border font-mono text-sm transition-colors active:scale-95 md:h-12 ${
                    lit === key ? "border-transparent bg-gold text-bg" : "border-line bg-raised hover:bg-fg/20"
                  }`}
                >
                  {letter}
                </button>
              );
            })}
          </div>
        ))}
      </div>
      <div className="mt-6 flex flex-wrap items-center gap-3">
        <button type="button" onClick={replay} disabled={!count} className={button}>
          {replaying ? <Stop size={14} weight="fill" /> : <Play size={14} weight="fill" />}
          {replaying ? "Stop" : "Play it back"}
        </button>
        <button type="button" onClick={nextColours} className={button}>
          <Palette size={14} /> Change colours
        </button>
        <button type="button" onClick={clear} disabled={!count} className={button}>
          <Trash size={14} /> Forget it
        </button>
        <p className="text-sm text-muted">Click the stage, then type. Space changes the colours.</p>
      </div>
    </div>
  );
}
