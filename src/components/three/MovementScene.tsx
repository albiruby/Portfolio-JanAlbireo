"use client";

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";

export type PartId = "barrel" | "train" | "escapement" | "balance" | "hands";

/*
 * A hand-wound movement that really adds up. 18,000 beats an hour is five a second. Each beat lets the
 * 15-tooth escape wheel move half a tooth, and the tooth counts below turn that into one turn a minute
 * for the fourth wheel, one an hour for the centre wheel and one every six hours for the barrel.
 */
const BEATS = 5;
const TEETH = { barrel: 72, centrePinion: 12, centre: 80, thirdPinion: 10, third: 75, fourthPinion: 10, fourth: 80, escapePinion: 8 };
/** Tooth size per pair. Two wheels that touch must share it. */
const SIZE = { a: 0.034, b: 0.024, c: 0.022, d: 0.02 };
const ESCAPE_R = 0.42;
const BALANCE_R = 0.75;
const PLATE_R = 2.75;

type Spot = [x: number, y: number];
const rad = THREE.MathUtils.degToRad;
const from = ([x, y]: Spot, degrees: number, distance: number): Spot => [x + Math.cos(rad(degrees)) * distance, y + Math.sin(rad(degrees)) * distance];
const reach = (size: number, a: number, b: number) => (size * (a + b)) / 2;

/** Directions, in degrees, from one arbor to the next. */
const TO = { barrel: 100, third: -20, fourth: -115, escape: 190, fork: 165 };
const CENTRE: Spot = [0, 0];
const BARREL = from(CENTRE, TO.barrel, reach(SIZE.a, TEETH.barrel, TEETH.centrePinion));
const THIRD = from(CENTRE, TO.third, reach(SIZE.b, TEETH.centre, TEETH.thirdPinion));
const FOURTH = from(THIRD, TO.fourth, reach(SIZE.c, TEETH.third, TEETH.fourthPinion));
const ESCAPE = from(FOURTH, TO.escape, reach(SIZE.d, TEETH.fourth, TEETH.escapePinion));
const FORK = from(ESCAPE, TO.fork, 0.62);
const BALANCE = from(FORK, TO.fork, 0.75);

/** The angle of a wheel whose teeth sit in the gaps of the wheel that drives it. */
const mesh = (angle: number, teeth: number, other: number, degrees: number) =>
  rad(degrees) + Math.PI - Math.PI / other + ((rad(degrees) - angle) * teeth) / other;

/* ---------- Shapes. Made once, when this file is first loaded. ---------- */

/** Openings between the spokes of a wheel. */
function windows(shape: THREE.Shape, inner: number, outer: number, spokes: number) {
  const gap = (Math.PI * 2) / spokes;
  for (let i = 0; i < spokes; i++) {
    const hole = new THREE.Path();
    hole.absarc(0, 0, outer, i * gap + 0.1, (i + 1) * gap - 0.1, false);
    hole.absarc(0, 0, inner, (i + 1) * gap - 0.3, i * gap + 0.3, true);
    hole.closePath();
    shape.holes.push(hole);
  }
}

function polar(shape: THREE.Shape, points: [radius: number, angle: number][]) {
  points.forEach(([r, a], i) => shape[i ? "lineTo" : "moveTo"](Math.cos(a) * r, Math.sin(a) * r));
  shape.closePath();
}

function gear(teeth: number, size: number, spokes = 0) {
  const r = (teeth * size) / 2;
  const pitch = (Math.PI * 2) / teeth;
  const shape = new THREE.Shape();
  polar(
    shape,
    Array.from({ length: teeth }, (_, i) => i * pitch).flatMap((a): [number, number][] => [
      [r - size * 1.1, a - pitch * 0.3],
      [r + size * 0.85, a - pitch * 0.13],
      [r + size * 0.85, a + pitch * 0.13],
      [r - size * 1.1, a + pitch * 0.3],
    ]),
  );
  if (spokes) windows(shape, r * 0.26, r * 0.8, spokes);
  return shape;
}

