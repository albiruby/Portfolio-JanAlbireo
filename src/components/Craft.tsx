"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { COUNTS, CRAFT, DISCIPLINES, type Discipline } from "@/data/projects";
import { EmptyDemo } from "./craft/Bar";
import { GameDemo } from "./craft/GameDemo";
import { WatchDemo } from "./craft/WatchDemo";
import { WebDemo } from "./craft/WebDemo";
import { WorldDemo } from "./craft/WorldDemo";
import { Scramble } from "./Scramble";
import { useInView } from "./three/useInView";
import { ArrowRight, Pause, Play } from "@phosphor-icons/react";
import { useReducedMotion } from "@/lib/motion";

const STACK = [
  "Next.js",
  "React",
  "TypeScript",
  "Tailwind CSS",
  "Sanity",
  "Supabase",
  "Three.js",
  "React Three Fiber",
  "GSAP",
  "Monkey C",
  "Connect IQ",
  "Blender",
  "Python",
  "Playwright",
  "Vercel",
];

/** Rolling digits (premotio-style odometer): each column slides to its digit. */
function Odometer({ value, run }: { value: number; run: boolean }) {
  const digits = String(value).padStart(2, "0").split("");
  return (
    <span className="odo tabular-nums" aria-hidden>
      {digits.map((d, i) => (
        <span
          key={i}
          className="odo-col"
          style={
            {
              "--i": i,
              transform: `translateY(${run ? -Number(d) : 0}em)`,
            } as React.CSSProperties
          }
        >
          {Array.from({ length: 10 }, (_, n) => (
            <span key={n}>{n}</span>
          ))}
        </span>
      ))}
    </span>
  );
}

const ALL: Record<Discipline, string> = {
  web: "All websites",
  watch: "All watch faces",
  "3d": "All 3D worlds",
  game: "All games",
};
/** The pointer has to rest this long, so crossing a tab on the way to the stage does not switch it. */
const REST_MS = 130;

