"use client";

import { Suspense, useEffect, useMemo, useRef, type ReactNode } from "react";
import { Canvas, useFrame, useThree, type ThreeElements, type ThreeEvent } from "@react-three/fiber";
import { useTexture } from "@react-three/drei";
import * as THREE from "three";
import type { Discipline } from "@/data/projects";
import { soundDrive, soundLevel } from "@/lib/sound";

/*
 * The hero: an archipelago of crafts floating in dusk fog under Albireo's gold sun and blue moon.
 * Four islands carry one discipline each (a CRT terminal for websites, a workbench with a giant
 * watch, a Blender reactor island, a LUMA puzzle island) around a print-shop hub whose riso drum
 * throws halftone sheets into the air. Everything is simple low-poly primitives, flat shaded.
 * The whole frame then goes through one post pass: plain colour, a halftone dot screen, or ASCII.
 */

/** 0 colour, 1 halftone, 2 ASCII, 3 mixed shapes */
export type RenderMode = 0 | 1 | 2 | 3;

type Shared = {
  progress: { current: number };
  appear: { current: number };
  mouse: { current: THREE.Vector2 };
  mode: { current: RenderMode };
  hovered: { current: Discipline | null };
  /** Scene time in seconds. It runs faster while `hold` is true. */
  time: { current: number };
  hold: { current: boolean };
  reduce: boolean;
  onHover: (id: Discipline | null) => void;
  onPick: (id: Discipline) => void;
};

const TEX = {
  web: ["/work/samsaragroup-card.webp", "/work/melodialam-card.webp", "/work/warna-kasih-abadi-card.webp"],
  watch: "/work/tiny-reef-dial.webp",
  game: "/work/luma-card.webp",
};

/* ---------- Small helpers ---------- */

function hash(a: number, b: number, c: number) {
  const s = Math.sin(a * 12.9898 + b * 78.233 + c * 37.719) * 43758.5453;
  return s - Math.floor(s);
}

/** A rough upside-down cone of rock whose flat top sits at y = 0. */
function rockGeometry(radius: number, height: number, seed: number) {
  const g = new THREE.ConeGeometry(radius, height, 7, 3);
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
    p.setXYZ(
      i,
      x + (hash(k0, k1, k2 + seed) - 0.5) * j,
      y + (hash(k2, k0, k1 + seed) - 0.5) * j * 0.6,
      z + (hash(k1, k2, k0 + seed) - 0.5) * j,
    );
  }
  g.computeVertexNormals();
  return g;
}

function useCanvasTexture(w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void) {
  const tex = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, [w, h]);
  useEffect(() => {
    let alive = true;
    const paint = () => {
      if (!alive) return;
      const ctx = (tex.image as HTMLCanvasElement).getContext("2d")!;
      ctx.clearRect(0, 0, w, h);
      draw(ctx);
      touch(tex);
    };
    paint();
    // Repaint once web fonts have arrived.
    document.fonts?.ready.then(paint);
    return () => {
      alive = false;
      tex.dispose();
    };
  }, [tex, w, h, draw]);
  return tex;
}

/** Uniforms and textures are mutated per frame; going through these keeps the React compiler happy. */
const U = (m: THREE.ShaderMaterial) => m.uniforms;
const touch = (t: THREE.Texture) => {
  t.needsUpdate = true;
};

const fontVar = (name: string, fallback: string) =>
  getComputedStyle(document.body).getPropertyValue(name).trim() || fallback;

/* ---------- Palette (one material per colour, shared by every prop) ---------- */

function usePalette() {
  const p = useMemo(() => {
    const m = (color: string, extra: THREE.MeshStandardMaterialParameters = {}) =>
      new THREE.MeshStandardMaterial({ color, flatShading: true, roughness: 0.85, metalness: 0, ...extra });
    return {
      rock: m("#3a3f52"),
      rockDark: m("#262a38"),
      moss: m("#6f8a4e"),
      leaf: m("#4f6b3c"),
      wood: m("#8a5a34"),
      metal: m("#9aa3b5", { metalness: 0.4, roughness: 0.5 }),
      dark: m("#1c1f29", { roughness: 0.6 }),
      beige: m("#d8d0bb"),
      paper: m("#ecebe6"),
      gold: m("#e9b44c", { metalness: 0.3, roughness: 0.45 }),
      blue: m("#5b8cff"),
      brick: m("#b8613d"),
      glowGold: new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffd27a").multiplyScalar(1.6) }),
      glowBlue: new THREE.MeshBasicMaterial({ color: new THREE.Color("#7fa6ff").multiplyScalar(1.5) }),
      cloud: m("#c9c6bf", { transparent: true, opacity: 0.55, roughness: 1 }),
    };
  }, []);
  useEffect(() => () => Object.values(p).forEach((x) => x.dispose()), [p]);
  return p;
}
type Palette = ReturnType<typeof usePalette>;

/* ---------- Sky: dusk fog, Albireo A as the sun and B as the moon ---------- */

const skyVertex = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.999, 1.0);
  }
