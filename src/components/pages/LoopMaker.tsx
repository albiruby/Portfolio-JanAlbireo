"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Eraser, Play, Shuffle, Stop } from "@phosphor-icons/react";
import { ROWS, STEPS, loopStep, parse, startLoop, stopLoop, updateLoop, type Pattern } from "@/lib/loop";

const START = parse(["....x...", "..x.....", "x......x", "...x.x..", ".x.x.x.x", "x...x..."]);
const EMPTY: Pattern = ROWS.map(() => Array<boolean>(STEPS).fill(false));

const random = (): Pattern =>
  ROWS.map((r, i) => Array.from({ length: STEPS }, (_, s) => (i === 5 ? s % 4 === 0 || Math.random() < 0.12 : i === 4 ? Math.random() < 0.5 : Math.random() < 0.2)));

/** An eight-step loop: click squares to place notes, or drag the mouse to paint them. */
export function LoopMaker() {
  const [pattern, setPattern] = useState(START);
  const [bpm, setBpm] = useState(104);
  const [playing, setPlaying] = useState(false);
  const grid = useRef<HTMLDivElement>(null);
  const paint = useRef<boolean | null>(null);
  const tempo = useId();

  const set = (row: number, step: number, on: boolean) =>
    setPattern((old) => old.map((r, i) => (i === row ? r.map((v, s) => (s === step ? on : v)) : r)));

  useEffect(() => updateLoop(pattern, bpm), [pattern, bpm]);
  useEffect(() => stopLoop, []);

  // The playhead is written straight to the grid, never through React state.
  useEffect(() => {
    const el = grid.current;
    if (!playing || !el) return;
    let raf = 0;
    const tick = () => {
      el.dataset.step = String(loopStep());
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      delete el.dataset.step;
    };
  }, [playing]);

  useEffect(() => {
    const up = () => {
      paint.current = null;
    };
    window.addEventListener("pointerup", up);
    return () => window.removeEventListener("pointerup", up);
  }, []);

  const toggle = () => {
    if (playing) stopLoop();
    else startLoop(pattern, bpm);
    setPlaying(!playing);
  };
  const button = "inline-flex items-center gap-2 rounded-full border border-line px-4 py-2.5 text-sm transition-colors hover:border-fg/50 active:scale-[0.98]";

  return (
    <div className="max-w-[720px]">
      <div ref={grid} role="group" aria-label="Steps" className="loop-grid select-none space-y-1.5">
        {ROWS.map((r, row) => (
          <div key={r.name} className="grid grid-cols-[2.6rem_repeat(8,1fr)] items-center gap-1.5">
            <span aria-hidden className="font-mono text-xs text-muted">
              {r.name}
            </span>
            {pattern[row].map((on, step) => (
              <button
                key={step}
                type="button"
                data-col={step}
                aria-pressed={on}
                aria-label={`${r.name}, step ${step + 1}`}
                onPointerDown={(e) => {
                  if (e.pointerType !== "mouse" || e.button) return;
                  paint.current = !on;
                  set(row, step, !on);
                }}
                onPointerEnter={() => paint.current !== null && set(row, step, paint.current)}
                // A mouse already changed the square on the way down; keys and touch do it here.
                onClick={(e) => {
                  const { pointerType } = e.nativeEvent as PointerEvent;
                  if (pointerType !== "mouse") set(row, step, !on);
                }}
                className={`h-10 rounded-md border transition-colors md:h-12 ${
                  on ? "border-transparent bg-gold" : step % 4 === 0 ? "border-line bg-fg/10 hover:bg-fg/20" : "border-line bg-raised hover:bg-fg/20"
                }`}
              />
            ))}
          </div>
        ))}
      </div>
      <div className="mt-6 flex flex-wrap items-center gap-3">
        <button type="button" onClick={toggle} className="inline-flex items-center gap-2 rounded-full bg-fg px-5 py-2.5 text-sm font-medium text-bg active:scale-[0.98]">
          {playing ? <Stop size={14} weight="fill" /> : <Play size={14} weight="fill" />}
          {playing ? "Stop" : "Play"}
        </button>
        <button type="button" onClick={() => setPattern(random())} className={button}>
          <Shuffle size={14} /> Shuffle
        </button>
        <button type="button" onClick={() => setPattern(EMPTY)} className={button}>
          <Eraser size={14} /> Clear
        </button>
        <label htmlFor={tempo} className="flex items-center gap-3 text-sm">
          Tempo
          <input id={tempo} type="range" min={60} max={160} value={bpm} onChange={(e) => setBpm(Number(e.target.value))} className="w-28 accent-[var(--gold)]" />
          <span className="font-mono text-xs tabular-nums text-muted">{bpm}</span>
        </label>
      </div>
    </div>
  );
}
