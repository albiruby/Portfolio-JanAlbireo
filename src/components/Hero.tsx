"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { ArrowDownRight, FastForward, GithubLogo, SpeakerHigh, SpeakerSlash } from "@phosphor-icons/react";
import { Chars } from "./Chars";
import { gsap, ScrollTrigger, useReducedMotion } from "@/lib/motion";
import { startSound, stopSound } from "@/lib/sound";
import { COUNTS, DISCIPLINES, PROFILE, type Discipline } from "@/data/projects";
import { SceneGuard, StageStill } from "./three/SceneGuard";
import { useInView, useWebGL } from "./three/useInView";
import type { RenderMode } from "./three/HeroScene";

const HeroScene = dynamic(() => import("./three/HeroScene"), { ssr: false });

const MODES: { id: RenderMode; label: string }[] = [
  { id: 0, label: "Color" },
  { id: 1, label: "Halftone" },
  { id: 2, label: "ASCII" },
  { id: 3, label: "Shapes" },
];

export function Hero() {
  const section = useRef<HTMLElement>(null);
  const progress = useRef(0);
  const appear = useRef(0);
  const modeRef = useRef<RenderMode>(1);
  const hold = useRef(false);
  const heldFor = useRef({ since: 0, last: 0 });
  const [sound, setSound] = useState(false);
  const [mode, setMode] = useState<RenderMode>(1);
  const [hovered, setHovered] = useState<Discipline | null>(null);
  const tip = useRef<HTMLDivElement>(null);
  const jump = useRef<HTMLAnchorElement>(null);
  const reduce = useReducedMotion();
  const inView = useInView(section, "0px");
  const gl = useWebGL();

  useEffect(() => {
    const el = section.current;
    if (!el) return;
    const state = { appear: 0 };
    const start = () =>
      gsap.to(state, {
        appear: 1,
        duration: reduce ? 0 : 2.2,
        ease: "power3.out",
        onUpdate: () => {
          appear.current = state.appear;
        },
      });
    if (document.documentElement.dataset.ready) start();
    else window.addEventListener("albireo:ready", start, { once: true });

    const st = ScrollTrigger.create({
      trigger: el,
      start: "top top",
      end: "bottom top",
      scrub: true,
      onUpdate: (self) => {
        progress.current = reduce ? 0 : self.progress;
      },
    });
    return () => {
      window.removeEventListener("albireo:ready", start);
      st.kill();
    };
  }, [reduce]);

  const pickMode = (m: RenderMode) => {
    modeRef.current = m;
    setMode(m);
  };
  const onHover = useCallback((id: Discipline | null) => setHovered(id), []);
  // The hidden anchor goes through the smooth-scroll handler like any in-page link.
  // Letting go after a long hold is not a click on an island.
  const onPick = useCallback(() => {
    if (heldFor.current.last < 300) jump.current?.click();
  }, []);
  const press = () => {
    hold.current = true;
    heldFor.current.since = performance.now();
  };

  useEffect(() => {
    const release = () => {
      if (!hold.current) return;
      hold.current = false;
      heldFor.current.last = performance.now() - heldFor.current.since;
    };
    window.addEventListener("pointerup", release);
    window.addEventListener("pointercancel", release);
    window.addEventListener("keyup", release);
    window.addEventListener("blur", release);
    return () => {
      window.removeEventListener("pointerup", release);
      window.removeEventListener("pointercancel", release);
      window.removeEventListener("keyup", release);
      window.removeEventListener("blur", release);
    };
  }, []);

  // The soundtrack belongs to the hero: it stops when the hero scrolls away.
  useEffect(() => {
    if (!sound || !inView) return;
    startSound();
    return stopSound;
  }, [sound, inView]);

  const label = hovered ? DISCIPLINES.find((d) => d.id === hovered)?.label : null;

  return (
    <section
      ref={section}
      id="top"
      className="relative min-h-[100dvh] overflow-hidden"
      onPointerMove={(e) => {
        if (tip.current) tip.current.style.transform = `translate3d(${e.clientX + 16}px, ${e.clientY + 14}px, 0)`;
      }}
    >
      <div
        className="absolute inset-0"
        onPointerDown={(e) => {
          if (e.pointerType === "mouse" && !e.button) press();
        }}
      >
        {gl ? (
          <SceneGuard>
            <HeroScene
              progress={progress}
              appear={appear}
              active={inView}
              mode={modeRef}
              hold={hold}
              reduce={reduce}
              onHover={onHover}
              onPick={onPick}
            />
          </SceneGuard>
        ) : gl === false ? (
          <StageStill names={["hero"]} show="hero" alt="" />
        ) : (
          <div className="h-full w-full bg-[radial-gradient(60%_50%_at_70%_30%,rgb(233_180_76/0.25),transparent),radial-gradient(120%_60%_at_60%_110%,rgb(91_140_255/0.35),transparent)]" />
        )}
      </div>
      {/* Keeps the headline readable where the horizon haze passes behind it. */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-bg/70 via-bg/20 to-transparent" />

      {/* Island label that follows the pointer. */}
      <div
        ref={tip}
        aria-hidden
        className={`pointer-events-none fixed left-0 top-0 z-40 rounded-full bg-fg px-3 py-1.5 font-mono text-[11px] text-bg transition-opacity duration-200 ${
          label ? "opacity-100" : "opacity-0"
        }`}
      >
        {label && hovered ? `${label}, ${COUNTS[hovered]} ${COUNTS[hovered] === 1 ? "project" : "projects"}` : ""}
      </div>
      <a ref={jump} href="#work" tabIndex={-1} aria-hidden className="sr-only">
        Work
      </a>

      {/* The copy layer lets the pointer through to the islands; only its controls catch it. */}
      <div className="pointer-events-none relative mx-auto flex min-h-[100dvh] max-w-[1400px] flex-col justify-between px-5 pb-14 pt-24 md:px-10 md:pb-20">
        <div className="flex flex-wrap items-center justify-between gap-4">
          {/* Where the gold sun really is: Albireo's sky coordinates (J2000). */}
          <p className="font-mono text-[11px] leading-5 text-muted">
            <span className="text-gold">β Cygni</span>
            <span className="ml-4">RA 19h 30m 43s</span>
            <span className="ml-4 hidden sm:inline">Dec +27° 57′ 35″</span>
          </p>
          {gl && (
            <div className="pointer-events-auto flex flex-wrap items-center gap-2 font-mono text-[11px]">
              {!reduce && (
                <button
                  type="button"
                  onPointerDown={press}
                  onKeyDown={(e) => {
                    if ((e.key === " " || e.key === "Enter") && !e.repeat) press();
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
