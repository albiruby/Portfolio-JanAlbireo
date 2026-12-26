/*
 * The animals that wander over the pages. Each is painted as a simple shape first and then printed in its
 * own way, and always in one of three: ASCII (snake, cube, ghost), bitmap (dog, birds, astronaut, cursor,
 * runner, robot, the flock) or halftone (goose, cat, drummer, ducks).
 * Painters work in units with the feet at 0, 0, looking right, and y going up as negative.
 */

export type Kind =
  | "goose" | "dog" | "cat" | "bird" | "snake" | "food"
  | "astronaut" | "cursor" | "runner" | "cube" | "ghost" | "robot" | "drummer" | "ducks" | "cygnus";
export type Pose = "lie" | "walk" | "run" | "sit" | "sleep" | "crouch" | "jump" | "fly" | "paw" | "honk";
type Print = "bitmap" | "halftone" | "ascii";
/** The colors of the page. `edge` is the thin line around every animal. */
export type Colors = { fg: string; bg: string; gold: string; blue: string; edge: string };
type Ctx = CanvasRenderingContext2D;

/**
 * The joints of a character, all 0 at rest. The first row moves the whole picture: stretch, turns, a lean
 * (radians), height and distance in units, and steps on the spot. The rest moves parts, and each painter
 * gives them its own meaning; `q` is the special trick of a character.
 */
const JOINTS = [
  "sx", "sy", "spin", "yaw", "lean", "hop", "slide", "step",
  "head", "hx", "hy", "eye", "mouth", "bend", "arm", "arm2", "leg", "leg2", "tail", "wing", "q",
] as const;
export type Joint = (typeof JOINTS)[number];
export type Rig = Record<Joint, number>;
export const rig = () => Object.fromEntries(JOINTS.map((j) => [j, 0])) as Rig;
export const REST: Readonly<Rig> = rig();
export type Prop = keyof typeof PROPS;

/** What a painter needs to know about the animal. */
export type Look = {
  dir: 1 | -1;
  pose: Pose;
  /** Seconds alive, for tails and wings. */
  t: number;
  /** Distance walked, in steps. */
  gait: number;
  /** Goose: 0 is neck up, 1 is beak on the ground. Cube: quarter turns rolled. */
  bend: number;
  /** Snake: number of characters. */
  length: number;
  /** 0 is hidden behind the edge it stands on, 1 is fully out. */
  rise: number;
  /** The joints during a move, and the little sign that floats up beside the head. */
  m: Readonly<Rig>;
  prop?: Prop;
  /** How far the move is, from 0 to 1. */
  k: number;
  /** Cygnus: the shape the flock flies in. */
  shape?: string;
};

const TAU = Math.PI * 2;
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

const oval = (c: Ctx, color: string, x: number, y: number, rx: number, ry = rx, turn = 0) => {
  c.fillStyle = color;
  c.beginPath();
  c.ellipse(x, y, rx, ry, turn, 0, TAU);
  c.fill();
};
const line = (c: Ctx, color: string, width: number, ...p: number[]) => {
  c.strokeStyle = color;
  c.lineWidth = width;
  c.lineCap = c.lineJoin = "round";
  c.beginPath();
  c.moveTo(p[0], p[1]);
  for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]);
  c.stroke();
};
const curve = (c: Ctx, color: string, width: number, p: number[]) => {
  c.strokeStyle = color;
  c.lineWidth = width;
  c.lineCap = "round";
  c.beginPath();
  c.moveTo(p[0], p[1]);
  c.bezierCurveTo(p[2], p[3], p[4], p[5], p[6], p[7]);
  c.stroke();
};
const shape = (c: Ctx, color: string, ...p: number[]) => {
  c.fillStyle = color;
  c.beginPath();
  c.moveTo(p[0], p[1]);
  for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]);
  c.fill();
};
/** One stiff leg of a walk: the foot swings and lifts on its way forward. */
const leg = (c: Ctx, color: string, width: number, x: number, hip: number, gait: number, reach: number, foot = 0) => {
  const fx = x + Math.sin(gait) * reach;
  const fy = -width / 2 - Math.max(0, Math.cos(gait)) * reach * 0.6;
  line(c, color, width, x, hip, fx, fy, fx + foot, fy);
};
/** A closed outline of smooth curves: a start, then two handles and an end for each piece. */
const body = (c: Ctx, color: string | CanvasGradient, p: number[]) => {
  c.fillStyle = color;
  c.beginPath();
  c.moveTo(p[0], p[1]);
  for (let i = 2; i < p.length; i += 6) c.bezierCurveTo(p[i], p[i + 1], p[i + 2], p[i + 3], p[i + 4], p[i + 5]);
  c.closePath();
  c.fill();
};

/** Where a paw is in its step: on the ground it moves back evenly, in the air it swings forward. */
const step = (phase: number, reach: number, high: number) => {
  const p = phase - Math.floor(phase);
  return p < 0.6 ? { x: reach * (0.5 - p / 0.6), y: 0 } : { x: reach * ((p - 0.6) / 0.4 - 0.5), y: -Math.sin(((p - 0.6) / 0.4) * Math.PI) * high };
};
/** The joint between two bones of length a and b. `side` says which way it bends. */
const joint = (x0: number, y0: number, x1: number, y1: number, a: number, b: number, side: number) => {
  const d = Math.min(a + b - 0.01, Math.hypot(x1 - x0, y1 - y0)) || 0.01;
  const turn = Math.acos(Math.max(-1, Math.min(1, (a * a + d * d - b * b) / (2 * a * d)))) * side;
  const at = Math.atan2(y1 - y0, x1 - x0) + turn;
  return [x0 + Math.cos(at) * a, y0 + Math.sin(at) * a];
};
/** A front leg: shoulder, elbow, wrist and paw. */
const foreleg = (c: Ctx, color: string, paw: string, x: number, y: number, fx: number, fy: number, w: number) => {
  const long = Math.abs(y) * 0.56;
  const [ex, ey] = joint(x, y, fx, fy - w * 0.4, long, long, 1);
  line(c, color, w * 1.35, x, y, ex, ey);
  line(c, color, w, ex, ey, fx, fy - w * 0.5);
  line(c, paw, w, fx, fy - w * 0.5, fx + w * 0.7, fy - w * 0.45);
};
/** A hind leg: thigh, knee pointing forward, hock pointing back, paw. */
const hindleg = (c: Ctx, color: string, paw: string, x: number, y: number, fx: number, fy: number, w: number) => {
  const hx = fx - w * 1.1;
  const hy = fy - Math.abs(y) * 0.36;
  const long = Math.abs(y) * 0.42;
  const [kx, ky] = joint(x, y, hx, hy, long, long, -1);
  line(c, color, w * 2.1, x, y, kx, ky);
  line(c, color, w * 1.2, kx, ky, hx, hy);
  line(c, color, w * 0.9, hx, hy, fx, fy - w * 0.5);
  line(c, paw, w, fx, fy - w * 0.5, fx + w * 0.8, fy - w * 0.45);
};
/** The order in which four paws leave the ground, walking and galloping: hind, hind, front, front. */
const ORDER = { walk: [0, 0.5, 0.25, 0.75], run: [0, 0.12, 0.5, 0.62] };

/** Where the goose has its beak, in units. */
export function beak(bend: number) {
  return { x: mix(20, 24, bend), y: mix(-37, -5, bend) };
}
export const MOUTH = { x: 25, y: -20 };

