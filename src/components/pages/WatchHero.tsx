"use client";

import { useEffect, useRef } from "react";
import dynamic from "next/dynamic";
import Image from "next/image";
import { ScrollTrigger, useReducedMotion } from "@/lib/motion";
import { SceneGuard } from "../three/SceneGuard";
import { useInView, useWebGL } from "../three/useInView";

const WatchHeroScene = dynamic(() => import("../three/WatchHeroScene"), { ssr: false });

/** The watch from the home page's island, parked beside the title. Fills the first screen of its page. */
export function WatchHero() {
  const box = useRef<HTMLDivElement>(null);
  const progress = useRef(0);
  const gl = useWebGL();
  const reduce = useReducedMotion();
  const active = useInView(box, "0px");

  useEffect(() => {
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
    <div ref={box} aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-[100dvh]">
      {gl && (
        <SceneGuard>
          <WatchHeroScene active={active} progress={progress} reduce={reduce} />
        </SceneGuard>
      )}
      {gl === false && (
        <div className="absolute left-1/2 top-[31.5%] aspect-square w-[min(60vw,26dvh)] -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-full landscape:left-3/4 landscape:top-[52%] landscape:w-[min(34vw,47dvh)]">
          <Image src="/work/tiny-reef-dial.webp" alt="" fill sizes="480px" className="object-cover" />
        </div>
      )}
    </div>
  );
}
