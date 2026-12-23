import * as THREE from "three";

/*
  One swan, made of three tubes: body with neck and beak, and two wings. Every tube is a row of rings.
  The rings are moved here, the surface between them is drawn on the graphics card (see swanShaders.ts).
*/

export const STEPS = [
  { id: "model", label: "Modelling", seconds: 8, pose: 0.97, text: "It starts as a box. Faces are pulled out one at a time until the box has a tail, a neck and two wings." },
  { id: "sculpt", label: "Sculpting", seconds: 7, pose: 1, text: "The mesh is divided into smaller faces and smoothed, then a brush presses the feathers into it like clay." },
  { id: "unwrap", label: "UV unwrap", seconds: 6, pose: 0.6, text: "The surface is cut along a seam and laid flat, so a picture can be painted on it. The checks show any stretching." },
  { id: "texture", label: "Texturing", seconds: 6, pose: 0.99, text: "Colour goes on: white feathers, an orange beak, a black mask and an eye." },
  { id: "rig", label: "Rigging", seconds: 5, pose: 0.62, text: "Bones go inside. Red shows the part that follows a bone closely, blue shows what stays still." },
  { id: "animate", label: "Animating", seconds: 8, pose: 0.46, text: "The bones are posed over time. The dotted paths trace where the head and the wing tips travel." },
  { id: "light", label: "Lighting", seconds: 5, pose: 1, text: "The work light goes off. A gold key light, a soft fill and a blue rim light come on one by one." },
  { id: "render", label: "Rendering", seconds: 7, pose: 1, text: "The final picture is worked out tile by tile, with water, reflections and sky." },
] as const;
export const TOTAL = STEPS.reduce((n, s) => n + s.seconds, 0);

/** Where the show is: which step, and how far into it. Lives outside React because it moves every frame. */
export class Timeline {
  step = 0;
  t = 0;
  playing = false;
  get at() {
    let before = 0;
    for (let i = 0; i < this.step; i++) before += STEPS[i].seconds;
    return (before + this.t * STEPS[this.step].seconds) / TOTAL;
  }
  seek(at: number) {
    let left = Math.min(1, Math.max(0, at)) * TOTAL;
    let i = 0;
    while (i < STEPS.length - 1 && left >= STEPS[i].seconds) left -= STEPS[i++].seconds;
    this.step = i;
    this.t = Math.min(1, left / STEPS[i].seconds);
  }
  jump(step: number, t: number) {
    this.step = step;
    this.t = t;
  }
  play(on: boolean) {
    this.playing = on;
  }
  advance(dt: number) {
    if (!this.playing) return;
    this.t += dt / STEPS[this.step].seconds;
    if (this.t < 1) return;
    if (this.step === STEPS.length - 1) {
      this.t = 1;
      this.playing = false;
    } else {
      this.step++;
      this.t = 0;
    }
  }
}

/* ---------- Rings ---------- */

/** Fine rings between two hand-placed ones. */
export const FINE = 8;
export const SIDES = 48;
/** Sides of the first rough mesh. */
export const ROUGH = 8;

/** centre x, y, z, then half height and half width */
type Ring = readonly [number, number, number, number, number];
const BODY: Ring[] = [
  [-2.42, 0.86, 0, 0, 0],
  [-2.34, 0.82, 0, 0.05, 0.12],
  [-1.9, 0.64, 0, 0.22, 0.36],
  [-1.2, 0.5, 0, 0.5, 0.66],
  [-0.4, 0.44, 0, 0.64, 0.8],
  [0.4, 0.47, 0, 0.62, 0.75],
  [0.95, 0.64, 0, 0.46, 0.5],
  [1.28, 0.98, 0, 0.29, 0.29],
  [1.36, 1.42, 0, 0.195, 0.185],
  [1.22, 1.86, 0, 0.155, 0.145],
  [1.06, 2.28, 0, 0.14, 0.13],
  [1.12, 2.7, 0, 0.14, 0.13],
  [1.36, 2.96, 0, 0.165, 0.145],
  [1.64, 2.94, 0, 0.165, 0.14],
  [1.86, 2.82, 0, 0.1, 0.092],
  [2.08, 2.71, 0, 0.06, 0.078],
  [2.24, 2.63, 0, 0.03, 0.05],
  [2.29, 2.6, 0, 0, 0],
];
const WING: Ring[] = [
  [0.86, 0.7, 0.44, 0, 0],
  [0.76, 0.74, 0.5, 0.14, 0.07],
  [0.42, 0.84, 0.66, 0.37, 0.12],
  [-0.05, 0.9, 0.74, 0.46, 0.12],
  [-0.6, 0.92, 0.72, 0.45, 0.1],
  [-1.15, 0.96, 0.6, 0.36, 0.075],
  [-1.7, 1.06, 0.44, 0.23, 0.05],
  [-2.15, 1.2, 0.3, 0.1, 0.03],
  [-2.36, 1.28, 0.24, 0, 0],
];
/** The same wing held open. Its width now runs along the body. */
const OPEN: readonly [number, number, number][] = [
  [0.62, 0.72, 0.4],
  [0.56, 0.78, 0.52],
  [0.42, 0.98, 0.95],
  [0.3, 1.16, 1.42],
  [0.16, 1.28, 1.95],
  [-0.04, 1.34, 2.45],
  [-0.3, 1.34, 2.92],
  [-0.58, 1.28, 3.28],
  [-0.7, 1.25, 3.42],
];
const PARTS = [
  { rings: BODY, side: 0 },
  { rings: WING, side: 1 },
  { rings: WING, side: -1 },
];
export const WIDTH = (BODY.length - 1) * FINE + 1;
export const ROWS = PARTS.length * 3;

