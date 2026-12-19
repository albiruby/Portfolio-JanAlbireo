"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import type { Look } from "../craft/WorldDemo";
import type { Island } from "./island";

const VERT = `
attribute vec4 paint;
attribute vec4 edge;
varying vec3 vPos, vN, vEdge;
varying vec4 vPaint;
varying float vDepth;
void main(){
  vPos = position;
  vN = mat3(modelMatrix) * normal;
  vPaint = paint;
  vEdge = edge.xyz;
  vec4 mv = modelViewMatrix * vec4(position, 1.);
  vDepth = -mv.z;
  gl_Position = projectionMatrix * mv;
}`;

// One mesh, three materials. A noisy front climbs the model and swaps one look for the next.
const FRAG = `
uniform float uFrom, uTo, uT;
uniform vec2 uSpan, uDepth;
uniform vec3 uPaper, uLine, uGold;
varying vec3 vPos, vN, vEdge;
varying vec4 vPaint;
varying float vDepth;

float hash(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
float noise(vec3 p){
  vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  vec4 a = vec4(hash(i), hash(i + vec3(1,0,0)), hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)));
  vec4 b = vec4(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)));
  vec4 m = mix(a, b, f.z); vec2 n = mix(m.xy, m.zw, f.y); return mix(n.x, n.y, f.x);
}

vec3 look(float id, vec3 n, float line){
  float open = vPaint.a;
  float sun = max(dot(n, normalize(vec3(-.55, .75, .6))), 0.);
  float sky = .5 + .5 * n.y;
  if (id < .5) {
    float near = 1. - smoothstep(uDepth.x, uDepth.y, vDepth);
    return mix(uPaper, uLine, line * mix(.16, .8, near));
  }
  if (id < 1.5) {
    float l = (.16 + .34 * sky) * mix(.25, 1., open) + .62 * sun * mix(.55, 1., open);
    return pow(vec3(.80, .77, .73) * l, vec3(1. / 2.2));
  }
  vec3 base = pow(vPaint.rgb, vec3(2.2));
  vec3 l = vec3(.42, .58, .85) * sky * .62 * mix(.2, 1., open) + vec3(1.35, 1.12, .82) * sun * mix(.5, 1., open) + vec3(.06, .05, .05);
  return pow(base * l, vec3(1. / 2.2));
}

void main(){
  vec3 n = normalize(gl_FrontFacing ? vN : -vN);
  vec3 s = smoothstep(vec3(0.), fwidth(vEdge) * 1.1, vEdge);
  float line = 1. - min(min(s.x, s.y), s.z);
  float h = (vPos.y - uSpan.x) / (uSpan.y - uSpan.x);
  float front = uT * 1.5 - h - noise(vPos * .9) * .26;
  vec3 col = look(front > 0. ? uTo : uFrom, n, line);
  float glow = uT < 1. ? 1. - smoothstep(0., .035, abs(front)) : 0.;
  gl_FragColor = vec4(mix(col, uGold, glow), 1.);
}`;

const ID: Record<Look, number> = { wire: 0, clay: 1, color: 2 };

type Pose = { yaw: number; pitch: number; toYaw: number; toPitch: number; held: boolean };
type Fade = { from: number; to: number; t: number };

function aim(f: Fade, to: number, reduce: boolean) {
  if (to === f.to) return;
  f.from = f.to;
  f.to = to;
  f.t = reduce ? 1 : 0;
}
function drag(p: Pose, dx: number, dy: number) {
  p.toYaw += dx * 0.008;
  p.toPitch = THREE.MathUtils.clamp(p.toPitch + dy * 0.005, -0.25, 0.75);
}
function hold(p: Pose, on: boolean) {
  p.held = on;
}
function advance(p: Pose, f: Fade, dt: number, reduce: boolean) {
  if (!reduce && !p.held) p.toYaw += dt * 0.14;
  const k = reduce ? 1 : 1 - Math.exp(-dt * 8);
  p.yaw += (p.toYaw - p.yaw) * k;
  p.pitch += (p.toPitch - p.pitch) * k;
  f.t = Math.min(1, f.t + dt / 1.5);
}

function Model({ island, look, reduce }: { island: Island; look: Look; reduce: boolean }) {
  const group = useRef<THREE.Group>(null);
  const shader = useRef<THREE.ShaderMaterial>(null);
  const el = useThree((s) => s.gl.domElement);
  const invalidate = useThree((s) => s.invalidate);
  const [pose] = useState<Pose>(() => ({ yaw: -0.5, pitch: 0, toYaw: -0.1, toPitch: 0, held: false }));
  const [fade] = useState<Fade>(() => ({ from: ID[look], to: ID[look], t: 1 }));
  const uniforms = useMemo(
    () => ({
      uFrom: { value: 0 },
      uTo: { value: 0 },
      uT: { value: 1 },
      uSpan: { value: new THREE.Vector2(island.low, island.high) },
      uDepth: { value: new THREE.Vector2(40, 62) },
      // Plain sRGB values: the shader writes to the canvas without a colour transform.
      uPaper: { value: new THREE.Vector3(14, 16, 21).divideScalar(255) },
      uLine: { value: new THREE.Vector3(236, 235, 230).divideScalar(255) },
      uGold: { value: new THREE.Vector3(233, 180, 76).divideScalar(255) },
    }),
    [island],
  );

  useEffect(() => {
    aim(fade, ID[look], reduce);
    invalidate();
  }, [fade, look, reduce, invalidate]);

  useEffect(() => {
    let x = 0;
    let y = 0;
    const down = (e: PointerEvent) => {
      x = e.clientX;
      y = e.clientY;
      hold(pose, true);
      if (e.isTrusted) el.setPointerCapture(e.pointerId);
    };
    const move = (e: PointerEvent) => {
      if (!pose.held) return;
      drag(pose, e.clientX - x, e.clientY - y);
      x = e.clientX;
      y = e.clientY;
      invalidate();
    };
    const up = () => hold(pose, false);
    el.addEventListener("pointerdown", down);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
    return () => {
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up);
      el.removeEventListener("pointercancel", up);
    };
  }, [el, pose, invalidate]);

  useFrame((_, delta) => {
    const u = shader.current?.uniforms;
    if (!group.current || !u) return;
    advance(pose, fade, Math.min(delta, 0.25), reduce);
    group.current.rotation.set(pose.pitch, pose.yaw, 0);
    u.uFrom.value = fade.from;
    u.uTo.value = fade.to;
    u.uT.value = fade.t;
  });

  return (
    <group ref={group}>
      <mesh geometry={island.geometry} position={[0, -0.6, 0]} frustumCulled={false}>
        <shaderMaterial ref={shader} vertexShader={VERT} fragmentShader={FRAG} uniforms={uniforms} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}

export default function IslandScene({ island, look, active, reduce }: { island: Island; look: Look; active: boolean; reduce: boolean }) {
  return (
    <Canvas
      flat
      dpr={[1, 1.75]}
      frameloop={!active ? "never" : reduce ? "demand" : "always"}
      camera={{ position: [0, 23, 45], fov: 30, near: 10, far: 100 }}
      onCreated={({ camera }) => camera.lookAt(0, 0, 0)}
      style={{ touchAction: "pan-y" }}
    >
      <Model island={island} look={look} reduce={reduce} />
    </Canvas>
  );
}
