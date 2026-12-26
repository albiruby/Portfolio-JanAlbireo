"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState, type RefObject } from "react";
import { useFrame, type ThreeElements } from "@react-three/fiber";
import { useTexture } from "@react-three/drei";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { Discipline } from "@/data/projects";
import { LIT } from "./looks";
import { FOV } from "./WatchDrawing";

/*
 * The landmarks of three islands, in more detail than the islands themselves: the computer, the reactor
 * and the puzzle island of LUMA. The home page draws them at the end of a flight and the craft pages
 * show them, so both use these models. The watch has its own file.
 * Each landmark brings its own lights on its own camera layer, so it looks the same in both places.
 */

export type Landmark = Exclude<Discipline, "watch">;

/** One clock for every copy of a landmark: a page goes on moving where the home page stopped. */
export const beat = { t: 0 };

/** Camera layers. The normal picture of the home page (layer 0) leaves the detailed models out. */
export const LAYER: Record<Discipline, number> = { watch: 1, web: 2, "3d": 3, game: 4 };

/* ---------- Where a landmark parks on its page ---------- */

export const TAN = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
type Fit = { x: number; y: number; size: number };

export const PARK: Record<Landmark, { turn: THREE.Euler; centre: THREE.Vector3; size: number; fit: (w: number, h: number, column: number) => Fit }> = {
  web: {
    turn: new THREE.Euler(0.2, -0.46, 0.02),
    centre: new THREE.Vector3(0, -0.03, 0.1),
    size: 0.62,
    fit: (w, h, column) =>
      w <= h ? { x: w / 2, y: h * 0.32, size: Math.min(w * 0.66, h * 0.34) } : { x: w / 2 + column * 0.25, y: h * 0.53, size: Math.min(h * 0.66, column * 0.36) },
  },
  "3d": {
    turn: new THREE.Euler(0.3, -0.5, 0),
    centre: new THREE.Vector3(0, -0.06, 0),
    size: 2.3,
    fit: (w, h, column) =>
      w <= h ? { x: w / 2, y: h * 0.33, size: Math.min(w * 1.05, h * 0.46) } : { x: w / 2 + column * 0.25, y: h * 0.54, size: Math.min(h * 0.82, column * 0.5) },
  },
  game: {
    turn: new THREE.Euler(0.34, -0.42, 0),
    centre: new THREE.Vector3(0, 0.02, 0),
    size: 2.2,
    fit: (w, h) => {
      if (w <= h) return { x: w / 2, y: h * 0.33, size: Math.min(w * 1.05, h * 0.44) };
      // Above the centred title, or left of it on a phone held sideways.
      return h <= 500 ? { x: w * 0.27, y: h * 0.52, size: h * 0.76 } : { x: w / 2, y: h * 0.325, size: Math.min(h * 0.44, w * 0.5) };
    },
  },
};

const T = { e: new THREE.Euler(), c: new THREE.Vector3() };

/**
 * Position, seen from the camera, that puts `centre` of an object turned by `turn` at a place on the
 * screen where `size` of its units cover `fit.size` pixels.
 */
export function stand(out: THREE.Vector3, turn: THREE.Euler, centre: THREE.Vector3, size: number, fit: Fit, width: number, canvasHeight: number) {
  const unit = size / fit.size;
  out.set((fit.x - width / 2) * unit, (canvasHeight / 2 - fit.y) * unit, (-canvasHeight * unit) / (2 * TAN));
  return out.sub(T.c.copy(centre).applyEuler(turn));
}

export function park(out: THREE.Vector3, id: Landmark, width: number, height: number, canvasHeight = height) {
  const p = PARK[id];
  return stand(out, p.turn, p.centre, p.size, p.fit(width, height, Math.min(width, 1400)), width, canvasHeight);
}

/* ---------- Shapes ---------- */

const hash = (a: number, b = 0, c = 0) => {
  const s = Math.sin(a * 12.9898 + b * 78.233 + c * 37.719) * 43758.5453;
  return s - Math.floor(s);
};

