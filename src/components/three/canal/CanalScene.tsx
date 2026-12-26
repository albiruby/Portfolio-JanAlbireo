"use client";

import { useEffect, useRef, useState } from "react";
import { CanalEngine, type Mode, type Report } from "./engine";
import { loadTown } from "./model";
import { picture } from "./textures";

type Props = {
  active: boolean;
  reduce: boolean;
  /** Loading, 0 to 1. */
  onLoad: (done: number) => void;
  onReady: (engine: CanalEngine | null) => void;
  onReport: (r: Report) => void;
  onMode: (mode: Mode) => void;
};

/** The canvas and the engine behind it. All controls live in the page around it. */
export default function CanalScene({ active, reduce, onLoad, onReady, onReport, onMode }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const engine = useRef<CanalEngine | null>(null);
  const running = useRef(active);
  const [broken, setBroken] = useState<Error | null>(null);
  const calls = useRef({ onLoad, onReady, onReport, onMode });
  useEffect(() => {
    calls.current = { onLoad, onReady, onReport, onMode };
  });

  useEffect(() => {
    const el = canvas.current!;
    let gone = false;
    let watch: ResizeObserver | undefined;
    // Phones and small tablets get smaller shadows and fewer details.
    const small = window.matchMedia("(pointer: coarse), (max-width: 900px)").matches;

    (async () => {
      const parts = [0, 0, 0, 0, 0];
      const tell = (i: number, v: number) => {
        parts[i] = v;
        if (!gone) calls.current.onLoad(parts[0] * 0.7 + (parts[1] + parts[2] + parts[3]) * 0.06 + parts[4] * 0.12);
      };
      const [town, signs, leaves, rooms] = await Promise.all([loadTown((v) => tell(0, v)), picture("signs", () => tell(1, 1)), picture("leaves", () => tell(2, 1)), picture("rooms", () => tell(3, 1))]);
      if (gone) return [signs, leaves, rooms].forEach((t) => t.dispose());
      const e = new CanalEngine(el, town, { signs, leaves, rooms }, { small, reduce, onReport: (r) => calls.current.onReport(r), onMode: (m) => calls.current.onMode(m) });
      await e.prepare();
      if (gone) return e.dispose();
      tell(4, 1);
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
