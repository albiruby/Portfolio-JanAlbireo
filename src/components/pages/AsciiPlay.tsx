"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Check, Copy, Pause, Play } from "@phosphor-icons/react";
import { useReducedMotion } from "@/lib/motion";
import { glyph, measureGrid } from "@/lib/ascii";
import { loopInView } from "@/lib/print";

/** One expression per picture. It runs once for every character and returns how bright it is. */
const PROGRAMS = [
  { name: "Two stars", code: "0.09 / hypot(x - cos(t) * .7, y - sin(t) * .45) + 0.04 / hypot(x + cos(t) * .9, y + sin(t) * .55)" },
  { name: "Tunnel", code: "abs(sin(3 / (hypot(x, y) + .15) + t * 2) * cos(atan2(y, x) * 4 + t)) * min(1, hypot(x, y) * 1.4)" },
  { name: "Reef", code: "pow(.5 + .5 * sin(x * 3 + sin(y * 5 + t) * 1.6 + t), 3) * (.6 + .4 * sin(y * 12 - t * 3))" },
  { name: "Kawung", code: "1 - abs(hypot((abs(x * 4 + sin(t * .4)) % 1) - .5, (abs(y * 4) % 1) - .5) - .36) * (6 + 3 * sin(t))" },
  { name: "Lens", code: ".5 + .5 * sin((x * x + y * y) * 14 - t * 3) * exp(-hypot(x - mx, y - my) * 1.6) * 1.6 - .3" },
  { name: "Rain", code: "pow((((-y * .5 + t * (.25 + .5 * hash(floor(x * 40))) + hash(floor(x * 40) + 7)) % 1) + 1) % 1, 7)" },
];

const MATH = ["sin", "cos", "tan", "atan2", "abs", "min", "max", "pow", "exp", "sqrt", "floor", "hypot", "sign", "PI"] as const;
type Program = (x: number, y: number, t: number, mx: number, my: number) => number;
const hash = (n: number) => {
  const s = Math.sin(n * 127.1) * 43758.5453;
  return s - Math.floor(s);
};

/** Turns what the visitor typed into a function. It only ever runs in their own tab and is never shared or stored. */
function build(code: string): Program {
  const fn = new Function(...MATH, "hash", `"use strict"; return (x, y, t, mx, my) => (${code}\n);`)(
    ...MATH.map((k) => Math[k]),
    hash,
  ) as Program;
  const test = fn(0.1, 0.2, 1, 0, 0);
  if (typeof test !== "number") throw new Error("The formula has to give a number.");
  return fn;
}

/** A live ASCII canvas you can rewrite: pick a picture or edit its formula. */
export function AsciiPlay() {
  const box = useRef<HTMLDivElement>(null);
  const pre = useRef<HTMLPreElement>(null);
  const program = useRef<Program>(() => 0);
  const [code, setCode] = useState(PROGRAMS[0].code);
  const [error, setError] = useState("");
  const reduce = useReducedMotion();
  const [paused, setPaused] = useState<boolean | null>(null);
  const still = paused ?? reduce;
  const [copied, setCopied] = useState(false);
  const id = useId();

  useEffect(() => {
    const id = window.setTimeout(() => {
      try {
        program.current = build(code);
        setError("");
      } catch (e) {
        setError(e instanceof Error ? e.message : "This formula does not run.");
      }
    }, 120);
    return () => window.clearTimeout(id);
  }, [code]);

  useEffect(() => {
    const b = box.current;
    const p = pre.current;
    if (!b || !p) return;
    let grid = measureGrid(p, b);
    let mx = 0;
    let my = 0;
    let time = 2;
    const draw = () => {
      const { cols, rows, ratio } = grid;
      const tall = rows / (cols * ratio);
      let out = "";
      try {
        for (let j = 0; j < rows; j++) {
          const y = (((j + 0.5) / rows) * 2 - 1) * tall;
          for (let i = 0; i < cols; i++) out += glyph(program.current(((i + 0.5) / cols) * 2 - 1, y, time, mx, my * tall) || 0);
          out += "\n";
        }
        p.textContent = out;
      } catch {
        // A formula that fails halfway keeps the last good frame; the editor shows why it failed.
      }
    };
    const ro = new ResizeObserver(() => {
      grid = measureGrid(p, b);
      draw();
    });
    ro.observe(b);
    const move = (e: PointerEvent) => {
      const r = b.getBoundingClientRect();
      mx = ((e.clientX - r.left) / r.width) * 2 - 1;
      my = ((e.clientY - r.top) / r.height) * 2 - 1;
    };
    b.addEventListener("pointermove", move);
    // While paused it still redraws a few times a second, so edits and the pointer show up.
    const stop = loopInView(
      b,
      (_, dt) => {
        if (!still) time += dt;
        draw();
      },
      still ? 8 : 30,
    );
    return () => {
      stop();
      ro.disconnect();
      b.removeEventListener("pointermove", move);
    };
  }, [still]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(pre.current?.textContent ?? "");
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setError("The browser did not allow copying.");
    }
  };
  const tool = "inline-flex items-center gap-2 rounded-md border border-line px-3 py-2 text-sm transition-colors hover:border-fg/40 active:scale-[0.98]";

  return (
    <div>
      <div ref={box} data-no-halo className="relative h-[clamp(280px,58vh,620px)] overflow-hidden rounded-md border border-line bg-raised">
        <pre
          ref={pre}
          role="img"
          aria-label="Live ASCII picture"
          className="absolute inset-0 flex items-center justify-center overflow-hidden font-mono text-[9px] leading-[11px] text-gold md:text-[11px] md:leading-[13px]"
        />
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        {PROGRAMS.map((p) => (
          <button
            key={p.name}
            type="button"
            aria-pressed={code === p.code}
            onClick={() => setCode(p.code)}
            className={`rounded-md border px-3 py-2 text-sm transition-colors ${
              code === p.code ? "border-gold bg-gold text-bg" : "border-line hover:border-fg/40"
            }`}
          >
            {p.name}
          </button>
        ))}
        <span className="flex gap-2 md:ml-auto">
          <button type="button" onClick={() => setPaused(!still)} className={tool}>
            {still ? <Play size={16} /> : <Pause size={16} />} {still ? "Play" : "Pause"}
          </button>
          <button type="button" onClick={copy} className={tool}>
            {copied ? <Check size={16} /> : <Copy size={16} />} {copied ? "Copied" : "Copy frame"}
          </button>
        </span>
      </div>
      <label htmlFor={id} className="mt-6 block text-sm">
        Formula
      </label>
      <textarea
        id={id}
        value={code}
        onChange={(e) => setCode(e.target.value)}
        spellCheck={false}
        rows={3}
        aria-describedby={`${id}-help`}
        aria-invalid={!!error}
        className="mt-2 w-full resize-y rounded-md border border-line bg-raised p-4 font-mono text-sm leading-relaxed text-fg"
      />
      <p role="status" className="mt-1 min-h-5 text-sm text-gold">
        {error}
      </p>
      <p id={`${id}-help`} className="max-w-[65ch] text-sm leading-relaxed text-muted">
        x and y are the position, t is the time, mx and my are the pointer. 0 is empty, 1 is the brightest character.
      </p>
    </div>
  );
}
