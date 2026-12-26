"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { gsap, useReducedMotion } from "@/lib/motion";
import { flight, ISLAND_PATH, setPhase } from "@/lib/flight";
import { DIVE, intro } from "@/lib/intro";
import { endHold, startHold, wasHeld, world, worldInView } from "@/lib/world";
import { COUNTS, DISCIPLINES } from "@/data/projects";
import { announceLeave } from "./fx/PageTransition";
import { SceneGuard, StageStill } from "./three/SceneGuard";
import { useWebGL } from "./three/useInView";
import type { Spot } from "./three/HeroScene";

const HeroScene = dynamic(() => import("./three/HeroScene"), { ssr: false });
const loadPage = (id: Spot) => (id === "watch" ? import("./three/WatchHeroScene") : import("./three/CraftHeroScene"));

const FAR_WORLDS = {
  canal: { path: "/canal-town", label: "Golden Hour Canal Town" },
  village: { path: "/village", label: "Four Seasons Village" },
};

/** True where the archipelago can stand behind the page and move with the scroll. Null before that is known. */
export function useWorld() {
  const gl = useWebGL();
  const reduce = useReducedMotion();
  return gl === null ? null : gl && !reduce;
}

function describe(spot: Spot) {
  if (spot === "canal" || spot === "village") return FAR_WORLDS[spot].label;
  return `${DISCIPLINES.find((d) => d.id === spot)?.label}, ${COUNTS[spot]} ${COUNTS[spot] === 1 ? "project" : "projects"}`;
}

/**
 * The archipelago behind the home page. It shows through every section with `data-world`. With reduced
 * motion or without WebGL it is one still view behind the opening section.
 */
export function World() {
  const box = useRef<HTMLDivElement>(null);
  const tip = useRef<HTMLDivElement>(null);
  const appear = useRef(0);
  const router = useRouter();
  const gl = useWebGL();
  const reduce = useReducedMotion();
  const travels = useWorld();
  const [active, setActive] = useState(false);
  const [hovered, setHovered] = useState<Spot | null>(null);

  // The scene rests while no section shows it.
  useEffect(() => {
    const seen = new Set<Element>();
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => (e.isIntersecting ? seen.add(e.target) : seen.delete(e.target)));
        setActive(seen.size > 0);
      },
      { rootMargin: "60px" },
    );
    if (travels) document.querySelectorAll("main [data-world]").forEach((el) => io.observe(el));
    else if (box.current) io.observe(box.current);
    return () => io.disconnect();
  }, [travels]);

  useEffect(() => {
    // Coming back from the page of a craft, the islands are already there.
    const state = { appear: flight.phase === "out" ? 1 : 0 };
    appear.current = state.appear;
    let tween: gsap.core.Tween | undefined;
    let dive: gsap.core.Timeline | undefined;
    const start = () => {
      if (dive) return;
      world.dive = 0;
      tween = gsap.to(state, {
        appear: 1,
        duration: reduce ? 0 : 2.2,
        ease: "power3.out",
        onUpdate: () => {
          appear.current = state.appear;
        },
      });
    };
    // The opening flies in from the two stars. Without it the islands rise where they stand.
    if (travels) {
      intro.open = (landing) => {
        const way = { left: 1 };
        dive = gsap
          .timeline({
            onUpdate: () => {
              world.dive = way.left < 0.0015 ? 0 : way.left;
              appear.current = state.appear;
            },
            onComplete: () => {
              world.dive = 0;
            },
          })
          .to(way, { left: 0, duration: DIVE.seconds, ease: "power1.out" }, 0)
          .to(state, { appear: 1, duration: DIVE.seconds * 0.7, ease: "power1.out" }, DIVE.seconds * 0.3)
          .call(landing, undefined, DIVE.seconds * DIVE.landing);
      };
      intro.hurry = () => void dive?.timeScale(3.5);
    }
    if (document.documentElement.dataset.ready) start();
    else window.addEventListener("albireo:ready", start, { once: true });
    return () => {
      intro.open = intro.hurry = null;
      dive?.kill();
      world.dive = 0;
      window.removeEventListener("albireo:ready", start);
      tween?.kill();
    };
  }, [reduce, travels]);

  useEffect(() => {
    const move = (e: PointerEvent) => {
      if (tip.current) tip.current.style.transform = `translate3d(min(${e.clientX + 16}px, 100vw - 100% - 12px), ${e.clientY + 14}px, 0)`;
    };
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerup", endHold);
    window.addEventListener("pointercancel", endHold);
    window.addEventListener("keyup", endHold);
    window.addEventListener("blur", endHold);
    return () => {
      endHold();
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", endHold);
      window.removeEventListener("pointercancel", endHold);
      window.removeEventListener("keyup", endHold);
      window.removeEventListener("blur", endHold);
    };
  }, []);

  // Every link to a craft page takes off from here while the islands are in view.
  useEffect(() => {
    if (!travels) return;
    flight.takeoff = (to) => {
      if (flight.phase !== "idle" || world.slow || appear.current < 1 || !worldInView()) return false;
      void loadPage(to);
      router.prefetch(ISLAND_PATH[to]);
      setPhase("in", 0, to);
      setHovered(null);
      document.body.style.cursor = "";
      return true;
    };
    return () => {
      flight.takeoff = null;
    };
  }, [travels, router]);

  // The back button can return to a spot where the islands are out of view. Then there is nothing to fly over.
  useEffect(() => {
    if (flight.phase !== "out") return;
    const timer = window.setTimeout(() => {
      if (travels && worldInView()) return;
      flight.uncover?.(250);
      setPhase("idle", 0);
    }, 60);
    return () => window.clearTimeout(timer);
  }, [travels]);

  const onHover = useCallback((id: Spot | null) => setHovered(id), []);
  const onPick = useCallback(
    (id: Spot) => {
      if (wasHeld()) return;
      const far = id === "canal" || id === "village";
      if (!far && flight.takeoff?.(id)) return;
      const path = far ? FAR_WORLDS[id].path : ISLAND_PATH[id];
      announceLeave(path);
      router.push(path);
    },
    [router],
  );

  return (
    <>
      <div
        ref={box}
        className={`world inset-x-0 top-0 ${travels === false ? "absolute h-[100dvh]" : "fixed h-[100lvh]"}`}
        onPointerDown={(e) => {
          if (e.pointerType === "mouse" && !e.button) startHold();
        }}
      >
        {gl ? (
          <SceneGuard>
            <HeroScene appear={appear} active={active} reduce={reduce} onHover={onHover} onPick={onPick} />
          </SceneGuard>
        ) : gl === false ? (
          <StageStill names={["hero"]} show="hero" alt="" />
        ) : (
          <div className="h-full w-full bg-[radial-gradient(60%_50%_at_70%_30%,rgb(233_180_76/0.25),transparent),radial-gradient(120%_60%_at_60%_110%,rgb(91_140_255/0.35),transparent)]" />
        )}
      </div>
      {/* Names the island under the pointer. */}
      <div
        ref={tip}
        aria-hidden
        className={`pointer-events-none fixed left-0 top-0 z-40 whitespace-nowrap rounded-full bg-fg px-3 py-1.5 font-mono text-xs text-bg transition-opacity duration-200 ${hovered ? "opacity-100" : "opacity-0"}`}
      >
        {hovered && describe(hovered)}
      </div>
    </>
  );
}
