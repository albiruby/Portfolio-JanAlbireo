"use client";

import { useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";

export type VoxelShape = "island" | "watch" | "website" | "gamepad";
type Voxel = [x: number, y: number, z: number, color: string];

/* ---------- Four shapes, each a list of small cubes ---------- */

function island(): Voxel[] {
  const v: Voxel[] = [];
  const disc = (y: number, r: number, color: (x: number, z: number) => string) => {
    for (let x = -6; x <= 6; x++) for (let z = -6; z <= 6; z++) if (x * x + z * z <= r * r) v.push([x, y, z, color(x, z)]);
  };
  disc(0, 5.6, (x, z) => (x * x + z * z > 21 ? "#d9c08a" : (x + z) % 3 ? "#7fae6a" : "#6d9c5b"));
  disc(-1, 4.6, () => "#8a7256");
  disc(-2, 3.2, () => "#75604a");
  disc(-3, 2, () => "#665340");
  disc(-4, 1, () => "#584736");
  for (let y = 1; y <= 4; y++) v.push([-2, y, 1, "#8a6239"]);
  for (let x = -2; x <= 2; x++) for (let z = -2; z <= 2; z++) if (Math.abs(x) + Math.abs(z) <= 2) v.push([x - 2, 5, z + 1, "#5f9950"]);
  for (const [x, z] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) v.push([x - 2, 6, z + 1, "#76b463"]);
  for (let y = 1; y <= 6; y++) for (const [x, z] of [[2, -2], [3, -2], [2, -1], [3, -1]]) v.push([x, y, z, y % 4 < 2 ? "#d5533c" : "#f0ece2"]);
  for (const [x, z] of [[2, -2], [3, -2], [2, -1], [3, -1]]) v.push([x, 7, z, "#e9b44c"]);
  return v;
}

function watch(): Voxel[] {
  const v: Voxel[] = [];
  for (let x = -5; x <= 5; x++)
    for (let y = -5; y <= 5; y++) {
      const r = Math.hypot(x, y);
      if (r > 5.4) continue;
      v.push([x, y, 0, r > 4.4 ? "#b9bec6" : "#1d3157"]);
      if (r > 4.4) v.push([x, y, 1, "#d6dae0"]);
    }
  for (let i = 1; i <= 3; i++) v.push([0, i, 1, "#e9b44c"]);
  for (let i = 1; i <= 2; i++) v.push([i, -i + 1, 1, "#e9b44c"]);
  v.push([0, 0, 1, "#f0ece2"], [6, 0, 0, "#e9b44c"], [6, 2, 0, "#b9bec6"]);
  for (let y = 6; y <= 9; y++) for (let x = -2; x <= 2; x++) for (const s of [1, -1]) v.push([x, y * s, 0, "#56607a"]);
  return v;
}

function website(): Voxel[] {
  const v: Voxel[] = [];
  for (let x = -8; x <= 8; x++)
    for (let y = -5; y <= 6; y++) {
      const bar = y >= 5;
      const picture = x >= 1 && x <= 7 && y >= -3 && y <= 3;
      const line = x >= -7 && x <= -2 && (y === 3 || y === 2 || y === 0);
      const button = x >= -7 && x <= -4 && y === -3;
      v.push([x, y, 0, bar ? "#56607a" : picture ? (y < x / 2 - 2 ? "#6d9c5b" : "#7fb3d9") : "#e8e6e0"]);
      if (line) v.push([x, y, 1, "#1d3157"]);
      if (button) v.push([x, y, 1, "#e9b44c"]);
    }
  v.push([-7, 6, 1, "#d5533c"], [-5, 6, 1, "#e9b44c"], [-3, 6, 1, "#76b463"], [5, 2, 1, "#f0ece2"]);
  return v;
}

function gamepad(): Voxel[] {
  const v: Voxel[] = [];
  for (let x = -8; x <= 8; x++)
    for (let y = -5; y <= 3; y++) {
      const body = Math.abs(x) <= 7 && y >= -2 && y <= 3;
      const grip = Math.abs(x) >= 5 && y < -1 && y >= -5 + (Math.abs(x) === 8 ? 1 : 0);
      if (!body && !grip) continue;
      v.push([x, y, 0, "#e8e6e0"], [x, y, -1, "#b9bec6"]);
    }
  for (const [x, y] of [[-5, 1], [-4, 1], [-3, 1], [-4, 2], [-4, 0]]) v.push([x, y, 1, "#3c4250"]);
  v.push([4, 2, 1, "#e9b44c"], [3, 1, 1, "#7fb3d9"], [5, 1, 1, "#d5533c"], [4, 0, 1, "#76b463"], [-1, 1, 1, "#3c4250"], [1, 1, 1, "#3c4250"]);
  return v;
}

const SHAPES: Record<VoxelShape, Voxel[]> = { island: island(), watch: watch(), website: website(), gamepad: gamepad() };
/** Evens out how much of the stage each shape fills. */
const SCALE: Record<VoxelShape, number> = { island: 1.4, watch: 1, website: 1.15, gamepad: 1.15 };
const COUNT = Math.max(...Object.values(SHAPES).map((s) => s.length));
const noise = (n: number) => {
  const s = Math.sin(n * 91.7) * 43758.5453;
  return s - Math.floor(s);
};

type State = {
  pos: Float32Array;
  vel: Float32Array;
  goal: Float32Array;
  size: Float32Array;
  goalSize: Float32Array;
  color: Float32Array;
  tint: Float32Array;
  wait: Float32Array;
  spin: number;
  drag: boolean;
};

/** A loose swarm around the stage, before anything is built. */
function create(): State {
  const pos = new Float32Array(COUNT * 3);
  for (let i = 0; i < COUNT; i++) {
    const a = noise(i) * Math.PI * 2;
    const r = 11 + noise(i + 0.3) * 16;
    pos[i * 3] = Math.cos(a) * r;
    pos[i * 3 + 1] = (noise(i + 0.6) - 0.5) * 20;
    pos[i * 3 + 2] = Math.sin(a) * r * 0.6;
  }
  const three = () => new Float32Array(COUNT * 3);
  const one = () => new Float32Array(COUNT);
  return { pos, vel: three(), goal: three(), color: three(), tint: three(), size: one(), goalSize: one(), wait: one(), spin: 0.5, drag: false };
}

const tmp = new THREE.Color();
const mat = new THREE.Matrix4();

/** Sends every cube to its place in the next shape. Cubes it does not need shrink away. */
function aim(s: State, shape: VoxelShape, reduce: boolean) {
  const list = SHAPES[shape];
  for (let i = 0; i < COUNT; i++) {
    const v = list[i % list.length];
    s.goal.set([v[0], v[1], v[2]], i * 3);
    s.goalSize[i] = i < list.length ? 0.94 : 0;
    tmp.set(v[3]);
    s.tint.set([tmp.r, tmp.g, tmp.b], i * 3);
    // Cubes settle from the bottom up, so the shape is built rather than faded in.
    s.wait[i] = reduce ? 0 : (v[1] + 10) * 0.035 + noise(i) * 0.25;
    if (reduce) {
      s.pos.set([v[0], v[1], v[2]], i * 3);
      s.color.set([tmp.r, tmp.g, tmp.b], i * 3);
      s.size[i] = s.goalSize[i];
    } else {
      for (let k = 0; k < 3; k++) s.vel[i * 3 + k] += (noise(i * 3 + k) - 0.5) * 26;
    }
  }
}

function simulate(s: State, dt: number, push: THREE.Vector3 | null, reduce: boolean) {
  if (reduce) return;
  const { pos, vel, goal } = s;
  const reach = 3.4;
  for (let i = 0; i < COUNT; i++) {
    const j = i * 3;
    if (s.wait[i] > 0) s.wait[i] -= dt;
    const loose = s.wait[i] > 0;
    const pull = loose ? 3 : 46;
    const drag = Math.exp(-dt * (loose ? 2 : 8.5));
    let fx = 0;
    let fy = 0;
    let fz = 0;
    if (push) {
      const dx = pos[j] - push.x;
      const dy = pos[j + 1] - push.y;
      const dz = pos[j + 2] - push.z;
      const d = Math.hypot(dx, dy, dz) + 0.001;
      const f = d < reach ? (1 - d / reach) * 190 : 0;
      fx = (dx / d) * f;
      fy = (dy / d) * f;
      fz = (dz / d) * f;
    }
    vel[j] = (vel[j] + ((goal[j] - pos[j]) * pull + fx) * dt) * drag;
    vel[j + 1] = (vel[j + 1] + ((goal[j + 1] - pos[j + 1]) * pull + fy) * dt) * drag;
    vel[j + 2] = (vel[j + 2] + ((goal[j + 2] - pos[j + 2]) * pull + fz) * dt) * drag;
    for (let k = 0; k < 3; k++) {
      pos[j + k] += vel[j + k] * dt;
      s.color[j + k] += (s.tint[j + k] - s.color[j + k]) * Math.min(1, dt * 5);
    }
    s.size[i] += (s.goalSize[i] - s.size[i]) * Math.min(1, dt * 6);
  }
}

function draw(s: State, mesh: THREE.InstancedMesh) {
  const { pos } = s;
  for (let i = 0; i < COUNT; i++) {
    const j = i * 3;
    const size = s.size[i];
    mat.makeScale(size, size, size).setPosition(pos[j], pos[j + 1], pos[j + 2]);
    mesh.setMatrixAt(i, mat);
    mesh.setColorAt(i, tmp.setRGB(s.color[j], s.color[j + 1], s.color[j + 2]));
  }
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
}

function grab(s: State, on: boolean) {
  s.drag = on;
}
function turn(s: State, by: number) {
  s.spin += by;
}

const plane = new THREE.Plane();
const spot = new THREE.Vector3();

function Voxels({ shape, reduce }: { shape: VoxelShape; reduce: boolean }) {
  const group = useRef<THREE.Group>(null);
  const mesh = useRef<THREE.InstancedMesh>(null);
  const state = useMemo(() => create(), []);
  const inside = useRef(false);
  const el = useThree((s) => s.gl.domElement);
  const ratio = useThree((s) => s.size.width / s.size.height);

  useEffect(() => aim(state, shape, reduce), [state, shape, reduce]);

  // Drag turns the shape; the mouse alone pushes cubes out of the way.
  useEffect(() => {
    let x = 0;
    const down = (e: PointerEvent) => {
      x = e.clientX;
      grab(state, true);
    };
    const move = (e: PointerEvent) => {
      inside.current = e.target === el && e.pointerType === "mouse";
      if (!state.drag) return;
      turn(state, (e.clientX - x) * 0.008);
      x = e.clientX;
    };
    const up = () => grab(state, false);
    el.addEventListener("pointerdown", down);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    return () => {
      el.removeEventListener("pointerdown", down);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
  }, [el, state]);

  useFrame(({ camera, pointer, raycaster, clock }, delta) => {
    const g = group.current;
    const m = mesh.current;
    if (!g || !m) return;
    g.rotation.y = state.spin + (reduce ? 0 : Math.sin(clock.elapsedTime * 0.35) * 0.16);
    const scale = SCALE[shape] * Math.min(1, ratio * 0.82);
    g.scale.setScalar(reduce ? scale : THREE.MathUtils.damp(g.scale.x, scale, 4, Math.min(delta, 0.25)));
    g.updateMatrixWorld();
    let push: THREE.Vector3 | null = null;
    if (inside.current && !state.drag && !reduce) {
      raycaster.setFromCamera(pointer, camera);
      plane.setFromNormalAndCoplanarPoint(camera.getWorldDirection(spot).negate(), g.position);
      if (raycaster.ray.intersectPlane(plane, spot)) push = g.worldToLocal(spot);
    }
    // Slow frames are split into small steps, so the shapes build at the same pace everywhere.
    const time = Math.min(delta, 0.25);
    const steps = Math.ceil(time / 0.034);
    for (let i = 0; i < steps; i++) simulate(state, time / steps, push, reduce);
    draw(state, m);
  });

  return (
    <group ref={group}>
      <instancedMesh ref={mesh} args={[undefined, undefined, COUNT]} frustumCulled={false}>
        <boxGeometry />
        <meshLambertMaterial />
      </instancedMesh>
    </group>
  );
}

/** Small cubes that build one of four shapes out of a loose swarm. */
export default function VoxelScene({ shape, active, reduce }: { shape: VoxelShape; active: boolean; reduce: boolean }) {
  return (
    <Canvas
      flat
      dpr={[1, 1.75]}
      frameloop={active ? "always" : "never"}
      camera={{ position: [0, 9, 34], fov: 34 }}
      onCreated={({ camera }) => camera.lookAt(0, 0.6, 0)}
      style={{ touchAction: "pan-y" }}
    >
      <ambientLight intensity={1.5} />
      <directionalLight position={[6, 12, 9]} intensity={2.4} />
      <directionalLight position={[-9, 3, 2]} intensity={0.7} color="#7fb3ff" />
      <Voxels shape={shape} reduce={reduce} />
    </Canvas>
  );
}
