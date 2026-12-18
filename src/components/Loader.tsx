"use client";

import { useEffect, useRef, useState } from "react";
import { COUNTS, DISCIPLINES, PROJECTS } from "@/data/projects";
import { useReducedMotion } from "@/lib/motion";

const TICKS = 48;
// Each discipline checks in as real texture progress passes its mark (niceunderground boot log).
const STEPS = DISCIPLINES.map((d, i) => ({
  id: d.id,
  label: d.label,
  count: COUNTS[d.id],
  at: Math.round(((i + 1) / DISCIPLINES.length) * 100) - 5,
}));

/** Preloads the WebGL card textures and reports real progress as a boot log plus tape counter. */
export function Loader() {
  const reduce = useReducedMotion();
  const [pct, setPct] = useState(0);
  const [done, setDone] = useState(false);
  const [gone, setGone] = useState(false);
  const shown = useRef(0);

  useEffect(() => {
    const urls = PROJECTS.map((p) => p.card);
    let loaded = 0;
    let target = 0;
    let raf = 0;
    let finished = false;

    const finish = () => {
      if (finished) return;
      finished = true;
      document.documentElement.dataset.ready = "1";
      window.dispatchEvent(new Event("albireo:ready"));
      setDone(true);
      window.setTimeout(() => setGone(true), 1100);
    };

    urls.forEach((u) => {
      const img = new Image();
      img.onload = img.onerror = () => {
        loaded++;
        target = Math.round((loaded / urls.length) * 100);
      };
      img.src = u;
    });

    // Ease the shown number toward the real number so it reads like a counter.
    const step = () => {
      shown.current += (target - shown.current) * 0.12 + 0.35;
      const v = Math.min(100, Math.floor(shown.current));
      setPct(v);
      if (v >= 100) return window.setTimeout(finish, 250);
      raf = requestAnimationFrame(step);
    };
    if (reduce) {
      target = 100;
      shown.current = 100;
      finish();
    } else raf = requestAnimationFrame(step);

    // Never hold the page hostage on a slow network.
    const cap = window.setTimeout(finish, 4500);
    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(cap);
    };
  }, [reduce]);

  if (gone) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={done ? "Loaded" : `Loading, ${pct}%`}
      className="fixed inset-0 z-50 flex flex-col justify-end bg-bg px-5 pb-6 md:px-10 md:pb-10"
      style={{
        clipPath: done ? "inset(0 0 100% 0)" : "inset(0 0 0% 0)",
        transition: "clip-path 1s cubic-bezier(0.7, 0, 0.16, 1)",
      }}
    >
      <ul className="mb-6 w-full max-w-sm font-mono text-xs leading-6 text-muted" aria-hidden>
        {STEPS.map((s) => {
          const ok = pct >= s.at;
          return (
            <li key={s.id} className="flex gap-3">
              <span className={ok ? "text-gold" : "opacity-50"}>{ok ? "[ OK ]" : "[ .. ]"}</span>
              <span className={ok ? "text-fg" : ""}>{s.label}</span>
              <span className="ml-auto tabular-nums">{String(s.count).padStart(2, "0")}</span>
            </li>
          );
        })}
      </ul>
      <div className="flex items-end justify-between font-mono text-xs text-muted">
        <span>{pct >= 100 ? "Ready" : "Loading the work"}</span>
        <span className="tabular-nums text-fg">{String(pct).padStart(3, "0")}</span>
      </div>
      <div className="mt-3 flex h-3 items-end gap-[3px]" aria-hidden>
        {Array.from({ length: TICKS }, (_, i) => {
          const on = i / TICKS < pct / 100;
          return (
            <span
              key={i}
              className="flex-1 transition-colors duration-200"
              style={{
                height: i % 6 === 0 ? "100%" : "55%",
                background: on ? "var(--gold)" : "var(--line)",
              }}
            />
          );
        })}
      </div>
    </div>
  );
}