function escapeWheel() {
  const pitch = (Math.PI * 2) / 15;
  const shape = new THREE.Shape();
  polar(
    shape,
    Array.from({ length: 15 }, (_, i) => i * pitch).flatMap((a): [number, number][] => [
      [ESCAPE_R * 0.74, a - pitch * 0.5],
      [ESCAPE_R, a - pitch * 0.06],
      [ESCAPE_R, a + pitch * 0.06],
      [ESCAPE_R * 0.74, a + pitch * 0.16],
    ]),
  );
  windows(shape, 0.1, ESCAPE_R * 0.6, 4);
  return shape;
}

function disc(r: number, inner = 0) {
  const shape = new THREE.Shape();
  shape.absarc(0, 0, r, 0, Math.PI * 2, false);
  if (inner) shape.holes.push(circle(0, 0, inner));
  return shape;
}
function circle(x: number, y: number, r: number) {
  const path = new THREE.Path();
  path.absarc(x, y, r, 0, Math.PI * 2, true);
  return path;
}

function balanceWheel() {
  const shape = disc(BALANCE_R);
  windows(shape, 0.14, BALANCE_R * 0.86, 3);
  return shape;
}

function plate() {
  const shape = disc(PLATE_R);
  for (const [x, y] of [CENTRE, BARREL, THIRD, FOURTH, ESCAPE, FORK, BALANCE]) shape.holes.push(circle(x, y, 0.09));
  return shape;
}

const polygon = (points: Spot[]) => new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
/** The pivot is at 0,0. Two pallets on the right catch the escape wheel, the fork on the left meets the balance. */
const forkShape = () =>
  polygon([
    [-0.52, 0.09], [-0.44, 0.035], [-0.05, 0.035], [0.2, 0.26], [0.3, 0.2], [0.24, 0.17], [0.06, 0],
    [0.24, -0.17], [0.3, -0.2], [0.2, -0.26], [-0.05, -0.035], [-0.44, -0.035], [-0.52, -0.09], [-0.46, 0],
  ]);
const hand = (length: number, width: number) => polygon([[-width, -length * 0.16], [width, -length * 0.16], [width * 0.35, length], [-width * 0.35, length]]);

type Drawn = { fill: THREE.BufferGeometry; lines: THREE.BufferGeometry };
const outlined = (fill: THREE.BufferGeometry): Drawn => ({ fill, lines: new THREE.EdgesGeometry(fill, 24) });
const cut = (shape: THREE.Shape, depth: number) => outlined(new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 40 }));
const rod = (r: number, length: number) => outlined(new THREE.CylinderGeometry(r, r, length, 18).rotateX(Math.PI / 2).translate(0, 0, length / 2));

function spiral(inner: number, outer: number, turns: number) {
  const n = turns * 48;
  return new THREE.BufferGeometry().setFromPoints(
    Array.from({ length: n * 2 }, (_, i) => {
      const k = Math.ceil(i / 2) / n;
      const r = inner + (outer - inner) * k;
      return new THREE.Vector3(Math.cos(k * turns * Math.PI * 2) * r, Math.sin(k * turns * Math.PI * 2) * r, 0);
    }),
  );
}

function ticks(count: number, long: number, outer: number, size: [short: number, long: number]) {
  return new THREE.BufferGeometry().setFromPoints(
    Array.from({ length: count }, (_, i) => (i / count) * Math.PI * 2).flatMap((a, i) => [
      new THREE.Vector3(Math.sin(a) * outer, Math.cos(a) * outer, 0),
      new THREE.Vector3(Math.sin(a) * (outer - size[i % long ? 0 : 1]), Math.cos(a) * (outer - size[i % long ? 0 : 1]), 0),
    ]),
  );
}

