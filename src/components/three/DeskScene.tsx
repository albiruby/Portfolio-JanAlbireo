"use client";

import { Suspense, createContext, useContext, useEffect, useMemo, useRef, type ReactNode } from "react";
import { Canvas, useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { Outlines, useTexture } from "@react-three/drei";
import * as THREE from "three";

export type DeskItem = "websites" | "watch" | "worlds" | "games" | "loop" | "print" | "about" | "contact";
export type DeskThing = DeskItem | "lamp";

/** Camera settings shared with the page. `left` and `right` are the pixels covered by panels. */
export type DeskView = { zoom: number; turn: number; left: number; right: number };

type Vec = [number, number, number];

/** Where the camera looks, and how close it comes, for each thing on the desk. */
const FOCUS: Record<DeskItem, { at: Vec; zoom: number }> = {
  websites: { at: [0, 1.05, -0.8], zoom: 2.3 },
  watch: { at: [-1.75, 0.5, 0.15], zoom: 3.9 },
  worlds: { at: [-1.6, 2.6, -1.9], zoom: 3.3 },
  games: { at: [1.85, 0.3, 0.75], zoom: 3.7 },
  loop: { at: [-1.1, 0.15, 1.05], zoom: 3.5 },
  print: { at: [-2.95, 0.4, -0.85], zoom: 3 },
  about: { at: [1.55, 2.75, -2.3], zoom: 3.3 },
  contact: { at: [0.95, 0.12, 1.1], zoom: 4.2 },
};
const HOME: { at: Vec; zoom: number } = { at: [-0.3, 0.55, -0.2], zoom: 1 };

/* ---------- Drawn look: three flat tones and an ink outline ---------- */

const TONES = new THREE.DataTexture(new Uint8Array([150, 205, 255]), 3, 1, THREE.RedFormat);
TONES.minFilter = THREE.NearestFilter;
TONES.magFilter = THREE.NearestFilter;
TONES.needsUpdate = true;

const INK = "#14203a";
const Ink = createContext(INK);

/** `line` is the outline width in CSS pixels. */
type Part = { color: string; at?: Vec; turn?: Vec; line?: number };

/** One solid with flat shading and an outline that changes colour while its thing is hovered. */
function Solid({ color, at, turn, line = 2, children }: Part & { children: ReactNode }) {
  const ink = useContext(Ink);
  const dpr = useThree((s) => s.viewport.dpr);
  return (
    <mesh position={at} rotation={turn} castShadow receiveShadow>
      {children}
      <meshToonMaterial color={color} gradientMap={TONES} />
      {line > 0 && <Outlines thickness={line * dpr} color={ink} />}
    </mesh>
  );
}
const Box = ({ size, ...p }: Part & { size: Vec }) => (
  <Solid {...p}>
    <boxGeometry args={size} />
  </Solid>
);
const Rod = ({ r, r2, h, sides = 24, ...p }: Part & { r: number; r2?: number; h: number; sides?: number }) => (
  <Solid {...p}>
    <cylinderGeometry args={[r, r2 ?? r, h, sides]} />
  </Solid>
);
const Ball = ({ r, detail = 1, ...p }: Part & { r: number; detail?: number }) => (
  <Solid {...p}>
    <icosahedronGeometry args={[r, detail]} />
  </Solid>
);

/** A picture that glows by itself, like a screen. */
function Screen({ map, size, at, round }: { map: THREE.Texture; size: [number, number]; at: Vec; round?: boolean }) {
  return (
    <mesh position={at}>
      {round ? <circleGeometry args={[size[0], 48]} /> : <planeGeometry args={size} />}
      <meshBasicMaterial map={map} toneMapped={false} />
    </mesh>
  );
}

type Shared = {
  hot: DeskThing | null;
  onHover: (id: DeskThing | null) => void;
  onPick: (id: DeskThing) => void;
  reduce: boolean;
  accent: string;
};

/** Makes a group clickable: it lifts a little and its outline takes the accent colour. */
function Thing({ id, at, turn, shared, children }: { id: DeskThing; at: Vec; turn?: Vec; shared: Shared; children: ReactNode }) {
  const ref = useRef<THREE.Group>(null);
  const hot = shared.hot === id;
  useFrame((_, dt) => {
    const g = ref.current;
    if (!g) return;
    const goal = at[1] + (hot ? 0.07 : 0);
    g.position.y = shared.reduce ? goal : THREE.MathUtils.damp(g.position.y, goal, 14, dt);
  });
  return (
    <Ink.Provider value={hot ? shared.accent : INK}>
      <group
        ref={ref}
        position={at}
        rotation={turn}
        onPointerOver={(e) => {
          e.stopPropagation();
          shared.onHover(id);
        }}
        onPointerOut={() => shared.onHover(null)}
        onClick={(e: ThreeEvent<MouseEvent>) => {
          e.stopPropagation();
          // `delta` is how far the pointer travelled: a drag is not a click.
          if (e.delta < 7) shared.onPick(id);
        }}
      >
        {children}
      </group>
    </Ink.Provider>
  );
}

const PADS = ["#e2603a", "#f0b54a", "#4c86c6", "#58a583", "#f3f1ea", "#e2603a", "#f0b54a", "#4c86c6", "#58a583"];
const BOOKS: [x: number, height: number, color: string][] = [
  [-2.95, 0.62, "#e2603a"],
  [-2.79, 0.52, "#f3f1ea"],
  [-2.63, 0.66, "#f0b54a"],
  [-2.46, 0.5, "#4c86c6"],
];
const LEAVES: [at: Vec, r: number][] = [
  [[0, 1.15, 0], 0.42],
  [[-0.3, 0.95, 0.15], 0.32],
  [[0.3, 0.98, -0.1], 0.34],
];
const FLOWERS: Vec[] = [
  [0.05, 1.55, 0.18],
  [-0.36, 1.22, 0.32],
  [0.36, 1.24, 0.22],
  [-0.1, 1.2, 0.46],
  [0.2, 0.98, 0.42],
];
const PICTURES = ["/work/samsaragroup-card.webp", "/work/tiny-reef-dial.webp", "/work/luma-card.webp", "/about/portrait.png"];

function Room({ shared, night, done }: { shared: Shared; night: boolean; done: boolean }) {
  const [site, dial, luma, face] = useTexture(PICTURES, (all) => {
    for (const t of all) t.colorSpace = THREE.SRGBColorSpace;
  });
  const flowers = useRef<THREE.Group>(null);
  const steam = useRef<THREE.Group>(null);

  useFrame(({ clock }, dt) => {
    const f = flowers.current;
    const goal = done ? 1 : 0.001;
    if (f) f.scale.setScalar(shared.reduce ? goal : THREE.MathUtils.damp(f.scale.x, goal, 3, dt));
    if (shared.reduce) return;
    steam.current?.children.forEach((c, i) => {
      const t = (clock.elapsedTime * 0.32 + i / 3) % 1;
      c.position.set(Math.sin(t * 5 + i) * 0.04, 0.42 + t * 0.55, 0);
      c.scale.setScalar(Math.sin(t * Math.PI) * 0.9 + 0.001);
    });
  });

  return (
    <group>
      {/* floor, rug and two walls */}
      <Box size={[9.4, 0.24, 6.6]} at={[-0.3, -2.12, 0.7]} color="#c99f73" line={2.5} />
      <Box size={[9.4, 6.6, 0.2]} at={[-0.3, 1.2, -2.5]} color="#9fc3cc" line={2.5} />
      <Box size={[0.2, 6.6, 6.5]} at={[-4.9, 1.2, 0.7]} color="#86adb8" line={2.5} />
      <Rod r={2.5} h={0.04} at={[0, -1.98, 1.5]} color="#e2603a" sides={40} />
      <Rod r={2.1} h={0.05} at={[0, -1.97, 1.5]} color="#f0d9b8" sides={40} />

      {/* window on the side wall; at night Albireo, the gold and blue pair, is out */}
      <group position={[-4.78, 1.7, 1.2]} rotation={[0, Math.PI / 2, 0]}>
        <Box size={[2.2, 1.9, 0.08]} color="#f3f1ea" />
        <mesh position={[0, 0, 0.06]}>
          <planeGeometry args={[1.95, 1.65]} />
          <meshBasicMaterial color={night ? "#0c1428" : "#e9f4f5"} />
        </mesh>
        <Box size={[0.06, 1.7, 0.06]} at={[0, 0, 0.08]} color="#f3f1ea" line={0} />
        <Box size={[2, 0.06, 0.06]} at={[0, 0, 0.08]} color="#f3f1ea" line={0} />
        {night && (
          <>
            <mesh position={[0.45, 0.42, 0.07]}>
              <circleGeometry args={[0.08, 20]} />
              <meshBasicMaterial color="#e9b44c" toneMapped={false} />
            </mesh>
            <mesh position={[0.64, 0.33, 0.07]}>
              <circleGeometry args={[0.05, 20]} />
              <meshBasicMaterial color="#5b8cff" toneMapped={false} />
            </mesh>
          </>
        )}
      </group>

      {/* desk */}
      <Box size={[7.3, 0.16, 3.3]} at={[-0.2, -0.08, 0]} color="#e8d2ae" line={2.5} />
      {[-3.6, 3.2].flatMap((x) => [-1.35, 1.35].map((z) => <Box key={`${x} ${z}`} size={[0.16, 1.85, 0.16]} at={[x, -1.08, z]} color="#8c6a48" />))}
      <Box size={[1.5, 1.5, 2.4]} at={[2.3, -0.95, -0.2]} color="#4c86c6" />
      {[-0.43, -0.83, -1.23].map((y) => (
        <Box key={y} size={[1.2, 0.06, 0.05]} at={[2.3, y, 1.02]} color="#f3f1ea" line={1.4} />
      ))}

      {/* stool */}
      <group position={[0.1, 0, 2.7]}>
        <Rod r={0.62} h={0.16} at={[0, -0.95, 0]} color="#e2603a" />
        <Rod r={0.07} h={0.85} at={[0, -1.45, 0]} color={INK} line={0} />
        <Rod r={0.5} r2={0.56} h={0.1} at={[0, -1.92, 0]} color="#3c4a66" />
      </group>

      <Thing id="websites" at={[0, 0, -0.85]} shared={shared}>
        <Box size={[2.2, 1.5, 0.12]} at={[0, 1.15, 0]} color="#2c3650" />
        <Screen map={site} size={[1.8, 1.35]} at={[0, 1.15, 0.075]} />
        <Box size={[0.2, 0.44, 0.1]} at={[0, 0.22, -0.04]} color="#b9c4cc" />
        <Box size={[0.9, 0.05, 0.5]} at={[0, 0.025, 0]} color="#b9c4cc" />
        <Box size={[1.7, 0.07, 0.5]} at={[0, 0.035, 0.95]} color="#f3f1ea" />
        {[0, 1, 2].map((r) => (
          <Box key={r} size={[1.5, 0.03, 0.1]} at={[0, 0.085, 0.8 + r * 0.14]} color="#c9d4da" line={0} />
        ))}
      </Thing>

      <Thing id="watch" at={[-1.75, 0, 0.15]} turn={[0, 0.3, 0]} shared={shared}>
        <Box size={[0.6, 0.08, 0.5]} at={[0, 0.04, 0]} color="#8c6a48" />
        <group position={[0, 0.52, 0]} rotation={[-0.32, 0, 0]}>
          <Box size={[0.34, 0.95, 0.06]} at={[0, 0, -0.05]} color="#3c4a66" />
          <Rod r={0.36} h={0.12} turn={[Math.PI / 2, 0, 0]} color="#2c3650" sides={36} />
          <Screen map={dial} size={[0.31, 0]} at={[0, 0, 0.066]} round />
          <Box size={[0.06, 0.1, 0.06]} at={[0.38, 0.1, 0]} color="#f0b54a" line={1.4} />
        </group>
      </Thing>

      {/* the shelf: books and a small world under glass */}
      <Box size={[3, 0.1, 0.75]} at={[-1.9, 2.05, -2.02]} color="#e8d2ae" />
      {BOOKS.map(([x, h, c]) => (
        <Box key={x} size={[0.14, h, 0.45]} at={[x, 2.1 + h / 2, -2.02]} color={c} line={1.5} />
      ))}
      <Thing id="worlds" at={[-1.6, 2.1, -1.98]} shared={shared}>
        <Rod r={0.46} h={0.12} at={[0, 0.06, 0]} color="#8c6a48" />
        <Rod r={0.4} h={0.05} at={[0, 0.15, 0]} color="#4c86c6" />
        <Ball r={0.26} at={[0, 0.16, 0]} color="#58a583" />
        <Rod r={0.03} r2={0.05} h={0.3} at={[-0.08, 0.5, 0.05]} color="#8c6a48" line={1.2} sides={8} />
        <Ball r={0.13} at={[-0.08, 0.68, 0.05]} color="#58a583" line={1.4} detail={0} />
        <Rod r={0.05} r2={0.07} h={0.36} at={[0.14, 0.52, -0.04]} color="#f3f1ea" line={1.2} sides={10} />
        <Rod r={0.01} r2={0.08} h={0.1} at={[0.14, 0.75, -0.04]} color="#e2603a" line={1.2} sides={10} />
        <mesh position={[0, 0.14, 0]} scale={[1, 2, 1]}>
          <sphereGeometry args={[0.43, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <meshBasicMaterial color="#ffffff" transparent opacity={0.16} depthWrite={false} />
        </mesh>
      </Thing>

      <Thing id="games" at={[1.85, 0, 0.75]} turn={[0, -0.1, 0]} shared={shared}>
        <Box size={[0.7, 0.1, 0.3]} at={[0, 0.05, -0.12]} color="#3c4a66" />
        <group position={[0, 0.28, 0]} rotation={[-0.62, 0, 0]}>
          <Box size={[1.2, 0.62, 0.1]} color="#f0b54a" />
          <Screen map={luma} size={[0.64, 0.48]} at={[0, 0, 0.056]} />
          <Box size={[0.18, 0.06, 0.04]} at={[-0.46, 0.04, 0.06]} color={INK} line={0} />
          <Box size={[0.06, 0.18, 0.04]} at={[-0.46, 0.04, 0.06]} color={INK} line={0} />
          <Rod r={0.05} h={0.05} at={[0.42, 0, 0.06]} turn={[Math.PI / 2, 0, 0]} color="#e2603a" line={1} />
          <Rod r={0.05} h={0.05} at={[0.5, 0.11, 0.06]} turn={[Math.PI / 2, 0, 0]} color="#4c86c6" line={1} />
        </group>
      </Thing>

      <Thing id="loop" at={[-1.1, 0, 1.05]} turn={[0, 0.12, 0]} shared={shared}>
        <Box size={[1, 0.12, 0.86]} at={[0, 0.06, 0]} color="#3c4a66" />
        {PADS.map((c, i) => (
          <Box key={i} size={[0.22, 0.05, 0.2]} at={[-0.3 + (i % 3) * 0.27, 0.14, -0.24 + Math.floor(i / 3) * 0.25]} color={c} line={1.2} />
        ))}
        <Rod r={0.04} h={0.08} at={[0.42, 0.15, -0.28]} color="#f3f1ea" line={1} />
        <Rod r={0.04} h={0.08} at={[0.42, 0.15, -0.1]} color="#f3f1ea" line={1} />
      </Thing>

      <Thing id="print" at={[-2.95, 0, -0.95]} shared={shared}>
        <Box size={[1.1, 0.5, 0.8]} at={[0, 0.25, 0]} color="#f3f1ea" />
        <Box size={[0.8, 0.08, 0.5]} at={[0, 0.53, -0.1]} color="#b9c4cc" line={1.4} />
        <Box size={[0.8, 0.07, 0.05]} at={[0, 0.2, 0.4]} color={INK} line={0} />
        <group position={[0, 0.13, 0.64]} rotation={[0.16, 0, 0]}>
          <Box size={[0.66, 0.015, 0.5]} color="#ffffff" line={1.2} />
          {[0, 1, 2, 3].map((i) => (
            <Rod key={i} r={0.06 - i * 0.011} h={0.012} at={[-0.2 + i * 0.13, 0.012, 0.05]} color="#e2603a" line={0} sides={14} />
          ))}
        </group>
      </Thing>

      <Thing id="about" at={[1.55, 2.75, -2.36]} shared={shared}>
        <Box size={[1.02, 1.4, 0.07]} color="#8c6a48" />
        <Box size={[0.88, 1.26, 0.03]} at={[0, 0, 0.035]} color="#f3f1ea" line={0} />
        <mesh position={[0, 0, 0.055]}>
          <planeGeometry args={[0.76, 1.17]} />
          <meshBasicMaterial map={face} transparent toneMapped={false} />
        </mesh>
      </Thing>

      <Thing id="contact" at={[0.95, 0, 1.1]} turn={[0, 0.35, 0]} shared={shared}>
        <Box size={[0.34, 0.05, 0.66]} at={[0, 0.03, 0]} color="#2c3650" line={1.5} />
        <Box size={[0.29, 0.01, 0.58]} at={[0, 0.06, 0]} color="#8fd0c0" line={0} />
        <Box size={[0.2, 0.012, 0.09]} at={[-0.02, 0.064, -0.12]} color="#f3f1ea" line={0} />
        <Box size={[0.16, 0.012, 0.09]} at={[0.04, 0.064, 0.03]} color="#f0b54a" line={0} />
      </Thing>

      <Thing id="lamp" at={[2.75, 0, -0.95]} shared={shared}>
        <Rod r={0.3} h={0.08} at={[0, 0.04, 0]} color="#e2603a" />
        <Rod r={0.035} h={1.05} at={[-0.1, 0.55, 0]} turn={[0, 0, 0.2]} color={INK} line={1.2} sides={10} />
        <Rod r={0.035} h={0.85} at={[-0.55, 1.25, 0]} turn={[0, 0, 1.2]} color={INK} line={1.2} sides={10} />
        <Rod r={0.1} r2={0.34} h={0.38} at={[-0.95, 1.32, 0]} turn={[0, 0, -0.25]} color="#e2603a" />
        <mesh position={[-0.99, 1.14, 0]}>
          <sphereGeometry args={[0.13, 20, 14]} />
          <meshBasicMaterial color={night ? "#ffe2a8" : "#f3f1ea"} toneMapped={false} />
        </mesh>
      </Thing>

      {/* mug */}
      <group position={[1.55, 0, -0.4]}>
        <Rod r={0.16} r2={0.14} h={0.32} at={[0, 0.16, 0]} color="#f3f1ea" line={1.5} />
        <Rod r={0.13} h={0.02} at={[0, 0.315, 0]} color="#6b4a32" line={0} />
        <group ref={steam}>
          {[0, 1, 2].map((i) => (
            <mesh key={i} scale={0.001}>
              <sphereGeometry args={[0.05, 12, 10]} />
              <meshBasicMaterial color="#ffffff" transparent opacity={0.45} depthWrite={false} />
            </mesh>
          ))}
        </group>
      </group>

      {/* plant: it flowers once everything has been opened */}
      <group position={[3.75, -2, 1.9]}>
        <Rod r={0.42} r2={0.32} h={0.66} at={[0, 0.33, 0]} color="#e2603a" />
        {LEAVES.map(([at, r]) => (
          <Ball key={r} r={r} at={at} color="#58a583" detail={0} />
        ))}
        <group ref={flowers} scale={0.001}>
          {FLOWERS.map((at, i) => (
            <Ball key={i} r={0.1} at={at} color={i % 2 ? "#f3f1ea" : "#f0b54a"} line={1.4} />
          ))}
        </group>
      </group>
    </group>
  );
}

function Lights({ night, reduce }: { night: boolean; reduce: boolean }) {
  const sky = useRef<THREE.AmbientLight>(null);
  const sun = useRef<THREE.DirectionalLight>(null);
  const bulb = useRef<THREE.PointLight>(null);
  useFrame((_, dt) => {
    const go = (l: THREE.Light | null, v: number) => {
      if (l) l.intensity = reduce ? v : THREE.MathUtils.damp(l.intensity, v, 6, dt);
    };
    go(sky.current, night ? 0.62 : 1.5);
    go(sun.current, night ? 0.3 : 1.9);
    go(bulb.current, night ? 16 : 0);
  });
  return (
    <>
      <ambientLight ref={sky} intensity={1.5} color={night ? "#a9bcff" : "#ffffff"} />
      <directionalLight
        ref={sun}
        position={[5, 8, 6]}
        intensity={1.9}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0006}
        shadow-normalBias={0.03}
        shadow-camera-left={-7}
        shadow-camera-right={7}
        shadow-camera-top={7}
        shadow-camera-bottom={-7}
      />
      <pointLight ref={bulb} position={[1.76, 1.05, -0.6]} intensity={0} color="#ffc27a" distance={9} decay={1.6} />
    </>
  );
}

const TILT = 0.5;
const TURN = 0.6;
const look = new THREE.Vector3();
const side = new THREE.Vector3();

type Rig = { x: number; y: number; z: number; zoom: number; turn: number; ready: boolean };

/** Moves the camera toward the open thing, or back to the whole room. */
function moveCamera(cam: THREE.OrthographicCamera, rig: Rig, view: DeskView, open: DeskItem | null, w: number, h: number, dt: number, reduce: boolean) {
  const f = open ? FOCUS[open] : HOME;
  const free = w - view.left - view.right;
  const fit = Math.min(w / 10.6, (w - view.left) / 11.6, h / 8.6);
  // A close-up shows about two and a half units, whatever the screen size.
  const zoom = fit * Math.min(f.zoom, Math.max(1, Math.min(free, h) / fit / 2.4)) * view.zoom;
  const first = !rig.ready;
  const damp = (a: number, b: number, k: number) => (reduce || first ? b : THREE.MathUtils.damp(a, b, k, dt));
  rig.x = damp(rig.x, f.at[0], 5);
  rig.y = damp(rig.y, f.at[1], 5);
  rig.z = damp(rig.z, f.at[2], 5);
  rig.turn = damp(rig.turn, TURN + view.turn, 9);
  // The first frame starts a little further out, so the room arrives instead of popping in.
  rig.zoom = first && !reduce ? zoom * 0.72 : damp(rig.zoom, zoom, 4.5);
  rig.ready = true;

  look.set(rig.x, rig.y, rig.z);
  side.set(Math.cos(rig.turn), 0, -Math.sin(rig.turn));
  look.addScaledVector(side, (view.right - view.left) / 2 / rig.zoom);
  cam.position.set(look.x + Math.sin(rig.turn) * Math.cos(TILT) * 20, look.y + Math.sin(TILT) * 20, look.z + Math.cos(rig.turn) * Math.cos(TILT) * 20);
  cam.lookAt(look);
  cam.zoom = rig.zoom;
  cam.updateProjectionMatrix();
}

/** Turning stops before the camera would look through a wall. */
function orbit(view: DeskView, by: number) {
  view.turn = THREE.MathUtils.clamp(view.turn + by, -0.5, 0.62);
}

function CameraRig({ view, open, reduce }: { view: DeskView; open: DeskItem | null; reduce: boolean }) {
  const rig = useRef<Rig>({ x: 0, y: 0, z: 0, zoom: 60, turn: TURN, ready: false });
  const el = useThree((s) => s.gl.domElement);

  useEffect(() => {
    let x: number | null = null;
    const down = (e: PointerEvent) => {
      x = e.clientX;
    };
    const move = (e: PointerEvent) => {
      if (x === null) return;
      orbit(view, (e.clientX - x) * -0.0045);
      x = e.clientX;
    };
    const drop = () => {
      x = null;
    };
    el.addEventListener("pointerdown", down);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", drop);
    window.addEventListener("pointercancel", drop);
    return () => {
      el.removeEventListener("pointerdown", down);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", drop);
      window.removeEventListener("pointercancel", drop);
    };
  }, [el, view]);

  useFrame(({ camera, size }, dt) => moveCamera(camera as THREE.OrthographicCamera, rig.current, view, open, size.width, size.height, Math.min(dt, 0.15), reduce));
  return null;
}

type Props = {
  view: DeskView;
  open: DeskItem | null;
  hot: DeskThing | null;
  night: boolean;
  /** Every thing has been opened. */
  done: boolean;
  active: boolean;
  reduce: boolean;
  onHover: (id: DeskThing | null) => void;
  onPick: (id: DeskThing) => void;
  onMiss: () => void;
};

export default function DeskScene({ view, open, hot, night, done, active, reduce, onHover, onPick, onMiss }: Props) {
  const shared = useMemo<Shared>(() => ({ hot, onHover, onPick, reduce, accent: night ? "#ffa36b" : "#d9401a" }), [hot, onHover, onPick, reduce, night]);
  const start = useRef({ x: 0, y: 0 });
  return (
    <Canvas
      orthographic
      flat
      shadows={{ type: THREE.PCFShadowMap }}
      dpr={[1, 1.75]}
      frameloop={active ? "always" : "never"}
      camera={{ position: [12, 10, 16], zoom: 60, near: 0.1, far: 60 }}
      style={{ touchAction: "pan-y", cursor: hot ? "pointer" : "grab" }}
      onPointerDown={(e) => {
        start.current = { x: e.clientX, y: e.clientY };
      }}
      onPointerMissed={(e) => {
        if (Math.hypot(e.clientX - start.current.x, e.clientY - start.current.y) < 7) onMiss();
      }}
    >
      <Lights night={night} reduce={reduce} />
      <CameraRig view={view} open={open} reduce={reduce} />
      <Suspense fallback={null}>
        <Room shared={shared} night={night} done={done} />
      </Suspense>
    </Canvas>
  );
}
