"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { useReducedMotion } from "@/lib/motion";
import { SceneGuard, SceneStill } from "../three/SceneGuard";
import { useWebGL } from "../three/useInView";
import { loadIsland, type Island } from "../three/island";
import { Bar, Segmented } from "./Bar";

const IslandScene = dynamic(() => import("../three/IslandScene"), { ssr: false });

const LOOKS = [["wire", "Wireframe"], ["clay", "Clay"], ["color", "Rendered"]] as const;
export type Look = (typeof LOOKS)[number][0];
const STILLS = LOOKS.map(([id]) => `island-${id}`);

/** A real Blender scene, shown the way it was made: mesh, then clay, then colour. */
export function WorldDemo({ active }: { active: boolean }) {
  const gl = useWebGL();
  const reduce = useReducedMotion();
  const [island, setIsland] = useState<Island | null>(null);
  const [failed, setFailed] = useState(false);
  const [picked, setPicked] = useState<Look | null>(null);
  const [auto, setAuto] = useState<Look>("wire");
  const still = failed || gl === false;
  const ready = still || !!island;

  useEffect(() => {
    if (!gl) return;
    let live = true;
    loadIsland().then(
      (i) => live && setIsland(i),
      () => live && setFailed(true),
    );
    return () => {
      live = false;
    };
  }, [gl]);

  useEffect(() => {
    if (!ready || reduce) return;
    const a = setTimeout(() => setAuto("clay"), 1600);
    const b = setTimeout(() => setAuto("color"), 4000);
    return () => {
      clearTimeout(a);
      clearTimeout(b);
    };
  }, [ready, reduce]);

  const look = picked ?? (reduce ? "color" : auto);

  return (
    <>
      <div
        role="img"
        aria-label="Mini Tropical Island, a low-poly Blender scene with a lighthouse, a cottage, palms and a pier"
        className={`relative aspect-square select-none ${still ? "" : "cursor-grab active:cursor-grabbing"}`}
      >
        {!still && island && (
          <SceneGuard>
            <IslandScene island={island} look={look} active={active} reduce={reduce} />
          </SceneGuard>
        )}
        {still && <SceneStill names={STILLS} show={`island-${look}`} alt="" sizes="600px" className="object-contain" />}
      </div>
      <Bar controls={<Segmented label="Render mode" options={LOOKS} value={look} onChange={setPicked} />}>
        {still
          ? "Mini Tropical Island, as pictures. This browser could not open the 3D model."
          : island
            ? `Mini Tropical Island, ${island.polygons.toLocaleString("en-US")} polygons. Drag to turn.`
            : "Loading the model"}
      </Bar>
    </>
  );
}
