"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, ArrowRight, ArrowUpRight, GithubLogo } from "@phosphor-icons/react";
import { FEATURED, DISCIPLINES, liveLabel, projectPath } from "@/data/projects";
import { Scramble } from "./Scramble";
import { useReducedMotion } from "@/lib/motion";

const STEP = 0.36; // radians between neighbours on the arc
const N = FEATURED.length;
const label = (id: string) => DISCIPLINES.find((d) => d.id === id)?.label ?? "";

/**
 * Selected projects on a curved arc (arcmarumo-style).
 * Drag, trackpad swipe, arrow keys or the buttons move it; the centre card is the active one.
 */
export function Selected() {
  const stage = useRef<HTMLDivElement>(null);
  const cards = useRef<(HTMLButtonElement | null)[]>([]);
  const pos = useRef(1);
  const target = useRef(1);
  const [active, setActive] = useState(1);
  const reduce = useReducedMotion();

  const go = useCallback((i: number) => {
    target.current = Math.max(0, Math.min(N - 1, i));
  }, []);

  // Render loop: positions are written straight to the DOM, never through React state.
  useEffect(() => {
    let raf = 0;
    let last = -1;
    const loop = () => {
      pos.current += (target.current - pos.current) * (reduce ? 1 : 0.09);
      const w = stage.current?.clientWidth ?? 1200;
      // Card width matches the CSS clamp; the radius spaces neighbours just over one card apart.
      const cardW = Math.min(600, Math.max(240, w * 0.4));
      const R = (cardW * 1.08) / Math.sin(STEP);
      cards.current.forEach((el, i) => {
        if (!el) return;
        const o = i - pos.current;
        const a = o * STEP;
        const x = Math.sin(a) * R;
        const z = (Math.cos(a) - 1) * R;
        const vis = Math.abs(o) < 3.6;
        el.style.transform = `translate3d(-50%, -50%, 0) translate3d(${x}px, 0, ${z}px) rotateY(${a}rad)`;
        el.style.opacity = vis ? String(Math.max(0, 1 - Math.max(0, Math.abs(o) - 2) / 1.2)) : "0";
        // Off-centre cards fall back into a gold halftone print; the active one is the photo.
        const ht = Math.min(Math.abs(o), 1);
        el.style.setProperty("--ht", String(ht));
        el.style.filter = `grayscale(${ht}) sepia(${ht * 0.9}) saturate(${1 + ht * 1.6}) brightness(${1 - Math.min(Math.abs(o), 1.5) * 0.3})`;
        el.style.zIndex = String(100 - Math.round(Math.abs(o) * 10));
        el.tabIndex = Math.round(o) === 0 ? 0 : -1;
      });
      const now = Math.round(pos.current);
      if (now !== last) {
        last = now;
        setActive(now);
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [reduce]);

  // Drag and horizontal trackpad swipes.
  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    let startX = 0;
    let startT = 0;
    let dragging = false;
    let moved = false;
    const down = (e: PointerEvent) => {
      dragging = true;
      moved = false;
      startX = e.clientX;
      startT = target.current;
    };
    const move = (e: PointerEvent) => {
      if (!dragging) return;
      const dx = e.clientX - startX;
      if (Math.abs(dx) > 6) moved = true;
      target.current = Math.max(-0.4, Math.min(N - 0.6, startT - dx / (el.clientWidth * 0.32)));
    };
    const up = () => {
      if (!dragging) return;
      dragging = false;
      go(Math.round(target.current));
    };
    const click = (e: MouseEvent) => {
      if (moved) {
        e.preventDefault();
        e.stopPropagation();
      }
    };
    let wheelTimer = 0;
    const wheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      e.preventDefault();
      target.current = Math.max(-0.4, Math.min(N - 0.6, target.current + e.deltaX / 400));
      window.clearTimeout(wheelTimer);
      wheelTimer = window.setTimeout(() => go(Math.round(target.current)), 140);
    };
    el.addEventListener("pointerdown", down);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    el.addEventListener("click", click, true);
    el.addEventListener("wheel", wheel, { passive: false });
    return () => {
      el.removeEventListener("pointerdown", down);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      el.removeEventListener("click", click, true);
      el.removeEventListener("wheel", wheel);
    };
  }, [go]);

  const p = FEATURED[Math.max(0, Math.min(N - 1, active))];

  return (
    <section id="selected" className="relative overflow-hidden bg-bg py-28 md:py-40">
      <div className="mx-auto max-w-[1400px] px-5 md:px-10">
        <h2 className="max-w-[16ch] font-display text-[clamp(2.2rem,4.6vw,4.2rem)] leading-[1]">
          <Scramble trigger="view" text="Selected projects, up close." />
        </h2>
      </div>

      <div
        ref={stage}
        role="region"
        aria-roledescription="carousel"
        aria-label="Selected projects"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") go(Math.round(target.current) + 1);
          if (e.key === "ArrowLeft") go(Math.round(target.current) - 1);
        }}
        className="relative mt-10 h-[clamp(260px,42vw,520px)] cursor-grab touch-pan-y select-none active:cursor-grabbing md:mt-16"
        style={{ perspective: "1800px" }}
      >
        <p className="sr-only">Use the left and right arrow keys to move between projects.</p>
        <div className="absolute inset-0" style={{ transformStyle: "preserve-3d" }}>
          {FEATURED.map((proj, i) => (
            <button
              key={proj.slug}
              ref={(el) => {
                cards.current[i] = el;
              }}
              type="button"
              aria-label={`${proj.title}, ${i + 1} of ${N}`}
              aria-current={i === active}
              onClick={() => (i === active ? window.open(proj.live ?? proj.page ?? proj.repo ?? projectPath(proj.slug), "_blank", "noopener") : go(i))}
              className="scanlines absolute left-1/2 top-1/2 aspect-[4/3] w-[clamp(240px,40vw,600px)] overflow-hidden rounded-2xl bg-raised shadow-[0_40px_120px_-30px_rgb(0_0_0/0.9)] will-change-transform"
            >
              <Image
                src={proj.cover}
                alt=""
                fill
                sizes="(max-width: 768px) 80vw, 40vw"
                className="pointer-events-none object-cover"
                draggable={false}
              />
              <span aria-hidden className="halftone-screen" />
            </button>
          ))}
        </div>
      </div>

      <div className="mx-auto mt-10 grid max-w-[1400px] gap-6 px-5 md:mt-14 md:grid-cols-[1fr_auto] md:items-end md:px-10">
        <div aria-live="polite">
          <p className="font-mono text-xs text-gold">{label(p.discipline)}</p>
          <h3 className="mt-3 font-display text-[clamp(1.8rem,3.2vw,2.8rem)] leading-[1.05]">
            <Scramble text={p.title} />
          </h3>
          <p className="mt-3 max-w-[52ch] text-muted">{p.summary}</p>
          <ul className="mt-4 flex flex-wrap gap-2">
            {p.stack.map((s) => (
              <li key={s} className="rounded-full border border-line px-3 py-1 font-mono text-[11px] text-muted">
                {s}
              </li>
            ))}
          </ul>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Link
            href={projectPath(p.slug)}
            className="flex items-center gap-1.5 rounded-full border border-line px-4 py-2.5 text-sm hover:border-fg/40 active:scale-[0.98]"
          >
            Details
          </Link>
          {p.live && (
            <a
              href={p.live}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-1.5 rounded-full bg-fg px-4 py-2.5 text-sm font-medium text-bg active:scale-[0.98]"
            >
              {liveLabel(p)} <ArrowUpRight size={14} weight="bold" />
            </a>
          )}
          {p.page && (
            <Link href={p.page} className="rounded-full bg-fg px-4 py-2.5 text-sm font-medium text-bg active:scale-[0.98]">
              Enter the village
            </Link>
          )}
          {p.repo && (
            <a
              href={p.repo}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-1.5 rounded-full border border-line px-4 py-2.5 text-sm hover:border-fg/40 active:scale-[0.98]"
            >
              <GithubLogo size={14} /> Code
            </a>
          )}
          <span className="mx-1 h-6 w-px bg-line" aria-hidden />
          <button
            type="button"
            onClick={() => go(Math.round(target.current) - 1)}
            disabled={active === 0}
            aria-label="Previous project"
            className="grid size-10 place-items-center rounded-full border border-line transition-colors hover:border-fg/40 disabled:opacity-30"
          >
            <ArrowLeft size={16} />
          </button>
          <span className="w-14 text-center font-mono text-xs tabular-nums text-muted">
            {active + 1} / {N}
          </span>
          <button
            type="button"
            onClick={() => go(Math.round(target.current) + 1)}
            disabled={active === N - 1}
            aria-label="Next project"
            className="grid size-10 place-items-center rounded-full border border-line transition-colors hover:border-fg/40 disabled:opacity-30"
          >
            <ArrowRight size={16} />
          </button>
        </div>
      </div>
    </section>
  );
}