/** A rough upside-down cone of rock whose flat top sits at y = 0. The home page uses the same shape. */
export function rockGeometry(radius: number, height: number, seed: number, sides = 7, rings = 3) {
  const g = new THREE.ConeGeometry(radius, height, sides, rings);
  g.rotateX(Math.PI);
  g.translate(0, -height / 2, 0);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const y = p.getY(i);
    const z = p.getZ(i);
    if (y > -0.001) continue; // keep the top ring flat
    // Jitter from the rounded position, so seam duplicates move together and never tear.
    const k0 = Math.round(x * 100);
    const k1 = Math.round(y * 100);
    const k2 = Math.round(z * 100);
    const j = radius * 0.22;
    p.setXYZ(i, x + (hash(k0, k1, k2 + seed) - 0.5) * j, y + (hash(k2, k0, k1 + seed) - 0.5) * j * 0.6, z + (hash(k1, k2, k0 + seed) - 0.5) * j);
  }
  g.computeVertexNormals();
  return g;
}

/** A box with its edges taken off, lying around its own centre. */
function slab(w: number, h: number, d: number, bevel: number) {
  const x = w / 2 - bevel;
  const y = h / 2 - bevel;
  const shape = new THREE.Shape([new THREE.Vector2(-x, -y), new THREE.Vector2(x, -y), new THREE.Vector2(x, y), new THREE.Vector2(-x, y)]);
  const g = new THREE.ExtrudeGeometry(shape, { depth: d - bevel * 2, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: 2 });
  return g.translate(0, 0, -(d / 2 - bevel));
}

const at = (g: THREE.BufferGeometry, x: number, y: number, z: number, turnY = 0) => g.rotateY(turnY).translate(x, y, z);

function keys() {
  const parts: THREE.BufferGeometry[] = [];
  for (let row = 0; row < 4; row++) {
    const n = 11;
    for (let i = 0; i < n; i++) parts.push(at(new THREE.BoxGeometry(0.036, 0.016, 0.028), (i - (n - 1) / 2) * 0.043 + (row % 2) * 0.008, 0.026, (row - 1.5) * 0.036));
  }
  return mergeGeometries(parts);
}

/** The screen bulges a little, like the glass of a tube. */
function glass(w: number, h: number) {
  const g = new THREE.PlaneGeometry(w, h, 12, 10);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setZ(i, 0.022 * (1 - (2 * p.getX(i) / w) ** 2) * (1 - (2 * p.getY(i) / h) ** 2));
  g.computeVertexNormals();
  return g;
}

function tuftGeometry(radius: number, count: number, seed: number) {
  const parts = Array.from({ length: count }, (_, i) => {
    const a = hash(i, seed) * Math.PI * 2;
    const r = radius * Math.sqrt(0.12 + hash(i, seed, 2) * 0.8);
    return at(new THREE.ConeGeometry(0.012, 0.05 + hash(i, seed, 3) * 0.06, 3), Math.cos(a) * r, 0.03, Math.sin(a) * r);
  });
  return mergeGeometries(parts);
}

function treeGeometry() {
  const trunk = at(new THREE.CylinderGeometry(0.02, 0.035, 0.18, 6), 0, 0.09, 0);
  const crown = mergeGeometries([0, 1, 2].map((i) => at(new THREE.ConeGeometry(0.17 - i * 0.04, 0.22 - i * 0.02, 8), 0, 0.26 + i * 0.12, 0, i)));
  return { trunk, crown };
}

/* ---------- Materials and lights ---------- */

const paint = (color: string, extra: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color, flatShading: true, roughness: 0.8, metalness: 0, ...extra });
const glow = (color: string, by: number) => new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(by) });

/** Frees everything that a landmark made for itself. */
function useOwned<R extends Record<string, THREE.BufferGeometry | THREE.Material>>(make: () => R): R {
  const [things] = useState(make);
  useEffect(() => () => Object.values(things).forEach((x) => x.dispose()), [things]);
  return things;
}

/** The same kinds and number of lights as the home scene has, so no shader has to be built twice. */
function Lamps({ ambient, sun, back }: { ambient: number; sun: [number, string]; back: [number, string] }) {
  const [aim] = useState(() => new THREE.Object3D());
  return (
    <>
      <primitive object={aim} />
      {/* One colour from above and below: it lights evenly wherever the landmark stands. */}
      <hemisphereLight args={["#b9c4e8", "#b9c4e8", ambient]} />
      <directionalLight target={aim} position={[-3, 4, 4]} intensity={sun[0]} color={sun[1]} />
      <directionalLight target={aim} position={[4, 1.5, -2.5]} intensity={back[0]} color={back[1]} />
    </>
  );
}