const G = {
  plate: cut(plate(), 0.08),
  barrel: cut(gear(TEETH.barrel, SIZE.a), 0.16),
  mainspring: spiral(0.16, 1, 8),
  centrePinion: cut(gear(TEETH.centrePinion, SIZE.a), 0.16),
  centre: cut(gear(TEETH.centre, SIZE.b, 5), 0.06),
  thirdPinion: cut(gear(TEETH.thirdPinion, SIZE.b), 0.12),
  third: cut(gear(TEETH.third, SIZE.c, 5), 0.06),
  fourthPinion: cut(gear(TEETH.fourthPinion, SIZE.c), 0.12),
  fourth: cut(gear(TEETH.fourth, SIZE.d, 5), 0.06),
  escapePinion: cut(gear(TEETH.escapePinion, SIZE.d), 0.12),
  escape: cut(escapeWheel(), 0.05),
  fork: cut(forkShape(), 0.05),
  balance: cut(balanceWheel(), 0.07),
  hairspring: spiral(0.09, 0.46, 6),
  arbor: rod(0.045, 0.62),
  dial: cut(disc(PLATE_R, 2.36), 0.05),
  dialTicks: ticks(60, 5, 2.7, [0.1, 0.24]),
  seconds: cut(disc(0.5, 0.42), 0.05),
  secondsTicks: ticks(12, 3, 0.42, [0.05, 0.1]),
  minuteHand: cut(hand(2.2, 0.06), 0.03),
  hourHand: cut(hand(1.45, 0.08), 0.03),
  secondHand: cut(hand(0.38, 0.025), 0.03),
};

/* ---------- The drawing style: paper-coloured solids with ink edges ---------- */

const PAPER = "#0d2858";
const INK = "#e8eef9";
const GOLD = "#e9b44c";
type Pen = { color: string; opacity: number };
const PenContext = createContext<Pen>({ color: INK, opacity: 0.7 });

function Solid({ shape, z = 0 }: { shape: Drawn; z?: number }) {
  const pen = useContext(PenContext);
  return (
    <group position-z={z}>
      <mesh geometry={shape.fill}>
        <meshBasicMaterial color={PAPER} polygonOffset polygonOffsetFactor={1} polygonOffsetUnits={1} />
      </mesh>
      <lineSegments geometry={shape.lines}>
        <lineBasicMaterial color={pen.color} transparent opacity={pen.opacity} />
      </lineSegments>
    </group>
  );
}

function Lines({ shape, z }: { shape: THREE.BufferGeometry; z: number }) {
  const pen = useContext(PenContext);
  return (
    <lineSegments geometry={shape} position-z={z}>
      <lineBasicMaterial color={pen.color} transparent opacity={pen.opacity} />
    </lineSegments>
  );
}

/** Heights of the layers when the watch is together, and how far each part travels when it is apart. */
const LAYER = { a: 0.05, b: 0.27, c: 0.45, d: 0.63, e: 0.81, balance: 0.98, dial: 1.18, hands: 1.28 };
const APART = { plate: -2.3, barrel: -1.6, centre: -0.95, third: -0.4, fourth: 0.15, escape: 0.65, fork: 0.95, balance: 1.5, dial: 2.15, hands: 2.6 };
type Piece = keyof typeof APART;

type Props = {
  /** 0 is a closed watch, 1 is fully apart. */
  apart: number;
  speed: number;
  picked: PartId;
  active: boolean;
  reduce: boolean;
  onPick: (id: PartId) => void;
};

/** Seconds since local midnight. */
function clock() {
  const now = new Date();
  return now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds() + now.getMilliseconds() / 1000;
}

function Part({ id, picked, onPick, children }: { id: PartId; picked: PartId; onPick: (id: PartId) => void; children: ReactNode }) {
  const on = id === picked;
  return (
    <PenContext.Provider value={on ? { color: GOLD, opacity: 1 } : { color: INK, opacity: 0.5 }}>
      <group
        onClick={(e) => {
          e.stopPropagation();
          // `delta` is how far the pointer travelled: a drag is not a click.
          if (e.delta < 7) onPick(id);
        }}
      >
        {children}
      </group>
    </PenContext.Provider>
  );
}

