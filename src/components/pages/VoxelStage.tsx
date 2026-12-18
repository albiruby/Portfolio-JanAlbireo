"use client";

import { useRef, useState } from "react";
import dynamic from "next/dynamic";
import { useReducedMotion } from "@/lib/motion";
import { useInView, useWebGL } from "../three/useInView";
import type { VoxelShape } from "../three/VoxelScene";

const VoxelScene = dynamic(() => import("../three/VoxelScene"), { ssr: false });

const SHAPES: { id: VoxelShape; label: string }[] = [
  { id: "island", label: "Island" },
  { id: "watch", label: "Watch" },
  { id: "website", label: "Website" },
  { id: "gamepad", label: "Gamepad" },
];

/** One pile of cubes, four things it can become: one per craft. */
export function VoxelStage() {
  const stage = useRef<HTMLDivElement>(null);
  const [shape, setShape] = useState<VoxelShape>("island");
  const inView = useInView(stage, "100px");
  const gl = useWebGL();
  const reduce = useReducedMotion();
  if (gl === false) return null;

  return (
    <div>
      <div ref={stage} data-no-halo aria-hidden className="h-[clamp(280px,46vh,460px)] cursor-grab select-none active:cursor-grabbing">
        {gl && <VoxelScene shape={shape} active={inView} reduce={reduce} />}
      </div>
      <div role="group" aria-label="Build a shape" className="mx-auto mt-4 flex w-fit flex-wrap justify-center rounded border border-line p-0.5 font-mono text-[11px]">
        {SHAPES.map((s) => (
          <button
            key={s.id}
            type="button"
            aria-pressed={shape === s.id}
            onClick={() => setShape(s.id)}
            className={`rounded-sm px-3 py-2 transition-colors ${shape === s.id ? "bg-gold text-bg" : "text-muted hover:text-fg"}`}
          >
            {s.label}
          </button>
        ))}
      </div>
    </div>
  );
}