function useLayer(ref: RefObject<THREE.Group | null>, layer: number) {
  useLayoutEffect(() => {
    ref.current?.traverse((o) => o.layers.set(layer));
  }, [ref, layer]);
}

/* ---------- Websites: the computer ---------- */

export const SITES = ["/work/samsaragroup-card.webp", "/work/melodialam-card.webp", "/work/warna-kasih-abadi-card.webp"];

const showSite = (m: THREE.MeshBasicMaterial, t: THREE.Texture) => {
  if (m.map !== t) m.map = t;
};

/** `site` picks the picture on the glass. Lies around the middle of the monitor. */
function Computer({ site }: { site?: RefObject<number> }) {
  const tex = useTexture(SITES, (ts) => ts.forEach((t) => (t.colorSpace = THREE.SRGBColorSpace)));
  const G = useOwned(() => ({
    body: slab(0.56, 0.45, 0.3, 0.02),
    back: slab(0.44, 0.35, 0.24, 0.03),
    rim: slab(0.5, 0.385, 0.03, 0.012),
    glass: glass(0.436, 0.327),
    foot: slab(0.36, 0.035, 0.3, 0.012),
    neck: slab(0.2, 0.05, 0.18, 0.01),
    board: slab(0.54, 0.028, 0.2, 0.01),
    keys: keys(),
    space: slab(0.24, 0.016, 0.026, 0.004),
    mouse: slab(0.07, 0.03, 0.11, 0.012),
    vents: mergeGeometries(Array.from({ length: 6 }, (_, i) => at(new THREE.BoxGeometry(0.004, 0.2, 0.014), 0.281, 0.02, -0.1 + i * 0.03))),
    knob: new THREE.CylinderGeometry(0.012, 0.012, 0.014, 12).rotateX(Math.PI / 2),
    case: paint("#d8d0bb"),
    shade: paint("#8f8874"),
    dark: paint("#23252b"),
    lamp: glow("#e9b44c", 1.6),
  }));
  const screen = useRef<THREE.MeshBasicMaterial>(null);
  useFrame(() => {
    if (screen.current) showSite(screen.current, tex[(site?.current ?? 0) % tex.length]);
  });
  return (
    <>
      <Lamps ambient={1.1} sun={[3.4, "#fff2d8"]} back={[1.2, "#ffd08a"]} />
      <mesh geometry={G.body} material={G.case} position={[0, 0, 0.02]} />
      <mesh geometry={G.back} material={G.case} position={[0, -0.01, -0.23]} />
      <mesh geometry={G.rim} material={G.shade} position={[0, 0.02, 0.166]} />
      <mesh geometry={G.glass} position={[0, 0.02, 0.183]}>
        <meshBasicMaterial ref={screen} map={tex[0]} transparent opacity={LIT} blending={THREE.NoBlending} />
      </mesh>
      <mesh geometry={G.vents} material={G.dark} />
      {[0.16, 0.2].map((x) => (
        <mesh key={x} geometry={G.knob} material={G.dark} position={[x, -0.2, 0.176]} />
      ))}
      <mesh geometry={G.knob} material={G.lamp} position={[0.235, -0.2, 0.176]} />
      <mesh geometry={G.neck} material={G.shade} position={[0, -0.24, 0]} />
      <mesh geometry={G.foot} material={G.case} position={[0, -0.27, 0.01]} />
      <group position={[0, -0.272, 0.42]} rotation-x={0.07}>
        <mesh geometry={G.board} material={G.case} />
        <mesh geometry={G.keys} material={G.shade} />
        <mesh geometry={G.space} material={G.shade} position={[0, 0.026, 0.088]} />
      </group>
      <mesh geometry={G.mouse} material={G.case} position={[0.36, -0.272, 0.42]} rotation-y={-0.2} />
    </>
  );
}

/* ---------- 3D worlds: the reactor ---------- */

const PINES: [number, number, number][] = [
  [-0.52, 0.22, 1],
  [-0.38, -0.42, 0.85],
  [0.5, -0.32, 1.2],
  [-0.64, -0.1, 0.65],
  [0.18, -0.6, 0.75],
];

