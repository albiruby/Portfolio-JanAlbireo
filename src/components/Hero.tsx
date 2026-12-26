"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowDownRight, FastForward, GithubLogo, SpeakerHigh, SpeakerSlash } from "@phosphor-icons/react";
import { Chars } from "./Chars";
import { useReducedMotion } from "@/lib/motion";
import { startSound, stopSound } from "@/lib/sound";
import { drawWorldAs, startHold } from "@/lib/world";
import { PROFILE } from "@/data/projects";
import { useInView, useWebGL } from "./three/useInView";
import type { RenderMode } from "./three/HeroScene";

const MODES: { id: RenderMode; label: string }[] = [
  { id: 0, label: "Color" },
  { id: 1, label: "Halftone" },
  { id: 2, label: "ASCII" },
  { id: 3, label: "Shapes" },
];

/** The opening words over the archipelago (World.tsx), and the switches that change how it is drawn. */
export function Hero() {
  const section = useRef<HTMLElement>(null);
  const [sound, setSound] = useState(false);
  const [mode, setMode] = useState<RenderMode>(1);
  const reduce = useReducedMotion();
  const inView = useInView(section, "0px");
  const gl = useWebGL();

  const pickMode = (m: RenderMode) => {
    drawWorldAs(m);
    setMode(m);
  };

  // The soundtrack belongs to the hero: it stops when the hero scrolls away.
  useEffect(() => {
    if (!sound || !inView) return;
    startSound();
    return stopSound;
  }, [sound, inView]);

  return (
    <section ref={section} id="top" data-world="hero" className="pointer-events-none relative min-h-[100dvh]">
      {/* Keeps the headline readable where the horizon haze passes behind it. */}
      <div className="absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-bg/70 via-bg/20 to-transparent" />

      {/* The copy layer lets the pointer through to the islands; only its controls catch it. */}
      <div className="relative mx-auto flex min-h-[100dvh] max-w-[1400px] flex-col justify-between px-5 pb-14 pt-24 md:px-10 md:pb-20">
        <div className="flex flex-wrap items-center justify-between gap-4">
          {/* Where the gold sun really is: Albireo's sky coordinates (J2000). */}
          <p className="font-mono text-xs leading-5 text-muted">
            <span className="text-gold">β Cygni</span>
            <span className="ml-4">RA 19h 30m 43s</span>
            <span className="ml-4 hidden sm:inline">Dec +27° 57′ 35″</span>
          </p>
          {gl && (
            <div className="pointer-events-auto flex flex-wrap items-center gap-2 font-mono text-xs">
              {!reduce && (
                <button
                  type="button"
                  onPointerDown={startHold}
                  onKeyDown={(e) => {
                    if ((e.key === " " || e.key === "Enter") && !e.repeat) startHold();
                  }}
                  onContextMenu={(e) => e.preventDefault()}
                  className="inline-flex touch-none select-none items-center gap-2 rounded-full border border-line bg-bg/40 px-3 py-2 backdrop-blur-sm transition-colors active:border-gold active:text-gold"
                >
                  <FastForward size={14} /> Hold for speed
                </button>
              )}
              <button
                type="button"
                aria-pressed={sound}
                aria-label="Sound"
                onClick={() => setSound(!sound)}
                className="grid size-9 place-items-center rounded-full border border-line bg-bg/40 backdrop-blur-sm transition-colors hover:border-fg/40"
              >
                {sound ? <SpeakerHigh size={15} /> : <SpeakerSlash size={15} />}
              </button>
              <div
                role="group"
                aria-label="Render style of the islands"
                className="inline-flex rounded-full border border-line bg-bg/40 p-1 backdrop-blur-sm"
              >
                {MODES.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    aria-pressed={mode === m.id}
                    onClick={() => pickMode(m.id)}
                    className={`rounded-full px-3 py-1 transition-colors ${
                      mode === m.id ? "bg-fg text-bg" : "text-muted hover:text-fg"
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        <div>
          <Chars
            as="h1"
            waitForReady
            text="Websites, watch faces and 3D worlds."
            className="hero-title pointer-events-auto max-w-[14ch] font-display text-[clamp(2.4rem,6vw,6.4rem)] leading-[0.95]"
          />
          <div className="mt-10 flex flex-col gap-8 md:flex-row md:items-end md:justify-between">
            <p className="max-w-[42ch] text-base leading-relaxed text-muted md:text-lg">
              I&apos;m {PROFILE.name}. I design and build for the browser, the wrist and the 3D viewport.
            </p>
            <div className="pointer-events-auto flex items-center gap-3">
              <a
                href="#work"
                className="group flex items-center gap-2 rounded-full bg-gold px-5 py-3 text-sm font-medium text-bg transition-transform active:scale-[0.98]"
              >
                View work
                <ArrowDownRight
                  size={16}
                  weight="bold"
                  className="transition-transform duration-300 group-hover:translate-x-0.5 group-hover:translate-y-0.5"
                />
              </a>
              <a
                href={PROFILE.github}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-2 rounded-full border border-line px-5 py-3 text-sm text-fg transition-colors hover:border-fg/40 active:scale-[0.98]"
              >
                <GithubLogo size={16} />
                GitHub
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
