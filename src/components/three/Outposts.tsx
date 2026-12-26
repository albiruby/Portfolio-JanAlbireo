"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { rockGeometry } from "./Landmarks";

/*
 * Two small islands far behind the others: Golden Hour Canal Town and Four Seasons Village, each a way to
 * its own page. Each one is a single mesh with its colours baked in, plus one mesh for its lights.
 */

export type Outpost = "canal" | "village";

export const tint = (g: THREE.BufferGeometry, hex: string) => {
  const c = new THREE.Color(hex);
  const flat = g.index ? g.toNonIndexed() : g;
  const n = flat.attributes.position.count;
  flat.setAttribute("color", new THREE.BufferAttribute(new Float32Array(n * 3).map((_, i) => [c.r, c.g, c.b][i % 3]), 3));
  return flat;
};
export const box = (w: number, h: number, d: number, x: number, y: number, z: number, hex: string) => tint(new THREE.BoxGeometry(w, h, d).translate(x, y + h / 2, z), hex);
/** A pitched roof along z. */
export const roof = (w: number, h: number, d: number, x: number, y: number, z: number, hex: string) => {
  const s = new THREE.Shape([new THREE.Vector2(-w / 2, 0), new THREE.Vector2(w / 2, 0), new THREE.Vector2(0, h)]);
  return tint(new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }).translate(x, y, z - d / 2), hex);
};
export const cone = (r: number, h: number, x: number, y: number, z: number, hex: string, sides = 7) => tint(new THREE.ConeGeometry(r, h, sides).translate(x, y + h / 2, z), hex);

export const base = (seed: number) => tint(rockGeometry(1, 1.1, seed, 10, 3), "#464b60");

const FRONTS = ["#d98b5f", "#ecd9b4", "#c96f5a", "#e8c27a", "#b9c4c9", "#d98b5f"];

/** Two rows of tall houses on either side of a canal, with a bridge across it. */
export function canalTown() {
  const solid = [base(21), tint(new THREE.CylinderGeometry(1.02, 0.98, 0.1, 10).translate(0, 0.02, 0), "#8f8577"), box(0.42, 0.02, 1.86, 0, 0.065, 0, "#3f8fa0")];
  const lit: THREE.BufferGeometry[] = [];
  for (const side of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      const z = (i - 2) * 0.27;
      const h = 0.42 + ((i * 7 + (side + 1) * 3) % 4) * 0.09;
      const x = side * 0.44;
      solid.push(box(0.36, h, 0.24, x, 0.07, z, FRONTS[(i + (side > 0 ? 2 : 0)) % FRONTS.length]), roof(0.42, 0.18, 0.25, x, 0.07 + h, z, i % 2 ? "#7a3f33" : "#5a4a55"));
      for (let k = 0; k < 2; k++) lit.push(box(0.012, 0.07, 0.05, side * 0.255, 0.18 + k * 0.17, z + (k ? 0.05 : -0.05), "#ffffff"), box(0.05, 0.07, 0.012, x + (k ? 0.07 : -0.07), 0.2 + k * 0.15, 0.665, "#ffffff"));
    }
  }
  solid.push(box(0.5, 0.05, 0.16, 0, 0.17, 0.42, "#cbb89a"), box(0.06, 0.14, 0.16, -0.23, 0.06, 0.42, "#cbb89a"), box(0.06, 0.14, 0.16, 0.23, 0.06, 0.42, "#cbb89a"));
  solid.push(box(0.17, 0.95, 0.17, 0.5, 0.07, -0.72, "#e0cda8"), cone(0.17, 0.34, 0.5, 1.02, -0.72, "#5a4a55", 4));
  return { solid: mergeGeometries(solid.map(bare)), lit: mergeGeometries(lit.map(bare)) };
}

const SEASONS = [
  { ground: "#a9bf72", tree: "#f0a9bd" },
  { ground: "#6f9a4c", tree: "#4f7f3a" },
  { ground: "#c58a43", tree: "#d8622b" },
  { ground: "#e6edf2", tree: "#cfdde6" },
];