function Reactor() {
  const rings = useRef<(THREE.Group | null)[]>([]);
  const G = useOwned(() => {
    const { trunk, crown } = treeGeometry();
    return {
      rock: rockGeometry(0.8, 1.2, 3, 14, 5),
      lip: rockGeometry(0.42, 0.55, 12, 9, 3),
      moss: new THREE.CylinderGeometry(0.83, 0.78, 0.1, 18),
      grass: tuftGeometry(0.74, 70, 3),
      trunk,
      crown,
      plinth: new THREE.CylinderGeometry(0.34, 0.4, 0.1, 16),
      deck: new THREE.CylinderGeometry(0.25, 0.3, 0.07, 16),
      bolts: mergeGeometries(Array.from({ length: 12 }, (_, i) => at(new THREE.CylinderGeometry(0.014, 0.014, 0.03, 6), Math.cos((i / 12) * Math.PI * 2) * 0.33, 0.11, Math.sin((i / 12) * Math.PI * 2) * 0.33))),
      core: new THREE.CylinderGeometry(0.07, 0.085, 0.72, 12),
      ribs: mergeGeometries(Array.from({ length: 6 }, (_, i) => at(new THREE.BoxGeometry(0.016, 0.74, 0.03), 0, 0, 0.115).rotateY((i / 6) * Math.PI * 2))),
      collar: new THREE.TorusGeometry(0.115, 0.018, 8, 24).rotateX(Math.PI / 2),
      cap: new THREE.ConeGeometry(0.16, 0.13, 16),
      tip: new THREE.SphereGeometry(0.028, 10, 8),
      ring: new THREE.TorusGeometry(0.25, 0.018, 8, 40),
      coils: mergeGeometries(Array.from({ length: 8 }, (_, i) => new THREE.BoxGeometry(0.045, 0.06, 0.06).translate(0.25, 0, 0).rotateZ((i / 8) * Math.PI * 2))),
      pipe: new THREE.TorusGeometry(0.17, 0.022, 8, 16, Math.PI),
      tank: new THREE.CapsuleGeometry(0.075, 0.12, 4, 12),
      stone: new THREE.DodecahedronGeometry(0.07, 0),
      rockM: paint("#4a5068"),
      rockDark: paint("#2f3444"),
      mossM: paint("#7d9a55"),
      grassM: paint("#a3bf67"),
      leaf: paint("#55793f"),
      wood: paint("#8a5a34"),
      metal: paint("#a9b2c4", { metalness: 0.35, roughness: 0.45 }),
      dark: paint("#2a2e3a", { roughness: 0.6 }),
      gold: paint("#e9a53c", { metalness: 0.3, roughness: 0.4 }),
      light: glow("#7fb0ff", 2.4),
    };
  });
  useFrame(() => {
    rings.current.forEach((r, i) => r?.rotation.set(1.2 + i * 0.5 + beat.t * (0.4 + i * 0.2) * (i % 2 ? -1 : 1), i * 0.7 + beat.t * 0.3, 0));
  });
  return (
    <>
      <Lamps ambient={1} sun={[3.6, "#ffdca8"]} back={[2, "#6f93ff"]} />
      <mesh geometry={G.rock} material={G.rockM} />
      <mesh geometry={G.lip} material={G.rockDark} position={[0.14, -0.94, -0.08]} />
      <mesh geometry={G.moss} material={G.mossM} position={[0, 0.04, 0]} />
      <group position={[0, 0.09, 0]}>
        <mesh geometry={G.grass} material={G.grassM} />
        {PINES.map(([x, z, s], i) => (
          <group key={i} position={[x, 0, z]} scale={s} rotation-y={i}>
            <mesh geometry={G.trunk} material={G.wood} />
            <mesh geometry={G.crown} material={G.leaf} />
          </group>
        ))}
        <mesh geometry={G.plinth} material={G.dark} position={[0, 0.05, 0]} />
        <mesh geometry={G.bolts} material={G.gold} />
        <mesh geometry={G.deck} material={G.metal} position={[0, 0.13, 0]} />
        <mesh geometry={G.core} material={G.light} position={[0, 0.52, 0]} />
        <mesh geometry={G.ribs} material={G.dark} position={[0, 0.52, 0]} />
        {[0.2, 0.86].map((y) => (
          <mesh key={y} geometry={G.collar} material={G.metal} position={[0, y, 0]} />
        ))}
        <mesh geometry={G.cap} material={G.metal} position={[0, 0.94, 0]} />
        <mesh geometry={G.tip} material={G.light} position={[0, 1.02, 0]} />
        {[0.32, 0.52, 0.72].map((y, i) => (
          <group
            key={y}
            ref={(g) => {
              rings.current[i] = g;
            }}
            position={[0, y, 0]}
            scale={1.12 - i * 0.12}
          >
            <mesh geometry={G.ring} material={i === 1 ? G.gold : G.metal} />
            <mesh geometry={G.coils} material={i === 1 ? G.dark : G.gold} />
          </group>
        ))}
        {/* cooling loop */}
        <mesh geometry={G.pipe} material={G.gold} position={[0.38, 0.03, 0.2]} rotation-y={0.6} />
        <mesh geometry={G.tank} material={G.metal} position={[0.56, 0.12, 0.08]} />
        <mesh geometry={G.stone} material={G.rockDark} position={[0.4, 0.03, 0.46]} />
        <mesh geometry={G.stone} material={G.rockM} position={[-0.16, 0.02, 0.6]} scale={0.7} />
      </group>
    </>
  );
}

