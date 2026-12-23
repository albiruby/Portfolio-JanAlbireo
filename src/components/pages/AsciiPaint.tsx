"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowCounterClockwise, Check, Copy, Eraser, PaintBucket, PencilSimple, Trash } from "@phosphor-icons/react";
import { glyph } from "@/lib/ascii";

const COLS = 64;
const ROWS = 24;
/** Height of a cell over its width, close to a real character. */
const TALL = 1.7;
const BRUSHES = [..."#@%&*o+=-:.~^/\\|_<>░▒▓█"];
const SHADE: Record<string, number> = { "░": 0.25, "▒": 0.5, "▓": 0.75, "█": 1 };
const HISTORY = 60;

type Tool = "draw" | "fill" | "erase";

/** The opening picture: Albireo, the double star, a large one and its smaller companion. */
const start = () =>
  Array.from({ length: COLS * ROWS }, (_, i) => {
    const x = i % COLS;
    const y = Math.floor(i / COLS) * TALL;
    const star = (sx: number, sy: number, size: number) => {
      const dx = Math.abs(x - sx);
      const dy = Math.abs(y - sy);
      return size / (dx * dx + dy * dy + 1) + (size * 0.05) / (dx * dy + 1) / (1 + (dx + dy) * 0.12);
    };
    return glyph(Math.min(0.99, star(24, 21, 16) + star(45, 13, 6) - 0.07));
  });

