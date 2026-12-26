"use client";

import { useEffect, useRef } from "react";
import dynamic from "next/dynamic";
import { ScrollTrigger, useReducedMotion } from "@/lib/motion";
import { SceneGuard, StageStill } from "../three/SceneGuard";
import { useInView, useWebGL } from "../three/useInView";
import type { Landmark } from "../three/Landmarks";

const CraftHeroScene = dynamic(() => import("../three/CraftHeroScene"), { ssr: false });

/** The landmark from the craft's island, in the style of its page. Fills the first screen behind the title. */
export function CraftHero({ id }: { id: Landmark }) {
  const box = useRef<HTMLDivElement>(null);
  const progress = useRef(0);
  const gl = useWebGL();
  const reduce = useReducedMotion();
  const active = useInView(box, "0px");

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

  return (
    <div ref={box} aria-hidden className="craft-hero pointer-events-none absolute inset-x-0 top-0 h-[100dvh]">
      {gl && (
        <SceneGuard>
          <CraftHeroScene id={id} active={active} progress={progress} reduce={reduce} />
        </SceneGuard>
      )}
      {gl === false && <StageStill names={[`craft-${id}`]} show={`craft-${id}`} alt="" />}
    </div>
  );
}