const GOOSE = { white: "#f5f3ee", shade: "#d3d8dc", dark: "#a4adb5", bill: "#ef8b2c", deep: "#c96a18", eye: "#1d1a18" };
function goose(c: Ctx, _k: Colors, a: Look) {
  const G = GOOSE;
  const fly = a.pose === "fly";
  const run = a.pose === "run";
  const reach = run ? 13 : 9;
  // Geese waddle: the body rolls from side to side with each step.
  const roll = fly ? 0 : Math.sin(a.gait * Math.PI) * 0.05;
  const { m } = a;
  const web = (phase: number, color: string, x: number) => {
    const f = step(phase, reach, run ? 5 : 3);
    if (color === G.bill) {
      f.x += m.leg2 * 9;
      f.y -= m.leg * 6;
    }
    const fx = x + f.x;
    const [kx, ky] = joint(x, -9, fx, f.y - 1.4, 5, 4.6, 1);
    line(c, color, 1.9, x, -9, kx, ky, fx, f.y - 1.2);
    shape(c, color, fx - 1.4, f.y - 1.8, fx + 5, f.y - 0.8 + (f.y < 0 ? 1.6 : 0), fx + 4, f.y + 0.4, fx - 1.4, f.y);
  };
  const wing = (color: string, tips: string, flap: number, x: number) => {
    const ex = x - 6;
    const ey = -20 - flap * 11;
    const tx = x - 15;
    const ty = -20 - flap * 23 + (1 - Math.abs(flap)) * 3;
    body(c, color, [x + 6, -19, x + 4, -22 - flap * 7, ex + 4, ey - 2, ex, ey - 2, ex - 4, ey - 2, tx + 2, ty - 1, tx, ty, tx - 2, ty + 5, x - 14, -17 - flap * 5, x - 9, -15]);
    for (let i = 0; i < 4; i++) line(c, tips, 1, mix(tx, x - 11, i / 4), mix(ty, -17, i / 4), mix(tx, x - 11, i / 4) - 2.4, mix(ty, -17, i / 4) + 3);
  };
  if (fly) {
    const flap = Math.sin(a.t * 11);
    c.translate(-4, -4);
    wing(G.dark, G.dark, flap * 0.85, 2);
    line(c, G.deep, 1.8, -10, -12, -19, -13);
    line(c, G.bill, 1.8, -10, -11, -18, -11);
    body(c, G.white, [-20, -18, -10, -22, 2, -23, 10, -19, 14, -17, 12, -10, 4, -9, -6, -8, -14, -13, -20, -18]);
    for (let i = 0; i <= 14; i++) oval(c, G.white, mix(8, 25, i / 14), -17 - Math.sin((i / 14) * 2.6) * 2.6, mix(4, 2.3, i / 14));
    oval(c, G.white, 26, -19, 3.6, 2.8);
    shape(c, G.bill, 28, -21, 34, -18.4, 28.4, -17);
    oval(c, G.eye, 27, -19.8, 0.8);
    wing(G.shade, G.dark, flap, 1);
    return;
  }
  web(a.gait / 2 + 0.5, G.deep, -1);
  web(a.gait / 2, G.bill, 0);
  c.translate(0, -7);
  c.rotate(roll);
  c.translate(0, 7);
  if (m.wing > 0.05) wing(G.dark, G.dark, m.wing * 0.85, 4);
  // Tail, body and the heavy breast.
  if (m.tail) {
    c.save();
    c.translate(-13, -17);
    c.rotate(m.tail);
    shape(c, G.white, 2, -4, -9, -6, -8, -3, 2, 4);
    c.restore();
  }
  body(c, G.white, [-20, -22, -13, -21, -8, -25, 1, -23.5, 9, -22, 14, -18, 13, -13, 12, -7, 4, -5.5, -3, -6, -11, -7, -14, -14, -20, -22]);
  body(c, G.shade, [12, -10, 8, -5.5, -2, -5, -8, -8, -3, -8, 6, -8, 12, -10]);
  // The neck is an S, thick at the breast and thin at the head.
  const at0 = beak(a.bend);
  const tip = { x: at0.x + m.hx, y: at0.y + m.hy };
  const hx = tip.x - 7.5;
  const hy = tip.y - a.bend * 3.4;
  const n = [8, -17, mix(15, 19, a.bend), mix(-22, -25, a.bend), mix(6, 19, a.bend), mix(-29, -17, a.bend), hx - 0.6, hy + 0.6];
  for (let i = 0; i <= 26; i++) {
    const k = i / 26;
    const q = 1 - k;
    const at = (o: number) => q * q * q * n[o] + 3 * q * q * k * n[2 + o] + 3 * q * k * k * n[4 + o] + k * k * k * n[6 + o];
    oval(c, k < 0.16 ? G.white : G.white, at(0), at(1), mix(4.6, 2.2, Math.min(1, k * 1.5)));
  }
  c.save();
  c.translate(hx, hy);
  c.rotate(a.bend * 0.75 + m.head);
  oval(c, G.white, 0.8, 0, 3.7, 3);
  const open = Math.max(a.pose === "honk" ? 0.32 : 0, m.mouth * 0.42);
  c.save();
  c.translate(3.4, 0.2);
  c.rotate(-open);
  body(c, G.bill, [-0.4, -2.6, 2, -2.6, 4, -0.8, 5.2, 0.4, 3, 0.9, 1, 0.9, -0.6, 0.8]);
  oval(c, G.deep, 1.8, -1, 0.5);
  c.restore();
  c.save();
  c.translate(3.4, 0.8);
  c.rotate(open);
  body(c, G.deep, [-0.6, 0, 2, 0, 3.6, 0.2, 4.6, 0.4, 3, 1.5, 1, 1.7, -0.8, 1.4]);
  c.restore();
  oval(c, G.bill, 1.8, -0.8, 1.2);
  if (m.eye > 0.5) {
    oval(c, G.white, 1.8, -0.8, 1.4);
    line(c, G.eye, 0.8, 0.8, -0.6, 2.8, -0.6);
  } else oval(c, G.eye, 1.8, -0.8, 0.8);
  c.restore();
  if (run) wing(G.shade, G.dark, 0.45 + Math.sin(a.t * 18) * 0.4, 0);
  else if (Math.abs(m.wing) > 0.05) wing(G.shade, G.dark, m.wing, 0);
  else {
    body(c, G.shade, [6, -20, 0, -24, -10, -22, -18, -20.5, -14, -15, -6, -10, 1, -11, 6, -12, 8, -17, 6, -20]);
    for (let i = 0; i < 3; i++) curve(c, G.dark, 0.9, [-15 + i * 1.6, -19 + i * 2.2, -9 + i, -16 + i * 1.8, -4, -14.6 + i * 1.6, 1 + i, -17 + i * 2]);
  }
}

const DOG = { white: "#f4ede1", shade: "#cdbfae", tan: "#c67c3b", deep: "#99572a", dark: "#40332d", nose: "#1f1a19", tongue: "#e2788a" };
/** A beagle. */
function dog(c: Ctx, k: Colors, a: Look) {
  const D = DOG;
  const run = a.pose === "run";
  const wag = Math.sin(a.t * 15);
  const { m } = a;
  const lie = a.pose === "lie";
  const head = (x: number, y: number, tilt: number) => {
    c.save();
    c.translate(x + m.hx, y + m.hy);
    c.rotate(tilt + m.head);
    if (m.mouth > 0.05) {
      c.save();
      c.translate(4, 2);
      c.rotate(m.mouth * 0.75);
      body(c, D.nose, [-1, -2, 3, -2, 6, -1, 6.4, 0.6, 5, 2, 1, 2.6, -1, 2]);
      line(c, D.tongue, 1.5, 1, 0.2, 5.4, 0.8);
      line(c, D.white, 1.3, 0, 2, 5.6, 2);
      c.restore();
    }
    // Skull with a stop, a square muzzle, a long low ear.
    body(c, D.tan, [-5, 2, -6, -4, -2, -6, 1.6, -5.4, 4, -5, 5, -3, 6, -1.4, 6, 2, 3, 4.6, 0, 5, -3, 5, -4.6, 4, -5, 2]);
    body(c, D.white, [3.6, -3, 6, -2.6, 9, -2, 10.8, -1, 11.6, 0.4, 11, 2.4, 9.6, 2.8, 7, 3.4, 4, 4.4, 2.4, 4]);
    line(c, D.white, 1.4, 2.6, -5, 5, -2.4);
    if (run || a.pose === "sit") line(c, D.tongue, 1.6, 8, 3, 7.6, 5.2 + Math.sin(a.t * 12) * 0.5);
    line(c, D.deep, 0.7, 10.6, 2, 6, 2.4);
    oval(c, D.nose, 10.8, -0.7, 1.5, 1.2);
    if (m.eye > 0.5) line(c, D.nose, 0.8, 1.8, -1.6, 4.2, -1.6);
    else {
      oval(c, D.nose, 3, -1.8, 1.05);
      oval(c, "#fff", 3.3, -2.1, 0.35);
    }
    const swing = (run ? Math.sin(a.gait * Math.PI) * 0.35 + 0.35 : 0) + m.wing;
    c.translate(-2.4, -3.4);
    c.rotate(swing);
    body(c, D.deep, [-1, -1, 2, -1.6, 3, 2, 2.6, 6, 2.2, 9.4, -2.4, 9.6, -3, 6, -3.4, 3, -3, 0, -1, -1]);
    c.restore();
  };
  const tail = (x: number, y: number, p: number[], tx: number, ty: number) => {
    c.save();
    c.translate(x, y);
    c.rotate(m.tail);
    c.translate(-x, -y);
    curve(c, D.dark, 2.6, p);
    oval(c, D.white, tx, ty, 1.6);
    c.restore();
  };
  if (a.pose === "sit") {
    tail(-9, -3, [-9, -3, -14, -2, -18, -4 + wag, -20, -9 + wag * 4], -20, -9 + wag * 4);
    foreleg(c, D.shade, D.shade, 3, -14, 5 + m.arm2 * 9, -m.arm2 * 14, 2.6);
    body(c, D.white, [-9, 0, -14, -5, -10, -13, -5, -18, -2, -22, 5, -23, 8, -18, 10, -13, 7, -8, 4, -5, 2, -1, -4, 0, -9, 0]);
    body(c, D.dark, [-11, -5, -12, -10, -8, -16, -4, -19, -1, -22, 3, -22, 3, -18, 1, -13, -4, -9, -5, -5, -6, -3, -10, -2, -11, -5]);
    oval(c, D.tan, -5, -5.5, 5.6, 5.4);
    line(c, D.white, 2.8, -4, -1.4, 2.6, -1.3);
    foreleg(c, D.white, D.white, 5.4, -14, 7.4 + m.arm * 9, -m.arm * 14, 2.8);
    line(c, D.tan, 7, 3.6, -20, 7 + m.hx, -25 + m.hy);
    line(c, k.gold, 1.8, 2.2, -21.4, 9, -20);
    head(9, -28, 0);
    return;
  }
  const o = run ? ORDER.run : ORDER.walk;
  const reach = run ? 19 : 13;
  const high = run ? 6 : 3;
  const at = (i: number) => step(a.gait / 2 + o[i], reach, high);
  const bounce = run ? Math.sin(a.gait * Math.PI) * 1.6 : Math.sin(a.gait * TAU) * 0.4;
  const [h0, h1, f0, f1] = [at(0), at(1), at(2), at(3)];
  if (lie) c.translate(0, 8.5);
  else {
    hindleg(c, D.shade, D.shade, -10, -14 + bounce, -10 + h1.x - m.leg2 * 8, h1.y - m.leg2 * 9, 2.6);
    foreleg(c, D.shade, D.shade, 7, -13 + bounce, 8 + f1.x + m.arm2 * 8, f1.y - m.arm2 * 10, 2.5);
  }
  c.translate(0, bounce);
  tail(-13, -18, [-13, -18, -17, -20, -19 + wag, -25, -18 + wag * 3, -30], -18 + wag * 3, -30);
  body(c, D.white, [-14, -17, -13, -21, -6, -20.4, 0, -20.4, 5, -20.6, 10, -22, 13, -17, 14, -12, 10, -8, 6, -8, 1, -8.6, -4, -11.6, -8, -11.4, -12, -11, -14, -13, -14, -17]);
  body(c, D.dark, [-14, -17, -13, -21, -6, -20.4, 0, -20.4, 4, -20.8, 7, -20, 8, -17, 7, -14, 2, -13, -3, -13.4, -7, -13.4, -9, -14, -13, -13, -14, -17]);
  body(c, D.tan, [3, -20.6, 8, -21.6, 12, -20, 12, -17, 12, -14, 7, -13, 5, -15, 3, -16, 2, -18, 3, -20.6]);
  c.translate(0, -bounce);
  if (lie) {
    oval(c, D.tan, -8, -13.6, 6, 5);
    line(c, D.white, 2.8, -8, -9.8, 0, -9.8);
    line(c, D.shade, 2.6, 7, -11.6, 18, -9.8);
    line(c, D.white, 2.8, 9, -12, 20 + m.arm * 3, -9.8 - m.arm * 6);
  } else {
    hindleg(c, D.tan, D.white, -10.4, -14 + bounce, -9.6 + h0.x - m.leg * 8, h0.y - m.leg * 9, 2.9);
    foreleg(c, D.white, D.white, 8, -13 + bounce, 9 + f0.x + m.arm * 8, f0.y - m.arm * 10, 2.8);
  }
  c.translate(0, bounce);
  line(c, D.tan, 7, 9, -18.6, 13 + m.hx, -23 + m.hy);
  line(c, k.gold, 1.8, 8.4, -23, 14.4, -18);
  head(15, -24, run ? 0.06 : 0);
}

