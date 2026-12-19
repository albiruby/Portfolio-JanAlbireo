"use client";

import { useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { createCardMaterial } from "./cardMaterial";
import { useCardTextures } from "./useCardTextures";
import { scrollState } from "@/lib/motion";
import { DISCIPLINES, PROJECTS, type Discipline } from "@/data/projects";

type Pose = { p: THREE.Vector3; r: THREE.Euler; s: number; o: number };

const ORDER: Discipline[] = DISCIPLINES.map((d) => d.id);
const tmpQ = new THREE.Quaternion();
const qa = new THREE.Quaternion();
const qb = new THREE.Quaternion();

function smooth(e0: number, e1: number, x: number) {
  const t = THREE.MathUtils.clamp((x - e0) / (e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
}

/** Where card `i` (index `k` inside its own discipline of `n`) sits when discipline `d` is active. */
function formation(d: Discipline, k: number, n: number, t: number): Pose {
  switch (d) {
    case "web": {
      // Grid: a tilted board, two across, shrunk until every row fits the screen.
      const col = k % 2;
      const row = Math.floor(k / 2);
      const rows = Math.ceil(n / 2);
      const fit = Math.min(1, 2.9 / rows);
      return {
        p: new THREE.Vector3((col - 0.5) * 1.38 * fit, ((rows - 1) / 2 - row) * 1.06 * fit + Math.sin(t * 0.6 + k) * 0.03, -0.2),
        r: new THREE.Euler(-0.22, -0.38, 0.04),
        s: fit,
        o: 1,
      };
    }
    case "watch": {
      // Ring: cards fan out around a circle like the bezel of a watch.
      const a = (k / n) * Math.PI * 2 + t * 0.14;
      const R = 1.55;
      return {
        p: new THREE.Vector3(Math.cos(a) * R, Math.sin(a) * R, 0),
        r: new THREE.Euler(0, 0, a - Math.PI / 2),
        s: 0.62,
        o: 1,
      };
    }
    case "3d": {
      // Carousel: a slowly turning cylinder.
      const a = (k / n) * Math.PI * 2 + t * 0.18;
      const R = 2.3;
      return {
        p: new THREE.Vector3(Math.sin(a) * R, Math.sin(t * 0.5 + k) * 0.05 - 0.1, Math.cos(a) * R - 1.6),
        r: new THREE.Euler(-0.08, a, 0),
        s: 1.05,
        o: 1,
      };
    }
    case "game": {
      // Deck: frames stepping back, the first game in front.
      const step = k - (n - 1) / 2;
      const gap = Math.min(0.3, 1.5 / n);
      return {
        p: new THREE.Vector3(step * gap, step * gap * 0.9 + Math.sin(t * 0.7 + k) * 0.02, 0.3 - k * 0.2),
        r: new THREE.Euler(0.05, -0.2, 0),
        s: 1.25,
        o: 1,
      };
    }
  }
}

function hidden(i: number): Pose {
  // Parked out of view, scattered so cards stream in from different directions.
  const a = i * 2.39996;
  return {
    p: new THREE.Vector3(Math.cos(a) * 5.5, Math.sin(a) * 3.2, -7),
    r: new THREE.Euler(0.4, Math.sin(a), 0.2),
    s: 0.4,
    o: 0,
  };
}

const URLS = PROJECTS.map((p) => p.thumb);

function Cards({ progress }: { progress: { current: number } }) {
  const textures = useCardTextures(URLS);
  const materials = useMemo(() => textures.map((t) => createCardMaterial(t)), [textures]);
  useEffect(() => () => materials.forEach((m) => m.dispose()), [materials]);
  const meshes = useRef<(THREE.Mesh | null)[]>([]);
  const { viewport, size } = useThree();

  const indexInGroup = useMemo(() => {
    const counters: Record<string, number> = {};
    return PROJECTS.map((p) => {
      counters[p.discipline] = (counters[p.discipline] ?? 0) + 1;
      return counters[p.discipline] - 1;
    });
  }, []);
  const groupSize = useMemo(() => {
    const n: Record<string, number> = {};
    PROJECTS.forEach((p) => (n[p.discipline] = (n[p.discipline] ?? 0) + 1));
    return n;
  }, []);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    const narrow = size.width < 768;
    const cx = narrow ? 0 : viewport.width * 0.2;
    const cy = narrow ? viewport.height * 0.2 : 0;
    const zoom = narrow ? Math.min(0.62, viewport.width / 5) : Math.min(1, viewport.width / 9.5);

    const f = progress.current * (ORDER.length - 1);
    const a = Math.min(Math.floor(f), ORDER.length - 2);
    const local = smooth(0.2, 0.8, f - a);
    const vel = scrollState.velocity;
    // Transition energy peaks mid-way between two formations.
    const energy = Math.sin(local * Math.PI);

    meshes.current.forEach((mesh, i) => {
      if (!mesh) return;
      const proj = PROJECTS[i];
      const k = indexInGroup[i];
      const n = groupSize[proj.discipline];
      const from = proj.discipline === ORDER[a] ? formation(ORDER[a], k, n, t) : hidden(i);
      const to = proj.discipline === ORDER[a + 1] ? formation(ORDER[a + 1], k, n, t) : hidden(i);

      mesh.position.lerpVectors(from.p, to.p, local);
      mesh.position.multiplyScalar(zoom);
      mesh.position.x += cx;
      mesh.position.y += cy;
      qa.setFromEuler(from.r);
      qb.setFromEuler(to.r);
      tmpQ.slerpQuaternions(qa, qb, local);
      mesh.quaternion.copy(tmpQ);
      mesh.scale.setScalar(THREE.MathUtils.lerp(from.s, to.s, local) * zoom);

      const m = mesh.material as THREE.ShaderMaterial;
      const o = THREE.MathUtils.lerp(from.o, to.o, local);
      m.uniforms.uOpacity.value = o;
      mesh.visible = o > 0.01;
      m.uniforms.uSplit.value = THREE.MathUtils.lerp(
        m.uniforms.uSplit.value,
        0.2 + energy * 1.4 + Math.min(Math.abs(vel) / 20, 1),
        0.12,
      );
      m.uniforms.uBend.value = THREE.MathUtils.lerp(m.uniforms.uBend.value, energy * 0.35 + vel * 0.01, 0.12);
      // In flight the cards turn to halftone ink, and resolve to the photo once they land.
      m.uniforms.uDither.value = THREE.MathUtils.lerp(
        m.uniforms.uDither.value,
        Math.min(1, Math.max(energy * 1.25, 1 - o)),
        0.14,
      );
      // Cards further back fade into the night.
      m.uniforms.uDim.value = THREE.MathUtils.clamp(-mesh.position.z * 0.28, 0, 0.75);
      mesh.renderOrder = Math.round(mesh.position.z * 100);
    });
  });

  return (
    <>
      {materials.map((mat, i) => (
        <mesh key={PROJECTS[i].slug} ref={(m) => { meshes.current[i] = m; }} material={mat}>
          <planeGeometry args={[1.2, 0.9, 24, 1]} />
        </mesh>
      ))}
    </>
  );
}

export default function WorkScene({ progress, active }: { progress: { current: number }; active: boolean }) {
  return (
    <Canvas
      frameloop={active ? "always" : "never"}
      dpr={[1, 1.5]}
      gl={{ antialias: true, alpha: true }}
      camera={{ position: [0, 0, 6], fov: 35 }}
      aria-hidden
    >
      <Cards progress={progress} />
    </Canvas>
  );
}
