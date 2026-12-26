"use client";

import { Suspense, useEffect, useRef, type RefObject } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { flight, setPhase } from "@/lib/flight";
import { FOV, PARKED, parkingPlace, WatchDrawing } from "./WatchDrawing";

/** Turns the watch with the pointer and with the scroll, and hands its picture to the flight home. */
function Parked({ progress, reduce }: { progress: RefObject<number>; reduce: boolean }) {
  const watch = useRef<THREE.Group>(null);
  const frames = useRef(0);
  const mouse = useRef({ x: 0, y: 0 });
  const lean = useRef({ x: 0, y: 0 });
  const three = useThree((s) => s.get);

  useEffect(() => {
    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      mouse.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      mouse.current.y = (e.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener("pointermove", move, { passive: true });
    return () => window.removeEventListener("pointermove", move);
  }, []);

  useEffect(() => {
    flight.picture = () => {
      const { gl, scene, camera, size } = three();
      if (!watch.current || !frames.current) return null;
      parkingPlace(watch.current.position, size.width, size.height);
      watch.current.rotation.copy(PARKED);
      gl.render(scene, camera);
      return gl.domElement;
    };
    return () => {
      flight.picture = null;
    };
  }, [three]);

  useFrame(({ size, clock }, dt) => {
    const g = watch.current;
    // While a flight leaves, the watch waits where the flight will pick it up.
    if (!g || flight.phase === "out") return;
    frames.current++;
    if (flight.phase === "landed" && frames.current > 2) {
      flight.uncover?.(500);
      setPhase("idle", 0);
    }
    const moving = !reduce && flight.phase === "idle";
    const k = 1 - Math.exp(-Math.min(dt, 0.1) * 3);
    const t = clock.elapsedTime;
    lean.current.x += ((moving ? mouse.current.x * 0.32 + Math.sin(t * 0.5) * 0.05 : 0) - lean.current.x) * k;
    lean.current.y += ((moving ? mouse.current.y * 0.2 + Math.sin(t * 0.37) * 0.03 : 0) - lean.current.y) * k;
    const away = reduce ? 0 : progress.current;
    parkingPlace(g.position, size.width, size.height);
    g.rotation.set(PARKED.x + lean.current.y - away * 0.35, PARKED.y + lean.current.x + away * 1.1, PARKED.z);
  });

  return (
    <group ref={watch}>
      <WatchDrawing />
    </group>
  );
}

export default function WatchHeroScene({ active, ...props }: { active: boolean; progress: RefObject<number>; reduce: boolean }) {
  return (
    <Canvas flat dpr={[1, 1.5]} frameloop={active ? "always" : "never"} camera={{ position: [0, 0, 0], fov: FOV, near: 0.05, far: 20 }} aria-hidden style={{ pointerEvents: "none" }}>
      <Suspense fallback={null}>
        <Parked {...props} />
      </Suspense>
    </Canvas>
  );
}