/* ---------- Games: the island of LUMA ---------- */

const PATH: [number, number][] = [
  [0.08, 0.2],
  [0.1, 0.34],
  [0.05, 0.47],
  [-0.06, 0.58],
];
const CUBES = ["#e9b44c", "#5b8cff", "#ecebe6", "#c8653d"];

function Puzzle() {
  const crystal = useRef<THREE.Mesh>(null);
  const cubes = useRef<THREE.Group>(null);
  const G = useOwned(() => {
    const { trunk, crown } = treeGeometry();
    return {
      rock: rockGeometry(0.75, 1.12, 4, 12, 4),
      lip: rockGeometry(0.4, 0.5, 13, 8, 3),
      moss: new THREE.CylinderGeometry(0.78, 0.735, 0.1, 14),
      grass: tuftGeometry(0.7, 44, 4),
      trunk,
      crown,
      wall: new THREE.BoxGeometry(0.36, 0.27, 0.3),
      roof: new THREE.ConeGeometry(0.3, 0.24, 4).rotateY(Math.PI / 4),
      beam: new THREE.BoxGeometry(0.4, 0.03, 0.34),
      chimney: new THREE.BoxGeometry(0.06, 0.18, 0.06),
      door: new THREE.BoxGeometry(0.09, 0.15, 0.02),
      pane: new THREE.BoxGeometry(0.07, 0.07, 0.02),
      tile: new THREE.CylinderGeometry(0.06, 0.065, 0.02, 7),
      post: new THREE.BoxGeometry(0.025, 0.12, 0.025),
      rail: new THREE.BoxGeometry(0.17, 0.02, 0.016),
      crystal: new THREE.OctahedronGeometry(0.15, 0),
      cube: slab(0.14, 0.14, 0.14, 0.012),
      arch: new THREE.TorusGeometry(0.13, 0.03, 6, 14, Math.PI),
      rockM: paint("#565d78"),
      rockDark: paint("#343a4c"),
      mossM: paint("#86a65b"),
      grassM: paint("#b4cf74"),
      leaf: paint("#5d8445"),
      wood: paint("#8a5a34"),
      plaster: paint("#eadfc4"),
      brick: paint("#c8653d"),
      stone: paint("#a9aebb"),
      warm: glow("#ffd27a", 1.7),
      blue: glow("#7fa6ff", 1.5),
      c0: paint(CUBES[0]),
      c1: paint(CUBES[1]),
      c2: paint(CUBES[2]),
      c3: paint(CUBES[3]),
    };
  });
  const faces = [G.c0, G.c1, G.c2, G.c3];
  useFrame(() => {
    const { t } = beat;
    if (crystal.current) {
      crystal.current.rotation.y = t * 0.8;
      crystal.current.position.y = 0.92 + Math.sin(t * 1.2) * 0.05;
    }
    if (cubes.current) cubes.current.rotation.y = t * 0.35;
  });
  return (
    <>
      <Lamps ambient={1.2} sun={[4.2, "#ffe6bd"]} back={[1.6, "#7f9dff"]} />
      <mesh geometry={G.rock} material={G.rockM} />
      <mesh geometry={G.lip} material={G.rockDark} position={[0.12, -0.86, -0.08]} />
      <mesh geometry={G.moss} material={G.mossM} position={[0, 0.04, 0]} />
      <group position={[0, 0.09, 0]}>
        <mesh geometry={G.grass} material={G.grassM} />
        <group position={[0.05, 0, -0.1]}>
          <mesh geometry={G.wall} material={G.plaster} position={[0, 0.135, 0]} />
          <mesh geometry={G.beam} material={G.wood} position={[0, 0.27, 0]} />
          <mesh geometry={G.roof} material={G.brick} position={[0, 0.39, 0]} />
          <mesh geometry={G.chimney} material={G.stone} position={[0.12, 0.42, -0.05]} />
          <mesh geometry={G.door} material={G.wood} position={[0.03, 0.075, 0.152]} />
          <mesh geometry={G.pane} material={G.warm} position={[-0.1, 0.16, 0.152]} />
          <mesh geometry={G.pane} material={G.warm} position={[-0.182, 0.16, 0]} rotation-y={Math.PI / 2} />
        </group>
        {PATH.map(([x, z], i) => (
          <mesh key={i} geometry={G.tile} material={G.stone} position={[x, 0.008, z]} rotation-y={i} />
        ))}
        {/* the gate to the next stage */}
        <group position={[-0.46, 0, 0.22]} rotation-y={0.7}>
          <mesh geometry={G.arch} material={G.stone} position={[0, 0.14, 0]} />
          {[-0.13, 0.13].map((x) => (
            <mesh key={x} geometry={G.post} material={G.stone} position={[x, 0.06, 0]} scale={[2, 1.3, 2]} />
          ))}
          <mesh geometry={G.pane} material={G.blue} position={[0, 0.13, 0]} scale={[2.6, 2.6, 0.5]} />
        </group>
        {[
          [0.48, 0.12, 0.9, 0],
          [-0.42, -0.36, 1, 1],
          [0.42, -0.4, 0.75, 2],
        ].map(([x, z, s, a], i) => (
          <group key={i} position={[x, 0, z]} scale={s} rotation-y={a}>
            <mesh geometry={G.trunk} material={G.wood} />
            <mesh geometry={G.crown} material={G.leaf} />
          </group>
        ))}
        {[0.24, 0.41, 0.58].map((a, i) => (
          <group key={i} position={[Math.cos(a * 2) * 0.62, 0, Math.sin(a * 2) * 0.62]} rotation-y={-a * 2 + Math.PI / 2}>
            <mesh geometry={G.post} material={G.wood} position={[0, 0.05, 0]} />
            <mesh geometry={G.rail} material={G.wood} position={[0, 0.08, 0]} />
          </group>
        ))}
        <mesh ref={crystal} geometry={G.crystal} material={G.warm} position={[0.05, 0.92, -0.1]} />
        <group ref={cubes} position={[0.05, 0.56, -0.1]}>
          {faces.map((m, i) => {
            const a = (i / 4) * Math.PI * 2;
            return <mesh key={i} geometry={G.cube} material={m} position={[Math.cos(a) * 0.6, Math.sin(a * 2) * 0.12, Math.sin(a) * 0.6]} rotation={[a, a * 0.5, 0]} />;
          })}
        </group>
      </group>
    </>
  );
}

/** `on` limits the model to its own camera layer, so the home scene can keep it out of its normal picture. */
export function LandmarkModel({ id, on = 0, site, ...props }: { id: Landmark; on?: number; site?: RefObject<number> } & Omit<ThreeElements["group"], "id">) {
  const root = useRef<THREE.Group>(null);
  useLayer(root, on);
  const model = useMemo(() => (id === "web" ? <Computer site={site} /> : id === "3d" ? <Reactor /> : <Puzzle />), [id, site]);
  return (
    <group ref={root} {...props}>
      {model}
    </group>
  );
}