`;

const skyFragment = /* glsl */ `
  uniform float uTime;
  uniform float uProgress;
  uniform vec2 uRes;
  uniform vec2 uMouse;
  varying vec2 vUv;

  float hash(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }
  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
  }
  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 4; i++) {
      v += a * noise(p);
      p = p * 2.03 + 11.7;
      a *= 0.5;
    }
    return v;
  }

  void main() {
    float asp = uRes.x / uRes.y;
    vec2 p = vUv - 0.5;
    p.x *= asp;
    vec2 m = uMouse * 0.03;
    float y = p.y + uProgress * 0.35;

    // Night above, a warm gold haze along the horizon below.
    vec3 zenith = vec3(0.018, 0.022, 0.04);
    vec3 mid = vec3(0.04, 0.06, 0.13);
    vec3 haze = vec3(0.30, 0.19, 0.08);
    vec3 col = mix(mid, zenith, smoothstep(-0.05, 0.5, y));
    col = mix(haze, col, smoothstep(-0.55, 0.0, y));

    // Drifting fog banks.
    float f = fbm(vec2(p.x * 1.6 + uTime * 0.01, y * 3.2) + m * 2.0);
    float band = smoothstep(0.35, -0.45, y);
    col += vec3(0.32, 0.30, 0.34) * smoothstep(0.45, 0.85, f) * band * 0.55;

    // A few faint stars up high.
    vec2 sv = vUv * vec2(asp, 1.0) * 80.0;
    float h = hash(floor(sv));
    col += step(0.985, h) * smoothstep(0.1, 0.45, y) * (0.5 + 0.5 * sin(uTime * 1.4 + h * 70.0)) * 0.6;

    // Albireo A (gold sun) and B (blue moon).
    vec2 sun = vec2(-0.08 * asp, 0.3) + m;
    vec2 moon = vec2(0.36 * asp, 0.38) + m * 1.4;
    float ds = length(p - sun);
    float dm = length(p - moon);
    col += vec3(1.0, 0.72, 0.32) * (smoothstep(0.042, 0.036, ds) * 1.1 + exp(-ds * 8.0) * 0.28);
    col += vec3(0.45, 0.62, 1.0) * (smoothstep(0.028, 0.022, dm) * 1.1 + exp(-dm * 14.0) * 0.18);

    col *= 1.0 - smoothstep(0.55, 1.0, uProgress) * 0.7;
    // Written as linear light: the post pass handles the display transform.
    gl_FragColor = vec4(pow(col, vec3(2.2)), 1.0);
  }