/** Where the first box sits, as ring numbers of the body. */
const SEED = [4, 5];
/** Rings the bones run through. */
const BONES = [
  [3, 5, 6, 7, 8, 9, 10, 11, 12, 14],
  [1, 3, 5, 7],
  [1, 3, 5, 7],
];
export const BONE_COUNT = BONES.reduce((n, b) => n + b.length - 1, 0);

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const ramp = (a: number, b: number, v: number) => {
  const k = clamp((v - a) / (b - a));
  return k * k * (3 - 2 * k);
};

type Frame = { c: THREE.Vector3; u: THREE.Vector3; s: THREE.Vector3 };
const frame = (): Frame => ({ c: new THREE.Vector3(), u: new THREE.Vector3(), s: new THREE.Vector3() });
const t0 = new THREE.Vector3();
const t1 = new THREE.Vector3();
const X = new THREE.Vector3(1, 0, 0);

/** The turn of the neck at each ring, added up from the chest to the beak. */
function bend(out: Frame[], turn: (i: number) => number, sway: (i: number) => number) {
  for (let joint = 6; joint <= 13; joint++) {
    const a = turn(joint);
    const b = sway(joint);
    const pivot = t0.copy(out[joint].c);
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, b, a));
    for (let i = joint + 1; i < out.length; i++) {
      out[i].c.sub(pivot).applyQuaternion(q).add(pivot);
      out[i].u.applyQuaternion(q);
      out[i].s.applyQuaternion(q);
    }
  }
}

export type Pose = {
  /** 0 to 1: how much of the mesh has been pulled out of the box. */
  build: number;
  /** Seconds of movement, and how strong it is. */
  time: number;
  move: number;
  /** 0 folded, 1 open. */
  wings: number;
  /** Slow breathing for the finished bird. */
  idle: number;
};

export class Swan {
  data = new Float32Array(WIDTH * ROWS * 4);
  texture: THREE.DataTexture;
  coarse = PARTS.map((p) => p.rings.map(frame));
  /** The part being pulled out right now: tube, ring, strength. */
  hot = new THREE.Vector3(0, -1, 0);
  /** Length of each tube, for the flat layout. */
  lengths = new THREE.Vector3();
  private rest: { arc: number; round: number }[][] = [];

  constructor() {
    this.texture = new THREE.DataTexture(this.data, WIDTH, ROWS, THREE.RGBAFormat, THREE.FloatType);
    this.texture.minFilter = this.texture.magFilter = THREE.NearestFilter;
    this.pose({ build: 1, time: 0, move: 0, wings: 0, idle: 0 });
    // The flat layout keeps the lengths of the bird at rest, whatever it is doing.
    this.rest = PARTS.map((p, part) => {
      let arc = 0;
      return Array.from({ length: (p.rings.length - 1) * FINE + 1 }, (_, i) => {
        const at = (n: number, row: number) => {
          const o = ((part * 3 + row) * WIDTH + n) * 4;
          return t0.set(this.data[o], this.data[o + 1], this.data[o + 2]);
        };
        if (i) arc += t1.copy(at(i, 0)).distanceTo(at(i - 1, 0));
        const a = at(i, 1).length();
        const b = at(i, 2).length();
        return { arc, round: Math.PI * 2 * Math.sqrt((a * a + b * b) / 2) };
      });
    });
    this.lengths.fromArray(this.rest.map((r) => r[r.length - 1].arc));
  }