const CAT = { coat: "#e39a4c", stripe: "#b0632a", white: "#fbf0e0", shade: "#c17f3f", eye: "#8fbf4d", dark: "#2a1d17", pink: "#e08d86" };
/** An orange tabby. */
function cat(c: Ctx, _k: Colors, a: Look) {
  const C = CAT;
  const { m } = a;
  const head = (x: number, y: number, asleep = false) => {
    c.save();
    c.translate(x + m.hx, y + m.hy);
    c.rotate(m.head);
    const twitch = a.t % 3.7 < 0.15 ? 1.2 : 0;
    shape(c, C.shade, -1, -5, 2.4, -12.6, 5.6, -4);
    shape(c, C.coat, -8, -3, -6.8 - twitch, -12.4, -0.6, -6);
    shape(c, C.pink, -6.6, -4.6, -6 - twitch, -9.6, -2.6, -6.2);
    oval(c, C.coat, 0, 0, 8.4, 7.2);
    oval(c, C.white, 4.6, 3, 4.4, 3.4);
    for (const i of [-3, 0, 3]) line(c, C.stripe, 1.3, i - 0.6, -7, i, -4);
    line(c, C.stripe, 1.2, -8, 0, -4.6, 0.6);
    line(c, C.stripe, 1.2, -7.4, 3, -4, 2.8);
    if (asleep || m.eye > 0.5) {
      curve(c, C.dark, 1, [-1.6, 0, -0.6, 1.2, 0.8, 1.2, 1.8, 0]);
      curve(c, C.dark, 1, [5, 0, 5.8, 1, 6.6, 1, 7.4, 0]);
    } else {
      const wide = a.pose === "crouch" || a.pose === "paw" ? 2.4 : 1.9;
      oval(c, C.eye, 0.6, -0.8, 2.1, wide);
      oval(c, C.eye, 6, -0.8, 1.6, wide);
      oval(c, C.dark, 1.2, -0.8, 0.8, wide * 0.85);
      oval(c, C.dark, 6.5, -0.8, 0.7, wide * 0.85);
    }
    if (m.mouth > 0.05) {
      oval(c, C.dark, 5, 3.4 + m.mouth * 1.8, 2.3, 0.6 + m.mouth * 2.8);
      oval(c, C.pink, 5, 4 + m.mouth * 3, 1.4, m.mouth * 1.3);
    }
    oval(c, C.pink, 5.2, 2.2, 1.1, 0.8);
    for (const i of [-1, 1]) {
      line(c, C.white, 0.6, 6, 3.4 + i * 0.4, 13, 3 + i * 1.8);
      line(c, C.white, 0.6, 1, 3.6 + i * 0.4, -6, 4.4 + i * 1.6);
    }
    c.restore();
  };
  const tail = (p: number[]) => {
    c.save();
    c.translate(p[0], p[1]);
    c.rotate(m.tail);
    c.translate(-p[0], -p[1]);
    curve(c, C.coat, 4.6, p);
    c.setLineDash([2.2, 5]);
    c.lineDashOffset = -2;
    c.strokeStyle = C.stripe;
    c.lineWidth = 4.6;
    c.lineCap = "butt";
    c.beginPath();
    c.moveTo(p[0], p[1]);
    c.bezierCurveTo(p[2], p[3], p[4], p[5], p[6], p[7]);
    c.stroke();
    c.restore();
  };
  if (a.pose === "sleep") {
    const b = Math.sin(a.t * 1.9) * 0.9;
    body(c, C.coat, [-26, 0, -30, -10, -20, -21 - b, -6, -21 - b, 8, -21 - b, 18, -14, 19, -5, 20, 0, 14, 0, 8, 0, 0, 0, -16, 0, -26, 0]);
    for (let i = 0; i < 6; i++) curve(c, C.stripe, 2, [-19 + i * 5, -18 - b - Math.sin(i * 0.6) * 2, -20 + i * 5, -14, -20 + i * 5, -12, -18 + i * 5, -8]);
    line(c, C.white, 5, 10, -2.6, 22, -2.6);
    oval(c, C.stripe, 15.4, -10, 9.6, 8.6);
    head(16, -10, true);
    tail([-25, -4, -28, 0, -10, -2.4, 4, -2.6]);
    return;
  }
  const flick = Math.sin(a.t * (a.pose === "crouch" ? 9 : 2));
  if (a.pose === "sit" || a.pose === "paw") {
    tail([-10, -3, -24, -1, -28, -10, -24 + flick * 4, -19]);
    foreleg(c, C.shade, C.white, 3, -16, 5 + m.arm2 * 12, -m.arm2 * 20, 4);
    body(c, C.coat, [-12, 0, -18, -8, -12, -20, -5, -26, -1, -31, 7, -31, 9, -25, 12, -16, 9, -8, 7, 0, 0, 0, -6, 0, -12, 0]);
    body(c, C.white, [5, -29, 10, -27, 11, -17, 8, -10, 5, -12, 4, -20, 5, -29]);
    for (let i = 0; i < 4; i++) curve(c, C.stripe, 1.9, [-13 + i * 2.6, -10 - i * 4.6, -9 + i * 2.4, -11 - i * 4, -7 + i * 2, -9 - i * 4, -5 + i * 2, -7 - i * 4]);
    oval(c, C.coat, -6, -7, 7.5, 7);
    curve(c, C.shade, 1.1, [-10, -12, -3, -15, 2, -10, 0, -3]);
    line(c, C.white, 4, -5, -2, 1, -2);
    if (a.pose === "paw") {
      const hit = Math.sin(a.t * 17);
      line(c, C.coat, 4.6, 6, -19, 14, -19 - hit * 2, 21, -21 + hit * 7);
      oval(c, C.white, 22, -21 + hit * 7, 2.8, 2.4);
    } else foreleg(c, C.coat, C.white, 7, -17, 8 + m.arm * 12, -m.arm * 20, 4.2);
    if (m.hy < 0) line(c, C.coat, 9, 3, -26, 6 + m.hx, -31 + m.hy);
    head(8, -34);
    return;
  }
  const jump = a.pose === "jump";
  const low = a.pose === "crouch" ? 6 : 0;
  const run = a.pose === "run";
  const o = run ? ORDER.run : ORDER.walk;
  const at = (i: number) => (jump ? { x: i < 2 ? -13 - i * 2 : 12 + i, y: i < 2 ? -3 : -9 } : step(a.gait / 2 + o[i], run ? 30 : low ? 9 : 18, run ? 8 : 4));
  const [h0, h1, f0, f1] = [at(0), at(1), at(2), at(3)];
  const lift = low + (run ? Math.sin(a.gait * Math.PI) * 2 : 0);
  if (jump) c.rotate(-0.14);
  hindleg(c, C.shade, C.shade, -13, -17 + lift, -13 + h1.x - m.leg2 * 10, h1.y - m.leg2 * 10, 3.4);
  foreleg(c, C.shade, C.shade, 11, -16 + lift, 11 + f1.x + m.arm2 * 10, f1.y - m.arm2 * 12, 3.4);
  c.translate(0, lift);
  tail(jump || run ? [-17, -22, -26, -25, -33, -22, -40, -25 + flick * 3] : low ? [-17, -20, -26, -18, -32, -14, -38, -14 + flick * 4] : [-17, -21, -27, -20, -24, -34, -30 + flick * 3, -41]);
  const up = m.q * 13;
  body(c, C.coat, [-19, -18, -18, -25 - up * 0.4, -10, -24.6 - up, -2, -23.6 - up, 5, -23 - up, 10, -27 - up * 0.4, 16, -24, 20, -20, 18, -13, 12, -12, 5, -11.4, -4, -14, -10, -13, -15, -12, -19, -13, -19, -18]);
  body(c, C.white, [18, -20, 18, -14, 14, -11.6, 8, -12, 11, -14, 14, -17, 18, -20]);
  for (let i = 0; i < 6; i++) curve(c, C.stripe, 1.9, [-13 + i * 4.4, -23.8 - up * 0.62 * Math.sin((i + 0.6) * 0.5), -14 + i * 4.4, -21 - up * 0.4, -14 + i * 4.4, -19 - up * 0.2, -12 + i * 4.4, -16]);
  c.translate(0, -lift);
  hindleg(c, C.coat, C.white, -13.6, -17 + lift, -12.6 + h0.x - m.leg * 10, h0.y - m.leg * 10, 3.7);
  foreleg(c, C.coat, C.white, 12, -16 + lift, 12.6 + f0.x + m.arm * 10, f0.y - m.arm * 12, 3.6);
  c.translate(0, lift);
  line(c, C.coat, 8, 14, -22, 18 + m.hx, -25 + m.hy);
  head(22, -28 + low * 0.5);
}

