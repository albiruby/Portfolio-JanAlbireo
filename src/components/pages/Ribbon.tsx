"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight } from "@phosphor-icons/react";
import { PROJECTS, disciplineLabel, projectPath } from "@/data/projects";
import { useReducedMotion } from "@/lib/motion";
import { announceLeave } from "../fx/PageTransition";
import { SceneGuard } from "../three/SceneGuard";
import { useInView, useWebGL } from "../three/useInView";
import type { RibbonMotion } from "../three/RibbonScene";

const RibbonScene = dynamic(() => import("../three/RibbonScene"), { ssr: false });
const URLS = PROJECTS.map((p) => p.thumb);
const N = PROJECTS.length;

/** Every project on one bent ribbon. Drag it, swipe sideways, or use the arrows. */
export function Ribbon() {
  const stage = useRef<HTMLDivElement>(null);
  // One mutable object, shared with the render loop and never read while rendering text.
  const [motion] = useState<RibbonMotion>(() => ({ at: 0, goal: 0, speed: 0, width: 0.5, touched: 0, count: N }));
  const [active, setActive] = useState(0);
  const inView = useInView(stage, "100px");
  const gl = useWebGL();
  const reduce = useReducedMotion();
  const router = useRouter();
  const onActive = useCallback((i: number) => setActive(i), []);

  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    let drag: { x: number; goal: number; moved: boolean } | null = null;
    const perPx = () => 2.4 / el.clientWidth;
    const down = (e: PointerEvent) => {
      if (e.button) return;
      drag = { x: e.clientX, goal: motion.goal, moved: false };
    };
    const move = (e: PointerEvent) => {
      if (!drag) return;
      const d = e.clientX - drag.x;
      if (Math.abs(d) > 6) drag.moved = true;
      if (drag.moved) pull(motion, drag.goal - d * perPx());
    };
    const up = async (e: PointerEvent) => {
      const d = drag;
      drag = null;
      if (!d || d.moved || e.type === "pointercancel" || !el.contains(e.target as Node)) return;
      const r = el.getBoundingClientRect();
      const { ribbonAt, ribbonIndex } = await import("../three/RibbonScene");
      const path = projectPath(PROJECTS[ribbonIndex(motion, ribbonAt(((e.clientX - r.left) / r.width) * 2 - 1))].slug);
      announceLeave(path);
      router.push(path);
    };
    const wheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      e.preventDefault();
      pull(motion, motion.goal + e.deltaX * perPx());
    };
    el.addEventListener("pointerdown", down);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    el.addEventListener("wheel", wheel, { passive: false });
    return () => {
      el.removeEventListener("pointerdown", down);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      el.removeEventListener("wheel", wheel);
    };
  }, [motion, router]);

  // Without WebGL the contact sheet below already lists every project.
  if (gl === false) return null;
  const p = PROJECTS[active];
  const go = (d: number) => pull(motion, (Math.round(motion.goal / motion.width) + d) * motion.width);
  const arrow = "grid size-11 place-items-center rounded-full border border-line transition-colors hover:border-fg/50 active:scale-[0.97]";

  return (
    <section aria-label="All projects on a ribbon" className="mt-8">
      <div ref={stage} data-no-halo className="relative h-[clamp(320px,62vh,640px)] cursor-grab touch-pan-y select-none active:cursor-grabbing">
        {gl && (
          <SceneGuard>
            <RibbonScene urls={URLS} motion={motion} reduce={reduce} active={inView} onActive={onActive} />
          </SceneGuard>
        )}
      </div>
      <div className="mx-auto mt-6 flex max-w-[1400px] items-center justify-between gap-6 px-5 md:px-10">
        <Link href={projectPath(p.slug)} className="group min-w-0">
          <span className="block truncate font-display text-[clamp(1.4rem,3vw,2.6rem)] leading-[1.1] group-hover:text-gold">{p.title}</span>
          <span className="mt-1 block text-sm text-muted">{disciplineLabel(p.discipline)}</span>
        </Link>
        <div className="flex shrink-0 gap-2">
          <button type="button" aria-label="Previous project" onClick={() => go(-1)} className={arrow}>
            <ArrowLeft size={16} />
          </button>
          <button type="button" aria-label="Next project" onClick={() => go(1)} className={arrow}>
            <ArrowRight size={16} />
          </button>
        </div>
      </div>
    </section>
  );
}

/** Moves the ribbon's target and pauses its idle drift for a moment. */
function pull(m: RibbonMotion, goal: number) {
  m.goal = goal;
  m.touched = performance.now();
}