  /** Puts every ring in its place for this moment. */
  pose({ build, time, move, wings, idle }: Pose) {
    const [body, ...pair] = this.coarse;
    BODY.forEach((r, i) => {
      const before = BODY[Math.max(0, i - 1)];
      const after = BODY[Math.min(BODY.length - 1, i + 1)];
      t0.set(after[0] - before[0], after[1] - before[1], 0).normalize();
      body[i].c.set(r[0], r[1], r[2]);
      body[i].u.set(-t0.y, t0.x, 0).multiplyScalar(r[3]);
      body[i].s.set(0, 0, r[4]);
    });
    const wave = (i: number) => Math.sin(time * 1.6 - i * 0.55);
    bend(
      body,
      (i) => move * (0.075 * wave(i) - 0.03) + idle * 0.012 * Math.sin(time * 0.9 - i * 0.4),
      (i) => move * 0.05 * Math.sin(time * 0.8 - i * 0.3) + idle * 0.02 * Math.sin(time * 0.5),
    );
    pair.forEach((wing, w) => {
      const side = w ? -1 : 1;
      WING.forEach((r, i) => {
        const far = i / (WING.length - 1);
        // The wing beats from the shoulder, and its tip follows a moment later.
        const beat = Math.sin(time * 3.2 - far * 1.1) * wings;
        const open = OPEN[i];
        const k = wings * wings * (3 - 2 * wings);
        const lift = beat * far * far * 1.15 + idle * 0.02 * Math.sin(time * 0.9);
        wing[i].c.set(r[0] + (open[0] - r[0]) * k, r[1] + (open[1] - r[1]) * k + lift, (r[2] + (open[2] - r[2]) * k) * side);
        t0.set(0, Math.cos(0.42), -Math.sin(0.42) * side);
        t1.set(-0.97, 0.16 + beat * 0.12, 0.1 * side);
        wing[i].u.copy(t0).lerp(t1, k).normalize().multiplyScalar(r[3]);
      });
      WING.forEach((r, i) => {
        t0.copy(wing[Math.min(WING.length - 1, i + 1)].c).sub(wing[Math.max(0, i - 1)].c).normalize();
        t1.copy(wing[i].u).normalize();
        if (!r[3]) t1.set(0, 1, 0);
        wing[i].s.crossVectors(t0, t1).normalize().multiplyScalar(r[4]);
      });
    });
    this.hot.set(0, -1, 0);
    if (build < 1) this.unbuild(build);
    this.fill();
  }

  /** Folds rings that have not been pulled out yet back into the ring they come from. */
  private unbuild(build: number) {
    const [body, ...pair] = this.coarse;
    const last = body.length - 2;
    // One ring at a time: the back first, then chest, neck, head and beak, then the wings.
    const order = [3, 2, 1, ...Array.from({ length: last - SEED[1] }, (_, i) => SEED[1] + 1 + i)];
    const wingRings = WING.length - 2;
    const count = order.length + wingRings;
    const share = 0.74 / count;
    const grown = (n: number) => ramp(0.08 + n * share, 0.08 + (n + 1.25) * share, build);
    const mix = (f: Frame, from: Frame, k: number) => {
      f.c.lerpVectors(from.c, f.c, k);
      f.u.lerpVectors(from.u, f.u, k);
      f.s.lerpVectors(from.s, f.s, k);
    };
    const mark = (part: number, ring: number, k: number) => {
      if (k > 0 && k < 1) this.hot.set(part, ring, Math.sin(k * Math.PI));
    };
    const pop = ramp(0, 0.07, build);
    const middle = new THREE.Vector3().addVectors(body[SEED[0]].c, body[SEED[1]].c).multiplyScalar(0.5);
    for (const i of SEED) {
      body[i].c.sub(middle).multiplyScalar(pop).add(middle);
      body[i].u.set(0, 0.62 * pop, 0);
      body[i].s.set(0, 0, 0.72 * pop);
    }
    order.forEach((i, n) => {
      const k = grown(n);
      mix(body[i], body[i < SEED[0] ? i + 1 : i - 1], k);
      mark(0, i < SEED[0] ? i : i - 1, k);
    });
    // The ends are closed with a flat face.
    for (const [end, next] of [[0, 1], [last + 1, last]]) {
      const k = grown(order.indexOf(next));
      body[end].c.lerpVectors(body[next].c, body[end].c, k);
    }
    pair.forEach((wing, w) => {
      for (let i = 1; i <= wingRings; i++) {
        const k = grown(order.length + i - 1);
        if (i === 1) {
          wing[1].u.multiplyScalar(k);
          wing[1].s.multiplyScalar(k);
        } else mix(wing[i], wing[i - 1], k);
        mark(w + 1, i - 1, k);
      }
      wing[0].c.lerpVectors(wing[1].c, wing[0].c, grown(order.length));
      wing[wingRings + 1].c.lerpVectors(wing[wingRings].c, wing[wingRings + 1].c, grown(count - 1));
    });
  }