const BIRD = { cap: "#8d8780", brown: "#97592f", dark: "#3b2a20", belly: "#ded5c8", bill: "#2d2623", leg: "#c98f79", bar: "#f2ebdf" };
/** A house sparrow. */
function bird(c: Ctx, _k: Colors, a: Look) {
  const B = BIRD;
  const { m } = a;
  const flying = a.pose === "fly";
  c.translate(0, -7.4);
  if (!flying)
    for (const x of [-0.6, 2]) {
      const foot = x > 0 ? 7 - m.leg * 3.4 : 7;
      line(c, B.leg, 0.9, x, 3, x - 0.6, Math.min(5, foot), x + 0.4, foot);
      line(c, B.leg, 0.8, x - 1.6, foot, x + 2.4, foot);
    }
  c.rotate(a.pose === "crouch" ? 0.75 : flying ? 0.1 : -0.18);
  const open = flying || Math.abs(m.wing) > 0.05;
  const flap = flying ? Math.sin(a.t * 30) : m.wing;
  if (open) body(c, B.dark, [3, -3, 0, -6 - flap * 8, -5, -9 - flap * 11, -10, -7 - flap * 12, -9, -3 - flap * 4, -6, 0, -3, 0]);
  c.save();
  c.translate(-6, 0);
  c.rotate(m.tail);
  shape(c, B.dark, 1, -1.6, -9, 0.4, -8.6, 2.4, 1, 2.4);
  c.restore();
  body(c, B.belly, [-8, 0, -6, -5, 0, -7, 5, -7, 10, -6, 9, 1, 5, 3, 0, 5, -6, 4, -8, 0]);
  body(c, B.brown, [-8, 0, -7, -4, -2, -7, 3, -7.4, 5, -5, 2, -3, -2, -2, -5, -1, -7, 0.6, -8, 0]);
  c.save();
  c.translate(6 + m.hx, -6 + m.hy);
  c.rotate(m.head);
  c.translate(-6, 6);
  oval(c, B.belly, 6, -7, 4.3, 4);
  body(c, B.brown, [2, -8, 3, -11.6, 7, -11.8, 9, -10, 7, -8, 5, -7, 3, -5, 2, -5.4, 1.6, -6.6, 2, -8]);
  body(c, B.cap, [4, -10.8, 6, -12, 9, -11, 10, -9, 8, -9.2, 6, -9.4, 4, -10.8]);
  body(c, B.dark, [9.6, -7, 9, -4, 7, -1.6, 5, -2, 6, -4, 7, -6, 9.6, -7]);
  shape(c, B.bill, 9.6, -9, 14, -7.4 - m.mouth * 2.4, 9.6, -7.2);
  shape(c, B.bill, 9.6, -7.6, 13.6, -7 + m.mouth * 2.4, 9.6, -6);
  if (m.eye > 0.5) line(c, B.dark, 0.7, 6.8, -8.2, 8.8, -8.2);
  else {
    oval(c, B.dark, 7.8, -8.3, 0.9);
    oval(c, "#fff", 8.1, -8.6, 0.3);
  }
  c.restore();
  if (open) {
    body(c, B.brown, [4, -4, 2, -7 - flap * 8, -3, -9 - flap * 13, -8, -8 - flap * 15, -8, -4 - flap * 5, -5, -1, -3, 0]);
    for (let i = 0; i < 3; i++) line(c, B.dark, 0.8, -1 - i * 1.4, -2 - flap * 2, -4 - i * 1.6, -6 - flap * 11);
  } else {
    body(c, B.brown, [3, -4.6, -2, -5, -8, -2, -11, 1.4, -6, 2.4, 1, 2.2, 3, -4.6]);
    line(c, B.bar, 1, 0.6, -3.4, -0.4, 0.6);
    for (let i = 0; i < 3; i++) line(c, B.dark, 0.9, -2 - i * 0.6, -2 + i * 1.3, -8.6 + i * 0.8, 0.4 + i * 0.7);
  }
}

function astronaut(c: Ctx, k: Colors, a: Look) {
  const g = a.gait * Math.PI;
  const { m } = a;
  // An arm hangs at 0, points forward at 1 and up at 2.
  const arm = (x: number, up: number, side = 1) => {
    const t = Math.PI / 2 - (up * Math.PI) / 2;
    // Raised arms reach out past the helmet.
    const long = 1 + Math.max(0, Math.min(1, up - 0.9)) * 0.5;
    line(c, k.fg, 4, x, -20, x + side * Math.cos(t) * 6, -20 + Math.sin(t) * 6, x + side * Math.cos(t - 0.2) * 11.5 * long, -20 + Math.sin(t - 0.2) * 11.5 * long);
  };
  if (m.q > 0.05) {
    // The jet pack.
    const f = m.q * (9 + Math.sin(a.t * 40) * 3);
    shape(c, k.gold, -11, -12, -5, -12, -8, -12 + f);
    shape(c, "#fff3c4", -9.6, -12, -6.4, -12, -8, -12 + f * 0.55);
  }
  arm(m.arm2 > 0.3 ? -6 : -2, m.arm2 + 0.12, m.arm2 > 0.3 ? -1 : 1);
  line(c, k.fg, 8, -8, -13, -8, -22);
  leg(c, k.fg, 5, -2 - m.leg2 * 5, -9, g, 4);
  leg(c, k.fg, 5, 3 + m.leg * 5, -9, g + Math.PI, 4);
  line(c, k.fg, 13, 0, -14, 0, -18);
  arm(4, 0.75 + m.arm + Math.sin(g) * 0.3);
  line(c, k.bg, 1.2, -3, -21, 8, -21);
  c.save();
  c.translate(2 + m.hx, -24 + m.hy);
  c.rotate(m.head);
  oval(c, k.fg, 0, -6, 9.5);
  oval(c, k.bg, 3, -6, 6.4, 5.6);
  oval(c, m.eye > 0.5 ? k.gold : k.blue, 3.4, -6, 5, 4.2 * (1 - m.mouth * 0.5));
  oval(c, k.fg, 5.4, -7.6, 1.3);
  c.restore();
  oval(c, k.gold, 2, -15, 1.6);
}

function cursor(c: Ctx, k: Colors, a: Look) {
  const g = a.gait * Math.PI;
  const { m } = a;
  leg(c, k.fg, 2, -3 - m.leg2 * 5, -12, g, 7, 4);
  if (m.leg) line(c, k.fg, 2, 4, -12, 7 + m.leg * 3, -7 - m.leg * 3, 9 + m.leg * 7, -2 - m.leg * 10, 13 + m.leg * 7, -3 - m.leg * 11);
  else leg(c, k.fg, 2, 4, -12, g + Math.PI, 7, 4);
  c.translate(0, -Math.abs(Math.sin(g)) * 2 - 12 + m.hy);
  c.rotate(Math.sin(g) * 0.07 + m.head);
  c.translate(m.hx, 12);
  // Arms grow out of the arrow when it needs them.
  const arm = (x: number, y: number, to: number, side: number) => {
    const long = Math.min(1, Math.abs(to) * 2) * 11;
    const t = Math.PI / 2 - to * 1.5;
    if (long > 1) line(c, k.fg, 2, x, y, x + side * Math.cos(t) * long * 0.6, y + Math.sin(t) * long * 0.6 + 1, x + side * Math.cos(t) * long, y + Math.sin(t) * long);
  };
  arm(-8, -20, m.arm2, -1);
  arm(8, -23, m.arm, 1);
  shape(c, k.fg, -9, -44, -9, -13, -2, -19, 3, -9, 8, -11.5, 3.4, -21, 12, -22);
  const open = 2.3 * (1 - m.eye * 0.75);
  oval(c, k.bg, -4.6, -28, 1.7, open);
  oval(c, k.bg, 1.4, -26, 1.7, open);
  if (m.mouth > 0.05) oval(c, k.bg, -2, -22.4, 1.7, m.mouth * 2.2);
}