/** One quarter of the island for each season, with a cottage and trees in its colours. */
export function village() {
  const solid = [base(22)];
  const lit: THREE.BufferGeometry[] = [];
  SEASONS.forEach(({ ground, tree }, q) => {
    solid.push(tint(new THREE.CylinderGeometry(1.02, 0.98, 0.12, 6, 1, false, (q * Math.PI) / 2, Math.PI / 2).translate(0, 0.03, 0), ground));
    const at = (r: number, a: number) => [Math.sin(((q + a) * Math.PI) / 2) * r, Math.cos(((q + a) * Math.PI) / 2) * r] as const;
    const [hx, hz] = at(0.52, 0.5);
    solid.push(box(0.3, 0.24, 0.26, hx, 0.09, hz, "#eadfc4"), roof(0.38, 0.2, 0.32, hx, 0.33, hz, q === 3 ? "#f2f5f8" : "#9c4a33"));
    lit.push(box(0.08, 0.08, 0.02, hx, 0.18, hz + 0.13, "#ffffff"));
    [0.14, 0.86, 0.5].forEach((a, i) => {
      const [x, z] = at(i === 2 ? 0.86 : 0.72, a);
      solid.push(box(0.04, 0.12, 0.04, x, 0.09, z, "#6b4a34"), cone(0.15, 0.36 + i * 0.05, x, 0.19, z, tree));
    });
  });
  return { solid: mergeGeometries(solid.map(bare)), lit: mergeGeometries(lit.map(bare)) };
}

/** Shapes can only be merged when they carry the same data. */
export function bare(g: THREE.BufferGeometry) {
  g.deleteAttribute("uv");
  return g;
}

/** Middle and size on the home screen, as parts of its width and height. */
const SPOTS: Record<Outpost, { wide: [number, number, number]; tall: [number, number, number]; turn: number }> = {
  canal: { wide: [0.31, 0.3, 0.13], tall: [0.76, 0.205, 0.075], turn: 0.5 },
  village: { wide: [0.12, 0.35, 0.12], tall: [0.2, 0.235, 0.07], turn: -0.4 },
};
const DEPTH = 17;
const TALL = 1.9;

type Handlers = {
  home: readonly [number, number, number];
  tan: number;
  still: boolean;
  shared: {
    time: { current: number };
    appear: { current: number };
    hovered: { current: string | null };
    onHover: (id: Outpost | null) => void;
    onPick: (id: Outpost) => void;
  };
  retreat: Retreat;
};

/** Where both islands meet once the camera has pulled back, and how far along that is. */
export const newRetreat = () => {
  const now = { by: 0, to: new THREE.Vector3(0, 0, -8), scale: 1.4 };
  return {
    now,
    set(by: number, x = now.to.x, y = now.to.y) {
      now.by = by;
      now.to.setX(x).setY(y);
    },
  };
};
export type Retreat = ReturnType<typeof newRetreat>;

function Isle({ id, h }: { id: Outpost; h: Handlers }) {
  const g = useRef<THREE.Group>(null);
  const shape = useMemo(() => (id === "canal" ? canalTown() : village()), [id]);
  const mats = useMemo(
    () => ({ solid: new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.9 }), lit: new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffd27a").multiplyScalar(1.8) }) }),
    [],
  );
  useEffect(
    () => () => {
      shape.solid.dispose();
      shape.lit.dispose();
      mats.solid.dispose();
      mats.lit.dispose();
    },
    [shape, mats],
  );
  useFrame(({ size }) => {
    if (!g.current) return;
    const { wide, tall, turn } = SPOTS[id];
    const [x, y, s] = size.width / size.height < 0.9 ? tall : wide;
    // World units that fill the height of the screen at this distance.
    const view = 2 * DEPTH * h.tan;
    const t = h.still ? 0 : h.shared.time.current;
    const hot = h.shared.hovered.current === id ? 1.12 : 1;
    const { by, to, scale } = h.retreat.now;
    const shown = 1 - (1 - THREE.MathUtils.clamp(h.shared.appear.current * 1.6 - 0.6, 0, 1)) ** 3;
    g.current.position.set(h.home[0] + ((x - 0.5) * view * size.width) / size.height, h.home[1] + (0.5 - y) * view + Math.sin(t * 0.5 + turn * 9) * 0.07 - (1 - shown) * 1.5, h.home[2] - DEPTH);
    g.current.position.lerp(to, by);
    g.current.rotation.set(0.42, turn + Math.sin(t * 0.12) * 0.25, 0);
    const want = THREE.MathUtils.lerp((s * view) / TALL, scale, by) * hot;
    g.current.scale.setScalar(by ? want : THREE.MathUtils.lerp(g.current.scale.x, want, 0.2));
    g.current.visible = shown > 0;
  });
  return (
    <group
      ref={g}
      onPointerOver={(e: ThreeEvent<PointerEvent>) => {
        e.stopPropagation();
        h.shared.onHover(id);
      }}
      onPointerOut={() => h.shared.onHover(null)}
      onClick={(e: ThreeEvent<MouseEvent>) => {
        e.stopPropagation();
        h.shared.onPick(id);
      }}
    >
      <mesh geometry={shape.solid} material={mats.solid} />
      <mesh geometry={shape.lit} material={mats.lit} />
    </group>
  );
}

export function Outposts(h: Handlers) {
  return (
    <>
      <Isle id="canal" h={h} />
      <Isle id="village" h={h} />
    </>
  );
}
