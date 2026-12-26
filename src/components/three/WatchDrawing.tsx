"use client";

import { useLayoutEffect, useRef } from "react";
import { useTexture } from "@react-three/drei";
import * as THREE from "three";
import { SHEET } from "@/lib/flight";

/*
 * The giant watch of the archipelago as a line drawing with a lit dial. The home page draws it at the end
 * of the flight and the Watch faces page shows it, so both must use this one model. Every colour is
 * opaque: see-through lines would come out differently in the two pictures.
 */

const DIAL = "/work/tiny-reef-dial.webp";

/* ---------- Where the watch parks on its page ---------- */

export const FOV = 35;
/** Across the bezel. */
const ACROSS = 0.67;
const TAN = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
export const PARKED = new THREE.Euler(0.1, -0.42, 0.03);

/**
 * Position of the watch seen from the camera. The screen is `width` by `height` pixels. The canvas can be
 * taller than the screen (`canvasHeight`) when the home page needs more room.
 */
export function parkingPlace(out: THREE.Vector3, width: number, height: number, canvasHeight = height) {
  const upright = width <= height;
  const column = Math.min(width, 1400);
  const size = upright ? Math.min(width * 0.6, height * 0.26) : Math.min(height * 0.47, column * 0.34);
  const x = upright ? width / 2 : width / 2 + column * 0.25;
  const y = upright ? height * 0.315 : height * 0.52;
  const unit = ACROSS / size;
  return out.set((x - width / 2) * unit, (canvasHeight / 2 - y) * unit, (-canvasHeight * unit) / (2 * TAN));
}

/* ---------- Shapes. Made once, when this file is first loaded. ---------- */

type Drawn = { fill: THREE.BufferGeometry; lines: THREE.BufferGeometry };
const outlined = (fill: THREE.BufferGeometry): Drawn => ({ fill, lines: new THREE.EdgesGeometry(fill, 24) });
const cut = (shape: THREE.Shape, depth: number) => outlined(new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 48 }));

function ring(outer: number, inner: number, depth: number) {
  const shape = new THREE.Shape();
  shape.absarc(0, 0, outer, 0, Math.PI * 2, false);
  const hole = new THREE.Path();
  hole.absarc(0, 0, inner, 0, Math.PI * 2, true);
  shape.holes.push(hole);
  return cut(shape, depth);
}

function marks(count: number, every: number, outer: number, short: number, long: number) {
  return new THREE.BufferGeometry().setFromPoints(
    Array.from({ length: count }, (_, i) => i).flatMap((i) => {
      const a = (i / count) * Math.PI * 2;
      const inner = outer - (i % every ? short : long);
      return [new THREE.Vector3(Math.sin(a) * outer, Math.cos(a) * outer, 0), new THREE.Vector3(Math.sin(a) * inner, Math.cos(a) * inner, 0)];
    }),
  );
}

/** One link of the strap, hinged at its lower edge. The last one is rounded off. */
function link(from: number, to: number, height: number, slot: boolean, last = false) {
  const s = new THREE.Shape();
  s.moveTo(-from, 0);
  s.lineTo(from, 0);
  if (last) {
    s.lineTo(to, height * 0.4);
    s.absarc(0, height * 0.4, to, 0, Math.PI, false);
  } else {
    s.lineTo(to, height);
    s.lineTo(-to, height);
  }
  s.closePath();
  if (slot) {
    const h = new THREE.Path();
    const w = to * 0.42;
    const y = height * 0.5;
    h.absarc(-w, y, 0.012, Math.PI / 2, (Math.PI * 3) / 2, false);
    h.absarc(w, y, 0.012, -Math.PI / 2, Math.PI / 2, false);
    h.closePath();
    s.holes.push(h);
  }
  return cut(s, 0.035);
}

/** The photo shows the case too: the lens only takes the lit part of it. */
function lens(radius: number) {
  const g = new THREE.CircleGeometry(radius, 64);
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.5 + (uv.getX(i) - 0.5) * 0.884, 0.5 + (uv.getY(i) - 0.5) * 0.884);
  return g;
}