function runner(c: Ctx, k: Colors, a: Look) {
  const g = a.gait * Math.PI;
  const up = Math.abs(Math.sin(g)) * 3;
  // The dial rolls ahead with its seconds hand, always just out of reach.
  c.save();
  c.translate(30 - a.m.hx, -10 - a.m.q * 24);
  oval(c, k.fg, 0, 0, 10);
  oval(c, k.bg, 0, 0, 8);
  c.rotate(a.gait * 1.3 + a.m.q * 5);
  for (let i = 0; i < 12; i++) line(c, k.fg, 1, Math.cos((i * TAU) / 12) * 6.6, Math.sin((i * TAU) / 12) * 6.6, Math.cos((i * TAU) / 12) * 5.6, Math.sin((i * TAU) / 12) * 5.6);
  line(c, k.gold, 1.6, 0, 0, 0, -6.4);
  c.restore();
  c.translate(-10, -up);
  const limb = (x: number, y: number, swing: number, bendAt: number, len: number, color: string, w: number) => {
    const mx = x + Math.sin(swing) * len;
    const my = y + Math.cos(swing) * len;
    line(c, color, w, x, y, mx, my, mx + Math.sin(swing + bendAt) * len, my + Math.cos(swing + bendAt) * len);
  };
  const s = Math.sin(g);
  const { m } = a;
  const [skin, far, hair] = ["#c98f66", "#a06d49", "#2b211d"];
  c.save();
  c.translate(-1, -18);
  c.rotate(m.bend);
  c.translate(1, 18);
  limb(3, -31, -s + m.arm2, 1.6 - Math.min(1.5, Math.abs(m.arm2)), 7, far, 2.8);
  c.restore();
  limb(-1, -18, s * 0.95 + 0.2 + m.leg2, -0.9 - Math.max(0, -s) * 0.9 + Math.min(0.9, Math.abs(m.leg2) * 0.5), 9, far, 3.4);
  limb(-1, -18, -s * 0.95 + 0.2 + m.leg, -0.9 - Math.max(0, s) * 0.9 + Math.min(0.9, Math.abs(m.leg) * 0.5), 9, skin, 3.6);
  c.translate(-1, -18);
  c.rotate(m.bend);
  c.translate(1, 18);
  line(c, k.blue, 6.4, -1, -19, -1 - s * 3, -14);
  line(c, k.gold, 7, 0, -21, 4, -30);
  limb(4, -31, s + m.arm, 1.6 - Math.min(1.5, Math.abs(m.arm)), 7, skin, 3);
  c.translate(5, -33);
  c.rotate(m.head);
  c.translate(-5, 33);
  line(c, skin, 3, 4, -32, 6, -35);
  oval(c, skin, 7, -38, 4.2, 4.8);
  if (m.eye < 0.5) oval(c, hair, 9, -38.6, 0.8);
  if (m.mouth > 0.05) oval(c, hair, 9.6, -35.6, 1, m.mouth * 1.6);
  body(c, hair, [3, -36, 1, -42, 5, -45, 9, -43.4, 11, -42.6, 11.4, -41, 11, -40.4, 8, -41, 6, -40, 5.4, -37]);
  line(c, k.gold, 1.6, 3, -40.4, 11, -41);
}

function cube(c: Ctx, k: Colors, a: Look) {
  const S = 13;
  const over = a.bend - Math.floor(a.bend);
  const turn = (over * Math.PI) / 2;
  const { m } = a;
  // Legs grow out of it when it wants to walk like the others.
  if (m.leg > 0.05) {
    const long = m.leg * 9;
    for (const x of [-6, 7]) {
      const lift = Math.max(0, Math.sin(a.gait * Math.PI + (x > 0 ? Math.PI : 0))) * long * 0.5;
      line(c, k.fg, 3, x, -long, x, -1.4 - lift, x + 4, -1.4 - lift);
    }
    c.translate(0, -long);
  }
  // Rolls over its front lower edge, then stands on the next face.
  c.translate(S * (1 - 2 * over), 0);
  const cos = Math.cos(turn);
  const sin = Math.sin(turn);
  const at = (x: number, y: number, z: number): [number, number] => {
    const px = (x - S) * cos - y * sin;
    const py = (x - S) * sin + y * cos;
    return [px + z * 0.42, py - z * 0.34];
  };
  const quad = (color: string, shade: number, pts: [number, number, number][]) => {
    const flat = pts.flatMap((p) => at(...p));
    shape(c, k.bg, ...flat);
    c.globalAlpha = shade;
    shape(c, color, ...flat);
    c.globalAlpha = 1;
    line(c, k.fg, 1.9, ...flat, flat[0], flat[1]);
  };
  const [l, r, t, b, n, f] = [-S, S, -2 * S, 0, 0, 2 * S * 0.8];
  const sides: { n: [number, number]; p: [number, number, number][] }[] = [
    { n: [0, -1], p: [[l, t, n], [r, t, n], [r, t, f], [l, t, f]] },
    { n: [1, 0], p: [[r, t, n], [r, b, n], [r, b, f], [r, t, f]] },
    { n: [0, 1], p: [[r, b, n], [l, b, n], [l, b, f], [r, b, f]] },
    { n: [-1, 0], p: [[l, b, n], [l, t, n], [l, t, f], [l, b, f]] },
  ];
  for (const s of sides) {
    const nx = s.n[0] * cos - s.n[1] * sin;
    const ny = s.n[0] * sin + s.n[1] * cos;
    const facing = nx * 0.42 - ny * 0.34;
    if (facing > 0.01 && m.q > 0.05 && ny < -0.5) {
      // The lid comes off.
      quad(k.bg, 1, s.p);
      c.save();
      c.translate(m.q * 2, -m.q * 13);
      c.rotate(m.q * 0.3);
      quad(k.gold, 0.95, s.p);
      c.restore();
    } else if (facing > 0.01) quad(k.gold, ny < -0.5 ? 0.95 : 0.4, s.p);
  }
  quad(k.gold, 0.68, [[l, t, n], [r, t, n], [r, b, n], [l, b, n]]);
  // The face stays upright, whichever side is down.
  const [mx, my] = at(0, -S, 0);
  const blink = m.eye > 0.5 ? 0.6 : (a.t % 3 < 0.12 ? 0.4 : 2.6) * (1 - m.eye);
  oval(c, k.bg, mx - 4 + m.hx, my - 2 + m.hy, 2.4, blink * 1.4);
  oval(c, k.bg, mx + 5 + m.hx, my - 2 + m.hy, 2.4, blink * 1.4);
  if (m.mouth > 0.05) oval(c, k.bg, mx + 0.5 + m.hx, my + 6 + m.hy * 0.6, 3.4, m.mouth * 3.8);
}

function ghost(c: Ctx, k: Colors, a: Look) {
  const { m } = a;
  c.translate(0, -2 - Math.sin(a.t * 5) * 1.5);
  const top = -17 - m.q * 9;
  const arm = (side: number, up: number) => {
    if (Math.abs(up) < 0.05) return;
    const t = Math.PI / 2 - Math.min(1, Math.abs(up) * 2) * (0.5 + up * 1.1);
    line(c, k.fg, 5, side * 8, -12, side * (9 + Math.cos(t) * 7), -12 + Math.sin(t) * 9);
  };
  arm(-1, m.arm2);
  arm(1, m.arm);
  c.fillStyle = k.fg;
  c.beginPath();
  c.arc(0, top, 11, Math.PI, 0);
  c.lineTo(11, 0);
  for (let i = 0; i < 4; i++) {
    const x = 11 - i * 5.5;
    c.lineTo(x - 2.75, i % 2 === Math.floor(a.t * 6) % 2 ? -5 : -3);
    c.lineTo(x - 5.5, 0);
  }
  c.fill();
  c.translate(m.hx, m.hy);
  for (const x of [-2, 6]) {
    oval(c, k.bg, x, top, 3, m.eye > 0.5 ? 0.9 : 3.6);
    if (m.eye <= 0.5) oval(c, k.blue, x + 1.2, top + 0.4, 1.6, 2);
  }
  if (m.mouth > 0.05) oval(c, k.bg, 2, top + 7, 3, m.mouth * 3.4);
}

function robot(c: Ctx, k: Colors, a: Look) {
  const g = a.gait * Math.PI;
  const { m } = a;
  const arm = (x: number, up: number, down: boolean) => {
    // 0 points forward, 1 up, -1 down.
    const t = -up * 1.45;
    if (down) line(c, k.fg, 3, x, -17, x + 6, -10, x + 10, -3);
    else line(c, k.fg, 3, x, -17, x + Math.cos(t) * 6, -17 + Math.sin(t) * 6, x + Math.cos(t - 0.3) * 11, -17 + Math.sin(t - 0.3) * 11 + Math.sin(g) * 2);
  };
  if (m.arm2) {
    c.save();
    c.scale(-1, 1);
    arm(7, m.arm2 * 2 - 1, false);
    c.restore();
  }
  line(c, k.fg, 6, -8, -3, 8, -3);
  for (const x of [-8, 0, 8]) oval(c, k.bg, x + Math.sin(g) * 0.8, -3, 1.3);
  c.fillStyle = k.fg;
  c.fillRect(-8, -20, 16, 13);
  // The neck is a spring that can stretch.
  if (m.hy < -0.5) for (let y = m.hy; y < 0; y += 2.4) line(c, k.fg, 1.2, -2, -21 + y, 4, -20 + y);
  c.save();
  c.translate(1 + m.hx, -22 + m.hy);
  c.rotate(m.head);
  c.fillStyle = k.fg;
  c.fillRect(-8, -12, 17, 12);
  c.fillStyle = k.bg;
  c.fillRect(-4, -9, 11, 6);
  c.fillStyle = k.blue;
  if (m.eye < 0.5 && a.t % 2.6 > 0.14) {
    const tall = 4 - m.mouth * 1.6;
    c.fillRect(-2, -8, 2.4, tall);
    c.fillRect(3, -8, 2.4, tall);
  } else if (m.eye >= 0.5) c.fillRect(-2, -6, 7.4, 1.2);
  if (m.mouth > 0.05) {
    c.fillStyle = k.gold;
    c.fillRect(-1, -4.6, 5, 1.4);
  }
  const mast = 5 + m.q * 9;
  line(c, k.fg, 1.6, 0, -12, m.tail * mast, -12 - mast);
  oval(c, k.gold, m.tail * mast, -13 - mast, 1.9 + m.q);
  c.restore();
  oval(c, k.gold, -3, -14, 1.8);
  arm(7, 0.2 + m.arm, a.pose === "crouch");
}