  /** Runs a smooth curve through the rings and writes it to the texture. */
  private fill() {
    const { data } = this;
    this.coarse.forEach((rings, part) => {
      const n = rings.length;
      for (let i = 0; i <= (n - 1) * FINE; i++) {
        const at = Math.min(n - 2, Math.floor(i / FINE));
        const f = i / FINE - at;
        const a = rings[Math.max(0, at - 1)];
        const b = rings[at];
        const c = rings[at + 1];
        const d = rings[Math.min(n - 1, at + 2)];
        const w0 = ((2 - f) * f - 1) * f * 0.5;
        const w1 = ((3 * f - 5) * f * f + 2) * 0.5;
        const w2 = ((4 - 3 * f) * f + 1) * f * 0.5;
        const w3 = (f - 1) * f * f * 0.5;
        (["c", "u", "s"] as const).forEach((key, row) => {
          const o = ((part * 3 + row) * WIDTH + i) * 4;
          data[o] = a[key].x * w0 + b[key].x * w1 + c[key].x * w2 + d[key].x * w3;
          data[o + 1] = a[key].y * w0 + b[key].y * w1 + c[key].y * w2 + d[key].y * w3;
          data[o + 2] = a[key].z * w0 + b[key].z * w1 + c[key].z * w2 + d[key].z * w3;
          const rest = this.rest[part]?.[i];
          data[o + 3] = rest ? (row === 0 ? rest.arc : rest.round) : 0;
        });
      }
    });
    this.texture.needsUpdate = true;
  }

  /** Lays one shape along every bone. Bones appear one after another. */
  bones(mesh: THREE.InstancedMesh, shown: number) {
    let n = 0;
    BONES.forEach((list, part) => {
      for (let i = 0; i + 1 < list.length; i++, n++) {
        const a = this.coarse[part][list[i]].c;
        const b = this.coarse[part][list[i + 1]].c;
        const order = part ? 9 + i : i;
        const k = ramp(order / 13, (order + 1.6) / 13, shown);
        t0.subVectors(b, a);
        const length = t0.length();
        turn.setFromUnitVectors(X, t0.normalize());
        const thick = Math.min(0.13, length * 0.2) * k;
        matrix.compose(a, turn, size.set(length * k, thick, thick));
        mesh.setMatrixAt(n, matrix);
      }
    });
    mesh.instanceMatrix.needsUpdate = true;
  }

  /** The point of the beak and both wing tips. */
  tips() {
    return [this.coarse[0][16].c, this.coarse[1][7].c, this.coarse[2][7].c];
  }
}
const turn = new THREE.Quaternion();
const matrix = new THREE.Matrix4();
const size = new THREE.Vector3();

/** The grid all three tubes share. Each corner only knows its tube, its ring and its angle. */
export function swanGeometry() {
  const at: number[] = [];
  const index: number[] = [];
  let base = 0;
  PARTS.forEach((p, part) => {
    const rings = (p.rings.length - 1) * FINE + 1;
    for (let r = 0; r < rings; r++) for (let s = 0; s <= SIDES; s++) at.push(r, s / SIDES, part);
    for (let r = 0; r + 1 < rings; r++)
      for (let s = 0; s < SIDES; s++) {
        const a = base + r * (SIDES + 1) + s;
        const b = a + SIDES + 1;
        index.push(a, b, a + 1, b, b + 1, a + 1);
      }
    base += rings * (SIDES + 1);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(at, 3));
  g.setIndex(index);
  return g;
}

/** A bone as Blender draws it: thick near its start, pointed at its end. */
export function boneGeometry() {
  const p = [
    [0, 0, 0],
    [0.18, 1, 0],
    [0.18, 0, 1],
    [0.18, -1, 0],
    [0.18, 0, -1],
    [1, 0, 0],
  ];
  const faces = [0, 2, 1, 0, 3, 2, 0, 4, 3, 0, 1, 4, 5, 1, 2, 5, 2, 3, 5, 3, 4, 5, 4, 1];
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(faces.flatMap((i) => p[i]), 3));
  g.computeVertexNormals();
  // Each face gets its own shade, so a bone reads as solid without any lamp.
  const n = g.getAttribute("normal");
  const shade = Array.from({ length: n.count }, (_, i) => Array(3).fill(0.62 + 0.38 * Math.max(0, n.getY(i) * 0.7 + n.getZ(i) * 0.7))).flat();
  g.setAttribute("color", new THREE.Float32BufferAttribute(shade, 3));
  return g;
}
