"use client";

import { Suspense, useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { useTexture } from "@react-three/drei";
import * as THREE from "three";
import { scrollState } from "@/lib/motion";

/** Shared between the scene and its controls. Distances are in ribbon units: 2 spans the screen. */
export type RibbonMotion = { at: number; goal: number; speed: number; width: number; touched: number; count: number };

/** Where a point of the ribbon lands on screen: packed in the middle (far), stretched at the sides (near). */
export const ribbonX = (s: number) => s * (0.62 + 0.38 * s * s);

/** The ribbon position under a screen position from -1 to 1. */
export function ribbonAt(x: number) {
  let lo = -1.2;
  let hi = 1.2;
  for (let i = 0; i < 24; i++) {
    const mid = (lo + hi) / 2;
    if (ribbonX(mid) < x) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

const mod = (a: number, n: number) => ((a % n) + n) % n;
export const ribbonIndex = (m: RibbonMotion, s = 0) => mod(Math.round((m.at + s) / m.width), m.count);

const VERT = /* glsl */ `
  uniform float uS, uW, uTime;
  varying vec2 vUv;
  varying float vX;
  void main() {
    vUv = uv;
    float s = uS + position.x * uW * 0.965;
    float x = s * (0.62 + 0.38 * s * s);
    float h = 0.36 + 0.5 * pow(min(abs(x), 1.3), 1.7);
    vX = x;
    gl_Position = vec4(x, position.y * 2.0 * h + 0.05 * sin(x * 2.4 + uTime * 0.5), 0.0, 1.0);
  }
`;

const FRAG = /* glsl */ `
  uniform sampler2D uMap;
  uniform float uFit, uSpeed;
  varying vec2 vUv;
  varying float vX;
  void main() {
    vec2 uv = vUv - 0.5;
    if (uFit < 1.0) uv.x *= uFit; else uv.y /= uFit;
    uv += 0.5;
    // Six samples across the spectrum: the sides of the ribbon break up like light in a prism.
    float edge = smoothstep(0.5, 1.15, abs(vX));
    float spread = edge * edge * 0.15 + min(uSpeed, 1.0) * 0.05;
    vec3 sum = vec3(0.0);
    for (int i = 0; i < 6; i++) {
      float t = float(i) / 5.0;
      vec3 band = vec3(max(0.0, 1.0 - 2.0 * t), 1.0 - abs(2.0 * t - 1.0), max(0.0, 2.0 * t - 1.0));
      sum += band * texture2D(uMap, uv + vec2((t - 0.5) * spread * sign(vX), 0.0)).rgb;
    }
    vec3 col = sum / vec3(1.8, 2.4, 1.8);
    // The far middle sits a little deeper in the dark.
    col *= 0.72 + 0.28 * smoothstep(0.0, 0.6, abs(vX));
    gl_FragColor = vec4(col, 1.0);
  }
`;

/** Advances the ribbon by one frame. */
function step(m: RibbonMotion, dt: number, aspect: number, reduce: boolean) {
  const width = THREE.MathUtils.clamp(1.1 / aspect, 0.46, 1.2);
  if (width !== m.width) {
    // Keep the same card in the middle when the window changes shape.
    m.at = (m.at / m.width) * width;
    m.goal = (m.goal / m.width) * width;
    m.width = width;
  }
  if (reduce) {
    m.at = m.goal;
    m.speed = 0;
    return;
  }
  if (performance.now() - m.touched > 2400) m.goal += dt * 0.045;
  m.goal += scrollState.velocity * dt * 0.02;
  const before = m.at;
  m.at += (m.goal - m.at) * (1 - Math.exp(-dt * 6));
  const now = Math.abs(m.at - before) / Math.max(dt, 0.001);
  m.speed += (Math.min(1, now * 0.5) - m.speed) * Math.min(1, dt * 8);
}

const U = (mat: THREE.ShaderMaterial) => mat.uniforms;

function Cards({ urls, motion, reduce, onActive }: { urls: string[]; motion: RibbonMotion; reduce: boolean; onActive: (i: number) => void }) {
  const textures = useTexture(urls);
  const last = useRef(-1);
  const geometry = useMemo(() => new THREE.PlaneGeometry(1, 1, 28, 1), []);
  const materials = useMemo(
    () =>
      textures.map(
        (map) =>
          new THREE.ShaderMaterial({
            vertexShader: VERT,
            fragmentShader: FRAG,
            side: THREE.DoubleSide,
            depthTest: false,
            uniforms: {
              uMap: { value: map },
              uS: { value: 9 },
              uW: { value: 0.5 },
              uFit: { value: 1 },
              uSpeed: { value: 0 },
              uTime: { value: 0 },
            },
          }),
      ),
    [textures],
  );
  useEffect(
    () => () => {
      geometry.dispose();
      materials.forEach((m) => m.dispose());
    },
    [geometry, materials],
  );

  useFrame(({ size, clock }, dt) => {
    const aspect = size.width / size.height;
    step(motion, Math.min(dt, 0.05), aspect, reduce);
    const total = materials.length * motion.width;
    materials.forEach((mat, i) => {
      const u = U(mat);
      const s = mod(i * motion.width - motion.at + total / 2, total) - total / 2;
      const x = ribbonX(s);
      const w = motion.width * (0.62 + 1.14 * s * s);
      const h = 2 * (0.36 + 0.5 * Math.min(Math.abs(x), 1.3) ** 1.7);
      u.uS.value = s;
      u.uW.value = motion.width;
      u.uFit.value = ((w / h) * aspect) / (4 / 3);
      u.uSpeed.value = motion.speed;
      u.uTime.value = reduce ? 0 : clock.elapsedTime;
    });
    const now = ribbonIndex(motion);
    if (now !== last.current) {
      last.current = now;
      onActive(now);
    }
  });

  return materials.map((mat, i) => <mesh key={i} geometry={geometry} material={mat} frustumCulled={false} />);
}

export default function RibbonScene(props: {
  urls: string[];
  motion: RibbonMotion;
  reduce: boolean;
  active: boolean;
  onActive: (i: number) => void;
}) {
  return (
    <Canvas frameloop={props.active ? "always" : "never"} dpr={[1, 1.5]} gl={{ antialias: true, alpha: true }} aria-hidden>
      <Suspense fallback={null}>
        <Cards urls={props.urls} motion={props.motion} reduce={props.reduce} onActive={props.onActive} />
      </Suspense>
    </Canvas>
  );
}