function drummer(c: Ctx, k: Colors, a: Look) {
  const g = a.gait * Math.PI;
  const { m } = a;
  leg(c, "#38404f", 4.4, -3 - m.leg2 * 5, -15, g, 6, 2.5);
  if (m.leg) line(c, "#4a5468", 4.4, 2, -15, 5 + m.leg * 4, -9 - m.leg * 3, 7 + m.leg * 10, -2 - m.leg * 8);
  else leg(c, "#4a5468", 4.4, 2, -15, g + Math.PI, 6, 2.5);
  c.translate(0, -Math.abs(Math.sin(g)) * 1.4 - 16);
  c.rotate(m.bend);
  c.translate(0, 16);
  line(c, k.blue, 11, 0, -18, 0, -26);
  c.save();
  c.translate(1 + m.hx, -31 + m.hy);
  c.rotate(m.head);
  c.translate(-1, 31);
  line(c, "#c98f66", 4, 1, -29, 1, -34);
  oval(c, "#c98f66", 1.4, -38, 5.8, 6.6);
  body(c, "#2b211d", [-4, -35, -7, -42, -2, -46, 3, -45.4, 7, -45, 8, -42, 7, -41, 3, -42, 0, -40, -4, -35]);
  // Headphones, because the beat has to come from somewhere.
  c.strokeStyle = k.gold;
  c.lineWidth = 2;
  c.beginPath();
  c.arc(1, -38, 7.4, Math.PI * 1.05, Math.PI * 1.95);
  c.stroke();
  oval(c, k.gold, -1, -37, 2.2, 3.2);
  if (m.eye > 0.5) line(c, "#1d1a18", 0.9, 4, -39, 6.4, -39);
  else oval(c, "#1d1a18", 5, -39, 1.1);
  if (m.mouth > 0.05) oval(c, "#5b1f1f", 5, -34.4, 1.6, m.mouth * 2.2);
  c.restore();
  c.save();
  c.translate(m.q * 2, -m.q * 26);
  c.translate(16, -18);
  c.rotate(m.q * 6.28);
  c.translate(-16, 18);
  c.fillStyle = k.gold;
  c.fillRect(7, -24, 18, 12);
  oval(c, k.gold, 16, -12, 9, 2.6);
  oval(c, k.bg, 16, -24, 9, 2.6);
  oval(c, k.gold, 16, -24, 7.4, 1.6);
  line(c, k.bg, 1.2, 8, -20, 12, -13, 16, -20, 20, -13, 24, -20);
  c.restore();
  const beat = m.arm || m.arm2 ? 0 : Math.sin(a.t * 14);
  // At 1 a stick points straight up.
  const stick = (x: number, y: number, long: number, up: number) => {
    line(c, k.blue, 3.4, 2, -27, x, y - up * 5);
    const t = 0.25 - up * 1.8;
    line(c, k.fg, 1.6, x, y - up * 5, x + Math.cos(t) * long, y - up * 5 + Math.sin(t) * long);
  };
  stick(7, -29, 9, m.arm + Math.max(0, beat) * 0.55);
  stick(8, -30, 13, m.arm2 + Math.max(0, -beat) * 0.55);
}

function ducks(c: Ctx, k: Colors, a: Look) {
  const { m } = a;
  const one = (x: number, s: number, coat: string, lag: number, i: number) => {
    const kid = s < 1;
    const g = a.gait * Math.PI * (kid ? 1.6 : 1) - lag;
    c.save();
    // Ducklings hop in turn with `arm`, and spread out or huddle with `arm2`.
    c.translate(x - (kid ? m.arm2 * (i + 1) * 5 : 0), kid ? -Math.abs(Math.sin(a.k * 14 - i * 0.9)) * m.arm * 9 : 0);
    c.scale(s, s);
    c.translate(0, m.q * 5);
    leg(c, "#e58a2e", 1.8, -2, -5, g, 3, 2);
    leg(c, "#e58a2e", 1.8, 1, -5, g + Math.PI, 3, 2);
    c.rotate(Math.sin(g) * 0.08 + m.bend);
    c.save();
    c.translate(-8, -10);
    c.rotate(m.tail);
    shape(c, coat, 0, -2, -7, -5, -1, 4);
    c.restore();
    oval(c, coat, -1, -9, 10, 6);
    const [hx, hy] = [m.hx, m.hy];
    line(c, coat, 5, 6, -11, 7 + hx * 0.8, -18 + hy * 0.8);
    c.save();
    c.translate(8 + hx, -20 + hy);
    c.rotate(m.head);
    oval(c, coat, 0, 0, 4.8);
    shape(c, "#e58a2e", 3.6, -1.6, 10, 0.6 - m.mouth * 3, 3.6, 1.4);
    if (m.mouth > 0.05) shape(c, "#c96a18", 3.2, 0.8, 9, 1.4 + m.mouth * 3, 3.2, 3);
    if (m.eye > 0.5) line(c, "#1d1a18", 0.9, 0.4, -1, 2.6, -1);
    else oval(c, "#1d1a18", 1.4, -1, 1.1);
    if (!kid) line(c, "#4a3524", 1.2, -3, -0.6, 0.2, -1);
    c.restore();
    const lift = m.wing * 12;
    if (!kid) {
      body(c, "#6d4e33", [4, -13, -2, -15 - lift, -10, -13 - lift * 1.4, -13, -10 - lift * 1.5, -8, -6 - lift * 0.4, 0, -5, 4, -13]);
      for (let j = 0; j < 3; j++) line(c, "#c6a477", 0.9, -9 + j * 3.6, -11 + j * 0.4 - lift * (0.9 - j * 0.25), -6 + j * 3.4, -8.4 - lift * (0.5 - j * 0.15));
    } else line(c, "#c8962a", m.wing > 0.05 ? 3 : 1.4, 3, -9, -1, -7.6 - lift * 0.4, -6, -10 - lift);
    c.restore();
  };
  for (let i = 3; i >= 0; i--) one(6 - i * 16, 0.55, "#f3cc4a", i * 0.9, i);
  one(28, 1, "#a07a50", 0, 0);
  if (m.q > 0.05) {
    // Water up to the belly.
    c.fillStyle = k.blue;
    c.beginPath();
    c.moveTo(-54, 2);
    for (let x = -54; x <= 52; x += 2) c.lineTo(x, -5 * m.q + Math.sin(x * 0.32 + a.t * 5) * 1.4);
    c.lineTo(52, 2);
    c.fill();
  }
}

