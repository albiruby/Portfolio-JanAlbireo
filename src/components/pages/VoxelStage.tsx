"use client";

import { useRef, useState } from "react";
import dynamic from "next/dynamic";
import { DiceFive } from "@phosphor-icons/react";
import { useReducedMotion } from "@/lib/motion";
import { NO_WEBGL, SceneGuard, SceneStill } from "../three/SceneGuard";
import { useInView, useWebGL } from "../three/useInView";
import { SHAPES, surprise, type Build } from "../three/voxels";

const VoxelScene = dynamic(() => import("../three/VoxelScene"), { ssr: false });

const still = (b: Build) => `voxel-${b.name.toLowerCase()}`;
const STILLS = SHAPES.map(still);

const BUTTON = "min-h-11 rounded-sm px-1 transition-colors active:scale-[0.97] lg:px-3";
const ON = "bg-gold text-bg";
const OFF = "text-muted hover:text-fg";

/** One pile of cubes: nine shapes with a button, and one button that makes something up. */
export function VoxelStage() {
  const stage = useRef<HTMLDivElement>(null);
  const [build, setBuild] = useState(SHAPES[0]);
  const made = !SHAPES.includes(build);
  const inView = useInView(stage, "100px");
  const gl = useWebGL();
  const reduce = useReducedMotion();

  return (
    <div>
      <div ref={stage} data-no-halo aria-hidden className={`relative h-[clamp(280px,46vh,460px)] select-none ${gl ? "cursor-grab active:cursor-grabbing" : ""}`}>
        {gl && (
          <SceneGuard>
            <VoxelScene build={build} active={inView} reduce={reduce} />
          </SceneGuard>
        )}
        {gl === false && <SceneStill names={STILLS} show={still(build)} alt="" sizes="(max-width: 1024px) 92vw, 700px" className="object-contain" />}
      </div>
      {/* Says what the random button came up with. Its padding also keeps the animals from standing in front of it. */}
      <p aria-live="polite" className="h-11 py-3 text-center text-sm leading-5 text-muted">
        {made && build.name}
      </p>
      <div role="group" aria-label="Build a shape" className="mx-auto grid w-full max-w-[26rem] grid-cols-5 rounded border border-line p-0.5 font-mono text-xs lg:w-fit lg:max-w-none lg:grid-flow-col lg:grid-cols-none">
        {SHAPES.map((s) => (
          <button key={s.name} type="button" aria-pressed={build === s} onClick={() => setBuild(s)} className={`${BUTTON} ${build === s ? ON : OFF}`}>
            {s.name}
          </button>
        ))}
        {gl !== false && (
          <button type="button" aria-pressed={made} onClick={() => setBuild(surprise())} className={`${BUTTON} flex items-center justify-center gap-1 ${made ? ON : OFF}`}>
            <DiceFive size={14} aria-hidden className="max-[400px]:hidden" />
            Random
          </button>
        )}
      </div>
      {gl === false && <p className="mt-3 text-center text-sm text-muted">{NO_WEBGL}</p>}
    </div>
  );
}
