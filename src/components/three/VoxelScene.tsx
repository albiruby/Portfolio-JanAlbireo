"use client";

import { useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { MOST, type Build } from "./voxels";

const COUNT = MOST;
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
function aim(s: State, { voxels: list }: Build, reduce: boolean) {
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

function Voxels({ build, reduce }: { build: Build; reduce: boolean }) {
  const group = useRef<THREE.Group>(null);
  const mesh = useRef<THREE.InstancedMesh>(null);
  const state = useMemo(() => create(), []);
  const inside = useRef(false);
  const el = useThree((s) => s.gl.domElement);
  const ratio = useThree((s) => s.size.width / s.size.height);

  useEffect(() => aim(state, build, reduce), [state, build, reduce]);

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
    const scale = build.scale * Math.min(1, ratio * 0.82);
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

/** Small cubes that build any shape out of a loose swarm. */
export default function VoxelScene({ build, active, reduce }: { build: Build; active: boolean; reduce: boolean }) {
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
      <Voxels build={build} reduce={reduce} />
    </Canvas>
  );
}