/** The swan in the sky: Deneb, Sadr, the wings and Albireo in front, as nine flying birds. */
const CYGNUS = [[-54, 4], [-20, 0], [-28, -30], [-46, -54], [-26, 30], [-42, 54], [14, 3], [38, 5], [66, 8]];
const around = (i: number, n: number, r: number, from = 0): [number, number] => [Math.cos((i / n) * TAU + from) * r, Math.sin((i / n) * TAU + from) * r];
/** The other shapes the flock can fly in: the place of bird i, where 8 is Albireo. */
export const FORMATIONS: Record<string, (i: number) => [number, number]> = {
  wedge: (i) => [58 - Math.ceil((8 - i) / 2) * 26, ((8 - i) % 2 ? 1 : -1) * Math.ceil((8 - i) / 2) * 13],
  line: (i) => [-64 + i * 16, 0],
  column: (i) => [0, 52 - i * 13],
  ring: (i) => around(i, 9, 46),
  target: (i) => (i === 8 ? [0, 0] : around(i, 8, 46)),
  double: (i) => (i === 8 ? [62, 0] : [-54 + Math.floor(i / 2) * 30, i % 2 ? 20 : -20]),
  square: (i) => [-34 + (i % 3) * 34, -34 + Math.floor(i / 3) * 34],
  diamond: (i) => (i === 8 ? [0, 0] : [[0, -52], [26, -26], [52, 0], [26, 26], [0, 52], [-26, 26], [-52, 0], [-26, -26]][i] as [number, number]),
  cross: (i) => (i < 4 ? [-52 + i * 26 + (i > 1 ? 26 : 0), 0] : i < 8 ? [0, [-52, -26, 26, 52][i - 4]] : [0, 0]),
  saltire: (i) => (i === 8 ? [0, 0] : [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => [x * (i < 4 ? 24 : 48), y * (i < 4 ? 24 : 48)])[i % 4] as [number, number]),
  wave: (i) => [-68 + i * 17, Math.sin(i * 0.8) * 32],
  zigzag: (i) => [-68 + i * 17, [-34, 0, 34, 0][i % 4]],
  stairs: (i) => [-64 + i * 16, 48 - i * 12],
  slide: (i) => [-64 + i * 16, -48 + Math.floor(i / 3) * 48],
  heart: (i) => [[0, 50], [-28, 20], [-54, -12], [-32, -46], [0, -22], [32, -46], [54, -12], [28, 20], [0, 8]][i] as [number, number],
  smile: (i) => (i < 2 ? [i ? 24 : -24, -34] : [-54 + (i - 2) * 18, 6 + Math.sin(((i - 2) / 6) * Math.PI) * 36]),
  spiral: (i) => [Math.cos(i * 1.05) * (8 + i * 6), Math.sin(i * 1.05) * (8 + i * 6)],
  moon: (i) => [Math.cos(Math.PI * (0.35 + i * 0.1625)) * 50, Math.sin(Math.PI * (0.35 + i * 0.1625)) * 50],
  arrow: (i) => (i < 4 ? [-62 + i * 27, 0] : [[30, -36], [30, 36], [46, -18], [46, 18], [62, 0]][i - 4] as [number, number]),
  letterA: (i) => [[-40, 52], [-27, 18], [-14, -16], [0, -50], [14, -16], [27, 18], [40, 52], [-10, 14], [10, 14]][i] as [number, number],
  letterJ: (i) => [[-24, -50], [2, -50], [28, -50], [14, -26], [14, -2], [14, 22], [2, 44], [-18, 48], [-34, 32]][i] as [number, number],
  infinity: (i) => [Math.sin((i / 9) * TAU + 0.35) * 60, Math.sin((i / 9) * 2 * TAU + 0.7) * 28],
  bowl: (i) => [-68 + i * 17, 40 - ((i - 4) * 4.6) ** 2 / 4.4],
  scatter: (i) => [Math.sin(i * 9.7) * 66, Math.cos(i * 5.3) * 52],
};
function cygnus(c: Ctx, k: Colors, a: Look) {
  c.translate(0, -64);
  const form = a.shape ? FORMATIONS[a.shape] : undefined;
  CYGNUS.forEach(([x0, y0], i) => {
    const last = i === CYGNUS.length - 1;
    const flap = Math.sin(a.t * 7 + i * 0.9) * 5;
    const [fx, fy] = form ? form(i) : [x0, y0];
    const x = mix(x0, fx, a.m.q);
    const y = mix(y0, fy, a.m.q);
    const color = last ? k.gold : k.fg;
    const yy = y + Math.sin(a.t * 1.3 + i) * 2;
    line(c, color, last ? 3.4 : 2.8, x - 8, yy - flap, x - 2, yy, x + 6, yy - 1);
    line(c, color, last ? 3.4 : 2.8, x - 6, yy + flap * 0.6 - 3, x - 1, yy);
  });
}

const food = (c: Ctx, k: Colors, a: Look) => oval(c, k.gold, 0, -6, 3.4 + Math.sin(a.t * 6) * 0.7);

/** Small signs in square pixels that float up beside the head. */
const PROPS = {
  bang: ["#e4572e", "xx", "xx", "xx", "..", "xx"],
  huh: ["#e9a23b", "xxx.", "...x", ".xx.", "....", ".x.."],
  zzz: ["#7ba3ff", "xxxx", "..x.", ".x..", "xxxx"],
  note: ["#e9a23b", "..xx", "..x.", "..x.", "xxx.", "xx.."],
  heart: ["#e2607a", "x.x", "xxx", "xxx", ".x."],
  star: ["#f3cc4a", "..x..", "xxxxx", ".xxx.", ".x.x."],
  drop: ["#5aa9e6", ".x.", "xxx", "xxx", ".x."],
  dust: ["#b9b2a6", "x..x", "..x.", ".x..", "x..x"],
  spark: ["#f3cc4a", "x.x.x", ".....", "x...x", ".....", "x.x.x"],
  bone: ["#f4ede1", "x...x", "xxxxx", "x...x"],
  ball: ["#e4572e", ".xx.", "xxxx", "xxxx", ".xx."],
} as const;
function sign(c: Ctx, a: Look, x: number, y: number, px: number) {
  if (!a.prop || a.k < 0.12 || a.k > 0.92) return;
  const [color, ...rows] = PROPS[a.prop];
  c.fillStyle = color;
  rows.forEach((row, j) => {
    for (let i = 0; i < row.length; i++) if (row[a.dir > 0 ? i : row.length - 1 - i] === "x") c.fillRect(x + i * px, y - a.k * 9 + (j - rows.length) * px, px * 1.02, px * 1.02);
  });
}

/** The joints that move the whole picture. `half` and `mid` keep a turning body above the ground. */
function whole(c: Ctx, m: Readonly<Rig>, w: number, h: number) {
  c.translate(m.slide, -m.hop);
  if (m.spin) {
    const [half, mid] = [w * 0.3, h * 0.36];
    c.translate(0, -mid - Math.abs(Math.sin(m.spin * TAU)) * Math.max(0, half - mid));
    c.rotate(m.spin * TAU);
    c.translate(0, mid);
  }
  c.rotate(m.lean);
  const turn = Math.cos(m.yaw * TAU);
  c.scale((1 + m.sx) * (Math.abs(turn) < 0.14 ? 0.14 * (turn < 0 ? -1 : 1) : turn), 1 + m.sy);
}

/** `w` and `h` are the picture in units, `u` is one unit in pixels, `stride` the pixels of one step,
    `cell` the pixels of one printed cell, `top` the place beside the head for a sign. */
export const KINDS: Record<Kind, { print: Print; w: number; h: number; u: number; stride: number; cell: number; top: [number, number]; paint?: (c: Ctx, k: Colors, a: Look) => void }> = {
  goose: { print: "halftone", w: 76, h: 56, u: 2.2, stride: 18, cell: 2.3, top: [20, -42], paint: goose },
  dog: { print: "bitmap", w: 62, h: 42, u: 2.2, stride: 28, cell: 2.2, top: [22, -34], paint: dog },
  cat: { print: "halftone", w: 92, h: 54, u: 1.6, stride: 25, cell: 1.9, top: [22, -42], paint: cat },
  bird: { print: "bitmap", w: 40, h: 40, u: 1.6, stride: 14, cell: 1.8, top: [10, -22], paint: bird },
  snake: { print: "ascii", w: 230, h: 44, u: 1, stride: 20, cell: 5, top: [60, -14] },
  food: { print: "bitmap", w: 12, h: 14, u: 1.2, stride: 10, cell: 2, top: [0, 0], paint: food },
  astronaut: { print: "bitmap", w: 40, h: 46, u: 1.8, stride: 21, cell: 2.2, top: [11, -38], paint: astronaut },
  cursor: { print: "bitmap", w: 44, h: 52, u: 1.5, stride: 21, cell: 2.2, top: [10, -36], paint: cursor },
  runner: { print: "bitmap", w: 88, h: 52, u: 1.5, stride: 40, cell: 2, top: [4, -44], paint: runner },
  cube: { print: "ascii", w: 74, h: 50, u: 1.9, stride: 49.4, cell: 4, top: [14, -34], paint: cube },
  ghost: { print: "ascii", w: 32, h: 36, u: 2.7, stride: 27, cell: 4, top: [12, -28], paint: ghost },
  robot: { print: "bitmap", w: 44, h: 46, u: 1.8, stride: 10, cell: 2.2, top: [11, -38], paint: robot },
  drummer: { print: "halftone", w: 60, h: 54, u: 1.8, stride: 25, cell: 2.1, top: [12, -40], paint: drummer },
  ducks: { print: "halftone", w: 110, h: 34, u: 1.6, stride: 17, cell: 1.9, top: [38, -22], paint: ducks },
  cygnus: { print: "bitmap", w: 160, h: 136, u: 1.7, stride: 30, cell: 2.2, top: [60, -70], paint: cygnus },
};

/** The pixels one piece of food adds to the snake, times two. */
export const SNAKE_STEP = 9;
const SNAKE = { back: "#8fc45c", light: "#c9e57a", spot: "#d08a3a", belly: "#e2d9a0", eye: "#f0b429", tongue: "#d8434e" };