const LINK = 0.086;
const G = {
  body: outlined(new THREE.CylinderGeometry(0.315, 0.29, 0.1, 64).rotateX(Math.PI / 2)),
  bezel: ring(0.335, 0.272, 0.03),
  step: ring(0.272, 0.26, 0.012),
  bezelMarks: marks(60, 5, 0.329, 0.016, 0.038),
  dial: lens(0.262),
  lug: outlined(new THREE.BoxGeometry(0.05, 0.13, 0.07)),
  pusher: outlined(new THREE.BoxGeometry(0.056, 0.026, 0.042)),
  pusherNeck: outlined(new THREE.BoxGeometry(0.03, 0.05, 0.024)),
  links: [link(0.142, 0.14, LINK, false), link(0.14, 0.134, LINK, true), link(0.134, 0.127, LINK, true), link(0.127, 0.12, LINK, true), link(0.12, 0.115, LINK, false, true)],
};

/** Ink of a given strength on this paper, mixed beforehand. */
const ink = (strength: number) => {
  const paper = new THREE.Color().setStyle(SHEET.paper, THREE.LinearSRGBColorSpace);
  const full = new THREE.Color().setStyle(SHEET.ink, THREE.LinearSRGBColorSpace);
  return `#${paper.lerp(full, strength).getHexString(THREE.LinearSRGBColorSpace)}`;
};
const PAPER = "#101218";
const STRONG = ink(0.86);
const SOFT = ink(0.5);
const GOLD = "#e9b44c";

function Solid({ shape, color = STRONG, ...props }: { shape: Drawn; color?: string } & Omit<React.ComponentProps<"group">, "color">) {
  return (
    <group {...props}>
      <mesh geometry={shape.fill}>
        <meshBasicMaterial color={PAPER} side={THREE.DoubleSide} polygonOffset polygonOffsetFactor={1} polygonOffsetUnits={1} />
      </mesh>
      <lineSegments geometry={shape.lines}>
        <lineBasicMaterial color={color} />
      </lineSegments>
    </group>
  );
}

/** Each link is hinged on the one before it, so the strap falls back behind the case. */
function Strap({ at = 0 }: { at?: number }) {
  if (at === G.links.length) return null;
  return (
    <group position={at ? [0, LINK, 0] : [0, 0.3, -0.02]} rotation-x={at ? -0.17 : -0.12}>
      <Solid shape={G.links[at]} color={SOFT} />
      <Strap at={at + 1} />
    </group>
  );
}

/** `layer` puts the drawing on its own camera layer, so a scene can keep it out of its normal picture. */
export function WatchDrawing({ layer = 0 }: { layer?: number }) {
  const root = useRef<THREE.Group>(null);
  const face = useTexture(DIAL, (t) => {
    t.colorSpace = THREE.SRGBColorSpace;
  });
  useLayoutEffect(() => {
    root.current?.traverse((o) => o.layers.set(layer));
  }, [layer]);

  return (
    <group ref={root}>
      <Strap />
      <group rotation-z={Math.PI}>
        <Strap />
      </group>
      {[1, -1].flatMap((x) => [1, -1].map((y) => <Solid key={`${x}${y}`} shape={G.lug} position={[x * 0.165, y * 0.285, 0]} />))}
      {[0.6, -0.6, 2.54, Math.PI, 3.74].map((a) => (
        <group key={a} rotation-z={a - Math.PI / 2}>
          <Solid shape={G.pusherNeck} color={SOFT} position={[0, 0.322, 0]} />
          <Solid shape={G.pusher} color={GOLD} position={[0, 0.36, 0]} />
        </group>
      ))}
      <Solid shape={G.body} />
      <Solid shape={G.bezel} position={[0, 0, 0.042]} />
      <lineSegments geometry={G.bezelMarks} position-z={0.0735}>
        <lineBasicMaterial color={SOFT} />
      </lineSegments>
      <Solid shape={G.step} color={GOLD} position={[0, 0, 0.046]} />
      <mesh geometry={G.dial} position-z={0.054}>
        <meshBasicMaterial map={face} />
      </mesh>
    </group>
  );
}
