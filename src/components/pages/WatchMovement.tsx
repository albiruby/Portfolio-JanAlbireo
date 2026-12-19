"use client";

import { useId, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { useReducedMotion } from "@/lib/motion";
import { NO_WEBGL, SceneGuard, SceneStill } from "../three/SceneGuard";
import { useInView, useWebGL } from "../three/useInView";
import type { PartId } from "../three/MovementScene";

const MovementScene = dynamic(() => import("../three/MovementScene"), { ssr: false });

const PARTS: { id: PartId; name: string; text: string }[] = [
  { id: "barrel", name: "Mainspring barrel", text: "A coiled spring in this drum is the only power in the watch. The drum turns once every six hours." },
  { id: "train", name: "Gear train", text: "Three wheels turn that slow push into speed. The first goes round once an hour, the last once a minute." },
  { id: "escapement", name: "Escapement", text: "A fork stops and frees a 15-tooth wheel five times a second. That stop is the tick you hear." },
  { id: "balance", name: "Balance wheel", text: "It swings back and forth at a steady pace and tells the fork when to let go. A hair-thin spring sends it back." },
  { id: "hands", name: "Dial and hands", text: "They start at your local time and keep it at real speed, because every wheel behind them has the right number of teeth." },
];
const SPEEDS = [
  ["0", "Stop"],
  ["0.1", "Slow"],
  ["1", "Real time"],
  ["60", "Fast"],
] as const;
const STILLS = ["movement"];

/** A mechanical watch that comes apart with one slider. */
export function WatchMovement() {
  const gl = useWebGL();
  const reduce = useReducedMotion();
  const stage = useRef<HTMLDivElement>(null);
  const seen = useInView(stage, "600px");
  const active = useInView(stage, "0px");
  const [started, setStarted] = useState(false);
  const [apart, setApart] = useState(0.55);
  const [speed, setSpeed] = useState<string | null>(null);
  const [picked, setPicked] = useState<PartId>("escapement");
  const slider = useId();
  // The scene is built when the visitor gets near it, and kept after that.
  if (seen && !started) setStarted(true);
  const pace = speed ?? (reduce ? "0" : "1");

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:gap-12">
      <div>
        <div
          ref={stage}
          id="movement-stage"
          role="img"
          aria-label="A mechanical watch movement drawn as a blueprint, with its wheels, escapement, balance and hands"
          className={`relative aspect-square border border-line select-none md:aspect-[5/4] ${gl === false ? "" : "cursor-grab active:cursor-grabbing"}`}
        >
          {gl && started && (
            <SceneGuard>
              <MovementScene apart={apart} speed={Number(pace)} picked={picked} active={active} reduce={reduce} onPick={setPicked} />
            </SceneGuard>
          )}
          {gl === false && <SceneStill names={STILLS} show="movement" alt="" sizes="(max-width: 1024px) 92vw, 800px" className="object-contain" />}
        </div>
        {gl === false ? (
          <p className="mt-4 text-sm text-muted">{NO_WEBGL}</p>
        ) : (
          <div className="mt-5 flex flex-wrap items-center justify-between gap-x-8 gap-y-4">
            <label htmlFor={slider} className="flex min-w-0 flex-1 basis-64 items-center gap-4 text-sm">
              <span className="shrink-0">Take apart</span>
              <input
                id={slider}
                type="range"
                min={0}
                max={100}
                value={Math.round(apart * 100)}
                onChange={(e) => setApart(Number(e.target.value) / 100)}
                className="h-10 w-full min-w-0 accent-[var(--gold)]"
              />
            </label>
            <div role="group" aria-label="Speed" className="flex rounded-full border border-line p-1 text-sm">
              {SPEEDS.map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  aria-pressed={pace === id}
                  onClick={() => setSpeed(id)}
                  className={`rounded-full px-3 py-2 transition-colors sm:px-4 ${pace === id ? "bg-fg text-bg" : "text-muted hover:text-fg"}`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
      <ul className="self-center">
        {PARTS.map((p) => {
          const on = p.id === picked;
          return (
            <li key={p.id}>
              <button
                type="button"
                aria-pressed={on}
                onClick={() => setPicked(p.id)}
                className={`w-full py-2.5 text-left font-display text-xl leading-tight transition-colors md:text-2xl ${on ? "text-gold" : "text-muted hover:text-fg"}`}
              >
                {p.name}
              </button>
              {on && <p className="max-w-[46ch] pb-4 leading-relaxed">{p.text}</p>}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