/** A python made of letters: every character is one patch of scales, placed by the shape of the body. */
function snake(ctx: Ctx, k: Colors, a: Look, font: string, w: number, h: number) {
  const [cw, ch] = [5, 5.6];
  ctx.font = `800 8.2px ${font}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const long = a.length * SNAKE_STEP;
  const nose = w - 20;
  const { m } = a;
  /** Lying in waves: d pixels behind the nose. */
  const flat = (d: number) => {
    const rear = Math.max(0, 1 - Math.max(0, d) / 38);
    const end = Math.max(0, d / long - 0.62) / 0.38;
    return [
      nose - d * (1 + m.sx) + m.hx * rear,
      h - 15 + Math.sin(d * 0.062 * (1 + m.leg2) - a.gait * 2.2) * Math.min(8, Math.max(0, d) * 0.16) * (1 + m.leg) + m.hy * rear ** 0.8 - m.tail * end * end * 18,
    ];
  };
  /** Rolled up, with the head on top. */
  const coil = (d: number) => {
    const t = clamp01(d / long);
    const r = 7 + t * 21;
    return [w / 2 + Math.cos(d * 0.15 - a.gait * 2) * r + (d < 0 ? 4 - d : 0), h - 9 - (1 - t) * 18 + Math.sin(d * 0.15 - a.gait * 2) * r * 0.26 + m.hy * Math.max(0, 1 - Math.max(0, d) / 24)];
  };
  const at = (d: number) => {
    const p = flat(d);
    if (m.q < 0.01) return p;
    const o = coil(d);
    return [mix(p[0], o[0], m.q), mix(p[1], o[1], m.q)];
  };
  const mid = (d: number) => at(d)[1];
  const thick = (d: number) =>
    (d < 15 ? 4.4 + Math.sin((d / 15) * Math.PI) * 2.6 : d < 22 ? 4.6 : mix(6.6, 1, Math.max(0, (d - long * 0.45) / (long * 0.55)) ** 1.4)) +
    // A hood behind the head, and a meal on its way down.
    (d > 6 && d < 34 ? Math.sin(((d - 6) / 28) * Math.PI) * m.wing * 7 : 0) + (m.arm > 0.02 ? Math.exp(-(((d - m.arm * long) / 7) ** 2)) * 5 : 0);
  const put: [string, number, number, string][] = [];
  for (let x = 0; x < long; x += cw) {
    const y0 = mid(x);
    const r = thick(x);
    const rows = Math.max(1, Math.round((r * 2) / ch));
    for (let j = 0; j < rows; j++) {
      const v = rows === 1 ? 0 : (j / (rows - 1)) * 2 - 1;
      // Dark saddles along the back, a pale belly.
      const saddle = Math.sin(x * 0.27) > 0.25 && x > 15;
      const color = v > 0.7 && rows > 1 ? SNAKE.belly : saddle ? SNAKE.spot : v < -0.5 ? SNAKE.light : SNAKE.back;
      const glyph = v > 0.7 && rows > 1 ? "=" : saddle ? "#" : "%8&S"[(Math.round(x / cw) + j) % 4];
      put.push([glyph, x, y0 + v * (r - ch / 2), color]);
    }
  }
  const X = (d: number) => w / 2 + a.dir * (at(d)[0] - w / 2);
  // First the body in the color of the edge, so the letters read on any background.
  for (const [grow, color] of [[2.4, k.edge], [0.6, "#1c2813"]] as const) {
    ctx.fillStyle = color;
    ctx.beginPath();
    for (let d = 0; d <= long; d += 2) {
      const r = thick(d) + grow;
      ctx.moveTo(X(d) + r, mid(d));
      ctx.arc(X(d), mid(d), r, 0, TAU);
    }
    ctx.fill();
  }
  for (const [s, d, y, color] of put) {
    ctx.fillStyle = color;
    ctx.fillText(s, X(d), y);
  }
  if (m.mouth > 0.05) {
    const [x, y] = [X(0), mid(0)];
    shape(ctx, "#7d1f2c", x - a.dir * 5, y, x + a.dir * 6, y - m.mouth * 5, x + a.dir * 5, y + m.mouth * 7);
    line(ctx, SNAKE.light, 2.4, x - a.dir * 5, y + 2, x + a.dir * 5, y + 2 + m.mouth * 6);
    line(ctx, "#fff", 1, x + a.dir * 4, y - m.mouth * 4, x + a.dir * 4, y - m.mouth * 4 + 2.6);
  }
  if (m.eye > 0.5) line(ctx, "#15170f", 1.2, X(6), mid(4) - 2.4, X(2), mid(4) - 2.4);
  else {
    oval(ctx, SNAKE.eye, X(4), mid(4) - 2.6, 1.7);
    oval(ctx, "#15170f", X(3.8), mid(4) - 2.6, 0.6, 1.5);
  }
  if (a.t % 1.6 < 0.45 && m.eye <= 0.5) {
    const y = mid(0) + 1.4;
    line(ctx, SNAKE.tongue, 1.1, X(-4), y, X(-10), y);
    line(ctx, SNAKE.tongue, 1.1, X(-14), y - 2.2, X(-10), y, X(-14), y + 2.2);
  }
}

/** Characters from thin to full. */
const RAMP = "-+=o*x%8&#@";

const scratch = new Map<string, Ctx>();
function sheet(key: string, w: number, h: number, read: boolean) {
  let c = scratch.get(key);
  if (!c) {
    c = document.createElement("canvas").getContext("2d", { willReadFrequently: read })!;
    scratch.set(key, c);
  }
  if (c.canvas.width !== w || c.canvas.height !== h) Object.assign(c.canvas, { width: w, height: h });
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.globalCompositeOperation = "source-over";
  c.globalAlpha = 1;
  c.clearRect(0, 0, w, h);
  return c;
}

/** Prints one animal onto its own canvas. `scale` is the size of the picture, `dpr` that of the screen. */
export function print(ctx: Ctx, kind: Kind, a: Look, k: Colors, font: string, scale: number, dpr: number) {
  // On light pages the edge is dark, so what is drawn in the text color turns light to stand out from it.
  if (a.m.step || a.m.bend) a = { ...a, gait: a.gait + a.m.step, bend: a.bend + a.m.bend };
  if (k.edge === k.fg) k = { ...k, fg: k.bg, bg: k.fg };
  const { print: how, w, h, u, paint } = KINDS[kind];
  const { width: W, height: H } = ctx.canvas;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, W, H);
  const sink = (1 - a.rise) * H;
  if (!paint) {
    ctx.setTransform(scale * dpr, 0, 0, scale * dpr, 0, sink);
    const tall = H / (scale * dpr);
    ctx.save();
    ctx.translate(W / (scale * dpr) / 2, tall - 9);
    whole(ctx, a.m, w * 0.5, 24);
    ctx.translate(-w / 2, 9 - tall);
    snake(ctx, k, a, font, w, tall);
    ctx.restore();
    const { top } = KINDS[kind];
    sign(ctx, { ...a, dir: 1 }, W / (scale * dpr) / 2 + a.dir * mix(top[0], 0, a.m.q) - 5, tall - 24 + a.m.hy, 2.4);
    return;
  }
  const px = u * scale * dpr;
  // Characters stand taller than wide, dots and pixels are square.
  const cw = KINDS[kind].cell * scale * dpr;
  const ch = how === "ascii" ? cw * 1.25 : cw;
  const [cols, rows] = [Math.ceil(W / cw), Math.ceil(H / ch)];
  const art = sheet(kind, cols, rows, true);
  art.setTransform((px * a.dir) / cw, 0, 0, px / ch, cols / 2, rows - (2 * px) / ch);
  sign(art, a, KINDS[kind].top[0], KINDS[kind].top[1], cw / px);
  whole(art, a.m, w, h);
  paint(art, k, a);
  const data = art.getImageData(0, 0, cols, rows).data;
  // One shape per color, with close colors taken together.
  const inks = new Map<number, { color: string; under: string; dots: Path2D; cells: Path2D; text: [string, number, number][] }>();
  const back = new Path2D();
  const grow = Math.max(1, 0.8 * dpr);
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const i = (y * cols + x) * 4;
      if (data[i + 3] < 56) continue;
      // Cells at the rim grow and shrink with the shape, so it glides instead of jumping from cell to cell.
      const full = Math.min(1, data[i + 3] / 190);
      const [r, g, b] = [data[i], data[i + 1], data[i + 2]];
      const light = (r * 0.3 + g * 0.59 + b * 0.11) / 255;
      const key = ((r >> 4) << 8) | ((g >> 4) << 4) | (b >> 4);
      let ink = inks.get(key);
      if (!ink) {
        // What shows between the dots is a darker tone of the ink.
        const tone = (v: number) => (light < 0.12 ? v : v * (how === "ascii" ? 0.2 : 0.42));
        ink = { color: `rgb(${r} ${g} ${b})`, under: `rgb(${tone(r)} ${tone(g)} ${tone(b)})`, dots: new Path2D(), cells: new Path2D(), text: [] };
        inks.set(key, ink);
      }
      const [cx, cy] = [(x + 0.5) * cw, (y + 0.5) * ch];
      const [bw, bh] = [(cw / 2 + grow) * full, (ch / 2 + grow) * full];
      back.rect(cx - bw, cy - bh, bw * 2, bh * 2);
      ink.cells.rect(cx - (cw / 2) * full, cy - (ch / 2) * full, cw * full + 0.5, ch * full + 0.5);
      if (how === "ascii") {
        // Dark spots, such as eyes, stay empty.
        if (light > 0.16) ink.text.push([RAMP[Math.min(RAMP.length - 1, Math.floor(light * full * RAMP.length))], cx, cy]);
      } else if (how === "bitmap") ink.dots.rect(cx - cw * 0.5 * full, cy - ch * 0.5 * full, cw * 0.76 * full, ch * 0.76 * full);
      else {
        // Halftone: the lighter the spot, the bigger its dot.
        const size = cw * (0.34 + 0.2 * (light < 0.12 ? 1 : light)) * full;
        ink.dots.moveTo(cx + size, cy);
        ink.dots.arc(cx, cy, size, 0, TAU);
      }
    }
  }
  ctx.translate(0, sink);
  ctx.fillStyle = k.edge;
  ctx.fill(back);
  for (const ink of inks.values()) {
    ctx.fillStyle = ink.under;
    ctx.fill(ink.cells);
  }
  ctx.font = `800 ${ch * 1.18}px ${font}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  for (const ink of inks.values()) {
    ctx.fillStyle = ink.color;
    ctx.fill(ink.dots);
    for (const [glyph, x, y] of ink.text) ctx.fillText(glyph, x, y);
  }
}
