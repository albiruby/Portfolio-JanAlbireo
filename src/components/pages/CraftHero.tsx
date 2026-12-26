"use client";

import { useEffect, useRef } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { ScrollTrigger, useReducedMotion } from "@/lib/motion";
import { SceneGuard, StageStill } from "../three/SceneGuard";
import { useInView, useWebGL } from "../three/useInView";
import type { Play } from "../three/CraftHeroScene";
import type { Landmark } from "../three/Landmarks";

const CraftHeroScene = dynamic(() => import("../three/CraftHeroScene"), { ssr: false });

/** The islands around the reactor, in the order of `WORLDS` in three/archipelago.ts. */
const ISLES = [
  { name: "Golden Hour Canal Town", href: "/canal-town" },
  { name: "Four Seasons Village", href: "/village" },
  { name: "Tropico", href: "/work/tropico" },
  { name: "Abyssal Living City", href: "/work/abyssal-living-city" },
  { name: "Kamar Kerjaku", href: "/work/kamar-kerjaku" },
  { name: "Paradise After Dark", href: "/work/paradise-after-dark" },
];

/** The landmark from the craft's island, in the style of its page. Fills the first screen behind the title. */
export function CraftHero({ id }: { id: Landmark }) {
  const box = useRef<HTMLDivElement>(null);
  const progress = useRef(0);
  const play = useRef<Play>({ speed: 0, spin: 0, pulse: false, hot: -1, links: [] });
  const gl = useWebGL();
  const reduce = useReducedMotion();
  const active = useInView(box, "0px");
  const isles = id === "3d";

  useEffect(() => {
    progress.current = 0;
    const st = ScrollTrigger.create({
      trigger: box.current,
      start: "top top",
      end: "bottom top",
      onUpdate: (self) => {
        progress.current = self.progress;
      },
    });
    return () => st.kill();
  }, []);

  useEffect(() => {
    const room = box.current?.parentElement;
    if (!isles || !room || reduce) return;
    let last: { x: number; at: number } | null = null;
    let moved = 0;
    const down = (e: PointerEvent) => {
      moved = 0;
      if (!e.button) last = { x: e.clientX, at: e.timeStamp };
    };
    const move = (e: PointerEvent) => {
      if (!last) return;
      const dx = e.clientX - last.x;
      moved += Math.abs(dx);
      if (moved < 8) return;
      const turn = (dx / Math.min(900, window.innerWidth)) * 4;
      play.current.spin += turn;
      play.current.speed = turn / Math.max(0.008, (e.timeStamp - last.at) / 1000);
      last = { x: e.clientX, at: e.timeStamp };
    };
    const up = () => {
      last = null;
    };
    const click = (e: MouseEvent) => {
      // The end of a drag is not a visit to the island under the pointer.
      if (moved > 8) e.preventDefault();
      else if (!(e.target as Element).closest("a")) play.current.pulse = true;
    };
    const noGhost = (e: DragEvent) => e.preventDefault();
    room.addEventListener("pointerdown", down);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    room.addEventListener("click", click, true);
    room.addEventListener("dragstart", noGhost);
    return () => {
      room.removeEventListener("pointerdown", down);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      room.removeEventListener("click", click, true);
      room.removeEventListener("dragstart", noGhost);
    };
  }, [isles, reduce]);

  return (
    <>
      <div ref={box} aria-hidden className="craft-hero pointer-events-none absolute inset-x-0 top-0 h-[100dvh]">
        {gl && (
          <SceneGuard>
            <CraftHeroScene id={id} active={active} progress={progress} reduce={reduce} playRef={play} />
          </SceneGuard>
        )}
        {gl === false && <StageStill names={[`craft-${id}`]} show={`craft-${id}`} alt="" />}
      </div>
      {isles && gl && (
        <nav aria-label="Worlds on the islands" className="pointer-events-none absolute inset-x-0 top-0 z-10 h-[100dvh] overflow-clip">
          {ISLES.map(({ name, href }, i) => (
            <Link
              key={href}
              href={href}
              ref={(el) => {
                play.current.links[i] = el;
              }}
              onPointerEnter={() => {
                play.current.hot = i;
              }}
              onPointerLeave={() => {
                play.current.hot = -1;
              }}
              onFocus={() => {
                play.current.hot = i;
              }}
              onBlur={() => {
                play.current.hot = -1;
              }}
              className="group invisible pointer-events-auto absolute left-0 top-0 flex items-end justify-center"
            >
              <span className="translate-y-full whitespace-nowrap text-center text-xs leading-tight text-fg opacity-0 transition-opacity [text-shadow:0_0_3px_var(--bg),0_0_6px_var(--bg),0_0_10px_var(--bg)] group-hover:opacity-100 group-focus-visible:opacity-100 pointer-coarse:whitespace-normal pointer-coarse:text-balance pointer-coarse:opacity-100">{name}</span>
            </Link>
          ))}
        </nav>
      )}
    </>
  );
}
