"use client";

import { useEffect, useRef, useState } from "react";
import { COUNTS, DISCIPLINES } from "@/data/projects";
import { PaintOrb } from "./PaintOrb";
import { Scramble } from "./Scramble";
import { Pause, Play } from "@phosphor-icons/react";
import { ScrollTrigger, useReducedMotion } from "@/lib/motion";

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

export function Craft() {
  const section = useRef<HTMLElement>(null);
  const stir = useRef(0);
  const [run, setRun] = useState(false);
  const [paused, setPaused] = useState(false);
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
    // Scrolling through the section stirs the paint.
    const st = ScrollTrigger.create({
      trigger: el,
      start: "top bottom",
      end: "bottom top",
      scrub: true,
      onUpdate: (self) => {
        stir.current = self.progress;
      },
    });
    return () => {
      io.disconnect();
      st.kill();
    };
  }, []);

  return (
    <section
      ref={section}
      id="craft"
      className="relative overflow-hidden bg-bg py-28 md:py-40"
    >
      <div className="mx-auto grid max-w-[1400px] items-center gap-14 px-5 md:grid-cols-[1.05fr_1fr] md:gap-10 md:px-10">
        <div className="relative order-2 aspect-square w-full max-w-[560px] justify-self-center md:order-1">
          <PaintOrb stir={stir} className="absolute inset-0 h-full w-full" />
        </div>

        <div className="order-1 md:order-2">
          <h2 className="max-w-[14ch] font-display text-[clamp(2.2rem,4.6vw,4.2rem)] leading-[1]">
            <Scramble trigger="view" text="Four crafts, one workbench." />
          </h2>
          <p className="mt-5 max-w-[46ch] text-muted">
            The same habits carry across all of it: a clear brief, careful
            details, and work that ships.
          </p>

          <dl className="mt-12 grid grid-cols-2 gap-x-8 gap-y-10">
            {DISCIPLINES.map((d) => (
              <div key={d.id}>
                <dt className="text-sm text-muted">{d.label}</dt>
                <dd className="mt-2 font-display text-[clamp(3rem,6vw,5.2rem)] leading-none text-fg">
                  <span className="sr-only">{COUNTS[d.id]}</span>
                  <Odometer value={COUNTS[d.id]} run={run || reduce} />
                </dd>
              </div>
            ))}
          </dl>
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