/** One arbor: the outer group slides when the watch comes apart, the inner one turns. */
function Arbor({ at, slide, turn, children }: { at: Spot; slide: Piece; turn: Turning; children: ReactNode }) {
  return (
    <group name={`slide-${slide}`} position={[at[0], at[1], 0]}>
      <group name={`turn-${turn}`}>{children}</group>
    </group>
  );
}

type Turning = "barrel" | "centre" | "third" | "fourth" | "escape" | "fork" | "balance" | "hour" | "minute" | "second" | "spring";

function Movement({ apart, speed, picked, reduce, onPick }: Omit<Props, "active">) {
  const el = useThree((s) => s.gl.domElement);
  const whole = useRef<THREE.Group>(null);
  const moving = useRef<THREE.Object3D[]>([]);
  const [start] = useState(clock);
  const run = useRef({ time: start, swing: start * BEATS, at: 0, apart: 0, yaw: 0, pitch: 0 });

  useEffect(() => {
    let last: { x: number; y: number } | null = null;
    const down = (e: PointerEvent) => {
      last = { x: e.clientX, y: e.clientY };
    };
    const move = (e: PointerEvent) => {
      if (!last) return;
      const r = run.current;
      r.yaw = THREE.MathUtils.clamp(r.yaw + (e.clientX - last.x) * 0.007, -0.9, 2);
      r.pitch = THREE.MathUtils.clamp(r.pitch + (e.clientY - last.y) * 0.005, -0.9, 0.7);
      last = { x: e.clientX, y: e.clientY };
    };
    const up = () => {
      last = null;
    };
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
  }, [el]);

  useFrame((_, delta) => {
    const r = run.current;
    const dt = Math.min(delta, 0.1);
    // Read from the clock, so the hands are still right after the scene was paused off screen.
    const now = performance.now();
    r.time += ((now - (r.at || now)) / 1000) * speed;
    r.at = now;
    // At high speed the balance would only flicker, so it keeps a pace the eye can follow.
    r.swing = speed > 1 ? r.swing + dt * BEATS : r.time * BEATS;
    r.apart = reduce ? apart : THREE.MathUtils.damp(r.apart, apart, 7, dt);

    // The escape wheel jumps at the start of each beat and then waits.
    const beat = r.time * BEATS;
    const jump = speed > 1 ? beat : Math.floor(beat) + THREE.MathUtils.smoothstep(beat % 1, 0, 0.28);
    const escape = (jump * Math.PI) / 15;
    const fourth = mesh(escape, TEETH.escapePinion, TEETH.fourth, TO.escape + 180);
    const third = mesh(fourth, TEETH.fourthPinion, TEETH.third, TO.fourth + 180);
    const centre = mesh(third, TEETH.thirdPinion, TEETH.centre, TO.third + 180);
    const barrel = mesh(centre, TEETH.centrePinion, TEETH.barrel, TO.barrel);
    const swing = Math.sin(Math.PI * (r.swing - 0.14));
    const shown = jump / BEATS;
    const angle: Record<Turning, number> = {
      escape, fourth, third, centre, barrel,
      balance: swing * 3.6,
      spring: swing * 0.5,
      fork: rad(TO.fork - 180) + THREE.MathUtils.clamp(swing * 4, -1, 1) * 0.11,
      second: -(shown / 60) * Math.PI * 2,
      minute: -(shown / 3600) * Math.PI * 2,
      hour: -(shown / 43200) * Math.PI * 2,
    };
    // Groups that move carry their job as a name, such as "turn-fourth" or "slide-dial".
    if (!moving.current.length)
      whole.current?.traverse((o) => {
        if (o.name) moving.current.push(o);
      });
    for (const o of moving.current) {
      const [job, id] = o.name.split("-");
      if (job === "slide") o.position.z = APART[id as Piece] * r.apart;
      else o.rotation.z = angle[id as Turning];
      if (id === "spring") o.scale.setScalar(1 + swing * 0.07);
    }
    const g = whole.current;
    if (!g) return;
    g.rotation.set(0.22 + r.pitch + r.apart * 0.1, -0.35 - r.apart * 0.6 + r.yaw, 0);
    g.scale.setScalar(1.16 - r.apart * 0.28);
  });

  const part = { picked, onPick };
  return (
    <group ref={whole}>
      <PenContext.Provider value={{ color: INK, opacity: 0.45 }}>
        <group name="slide-plate">
          <Solid shape={G.plate} z={-0.12} />
        </group>
      </PenContext.Provider>

      <Part id="barrel" {...part}>
        <Arbor at={BARREL} slide="barrel" turn="barrel">
          <Solid shape={G.barrel} z={LAYER.a} />
          <Lines shape={G.mainspring} z={LAYER.a + 0.165} />
        </Arbor>
      </Part>

      <Part id="train" {...part}>
        <Arbor at={CENTRE} slide="centre" turn="centre">
          <Solid shape={G.centrePinion} z={LAYER.a} />
          <Solid shape={G.arbor} z={LAYER.a} />
          <Solid shape={G.centre} z={LAYER.b} />
        </Arbor>
        <Arbor at={THIRD} slide="third" turn="third">
          <Solid shape={G.thirdPinion} z={LAYER.b - 0.03} />
          <Solid shape={G.arbor} z={LAYER.a} />
          <Solid shape={G.third} z={LAYER.c} />
        </Arbor>
        <Arbor at={FOURTH} slide="fourth" turn="fourth">
          <Solid shape={G.fourthPinion} z={LAYER.c - 0.03} />
          <Solid shape={G.arbor} z={LAYER.b} />
          <Solid shape={G.fourth} z={LAYER.d} />
        </Arbor>
      </Part>

      <Part id="escapement" {...part}>
        <Arbor at={ESCAPE} slide="escape" turn="escape">
          <Solid shape={G.escapePinion} z={LAYER.d - 0.03} />
          <Solid shape={G.escape} z={LAYER.e} />
        </Arbor>
        <Arbor at={FORK} slide="fork" turn="fork">
          <Solid shape={G.fork} z={LAYER.e} />
        </Arbor>
      </Part>

      <Part id="balance" {...part}>
        <Arbor at={BALANCE} slide="balance" turn="balance">
          <Solid shape={G.balance} z={LAYER.balance} />
        </Arbor>
        {/* The hairspring winds up instead of turning with the balance. */}
        <Arbor at={BALANCE} slide="balance" turn="spring">
          <Lines shape={G.hairspring} z={LAYER.balance + 0.1} />
        </Arbor>
      </Part>

      <Part id="hands" {...part}>
        <group name="slide-dial">
          <Solid shape={G.dial} z={LAYER.dial} />
          <Lines shape={G.dialTicks} z={LAYER.dial + 0.056} />
          <group position={[FOURTH[0], FOURTH[1], 0]}>
            <Solid shape={G.seconds} z={LAYER.dial} />
            <Lines shape={G.secondsTicks} z={LAYER.dial + 0.056} />
          </group>
        </group>
        <group name="slide-hands">
          <group name="turn-hour">
            <Solid shape={G.hourHand} z={LAYER.hands} />
          </group>
          <group name="turn-minute">
            <Solid shape={G.minuteHand} z={LAYER.hands + 0.06} />
          </group>
          <group position={[FOURTH[0], FOURTH[1], 0]}>
            <group name="turn-second">
              <Solid shape={G.secondHand} z={LAYER.hands} />
            </group>
          </group>
        </group>
      </Part>
    </group>
  );
}

export default function MovementScene({ active, ...props }: Props) {
  return (
    <Canvas flat dpr={[1, 2]} frameloop={active ? "always" : "never"} camera={{ position: [0, 0, 15], fov: 28, near: 1, far: 40 }} style={{ touchAction: "pan-y" }}>
      <Movement {...props} />
    </Canvas>
  );
}