`;

function Sky({ shared }: { shared: Shared }) {
  const { size } = useThree();
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: skyVertex,
        fragmentShader: skyFragment,
        depthWrite: false,
        depthTest: false,
        uniforms: {
          uTime: { value: 0 },
          uProgress: { value: 0 },
          uRes: { value: new THREE.Vector2(1, 1) },
          uMouse: { value: new THREE.Vector2() },
        },
      }),
    [],
  );
  useEffect(() => () => mat.dispose(), [mat]);
  useFrame((_, dt) => {
    const u = U(mat);
    if (!shared.reduce) u.uTime.value += dt;
    u.uProgress.value = shared.progress.current;
    u.uRes.value.set(size.width, size.height);
    u.uMouse.value.lerp(shared.mouse.current, 0.05);
  });
  return (
    <mesh renderOrder={-1} frustumCulled={false} material={mat} raycast={() => null}>
      <planeGeometry args={[2, 2]} />
    </mesh>
  );
}

/* ---------- Islands ---------- */

type IslandProps = {
  id: Discipline | "hub";
  pos: [number, number, number];
  r: number;
  seed: number;
  index: number;
  shared: Shared;
  P: Palette;
  children?: ReactNode;
};

function Island({ id, pos, r, seed, index, shared, P, children }: IslandProps) {
  const g = useRef<THREE.Group>(null);
  const rock = useMemo(() => rockGeometry(r, r * 1.5, seed), [r, seed]);
  const lip = useMemo(() => rockGeometry(r * 0.55, r * 0.7, seed + 9), [r, seed]);
  useEffect(
    () => () => {
      rock.dispose();
      lip.dispose();
    },
    [rock, lip],
  );
  const pickable = id !== "hub";

  useFrame(() => {
    if (!g.current) return;
    const t = shared.reduce ? 0 : shared.time.current;
    const a = THREE.MathUtils.clamp(shared.appear.current * 1.7 - index * 0.14, 0, 1);
    const ease = 1 - Math.pow(1 - a, 3);
    const hot = pickable && shared.hovered.current === id ? 1 : 0;
    g.current.position.set(
      pos[0],
      pos[1] + Math.sin(t * 0.6 + seed) * 0.06 - (1 - ease) * 1.2 + hot * 0.12,
      pos[2],
    );
    const target = (0.6 + 0.4 * ease) * (1 + hot * 0.06);
    g.current.scale.setScalar(THREE.MathUtils.lerp(g.current.scale.x, target, 0.15));
    g.current.visible = a > 0;
  });

  const events = pickable
    ? {
        onPointerOver: (e: ThreeEvent<PointerEvent>) => {
          e.stopPropagation();
          shared.onHover(id as Discipline);
        },
        onPointerOut: () => shared.onHover(null),
        onClick: (e: ThreeEvent<MouseEvent>) => {
          e.stopPropagation();
          shared.onPick(id as Discipline);
        },
      }
    : {};

  return (
    <group ref={g} position={pos} {...events}>
      <mesh geometry={rock} material={P.rock} />
      <mesh geometry={lip} material={P.rockDark} position={[r * 0.15, -r * 1.2, -r * 0.1]} />
      <mesh material={P.moss} position={[0, 0.04, 0]}>
        <cylinderGeometry args={[r * 1.04, r * 0.98, 0.1, 7]} />
      </mesh>
      <group position={[0, 0.09, 0]}>{children}</group>
    </group>
  );
}

function Tree({ P, position, s = 1 }: { P: Palette; position: [number, number, number]; s?: number }) {
  return (
    <group position={position} scale={s}>
      <mesh material={P.wood} position={[0, 0.08, 0]}>
        <cylinderGeometry args={[0.025, 0.035, 0.16, 5]} />
      </mesh>
      <mesh material={P.leaf} position={[0, 0.32, 0]}>
        <coneGeometry args={[0.15, 0.36, 6]} />
      </mesh>
      <mesh material={P.leaf} position={[0, 0.46, 0]}>
        <coneGeometry args={[0.1, 0.24, 6]} />
      </mesh>
    </group>
  );
}

function Pebble({ P, position, s = 0.07 }: { P: Palette; position: [number, number, number]; s?: number }) {
  return (
    <mesh material={P.rockDark} position={position} rotation={[position[0], position[2], 0]}>
      <dodecahedronGeometry args={[s, 0]} />
    </mesh>
  );
}

/* Websites: a CRT terminal island whose screens show real sites. */
function Crt({ P, tex, ...props }: { P: Palette; tex: THREE.Texture } & ThreeElements["group"]) {
  return (
    <group {...props}>
      <mesh material={P.beige} position={[0, 0.22, 0]}>
        <boxGeometry args={[0.56, 0.44, 0.46]} />
      </mesh>
      <mesh material={P.beige} position={[0, 0.22, -0.3]}>
        <boxGeometry args={[0.4, 0.32, 0.22]} />
      </mesh>
      <mesh material={P.dark} position={[0, 0.235, 0.231]}>
        <planeGeometry args={[0.48, 0.36]} />
      </mesh>
      <mesh position={[0, 0.235, 0.233]}>
        <planeGeometry args={[0.42, 0.3]} />
        <meshBasicMaterial map={tex} />
      </mesh>
      <mesh material={P.beige} position={[0, -0.01, 0.02]}>
        <boxGeometry args={[0.3, 0.04, 0.26]} />
      </mesh>
    </group>
  );
}

function WebIsland({ P, shared }: { P: Palette; shared: Shared }) {
  const tex = useTexture(TEX.web, (ts) => ts.forEach((t) => (t.colorSpace = THREE.SRGBColorSpace)));
  return (
    <Island id="web" pos={[-2.05, 0.95, -1.1]} r={0.85} seed={1} index={1} shared={shared} P={P}>
      <Crt P={P} tex={tex[0]} position={[-0.3, 0, 0.05]} rotation={[0, 0.3, 0]} />
      <Crt P={P} tex={tex[1]} position={[0.32, 0, -0.18]} rotation={[0, -0.32, 0]} scale={0.85} />
      <Crt P={P} tex={tex[2]} position={[-0.05, 0.46, -0.25]} rotation={[0, 0.05, 0]} scale={0.68} />
      {/* keyboard */}
      <mesh material={P.beige} position={[0.02, 0.02, 0.48]} rotation={[0.08, -0.1, 0]}>
        <boxGeometry args={[0.52, 0.04, 0.18]} />
      </mesh>
      {/* tower */}
      <mesh material={P.beige} position={[0.62, 0.2, 0.25]}>
        <boxGeometry args={[0.16, 0.4, 0.36]} />
      </mesh>
      <mesh material={P.glowBlue} position={[0.62, 0.32, 0.431]}>
        <planeGeometry args={[0.04, 0.04]} />
      </mesh>
      {/* floppy disks */}
      {[P.blue, P.gold, P.dark].map((m, i) => (
        <mesh key={i} material={m} position={[-0.6, 0.01 + i * 0.022, 0.42]} rotation={[0, i * 0.35, 0]}>
          <boxGeometry args={[0.16, 0.018, 0.16]} />
        </mesh>
      ))}
    </Island>
  );
}

/* Watch faces: a workbench with a laptop, a lamp and a giant watch hovering above. */
function WatchIsland({ P, shared }: { P: Palette; shared: Shared }) {
  const face = useTexture(TEX.watch, (t) => (t.colorSpace = THREE.SRGBColorSpace));
  const watch = useRef<THREE.Group>(null);
  useFrame(() => {
    if (!watch.current) return;
    const t = shared.reduce ? 0 : shared.time.current;
    watch.current.rotation.y = Math.sin(t * 0.5) * 0.45;
    watch.current.position.y = 1.18 + Math.sin(t * 0.9) * 0.05;
  });
  return (
    <Island id="watch" pos={[2.05, 0.75, -0.7]} r={0.8} seed={2} index={2} shared={shared} P={P}>
      {/* bench */}
      <mesh material={P.wood} position={[0, 0.42, 0]}>
        <boxGeometry args={[1.0, 0.05, 0.55]} />
      </mesh>
      {[
        [-0.44, -0.22],
        [0.44, -0.22],
        [-0.44, 0.22],
        [0.44, 0.22],
      ].map(([x, z], i) => (
        <mesh key={i} material={P.wood} position={[x, 0.2, z]}>
          <boxGeometry args={[0.05, 0.4, 0.05]} />
        </mesh>
      ))}
      {/* laptop */}
      <group position={[-0.18, 0.455, 0.02]} rotation={[0, 0.25, 0]}>
        <mesh material={P.metal}>
          <boxGeometry args={[0.38, 0.02, 0.26]} />
        </mesh>
        <group position={[0, 0.01, -0.13]} rotation={[-0.3, 0, 0]}>
          <mesh material={P.metal} position={[0, 0.13, 0]}>
            <boxGeometry args={[0.38, 0.26, 0.015]} />
          </mesh>
          <mesh material={P.glowBlue} position={[0, 0.13, 0.009]}>
            <planeGeometry args={[0.33, 0.21]} />
          </mesh>
        </group>
      </group>
      {/* lamp */}
      <group position={[0.34, 0.445, -0.1]}>
        <mesh material={P.dark}>
          <cylinderGeometry args={[0.07, 0.08, 0.02, 8]} />
        </mesh>
        <mesh material={P.dark} position={[0.03, 0.15, 0]} rotation={[0, 0, -0.25]}>
          <cylinderGeometry args={[0.012, 0.012, 0.3, 5]} />
        </mesh>
        <mesh material={P.dark} position={[-0.02, 0.3, 0]} rotation={[0, 0, 1.0]}>
          <coneGeometry args={[0.07, 0.11, 7, 1, true]} />
        </mesh>
        <mesh material={P.glowGold} position={[-0.05, 0.28, 0]}>
          <sphereGeometry args={[0.03, 6, 4]} />
        </mesh>
      </group>
      {/* small watches on the bench */}
      {[0.08, 0.22].map((x, i) => (
        <mesh key={i} material={i ? P.gold : P.dark} position={[x, 0.455, 0.16]}>
          <cylinderGeometry args={[0.05, 0.05, 0.02, 10]} />
        </mesh>
      ))}
      {/* the giant watch */}
      <group ref={watch} position={[0, 1.18, 0]}>
        <mesh material={P.dark} position={[0, 0.36, -0.02]}>
          <boxGeometry args={[0.24, 0.36, 0.05]} />
        </mesh>
        <mesh material={P.dark} position={[0, -0.36, -0.02]}>
          <boxGeometry args={[0.24, 0.36, 0.05]} />
        </mesh>
        <mesh material={P.dark} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.32, 0.32, 0.1, 20]} />
        </mesh>
        <mesh material={P.gold} position={[0, 0, 0.05]}>
          <torusGeometry args={[0.3, 0.035, 6, 24]} />
        </mesh>
        <mesh position={[0, 0, 0.052]}>
          <circleGeometry args={[0.27, 32]} />
          <meshBasicMaterial map={face} />
        </mesh>
        {[0.6, -0.6, 2.5].map((a, i) => (
          <mesh
            key={i}
            material={P.metal}
            position={[Math.cos(a) * 0.34, Math.sin(a) * 0.34, 0]}
            rotation={[0, 0, a + Math.PI / 2]}
          >
            <boxGeometry args={[0.06, 0.04, 0.05]} />
          </mesh>
        ))}
      </group>
    </Island>
  );
}

/* 3D worlds: a Blender reactor among low-poly pines. */
function ReactorIsland({ P, shared }: { P: Palette; shared: Shared }) {
  const rings = useRef<(THREE.Mesh | null)[]>([]);
  useFrame((_, dt) => {
    if (shared.reduce) return;
    rings.current.forEach((r, i) => {
      if (!r) return;
      r.rotation.x += dt * (0.4 + i * 0.2) * (i % 2 ? -1 : 1);
      r.rotation.y += dt * 0.3;
    });
  });
  return (
    <Island id="3d" pos={[1.55, -1.25, 0.75]} r={0.8} seed={3} index={3} shared={shared} P={P}>
      <mesh material={P.metal} position={[0, 0.06, 0]}>
        <cylinderGeometry args={[0.3, 0.36, 0.12, 8]} />
      </mesh>
      <mesh material={P.glowBlue} position={[0, 0.5, 0]}>
        <cylinderGeometry args={[0.09, 0.09, 0.8, 8]} />
      </mesh>
      <mesh material={P.metal} position={[0, 0.94, 0]}>
        <coneGeometry args={[0.14, 0.14, 8]} />
      </mesh>
      {[0.32, 0.52, 0.72].map((y, i) => (
        <mesh
          key={i}
          ref={(m) => {
            rings.current[i] = m;
          }}
          material={i === 1 ? P.gold : P.metal}
          position={[0, y, 0]}
        >
          <torusGeometry args={[0.24 - i * 0.03, 0.022, 5, 18]} />
        </mesh>
      ))}
      <Tree P={P} position={[-0.5, 0, 0.2]} />
      <Tree P={P} position={[-0.35, 0, -0.42]} s={0.8} />
      <Tree P={P} position={[0.5, 0, -0.3]} s={1.15} />
      <Pebble P={P} position={[0.45, 0.04, 0.38]} />
      <Pebble P={P} position={[-0.2, 0.03, 0.55]} s={0.05} />
    </Island>
  );
}

/* Games: LUMA's floating puzzle island with a cottage and a crystal. */
function GameIsland({ P, shared }: { P: Palette; shared: Shared }) {
  const crystal = useRef<THREE.Mesh>(null);
  const cubes = useRef<THREE.Group>(null);
  const sign = useTexture(TEX.game, (t) => (t.colorSpace = THREE.SRGBColorSpace));
  useFrame((state, dt) => {
    const t = shared.reduce ? 0 : shared.time.current;
    if (crystal.current) {
      crystal.current.rotation.y = t * 0.8;
      crystal.current.position.y = 0.95 + Math.sin(t * 1.2) * 0.06;
    }
    if (cubes.current && !shared.reduce) cubes.current.rotation.y += dt * 0.35;
  });
  return (
    <Island id="game" pos={[-1.5, -1.15, 0.85]} r={0.75} seed={4} index={4} shared={shared} P={P}>
      {/* cottage */}
      <mesh material={P.beige} position={[0.05, 0.14, -0.1]}>
        <boxGeometry args={[0.34, 0.28, 0.3]} />
      </mesh>
      <mesh material={P.brick} position={[0.05, 0.38, -0.1]} rotation={[0, Math.PI / 4, 0]}>
        <coneGeometry args={[0.28, 0.22, 4]} />
      </mesh>
      <mesh material={P.wood} position={[0.05, 0.08, 0.051]}>
        <planeGeometry args={[0.08, 0.14]} />
      </mesh>
      <mesh material={P.glowGold} position={[-0.06, 0.17, 0.051]}>
        <planeGeometry args={[0.06, 0.06]} />
      </mesh>
      {/* signboard showing the game */}
      <group position={[-0.42, 0, 0.25]} rotation={[0, 0.5, 0]}>
        <mesh material={P.wood} position={[0, 0.16, 0]}>
          <boxGeometry args={[0.03, 0.32, 0.03]} />
        </mesh>
        <mesh position={[0, 0.32, 0.02]}>
          <planeGeometry args={[0.32, 0.24]} />
          <meshBasicMaterial map={sign} />
        </mesh>
      </group>
      <Tree P={P} position={[0.45, 0, 0.15]} s={0.9} />
      <mesh ref={crystal} material={P.glowGold} position={[0.05, 0.95, -0.1]}>
        <octahedronGeometry args={[0.13, 0]} />
      </mesh>
      <group ref={cubes} position={[0.05, 0.55, -0.1]}>
        {[P.gold, P.blue, P.paper, P.brick].map((m, i) => {
          const a = (i / 4) * Math.PI * 2;
          return (
            <mesh
              key={i}
              material={m}
              position={[Math.cos(a) * 0.55, Math.sin(a * 2) * 0.12, Math.sin(a) * 0.55]}
              rotation={[a, a * 0.5, 0]}
            >
              <boxGeometry args={[0.12, 0.12, 0.12]} />
            </mesh>
          );
        })}
      </group>
    </Island>
  );
}

/* Hub: a print shop whose riso drum throws halftone sheets into the sky. */
const SHEETS = 10;

const drawSheet = (ctx: CanvasRenderingContext2D) => {
  ctx.fillStyle = "#ecebe6";
  ctx.fillRect(0, 0, 96, 128);
  // A gold and blue halftone gradient, printed.
  for (let y = 0; y < 128; y += 6) {
    for (let x = 0; x < 96; x += 6) {
      const v = 1 - y / 128;
      const r = 2.8 * Math.sqrt(v * (0.6 + 0.4 * Math.sin(x * 0.08)));
      ctx.fillStyle = (x + y) % 12 ? "#e9b44c" : "#5b8cff";
      ctx.beginPath();
      ctx.arc(x + 3, y + 3, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
};

const drawSign = (ctx: CanvasRenderingContext2D) => {
  ctx.fillStyle = "#1c1f29";
  ctx.fillRect(0, 0, 512, 128);
  ctx.fillStyle = "#e9b44c";
  ctx.font = `900 88px ${fontVar("--font-dot", "monospace")}, monospace`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("ALBIREO", 256, 70);
};

function HubIsland({ P, shared }: { P: Palette; shared: Shared }) {
  const sheetTex = useCanvasTexture(96, 128, drawSheet);
  const signTex = useCanvasTexture(512, 128, drawSign);
  const sheetMat = useMemo(
    () =>
      Array.from(
        { length: SHEETS },
        () => new THREE.MeshBasicMaterial({ map: sheetTex, side: THREE.DoubleSide, transparent: true }),
      ),
    [sheetTex],
  );
  useEffect(() => () => sheetMat.forEach((m) => m.dispose()), [sheetMat]);
  const drum = useRef<THREE.Mesh>(null);
  const sheets = useRef<(THREE.Mesh | null)[]>([]);

  useFrame((state, dt) => {
    const t = shared.reduce ? 4 : shared.time.current;
    if (drum.current && !shared.reduce) drum.current.rotation.x -= dt * 2;
    sheets.current.forEach((s, i) => {
      if (!s) return;
      const u = (t * 0.07 + i / SHEETS) % 1;
      const a = -0.6 + (i / SHEETS) * 2.4;
      s.position.set(
        0.35 + u * 2.4 * Math.cos(a),
        0.42 + u * 1.9 + Math.sin(u * 7 + i) * 0.12,
        u * 1.6 * Math.sin(a) + 0.1,
      );
      s.rotation.set(Math.sin(t * 2 + i) * 0.6 + u * 3, u * 4 + i, Math.cos(t * 1.7 + i) * 0.5);
      (s.material as THREE.MeshBasicMaterial).opacity = Math.sin(u * Math.PI);
    });
  });

  return (
    <Island id="hub" pos={[0, 0, 0]} r={1.0} seed={5} index={0} shared={shared} P={P}>
      {/* riso duplicator */}
      <mesh material={P.dark} position={[0, 0.15, 0]}>
        <boxGeometry args={[0.62, 0.3, 0.44]} />
      </mesh>
      <mesh ref={drum} material={P.gold} position={[0, 0.4, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.14, 0.14, 0.5, 10]} />
      </mesh>
      <mesh material={P.paper} position={[0.42, 0.31, 0]} rotation={[0, 0, -0.35]}>
        <boxGeometry args={[0.26, 0.012, 0.3]} />
      </mesh>
      {/* paper stacks */}
      {[
        [-0.55, 0.3, 6],
        [-0.62, -0.15, 4],
        [0.2, 0.55, 3],
      ].map(([x, z, n], k) => (
        <group key={k} position={[x, 0, z]}>
          {Array.from({ length: n }, (_, i) => (
            <mesh
              key={i}
              material={i % 3 === 2 ? P.gold : P.paper}
              position={[0, 0.012 + i * 0.022, 0]}
              rotation={[0, i * 0.12 + k, 0]}
            >
              <boxGeometry args={[0.3, 0.02, 0.22]} />
            </mesh>
          ))}
        </group>
      ))}
      {/* ink tins */}
      {[P.gold, P.blue].map((m, i) => (
        <mesh key={i} material={m} position={[0.62 - i * 0.16, 0.06, 0.35]}>
          <cylinderGeometry args={[0.06, 0.06, 0.12, 10]} />
        </mesh>
      ))}
      {/* sign */}
      <group position={[0.05, 0, -0.62]}>
        {[-0.34, 0.34].map((x) => (
          <mesh key={x} material={P.wood} position={[x, 0.3, 0]}>
            <boxGeometry args={[0.04, 0.6, 0.04]} />
          </mesh>
        ))}
        <mesh position={[0, 0.62, 0.02]}>
          <planeGeometry args={[0.84, 0.21]} />
          <meshBasicMaterial map={signTex} />
        </mesh>
      </group>
      {Array.from({ length: SHEETS }, (_, i) => (
        <mesh
          key={i}
          ref={(m) => {
            sheets.current[i] = m;
          }}
          material={sheetMat[i]}
          raycast={() => null}
        >
          <planeGeometry args={[0.2, 0.27]} />
        </mesh>
      ))}
    </Island>
  );
}

/* Loose rocks and low clouds drifting through the archipelago. */
const ROCKS = Array.from({ length: 18 }, (_, i) => ({
  p: [(hash(i, 1, 2) - 0.5) * 6.4, (hash(i, 3, 4) - 0.5) * 4.2, (hash(i, 5, 6) - 0.5) * 3.2] as [number, number, number],
  s: 0.05 + hash(i, 7, 8) * 0.12,
  sp: 0.3 + hash(i, 9, 1),
}));
const CLOUDS = Array.from({ length: 6 }, (_, i) => ({
  p: [(hash(i, 2, 9) - 0.5) * 7, -0.4 + (hash(i, 4, 1) - 0.5) * 3, -1.6 + hash(i, 6, 3) * 2.6] as [number, number, number],
  s: 0.5 + hash(i, 8, 5) * 0.5,
}));
const PUFFS: [number, number, number, number][] = [
  [0, 0, 0, 0.35],
  [0.35, -0.05, 0.05, 0.26],
  [-0.33, -0.06, -0.04, 0.24],
  [0.12, 0.16, -0.06, 0.22],
];

function Drift({ P, shared }: { P: Palette; shared: Shared }) {
  const refs = useRef<(THREE.Object3D | null)[]>([]);
  const cloudRefs = useRef<(THREE.Object3D | null)[]>([]);
  useFrame(() => {
    if (shared.reduce) return;
    const t = shared.time.current;
    refs.current.forEach((o, i) => {
      if (!o) return;
      const it = ROCKS[i];
      o.position.y = it.p[1] + Math.sin(t * it.sp + i) * 0.1;
      o.rotation.x = t * it.sp * 0.4;
      o.rotation.y = t * it.sp * 0.3;
    });
    cloudRefs.current.forEach((o, i) => {
      if (!o) return;
      o.position.x = ((((CLOUDS[i].p[0] + t * 0.05 + 4.5) % 9) + 9) % 9) - 4.5;
    });
  });
  return (
    <group>
      {ROCKS.map((it, i) => (
        <mesh
          key={i}
          ref={(m) => {
            refs.current[i] = m;
          }}
          material={i % 5 === 0 ? P.moss : P.rock}
          position={it.p}
          raycast={() => null}
        >
          <dodecahedronGeometry args={[it.s, 0]} />
        </mesh>
      ))}
      {CLOUDS.map((c, i) => (
        <group
          key={i}
          ref={(m) => {
            cloudRefs.current[i] = m;
          }}
          position={c.p}
          scale={c.s}
        >
          {PUFFS.map(([x, y, z, r], k) => (
            <mesh key={k} material={P.cloud} position={[x, y, z]} raycast={() => null}>
              <icosahedronGeometry args={[r, 0]} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}

/** Advances the scene clock before anything reads it. Holding makes a minute pass in seconds. */
function Clock({ shared }: { shared: Shared }) {
  const speed = useRef(1);
  useFrame((_, dt) => {
    const want = shared.hold.current ? 7 : 1;
    speed.current += (want - speed.current) * Math.min(1, dt * 3.5);
    tick(shared, Math.min(dt, 0.1) * speed.current);
    soundDrive((speed.current - 1) / 6);
  }, -1);
  return null;
}
function tick(shared: Shared, by: number) {
  shared.time.current += by;
}

function Archipelago({ shared }: { shared: Shared }) {
  const P = usePalette();
  const group = useRef<THREE.Group>(null);
  const { viewport, size } = useThree();

  useFrame((state) => {
    if (!group.current) return;
    const t = shared.reduce ? 0 : shared.time.current;
    const narrow = size.width / size.height < 0.9;
    const pr = shared.progress.current;
    const mouse = shared.mouse.current;
    // Right half on desktop, upper middle on phones (the headline sits below it there).
    const cx = narrow ? 0 : viewport.width * 0.25;
    const cy = narrow ? viewport.height * 0.12 : viewport.height * 0.06;
    const scale = narrow
      ? Math.min(0.55, viewport.width / 5.4)
      : THREE.MathUtils.clamp(viewport.width / 12, 0.5, 0.85);
    group.current.position.set(cx, cy + pr * 2.2, pr * 1.5);
    group.current.scale.setScalar(scale);
    group.current.rotation.set(
      0.12 + mouse.y * -0.05 + pr * 0.25,
      -0.3 + Math.sin(t * 0.08) * 0.14 + mouse.x * 0.18,
      0,
    );
    const cam = state.camera;
    cam.position.x = THREE.MathUtils.lerp(cam.position.x, mouse.x * 0.25, 0.04);
    cam.position.y = THREE.MathUtils.lerp(cam.position.y, 0.2 + mouse.y * 0.15, 0.04);
    cam.lookAt(0, 0, 0);
  });

  return (
    <>
      <hemisphereLight args={["#a9bcff", "#3a2a16", 1.6]} />
      <directionalLight position={[-4, 5, 4]} intensity={3.6} color="#ffd08a" />
      <directionalLight position={[5, 1, -3]} intensity={1.4} color="#6f93ff" />
      <group ref={group}>
        <HubIsland P={P} shared={shared} />
        <WebIsland P={P} shared={shared} />
        <WatchIsland P={P} shared={shared} />
        <ReactorIsland P={P} shared={shared} />
        <GameIsland P={P} shared={shared} />
        <Drift P={P} shared={shared} />
      </group>
    </>
  );
}

/* ---------- Post pass: colour, halftone or ASCII ---------- */

const GLYPHS = " .:-=+*#%@";

const postFragment = /* glsl */ `
  uniform sampler2D tScene;
  uniform sampler2D tGlyph;
  uniform vec2 uRes;
  uniform float uDpr;
  uniform float uCell;
  uniform float uMode;
  uniform float uPrev;
  uniform float uT;
  const float NG = ${GLYPHS.length.toFixed(1)};
  const vec3 NIGHT = vec3(0.027, 0.031, 0.043);

  vec3 grab(vec2 px) {
    vec3 c = texture2D(tScene, px / uRes).rgb;
    c = 1.0 - exp(-c * 1.35);
    return pow(c, vec3(1.0 / 2.2));
  }

  vec3 halftone(vec2 frag) {
    float cell = 6.0 * uCell * uDpr;
    vec2 id = floor(frag / cell);
    vec2 c = (id + 0.5) * cell;
    vec3 s = grab(c);
    float b = max(s.r, max(s.g, s.b));
    vec3 hue = s / max(b, 1e-4);
    float bb = clamp((b - 0.05) / 0.95, 0.0, 1.0);
    float r = pow(bb, 0.65) * 0.62 * cell;
    float m = (1.0 - smoothstep(r - 0.8, r + 0.8, length(frag - c))) * step(0.001, bb);
    return mix(NIGHT, hue * (0.35 + 0.75 * bb), m);
  }

  vec3 ascii(vec2 frag) {
    vec2 cell = vec2(7.0, 12.0) * uCell * uDpr;
    vec2 id = floor(frag / cell);
    vec3 s = grab((id + 0.5) * cell);
    float b = max(s.r, max(s.g, s.b));
    vec3 hue = s / max(b, 1e-4);
    // Lift the shadows so rock and fog still print as light glyphs.
    float bb = pow(b, 0.7);
    float g = floor(clamp(bb * 1.3, 0.0, 0.999) * NG);
    vec2 f = (frag - id * cell) / cell;
    float a = texture2D(tGlyph, vec2((g + f.x) / NG, f.y)).a;
    return mix(NIGHT, hue * (0.65 + 0.8 * bb), a);
  }

  // One shape per tone: plus, dot, hollow square, solid square.
  vec3 shapes(vec2 frag) {
    float cell = 8.0 * uCell * uDpr;
    vec2 id = floor(frag / cell);
    vec3 s = grab((id + 0.5) * cell);
    float b = max(s.r, max(s.g, s.b));
    vec3 hue = s / max(b, 1e-4);
    vec2 f = frag / cell - id - 0.5;
    vec2 q = abs(f);
    float sq = max(q.x, q.y);
    float l = pow(b, 0.8) + (fract(sin(dot(id, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) * 0.12;
    float m = 0.0;
    if (l > 0.74) m = 1.0 - step(0.44, sq);
    else if (l > 0.52) m = step(0.27, sq) * (1.0 - step(0.42, sq));
    else if (l > 0.3) m = 1.0 - smoothstep(0.2, 0.3, length(f));
    else if (l > 0.12) m = (1.0 - step(0.09, min(q.x, q.y))) * (1.0 - step(0.27, sq));
    return mix(NIGHT, hue * (0.4 + 0.75 * b), m);
  }

  vec3 render(float mode, vec2 frag) {
    if (mode < 0.5) return grab(frag);
    if (mode < 1.5) return halftone(frag);
    if (mode < 2.5) return ascii(frag);
    return shapes(frag);
  }

  void main() {
    vec2 frag = gl_FragCoord.xy;
    vec3 next = render(uMode, frag);
    if (uT < 1.0) {
      // Switch styles in a blocky dissolve, one 8px block at a time.
      vec2 blk = floor(frag / (8.0 * uDpr));
      float n = fract(sin(dot(blk, vec2(12.9898, 78.233))) * 43758.5453);
      next = mix(render(uPrev, frag), next, step(n, uT));
    }
    gl_FragColor = vec4(next, 1.0);
  }
`;

const drawGlyphs = (ctx: CanvasRenderingContext2D) => {
  ctx.fillStyle = "#fff";
  ctx.font = `600 30px ${fontVar("--font-data", "monospace")}, monospace`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  for (let i = 0; i < GLYPHS.length; i++) ctx.fillText(GLYPHS[i], i * 24 + 12, 21);
};

function Post({ shared }: { shared: Shared }) {
  const { gl, size } = useThree();
  const glyphs = useCanvasTexture(GLYPHS.length * 24, 40, drawGlyphs);
  const { rt, post, cam, mat } = useMemo(() => {
    const rt = new THREE.WebGLRenderTarget(1, 1, { samples: 4, type: THREE.HalfFloatType });
    const mat = new THREE.ShaderMaterial({
      vertexShader: "void main(){ gl_Position = vec4(position.xy, 0.0, 1.0); }",
      fragmentShader: postFragment,
      depthTest: false,
      depthWrite: false,
      uniforms: {
        tScene: { value: rt.texture },
        tGlyph: { value: null },
        uRes: { value: new THREE.Vector2(1, 1) },
        uDpr: { value: 1 },
        uCell: { value: 1 },
        uMode: { value: 1 },
        uPrev: { value: 1 },
        uT: { value: 1 },
      },
    });
    const post = new THREE.Scene();
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat);
    quad.frustumCulled = false;
    post.add(quad);
    return { rt, post, cam: new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), mat };
  }, []);
  useEffect(
    () => () => {
      rt.dispose();
      mat.dispose();
    },
    [rt, mat],
  );

  useFrame((state, dt) => {
    const dpr = gl.getPixelRatio();
    const w = Math.max(1, Math.floor(size.width * dpr));
    const h = Math.max(1, Math.floor(size.height * dpr));
    if (rt.width !== w || rt.height !== h) rt.setSize(w, h);
    const u = U(mat);
    u.tGlyph.value = glyphs;
    u.uRes.value.set(w, h);
    u.uDpr.value = dpr;
    // Finer screen on phones, where the islands are small.
    // While the sound is on, the dots swell with it.
    u.uCell.value = (size.width < 768 ? 0.7 : 1) * (1 + Math.round(soundLevel() * 4) * 0.06);
    if (shared.mode.current !== u.uMode.value) {
      u.uPrev.value = u.uMode.value;
      u.uMode.value = shared.mode.current;
      u.uT.value = 0;
    }
    u.uT.value = shared.reduce ? 1 : Math.min(1, u.uT.value + dt * 1.8);

    gl.setRenderTarget(rt);
    gl.render(state.scene, state.camera);
    gl.setRenderTarget(null);
    gl.render(post, cam);
  }, 1);

  return null;
}

export default function HeroScene({
  progress,
  appear,
  active,
  mode,
  hold,
  reduce,
  onHover,
  onPick,
}: {
  progress: { current: number };
  appear: { current: number };
  active: boolean;
  mode: { current: RenderMode };
  hold: { current: boolean };
  reduce: boolean;
  onHover: (id: Discipline | null) => void;
  onPick: (id: Discipline) => void;
}) {
  const mouse = useRef(new THREE.Vector2());
  const hovered = useRef<Discipline | null>(null);
  const time = useRef(0);
  const shared = useMemo<Shared>(
    () => ({
      progress,
      appear,
      mouse,
      mode,
      hovered,
      time,
      hold,
      reduce,
      onHover: (id) => {
        hovered.current = id;
        document.body.style.cursor = id ? "pointer" : "";
        onHover(id);
      },
      onPick,
    }),
    [progress, appear, mode, hold, reduce, onHover, onPick],
  );

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      mouse.current.set((e.clientX / window.innerWidth) * 2 - 1, -((e.clientY / window.innerHeight) * 2 - 1));
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      window.removeEventListener("pointermove", onMove);
      document.body.style.cursor = "";
    };
  }, []);

  return (
    <Canvas
      frameloop={active ? "always" : "never"}
      dpr={[1, 1.5]}
      gl={{ antialias: false, alpha: false, powerPreference: "high-performance" }}
      camera={{ position: [0, 0.2, 9], fov: 35 }}
      aria-hidden
    >
      <Clock shared={shared} />
      <Sky shared={shared} />
      <Suspense fallback={null}>
        <Archipelago shared={shared} />
      </Suspense>
      <Post shared={shared} />
    </Canvas>
  );
}