/** A grid you paint with characters. The result is plain text, so it can be pasted anywhere. */
export function AsciiPaint() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const cells = useRef<string[]>([]);
  const past = useRef<string[]>([]);
  const redraw = useRef(() => {});
  const [brush, setBrush] = useState("#");
  const [tool, setTool] = useState<Tool>("draw");
  const [wide, setWide] = useState(false);
  const [canUndo, setCanUndo] = useState(false);
  const [note, setNote] = useState("");
  const hand = useRef({ brush, tool, wide });

  useEffect(() => {
    hand.current = { brush, tool, wide };
  }, [brush, tool, wide]);

  const remember = () => {
    past.current.push(cells.current.join(""));
    if (past.current.length > HISTORY) past.current.shift();
    setCanUndo(true);
    setNote("");
  };
  const undo = () => {
    const last = past.current.pop();
    if (last === undefined) return;
    cells.current = [...last];
    setCanUndo(past.current.length > 0);
    redraw.current();
  };

  useEffect(() => {
    const c = canvas.current;
    const ctx = c?.getContext("2d");
    if (!c || !ctx) return;
    if (!cells.current.length) cells.current = start();
    const css = getComputedStyle(c);
    const cursor = { x: 4, y: 3, shown: false };
    let raf = 0;

    const draw = () => {
      raf = 0;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const w = Math.round(c.clientWidth * dpr);
      const h = Math.round(c.clientHeight * dpr);
      if (!w) return;
      if (c.width !== w) c.width = w;
      if (c.height !== h) c.height = h;
      const cw = w / COLS;
      const ch = h / ROWS;
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = css.getPropertyValue("--gold");
      ctx.font = `${Math.min(cw * 1.5, ch * 0.95)}px ${css.fontFamily}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      cells.current.forEach((g, i) => {
        if (g === " ") return;
        const x = (i % COLS) * cw;
        const y = Math.floor(i / COLS) * ch;
        if (SHADE[g]) {
          ctx.globalAlpha = SHADE[g];
          ctx.fillRect(Math.floor(x), Math.floor(y), Math.ceil(cw), Math.ceil(ch));
          ctx.globalAlpha = 1;
        } else ctx.fillText(g, x + cw / 2, y + ch / 2);
      });
      if (!cursor.shown) return;
      ctx.strokeStyle = css.getPropertyValue("--fg");
      ctx.lineWidth = dpr * 1.5;
      ctx.strokeRect(cursor.x * cw, cursor.y * ch, cw, ch);
    };
    const queue = () => {
      raf ||= requestAnimationFrame(draw);
    };
    redraw.current = queue;
    const size = new ResizeObserver(queue);
    size.observe(c);
    let alive = true;
    document.fonts.ready.then(() => alive && queue());

    const put = (x: number, y: number, g: string) => {
      if (x >= 0 && y >= 0 && x < COLS && y < ROWS) cells.current[y * COLS + x] = g;
    };
    const stamp = (x: number, y: number) => {
      const { brush: b, tool: t, wide: big } = hand.current;
      const g = t === "erase" ? " " : b;
      if (!big) return put(x, y, g);
      for (let dy = -1; dy <= 1; dy++) for (let dx = -2; dx <= 2; dx++) if (Math.abs(dx) + Math.abs(dy) < 3) put(x + dx, y + dy, g);
    };
    const fill = (x: number, y: number) => {
      const from = cells.current[y * COLS + x];
      const to = hand.current.brush;
      if (from === to) return;
      const todo = [[x, y]];
      while (todo.length) {
        const [a, b] = todo.pop()!;
        if (a < 0 || b < 0 || a >= COLS || b >= ROWS || cells.current[b * COLS + a] !== from) continue;
        put(a, b, to);
        todo.push([a + 1, b], [a - 1, b], [a, b + 1], [a, b - 1]);
      }
    };

    const at = (e: PointerEvent) => {
      const r = c.getBoundingClientRect();
      const clamp = (v: number, n: number) => Math.max(0, Math.min(n - 1, Math.floor(v * n)));
      return { x: clamp((e.clientX - r.left) / r.width, COLS), y: clamp((e.clientY - r.top) / r.height, ROWS) };
    };
    let last: { x: number; y: number } | null = null;
    const down = (e: PointerEvent) => {
      if (e.button || last) return;
      const p = at(e);
      remember();
      Object.assign(cursor, p, { shown: false });
      if (hand.current.tool === "fill") fill(p.x, p.y);
      else {
        last = p;
        stamp(p.x, p.y);
        if (e.isTrusted) c.setPointerCapture(e.pointerId);
      }
      queue();
    };
    const move = (e: PointerEvent) => {
      if (!last) return;
      const p = at(e);
      const n = Math.max(Math.abs(p.x - last.x), Math.abs(p.y - last.y));
      for (let k = 1; k <= n; k++) stamp(Math.round(last.x + ((p.x - last.x) * k) / n), Math.round(last.y + ((p.y - last.y) * k) / n));
      last = p;
      queue();
    };
    const up = () => {
      last = null;
    };
    const step = (dx: number, dy: number) => {
      cursor.x = Math.max(0, Math.min(COLS - 1, cursor.x + dx));
      cursor.y = Math.max(0, Math.min(ROWS - 1, cursor.y + dy));
    };
    const key = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") undo();
      else if (e.ctrlKey || e.metaKey || e.altKey) return;
      else if (e.key === "ArrowLeft") step(-1, 0);
      else if (e.key === "ArrowRight") step(1, 0);
      else if (e.key === "ArrowUp") step(0, -1);
      else if (e.key === "ArrowDown") step(0, 1);
      else if (e.key === "Backspace") {
        remember();
        step(-1, 0);
        put(cursor.x, cursor.y, " ");
      } else if (/^[ -~]$/.test(e.key)) {
        remember();
        put(cursor.x, cursor.y, e.key);
        step(1, 0);
      } else return;
      e.preventDefault();
      cursor.shown = true;
      queue();
    };
    const focus = () => {
      cursor.shown = c.matches(":focus-visible");
      queue();
    };
    const blur = () => {
      cursor.shown = false;
      queue();
    };
    c.addEventListener("pointerdown", down);
    c.addEventListener("pointermove", move);
    c.addEventListener("pointerup", up);
    c.addEventListener("pointercancel", up);
    c.addEventListener("keydown", key);
    c.addEventListener("focus", focus);
    c.addEventListener("blur", blur);
    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      size.disconnect();
      c.removeEventListener("pointerdown", down);
      c.removeEventListener("pointermove", move);
      c.removeEventListener("pointerup", up);
      c.removeEventListener("pointercancel", up);
      c.removeEventListener("keydown", key);
      c.removeEventListener("focus", focus);
      c.removeEventListener("blur", blur);
    };
  }, []);

  const clear = () => {
    remember();
    cells.current = Array<string>(COLS * ROWS).fill(" ");
    redraw.current();
  };
  const copy = async () => {
    const text = Array.from({ length: ROWS }, (_, y) => cells.current.slice(y * COLS, (y + 1) * COLS).join("").trimEnd()).join("\n");
    try {
      await navigator.clipboard.writeText(text);
      setNote("Copied as text. Paste it anywhere with a fixed-width font.");
    } catch {
      setNote("The browser did not allow copying.");
    }
  };

  const button = "inline-flex items-center justify-center gap-2 rounded-md border px-3 py-2 text-sm transition-colors active:scale-[0.98] disabled:opacity-40";
  const quiet = `${button} border-line hover:border-fg/40`;
  const pick = (on: boolean) => `${button} ${on ? "border-gold bg-gold text-bg" : "border-line hover:border-fg/40"}`;

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_17rem]">
      <canvas
        ref={canvas}
        tabIndex={0}
        role="application"
        aria-label="Character canvas. Press and drag to paint, or use the arrow keys to move and type to write."
        style={{ aspectRatio: `${COLS} / ${ROWS * TALL}` }}
        className="block w-full cursor-crosshair touch-none self-start rounded-md border border-line bg-raised font-mono"
      />
      <div className="space-y-6">
        <div role="group" aria-label="Tool" className="grid grid-cols-3 gap-2">
          <button type="button" aria-pressed={tool === "draw"} onClick={() => setTool("draw")} className={pick(tool === "draw")}>
            <PencilSimple size={16} /> Draw
          </button>
          <button type="button" aria-pressed={tool === "fill"} onClick={() => setTool("fill")} className={pick(tool === "fill")}>
            <PaintBucket size={16} /> Fill
          </button>
          <button type="button" aria-pressed={tool === "erase"} onClick={() => setTool("erase")} className={pick(tool === "erase")}>
            <Eraser size={16} /> Erase
          </button>
        </div>
        <fieldset>
          <legend className="text-sm">Character</legend>
          <div className="mt-2 grid grid-cols-8 gap-1.5 lg:grid-cols-6">
            {BRUSHES.map((b) => (
              <button
                key={b}
                type="button"
                aria-label={`Character ${b}`}
                aria-pressed={brush === b}
                onClick={() => {
                  setBrush(b);
                  if (tool === "erase") setTool("draw");
                }}
                className={`h-10 rounded-md border font-mono transition-colors ${
                  brush === b ? "border-gold bg-gold text-bg" : "border-line hover:border-fg/40"
                }`}
              >
                {b}
              </button>
            ))}
          </div>
        </fieldset>
        <label className="flex items-center gap-3 text-sm">
          <input type="checkbox" checked={wide} onChange={(e) => setWide(e.target.checked)} className="size-4 accent-[var(--gold)]" />
          Wide brush
        </label>
        <div className="grid grid-cols-2 gap-2">
          <button type="button" onClick={undo} disabled={!canUndo} className={quiet}>
            <ArrowCounterClockwise size={16} /> Undo
          </button>
          <button type="button" onClick={clear} className={quiet}>
            <Trash size={16} /> Clear
          </button>
          <button type="button" onClick={copy} className={`${quiet} col-span-2`}>
            {note.startsWith("Copied") ? <Check size={16} /> : <Copy size={16} />} Copy as text
          </button>
        </div>
        <p role="status" className="min-h-10 text-sm leading-relaxed text-muted">
          {note || "Drag to paint, or select the canvas and type."}
        </p>
      </div>
    </div>
  );
}
