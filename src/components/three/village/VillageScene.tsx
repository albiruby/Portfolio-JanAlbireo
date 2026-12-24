"use client";

import { useEffect, useRef, useState } from "react";
import { VillageEngine, SEASONS, type Report } from "./engine";
import { loadVillage } from "./model";
import { groundTexture } from "./textures";

type Props = {
  active: boolean;
  reduce: boolean;
  /** Loading, 0 to 1. */
  onLoad: (done: number) => void;
  onReady: (engine: VillageEngine | null) => void;
  onReport: (r: Report) => void;
  onWalk: (walking: boolean) => void;
};

/** The canvas and the engine behind it. All controls live in the page around it. */
export default function VillageScene({ active, reduce, onLoad, onReady, onReport, onWalk }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const engine = useRef<VillageEngine | null>(null);
  const running = useRef(active);
  const [broken, setBroken] = useState<Error | null>(null);
  const calls = useRef({ onLoad, onReady, onReport, onWalk });
  useEffect(() => {
    calls.current = { onLoad, onReady, onReport, onWalk };
  });

  useEffect(() => {
    const el = canvas.current!;
    let gone = false;
    let watch: ResizeObserver | undefined;
    // Phones and small tablets get lighter pictures, fewer leaves and no mirrored scenery.
    const small = window.matchMedia("(pointer: coarse), (max-width: 900px)").matches;

    (async () => {
      const parts = [0, 0, 0, 0, 0];
      const tell = (i: number, v: number) => {
        parts[i] = v;
        if (!gone) calls.current.onLoad(parts[0] * 0.6 + (parts[1] + parts[2] + parts[3] + parts[4]) * 0.1);
      };
      const [village, ...grounds] = await Promise.all([
        loadVillage((v) => tell(0, v)),
        ...SEASONS.map((s, i) =>
          groundTexture(`/models/village/${s}${small ? "-small" : ""}.webp`).then((t) => {
            tell(i + 1, 1);
            return t;
          }),
        ),
      ]);
      if (gone) return grounds.forEach((t) => t.dispose());
      const e = new VillageEngine(el, village, { small, reduce, onReport: (r) => calls.current.onReport(r), onWalk: (w) => calls.current.onWalk(w) });
      SEASONS.forEach((s, i) => e.setGround(s, grounds[i]));
      engine.current = e;
      watch = new ResizeObserver(() => e.fit());
      watch.observe(el);
      calls.current.onReady(e);
      if (running.current) e.start();
    })().catch((e: unknown) => !gone && setBroken(e instanceof Error ? e : new Error(String(e))));

    return () => {
      gone = true;
      watch?.disconnect();
      engine.current?.dispose();
      engine.current = null;
      calls.current.onReady(null);
    };
  }, [reduce]);

  useEffect(() => {
    running.current = active;
    if (active) engine.current?.start();
    else engine.current?.stop();
  }, [active]);

  // SceneGuard catches this and shows the picture instead.
  if (broken) throw broken;
  return <canvas ref={canvas} className="absolute inset-0 size-full" />;
}