export function Craft() {
  const section = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const rest = useRef(0);
  const [run, setRun] = useState(false);
  const [paused, setPaused] = useState(false);
  const [craft, setCraft] = useState<Discipline>("web");
  /** How often each demo was opened. A demo mounts on its first visit and then stays. */
  const [opened, setOpened] = useState<Record<Discipline, number>>({ web: 1, watch: 0, "3d": 0, game: 0 });
  const onStage = useInView(stage, "0px");
  const reduce = useReducedMotion();

  useEffect(() => {
    const el = section.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setRun(true);
          io.disconnect();
        }
      },
      { threshold: 0.35 },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      clearTimeout(rest.current);
    };
  }, []);

  const open = (id: Discipline) => {
    clearTimeout(rest.current);
    if (id === craft) return;
    setCraft(id);
    setOpened((o) => ({ ...o, [id]: o[id] + 1 }));
  };
  const hover = (id: Discipline, e: React.PointerEvent) => {
    clearTimeout(rest.current);
    if (e.pointerType === "mouse") rest.current = window.setTimeout(() => open(id), REST_MS);
  };
  const step = (e: React.KeyboardEvent, i: number) => {
    const last = DISCIPLINES.length - 1;
    const to = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1, Home: 0, End: last }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    const n = (to + DISCIPLINES.length) % DISCIPLINES.length;
    open(DISCIPLINES[n].id);
    tabs.current[n]?.focus();
  };

  const demo = (id: Discipline) => {
    const active = run && onStage && craft === id;
    if (id === "web") return <WebDemo key={opened.web} />;
    if (id === "watch") return <WatchDemo active={active} />;
    if (id === "3d") return <WorldDemo active={active} />;
    return <GameDemo active={active} />;
  };
  const current = DISCIPLINES.find((d) => d.id === craft)!;

  return (
    <section
      ref={section}
      id="craft"
      className="relative overflow-hidden bg-bg py-28 md:py-40"
    >
      <div className="mx-auto grid max-w-[1400px] grid-cols-1 items-center gap-12 px-5 md:grid-cols-[1.05fr_1fr] md:gap-10 md:px-10 lg:gap-16">
        <div
          ref={stage}
          data-no-halo
          className="@container order-2 grid w-full max-w-[600px] grid-cols-1 justify-self-center overflow-hidden rounded border border-line bg-raised md:order-1"
        >
          {DISCIPLINES.map((d) => (
            <div
              key={d.id}
              id={`craft-panel-${d.id}`}
              role="tabpanel"
              aria-labelledby={`craft-tab-${d.id}`}
              className={`craft-panel flex min-w-0 flex-col justify-between [grid-area:1/1] ${craft === d.id ? "is-on" : ""}`}
            >
              {run && opened[d.id] > 0 ? demo(d.id) : <EmptyDemo />}
            </div>
          ))}
        </div>

        <div className="order-1 min-w-0 md:order-2">
          <h2 className="max-w-[14ch] font-display text-[clamp(2.2rem,4.6vw,4.2rem)] leading-[1]">
            <Scramble trigger="view" text="Four crafts, one workbench." />
          </h2>
          <p className="mt-5 max-w-[46ch] text-muted">
            The same habits carry across all of it: a clear brief, careful
            details, and work that ships.
          </p>

          <div role="tablist" aria-label="Crafts" className="mt-10 grid grid-cols-2 gap-x-6 gap-y-6 md:mt-12 md:gap-x-8 md:gap-y-8">
            {DISCIPLINES.map((d, i) => {
              const on = craft === d.id;
              return (
                <button
                  key={d.id}
                  ref={(el) => {
                    tabs.current[i] = el;
                  }}
                  id={`craft-tab-${d.id}`}
                  type="button"
                  role="tab"
                  aria-selected={on}
                  aria-controls={`craft-panel-${d.id}`}
                  tabIndex={on ? 0 : -1}
                  onClick={() => open(d.id)}
                  onPointerMove={(e) => hover(d.id, e)}
                  onPointerLeave={() => clearTimeout(rest.current)}
                  onKeyDown={(e) => step(e, i)}
                  className={`craft-tab relative cursor-pointer border-t border-line pt-3 text-left transition-colors ${on ? "is-on text-fg" : "text-muted hover:text-fg"}`}
                >
                  <span className="text-sm">{d.label}</span>
                  <span className="mt-2 block font-display text-[clamp(2.6rem,5.4vw,4.8rem)] leading-none">
                    <span className="sr-only">{COUNTS[d.id]}</span>
                    <Odometer value={COUNTS[d.id]} run={run || reduce} />
                  </span>
                </button>
              );
            })}
          </div>

          <div className="mt-8 min-h-28">
            <p className="max-w-[46ch] text-sm leading-relaxed text-muted">{current.blurb}</p>
            <Link
              href={CRAFT[craft].path}
              className="tap group mt-3 inline-flex items-center gap-2 py-1 text-sm text-fg underline decoration-line underline-offset-4 transition-colors hover:decoration-gold"
            >
              {ALL[craft]}
              <ArrowRight size={14} className="transition-transform group-hover:translate-x-1" />
            </Link>
          </div>
        </div>
      </div>

      {/* The one marquee on the page: the tools behind the numbers. */}
      <div className="relative mt-24 flex items-center border-y border-line md:mt-32">
        <div
          className="min-w-0 flex-1 overflow-hidden py-5"
          aria-label="Tools I work with"
        >
          <ul
            className={`flex w-max whitespace-nowrap font-mono text-sm text-muted ${reduce ? "" : "marquee"}`}
            style={{ animationPlayState: paused ? "paused" : undefined }}
          >
            {[...STACK, ...STACK].map((s, i) => (
              <li key={i} className="pr-12" aria-hidden={i >= STACK.length}>
                {s}
              </li>
            ))}
          </ul>
        </div>
        {!reduce && (
          <button
            type="button"
            onClick={() => setPaused((v) => !v)}
            aria-pressed={paused}
            className="flex shrink-0 items-center gap-1.5 self-stretch border-l border-line bg-bg px-5 font-mono text-xs text-muted transition-colors hover:text-fg"
          >
            {paused ? (
              <Play size={12} weight="fill" />
            ) : (
              <Pause size={12} weight="fill" />
            )}
            {paused ? "Play" : "Pause"}
          </button>
        )}
      </div>
    </section>
  );
}
