/*
 * Everything the pile of cubes can become: nine shapes with a button of their own, and a generator that
 * makes up a new one each time. Only lists of cubes here, the scene in VoxelScene builds them.
 */

export type Voxel = [x: number, y: number, z: number, color: string];
export type Build = { name: string; voxels: Voxel[]; scale: number };

/** The size of the pile. No shape uses more cubes. */
export const MOST = 760;

/* ---------- The shapes with their own button ---------- */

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

/* ---------- A box of cubes to draw in ---------- */

class Pile {
  private cubes = new Map<string, Voxel>();
  /** For what looks to the right: turned round, so its face comes to the front. */
  facing = 1;

  /** A later cube on the same place replaces the earlier one. */
  put(x: number, y: number, z: number, color: string) {
    const [a, b, c] = [Math.round(x), Math.round(y), Math.round(z)];
    this.cubes.set(`${a},${b},${c}`, [a, b, c, color]);
    return this;
  }
  /** On both sides of the middle. */
  pair(x: number, y: number, z: number, color: string) {
    return this.put(x, y, z, color).put(-x, y, z, color);
  }
  cut(x: number, y: number, z: number) {
    this.cubes.delete(`${x},${y},${z}`);
    return this;
  }
  box(x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, color: string | ((x: number, y: number, z: number) => string)) {
    for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) this.put(x, y, z, typeof color === "string" ? color : color(x, y, z));
    return this;
  }
  /** A ball, stretched to its three radii. The color can depend on the place, and an empty one leaves a hole. */
  ball(cx: number, cy: number, cz: number, rx: number, ry: number, rz: number, color: string | ((x: number, y: number, z: number) => string)) {
    for (let x = -Math.ceil(rx); x <= rx; x++)
      for (let y = -Math.ceil(ry); y <= ry; y++)
        for (let z = -Math.ceil(rz); z <= rz; z++) {
          if ((x / rx) ** 2 + (y / ry) ** 2 + (z / rz) ** 2 > 1) continue;
          const c = typeof color === "string" ? color : color(x, y, z);
          if (c) this.put(cx + x, cy + y, cz + z, c);
        }
    return this;
  }
  disc(y: number, r: number, color: string | ((x: number, z: number) => string), cx = 0, cz = 0) {
    for (let x = -Math.ceil(r); x <= r; x++) for (let z = -Math.ceil(r); z <= r; z++) if (x * x + z * z <= r * r) this.put(cx + x, y, cz + z, typeof color === "string" ? color : color(x, z));
    return this;
  }

  /** Leaves out what nobody can see, puts the middle in the middle, and fits it to the stage. */
  build(name: string): Build {
    const has = (x: number, y: number, z: number) => this.cubes.has(`${x},${y},${z}`);
    const list = [...this.cubes.values()].filter(([x, y, z]) => !(has(x + 1, y, z) && has(x - 1, y, z) && has(x, y + 1, z) && has(x, y - 1, z) && has(x, y, z + 1) && has(x, y, z - 1)));
    const span = (k: 0 | 1 | 2) => {
      const all = list.map((v) => v[k]);
      return [Math.min(...all), Math.max(...all)];
    };
    const [[x0, x1], [y0, y1], [z0, z1]] = [span(0), span(1), span(2)];
    const [mx, my, mz] = [Math.round((x0 + x1) / 2), Math.round((y0 + y1) / 2), Math.round((z0 + z1) / 2)];
    // It turns around, so the depth counts for the width as well.
    const wide = Math.max(x1 - x0, z1 - z0) * 0.8 + Math.min(x1 - x0, z1 - z0) * 0.3 + 1;
    // Seen from a little above, so a deep shape is also taller on the screen.
    const deep = Math.hypot(x1 - x0, z1 - z0);
    const tall = y1 - y0 + 1 + deep * 0.3;
    return { name, voxels: list.map(([x, y, z, c]) => [(x - mx) * this.facing, y - my + deep * 0.06, z - mz, c]), scale: Math.min(1.7, 18.5 / tall, 19 / wide) };
  }
}

const [CREAM, STEEL, INK, NAVY, GOLD, RED, LEAF, SKY, WOOD] = ["#f0ece2", "#b9bec6", "#3c4250", "#1d3157", "#e9b44c", "#d5533c", "#76b463", "#7fb3d9", "#8a6239"];

function rocket() {
  const p = new Pile();
  for (let y = 0; y <= 9; y++) p.disc(y, 2.3, y === 1 || y === 8 ? RED : CREAM);
  p.disc(10, 2.3, RED).disc(11, 1.5, RED).disc(12, 1.5, RED).disc(13, 0.5, RED).disc(14, 0.5, GOLD);
  for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (let i = 3; i <= 5; i++) for (let y = 3 - i; y <= 7 - i; y++) p.put(dx * i, y - 1, dz * i, RED);
  p.box(-1, 1, 5, 7, 2, 2, STEEL).put(0, 6, 2, SKY).put(0, 6, 3, SKY).disc(-1, 1.5, INK).disc(-2, 1.5, GOLD).disc(-3, 1, GOLD).disc(-4, 0.5, RED);
  return p.build("Rocket");
}

function castle() {
  const p = new Pile();
  const stone = (x: number, y: number, z: number) => ((x * 3 + y * 5 + z * 7) % 4 ? STEEL : "#9aa1ad");
  p.box(-7, 7, -1, -1, -7, 7, (x, _y, z) => ((x + z) % 3 ? "#7fae6a" : "#6d9c5b"));
  for (const s of [-1, 1]) {
    p.box(-5, 5, 0, 3, s * 5, s * 5, stone).box(s * 5, s * 5, 0, 3, -5, 5, stone);
    for (let i = -4; i <= 4; i += 2) p.put(i, 4, s * 5, STEEL).put(s * 5, 4, i, STEEL);
  }
  for (const x of [-5, 5]) for (const z of [-5, 5]) {
    p.box(x - 1, x + 1, 0, 6, z - 1, z + 1, stone).box(x - 1, x + 1, 7, 7, z - 1, z + 1, RED).put(x, 8, z, RED).put(x, 9, z, GOLD);
  }
  p.box(-2, 2, 0, 8, -2, 2, (x, y, z) => (x === 0 && (y === 5 || y === 6) ? NAVY : stone(x, y, z)));
  p.box(-2, 2, 9, 9, -2, 2, RED).box(-1, 1, 10, 10, -1, 1, RED).put(0, 11, 0, WOOD).put(0, 12, 0, WOOD).put(1, 12, 0, GOLD).put(2, 12, 0, GOLD);
  p.box(-1, 1, 0, 2, 5, 5, WOOD).box(-1, 1, -1, -1, 6, 7, WOOD);
  return p.build("Castle");
}

/** A swan, for the constellation that Albireo is part of. */
function swan() {
  const p = new Pile();
  p.ball(0, 1, 0, 5.4, 2.6, 3.2, CREAM);
  for (let i = 0; i < 4; i++) p.put(-5 - i * 0.7, 2 + i, 0, CREAM);
  for (const z of [-3, 3]) p.ball(-1, 2, z, 4.2, 1.8, 0.9, "#d9dce2");
  for (const z of [0, 1]) for (const [x, y] of [[4, 2], [5, 2], [5, 3], [6, 3], [6, 4], [6, 5], [5, 5], [5, 6], [4, 6], [4, 7], [4, 8], [4, 9], [5, 9], [5, 10], [6, 10], [5, 11], [6, 11]]) p.put(x, y, z, CREAM);
  for (const z of [0, 1]) p.put(7, 10, z, INK).put(8, 10, z, "#ef8b2c").put(9, 10, z, "#ef8b2c");
  p.put(6, 11, 2, INK).put(6, 11, -1, INK);
  for (let x = -9; x <= 9; x++) for (let z = -5; z <= 6; z++) if ((x / 9.4) ** 2 + ((z - 0.5) / 5.8) ** 2 <= 1) p.put(x, -1, z, (x * 2 + z * 3) % 5 ? "#4f86b8" : SKY);
  p.facing = -1;
  return p.build("Swan");
}

function robot() {
  const p = new Pile();
  p.box(-3, 3, 7, 11, -2, 2, STEEL).box(-2, 2, 8, 10, 2, 2, NAVY).pair(1, 9, 3, GOLD).put(0, 12, 0, INK).put(0, 13, 0, INK).put(0, 14, 0, RED).pair(4, 9, 0, GOLD);
  p.box(-1, 1, 6, 6, -1, 1, INK).box(-4, 4, 0, 5, -2, 2, CREAM).box(-2, 2, 1, 3, 3, 3, NAVY).put(-1, 2, 3, LEAF).put(0, 2, 3, GOLD).put(1, 2, 3, RED);
  for (const s of [-1, 1]) {
    p.box(Math.min(s * 5, s * 6), Math.max(s * 5, s * 6), 4, 5, -1, 1, GOLD).box(s * 6, s * 6, 0, 3, 0, 0, INK).box(Math.min(s * 5, s * 7), Math.max(s * 5, s * 7), -1, -1, -1, 1, STEEL).put(s * 5, -2, 0, STEEL).put(s * 7, -2, 0, STEEL);
    p.box(s * 2, s * 2, -3, -1, 0, 0, INK).box(Math.min(s, s * 3), Math.max(s, s * 3), -5, -4, -1, 2, GOLD);
  }
  return p.build("Robot");
}

function car() {
  const p = new Pile();
  p.box(-8, 8, 1, 3, -3, 3, (_x, y) => (y === 1 ? "#a63e2c" : RED)).box(-5, 3, 4, 6, -3, 3, (x, y, z) => (y === 6 ? RED : x === -1 || (Math.abs(z) === 3 && (x === -5 || x === 3)) ? RED : SKY));
  for (const x of [-5, 5]) for (const z of [-4, 4]) for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) if (a * a + b * b <= 5) p.put(x + a, 1 + b, z, a * a + b * b <= 1 ? STEEL : INK);
  for (const z of [-2, 2]) p.put(9, 2, z, GOLD).put(-9, 2, z, "#7c2c20");
  p.box(9, 9, 1, 1, -3, 3, STEEL).box(-9, -9, 1, 1, -3, 3, STEEL);
  p.facing = -1;
  return p.build("Car");
}

const own = (name: string, voxels: Voxel[], scale: number): Build => ({ name, voxels, scale });
export const SHAPES: Build[] = [
  own("Island", island(), 1.4), own("Watch", watch(), 1), own("Website", website(), 1.15), own("Gamepad", gamepad(), 1.15),
  rocket(), castle(), swan(), robot(), car(),
];

/* ---------- Anything else ---------- */

type Dice = {
  /** From a to b, both included. */
  int: (a: number, b: number) => number;
  num: (a: number, b: number) => number;
  pick: <T>(list: readonly T[]) => T;
  odds: (p: number) => boolean;
};
function dice(seed: number): Dice {
  let s = seed >>> 0;
  const next = () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const num = (a: number, b: number) => a + next() * (b - a);
  return { num, int: (a, b) => Math.floor(num(a, b + 1)), pick: (list) => list[Math.floor(next() * list.length)], odds: (p) => next() < p };
}

const HUES = [["Red", 6], ["Orange", 26], ["Golden", 42], ["Lime", 84], ["Green", 128], ["Teal", 172], ["Blue", 210], ["Violet", 262], ["Pink", 334]] as const;
/** One main color in three tones, and a second color that goes with it. */
function paints(d: Dice) {
  const [word, hue] = d.pick(HUES);
  const other = hue + d.pick([150, 180, 210, 60, -60]);
  const hsl = (h: number, s: number, l: number) => `hsl(${Math.round((h + 360) % 360)}, ${s}%, ${l}%)`;
  return { word, main: hsl(hue, 56, 58), dark: hsl(hue, 50, 42), light: hsl(hue, 62, 76), second: hsl(other, 54, 60), deep: hsl(other, 46, 42) };
}
type Paints = ReturnType<typeof paints>;

const eyes = (p: Pile, x: number, y: number, z: number) => p.pair(x, y, z, INK);

const KINDS: Record<string, (p: Pile, d: Dice, c: Paints) => string | void> = {
  mushroom(p, d, c) {
    const [r, h] = [d.int(5, 7), d.int(4, 7)];
    for (let y = 0; y < h; y++) p.disc(y, y ? 1.6 : 2.3, CREAM);
    const dots = d.int(3, 5);
    p.ball(0, h, 0, r, d.num(3.6, 5.5), r, (x, y, z) => (y < 0 ? "" : y === 0 && x * x + z * z < (r - 1) ** 2 ? CREAM : (x * 2 + y * 3 + z * 5 + 60) % (dots + 6) < 2 && y > 0 ? CREAM : c.main));
  },
  flower(p, d, c) {
    const [n, h, long] = [d.int(5, 6), d.int(6, 9), d.num(4.2, 5)];
    for (let y = 0; y < h; y++) p.put(0, y, 0, "#5f9950");
    for (const [s, y] of [[1, d.int(2, 4)], [-1, d.int(2, 5)]]) for (let i = 1; i <= 3; i++) p.put(s * i, y + (i > 1 ? 1 : 0), 0, LEAF).put(s * i, y + (i > 1 ? 1 : 0), 1, LEAF);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + Math.PI / 2;
      p.ball(Math.cos(a) * long, h + 4 + Math.sin(a) * long, 0, 1.9, 1.9, 0.9, i % 2 ? c.main : c.light);
    }
    p.ball(0, h + 4, 0, 2.3, 2.3, 1.6, c.word === "Golden" || c.word === "Orange" ? "#7a4f35" : GOLD).disc(-1, 3.4, "#b5653f").disc(-2, 2.6, "#a05635").disc(-3, 2.6, "#a05635");
  },
  cactus(p, d, c) {
    const h = d.int(9, 13);
    const green = (x: number, y: number, z: number) => ((x + z) % 2 ? "#5f9950" : LEAF);
    p.box(-1, 1, 0, h, -1, 1, green);
    for (const s of d.pick([[1, -1], [1], [-1, 1]])) {
      const y = d.int(3, h - 5);
      p.box(Math.min(s * 2, s * 4), Math.max(s * 2, s * 4), y, y, 0, 0, LEAF).box(s * 4, s * 4, y, y + d.int(2, 5), 0, 0, LEAF);
    }
    p.disc(h + 1, 1, c.main).put(0, h + 2, 0, GOLD).disc(-1, 3.4, c.second).disc(-2, 3.4, c.deep).disc(-3, 2.6, c.deep);
  },
  "pine tree"(p, d, c) {
    const layers = d.int(3, 4);
    p.disc(-1, 5.6, d.odds(0.5) ? CREAM : "#7fae6a").box(0, 0, 0, 2, 0, 0, WOOD);
    let y = 3;
    for (let i = 0; i < layers; i++) for (let r = layers - i + 1.6; r > 0.3; r -= 1.2) p.disc(y++, r, r < 1.6 + i * 0.3 ? c.light : c.dark);
    p.put(0, y, 0, GOLD);
    for (let i = d.int(4, 14); i > 0; i--) {
      const [a, h] = [d.num(0, 6.3), d.int(3, 5)];
      p.put(Math.cos(a) * (layers + 1.6), h, Math.sin(a) * (layers + 1.6), d.pick([RED, GOLD, c.second]));
    }
  },
  monster(p, d, c) {
    const [w, h, deep] = [d.int(3, 5), d.int(6, 9), d.int(2, 3)];
    p.box(-w, w, 0, h, -deep, deep, (x, y) => (y < 3 && Math.abs(x) < w - 1 ? c.light : c.main));
    for (let y = 1; y < h; y += 2) if (d.odds(0.5)) p.box(-w, w, y, y, -deep, -deep, c.dark);
    const one = d.odds(0.35);
    if (one) p.box(-1, 1, h - 3, h - 1, deep + 1, deep + 1, CREAM).put(0, h - 2, deep + 2, INK);
    else p.pair(2, h - 2, deep + 1, CREAM).pair(1, h - 2, deep + 1, CREAM).pair(1, h - 2, deep + 2, INK);
    const grin = d.int(1, w - 1);
    p.box(-grin, grin, h - 5, h - 5, deep + 1, deep + 1, INK).pair(grin, h - 4, deep + 1, CREAM);
    const horn = d.int(1, 3);
    for (let i = 0; i < horn; i++) p.pair(w - (d.odds(0.3) ? 1 : 0), h + 1 + i, 0, c.second);
    for (let y = 0; y < d.int(2, 4); y++) p.pair(w + 1 + (y > 1 ? 1 : 0), 4 - y, 0, c.main);
    for (let x = w; x >= 0; x -= 2) p.pair(x, -1, 0, c.dark).pair(x, -1, 1, c.dark);
  },
  animal(p, d, c) {
    p.facing = -1;
    const [name, neck, leg, ear, nose] = d.pick([["giraffe", 7, 5, 1, 1], ["elephant", 1, 3, 3, 5], ["pig", 0, 2, 1, 1], ["sheep", 1, 2, 1, 1], ["horse", 3, 4, 1, 2], ["bunny", 0, 1, 4, 0], ["llama", 5, 4, 2, 1]] as const);
    const [long, wide] = [d.int(3, 5), name === "giraffe" || name === "horse" || name === "llama" ? 1 : 2];
    const coat = (x: number, y: number, z: number) => (name === "giraffe" && (x * 3 + y * 2 + z * 5 + 90) % 5 < 2 ? c.dark : name === "sheep" ? ((x + y + z) % 2 ? CREAM : c.light) : c.main);
    p.box(-long, long, leg, leg + 3, -wide, wide, coat);
    for (const x of [-long, long]) for (const z of [-wide, wide]) p.box(x, x, 0, leg - 1, z, z, (_x, y) => (y ? c.main : c.dark));
    const top = leg + 3 + neck;
    p.box(long, long + 1, leg + 3, top, -Math.min(1, wide), Math.min(1, wide), coat);
    p.box(long, long + 3, top, top + 3, -wide, wide, name === "sheep" ? c.dark : coat).put(long + 3, top + 2, wide + 1, INK).put(long + 3, top + 2, -wide - 1, INK);
    if (name === "elephant") {
      for (let i = 0; i < nose; i++) p.put(long + 4 + (i > 2 ? 1 : 0), top + 1 - i, 0, c.main);
      p.box(long, long + 1, top - 1, top + 3, wide + 1, wide + 2, c.light).box(long, long + 1, top - 1, top + 3, -wide - 2, -wide - 1, c.light);
    } else {
      for (let i = 1; i <= ear; i++) for (const z of [-wide, wide]) p.put(long + 1, top + 3 + i, z, i === ear ? c.dark : c.main);
      if (nose) p.box(long + 4, long + 3 + nose, top, top + 1, -1, 1, c.light);
    }
    const tail = d.int(1, 4);
    for (let i = 1; i <= tail; i++) p.put(-long - i, leg + 3 + (d.odds(0.5) ? 0 : 1), 0, i === tail ? c.second : c.dark);
    return name;
  },
  fish(p, d, c) {
    p.facing = -1;
    const [rx, ry, band] = [d.num(5, 7), d.num(3.2, 5), d.int(2, 4)];
    p.ball(0, 0, 0, rx, ry, 2.3, (x) => ((x + 30) % (band * 2) < band ? c.main : c.second));
    for (let i = 0; i < 4; i++) for (let y = -i - 1; y <= i + 1; y++) p.put(-Math.floor(rx) - i, y, 0, i === 3 ? c.light : c.dark);
    for (let i = 0; i < 3; i++) p.box(-2 + i, 2 - i, Math.floor(ry) + i, Math.floor(ry) + i, 0, 0, c.dark);
    const x = Math.round(rx) - 2;
    for (const z of [-2, 2]) p.put(x, 1, z, CREAM).put(x, 1, z * 1.5, INK).put(0, -1, z * 1.5, c.light).put(-1, -2, z * 1.5, c.light);
  },
  whale(p, d, c) {
    p.facing = -1;
    const r = d.num(6.2, 7.6);
    p.ball(0, 0, 0, r, 3.6, 3.4, (_x, y) => (y < -1 ? CREAM : c.main));
    for (let i = 0; i < 4; i++) p.put(-Math.floor(r) - i, i, 0, c.main).put(-Math.floor(r) - i, i, 1, c.main);
    for (const s of [-1, 1]) for (let i = 1; i <= 3; i++) p.put(-Math.floor(r) - 3 - (i > 1 ? 1 : 0), 4, s * i, c.dark).put(-Math.floor(r) - 4, 4, s * i, c.dark);
    for (const z of [-4, 4]) p.put(Math.round(r) - 3, 0, z * 0.75, INK).box(-1, 1, -2, -2, z, z, c.dark);
    const jet = d.int(2, 4);
    for (let i = 0; i < jet; i++) p.put(1, 4 + i, 0, SKY);
    p.put(2, 4 + jet, 0, SKY).put(0, 4 + jet, 0, SKY).put(3, 3 + jet, 0, SKY).put(-1, 3 + jet, 0, SKY);
  },
  "flying saucer"(p, d, c) {
    const r = d.int(6, 8);
    p.disc(0, r - 2, c.dark).disc(1, r, (x, z) => (x * x + z * z > (r - 1.2) ** 2 && (x + z + 40) % 3 === 0 ? GOLD : STEEL)).disc(2, r - 2, c.main);
    p.ball(0, 2, 0, 3.4, d.num(3, 4.4), 3.4, (_x, y) => (y < 1 ? "" : SKY)).put(0, 6, 0, c.second).put(0, 7, 0, c.second);
    const beam = d.int(3, 6);
    for (let i = 1; i <= beam; i++) p.disc(-i, 0.8 + i * 0.35, (x, z) => ((x + z + i) % 2 ? GOLD : CREAM));
  },
  planet(p, d, c) {
    const [r, tilt, band] = [d.num(3.8, 4.8), d.num(-0.5, 0.5), d.int(2, 4)];
    p.ball(0, 0, 0, r, r, r, (x, y, z) => ((Math.floor(y + x * 0.2 + 20) % band === 0) !== ((x * 7 + z * 3 + y) % 11 === 0) ? c.main : c.light));
    for (let i = 0; i < 90; i++)
      for (const q of d.odds(0.98) ? [r + 2, r + 3] : [r + 2]) {
        const a = (i / 90) * Math.PI * 2;
        p.put(Math.cos(a) * q, Math.cos(a) * q * tilt, Math.sin(a) * q, q > r + 2.5 ? c.second : c.deep);
      }
    if (d.odds(0.6)) p.ball(r + 4, r, -2, 1.3, 1.3, 1.3, CREAM);
  },
  house(p, d, c) {
    const [w, h, deep] = [d.int(4, 6), d.int(4, 7), d.int(3, 5)];
    const glow = d.odds(0.5) ? GOLD : SKY;
    p.box(-w - 2, w + 2, -1, -1, -deep - 2, deep + 2, (x, _y, z) => ((x + z) % 3 ? "#7fae6a" : "#6d9c5b"));
    p.box(-w, w, 0, h, -deep, deep, (x, y, z) => (Math.abs(z) === deep && y % 3 === 2 && Math.abs(x) % 3 === 2 && y < h ? glow : Math.abs(x) === w && y % 3 === 2 && Math.abs(z) % 3 === 1 ? glow : c.light));
    p.box(0, 1, 0, 2, deep, deep, WOOD);
    for (let i = 0; i <= deep + 1; i++) p.box(-w - 1, w + 1, h + 1 + i, h + 1 + i, -(deep + 1 - i), deep + 1 - i, i % 2 ? c.main : c.dark);
    p.box(w - 2, w - 2, h + 2, h + deep + 4, -2, -2, "#a05635");
  },
  city(p, d, c) {
    p.box(-6, 6, -1, -1, -6, 6, INK);
    for (const x of [-5, -1, 3]) for (const z of [-5, -1, 3]) {
      const h = d.int(2, 12);
      const wall = d.pick([c.main, c.dark, STEEL, c.second, CREAM]);
      p.box(x, x + 2, 0, h, z, z + 2, (a, y, b) => (y % 2 && y < h && (a * 3 + y * 5 + b * 7 + h) % 3 ? "#ffe2a0" : wall));
      if (h > 9) p.box(x + 1, x + 1, h + 1, h + 3, z + 1, z + 1, RED);
    }
    return "city";
  },
  "ice cream"(p, d, c) {
    for (let y = 0; y <= 6; y++) p.disc(y, 0.6 + y * 0.45, (x, z) => ((x + z + y) % 2 ? "#d9a35c" : "#c08743"));
    const flavors = [c.main, c.light, c.second, CREAM, "#7a4f35"];
    const scoops = d.int(1, 3);
    for (let i = 0; i < scoops; i++) {
      const f = d.pick(flavors);
      p.ball(0, 8 + i * 4, 0, 3.8 - i * 0.4, 3.2, 3.8 - i * 0.4, (x, y, z) => ((x * 5 + y * 3 + z * 7 + 80) % 13 === 0 ? c.deep : f));
    }
    p.ball(0, 11 + (scoops - 1) * 4, 0, 1.2, 1.2, 1.2, RED);
  },
  cake(p, d, c) {
    const tiers = d.int(2, 3);
    p.disc(-1, 8, STEEL);
    let y = 0;
    for (let i = 0; i < tiers; i++) {
      const r = 6.6 - i * (tiers === 2 ? 2.6 : 2);
      const tone = d.pick([c.main, c.light, c.second, CREAM]);
      for (let k = 0; k < 3; k++) p.disc(y++, r, (x, z) => (k === 2 || (k === 1 && (x * 3 + z * 5 + 60) % 4 === 0) ? CREAM : tone));
    }
    for (const [x, z] of [[0, 0], [1, 1], [-1, -1], [1, -1], [-1, 1]].slice(0, d.int(1, 5))) p.put(x, y, z, c.deep).put(x, y + 1, z, c.deep).put(x, y + 2, z, GOLD);
  },
  burger(p, d, c) {
    let y = 0;
    const layer = (r: number, color: string | ((x: number, z: number) => string)) => p.disc(y++, r, color);
    layer(5, "#c08743");
    layer(5.4, "#d9a35c");
    for (let i = d.int(1, 3); i > 0; i--) {
      layer(5.6, "#6b4229");
      layer(5.6, "#7a4f35");
      layer(6.3, (x, z) => ((x + z) % 2 ? LEAF : "#5f9950"));
      if (d.odds(0.7)) layer(5.4, d.pick([GOLD, RED, c.main]));
    }
    p.ball(0, y - 1, 0, 5.7, d.num(3.4, 4.6), 5.7, (x, h, z) => (h < 1 ? "" : (x * 5 + z * 3 + h * 7 + 70) % 11 === 0 ? CREAM : "#d9a35c"));
    return "burger";
  },
  donut(p, d, c) {
    const [r, t] = [d.num(5, 6), d.num(2.2, 2.8)];
    for (let x = -9; x <= 9; x++) for (let y = -9; y <= 9; y++) for (let z = -3; z <= 3; z++) {
      if ((Math.hypot(x, y) - r) ** 2 + z * z > t * t) continue;
      p.put(x, y, z, z > 0 ? ((x * 3 + y * 7 + z + 90) % 7 === 0 ? d.pick([c.second, CREAM, GOLD]) : c.main) : "#d9a35c");
    }
  },
  heart(p, d, c) {
    const deep = d.int(1, 2);
    const stripe = d.int(3, 6);
    for (let x = -7; x <= 7; x++) for (let y = -7; y <= 6; y++) {
      const a = Math.abs(x);
      const lobe = Math.hypot(a - 3.5, y - 2.4);
      if (lobe > 3.7 && !(y <= 2 && a <= (y + 7.6) * 0.76)) continue;
      const rim = y > 2 ? lobe > 2.6 : a > (y + 7.6) * 0.76 - 1.4;
      p.box(x, x, y, y, rim ? 1 - deep : -deep, rim ? deep : deep + 1, (x + y + 40) % stripe ? c.main : c.light);
    }
  },
  gem(p, d, c) {
    const [r, a, b] = [d.int(5, 7), d.int(1, 4), d.int(2, 5)];
    for (let i = 0; i <= r; i++) p.disc(-i, r - i + 0.3, (x, z) => ((Math.abs(x) * a + Math.abs(z) + i) % b ? c.main : c.dark));
    for (let i = d.int(0, 6); i > 0; i--) p.put(d.int(-r - 3, r + 3), d.int(4, 7), d.int(-3, 3), CREAM);
    p.disc(1, r + 0.3, c.light).disc(2, r - 0.7, c.main).disc(3, r - 2, c.light);
  },
  volcano(p, d, c) {
    const [h, r] = [d.int(6, 9), d.num(6.6, 7.6)];
    p.disc(-1, 8, "#4f86b8");
    for (let y = 0; y <= h; y++) p.disc(y, r - (y / h) * (r - 2.2), (x, z) => (y === h && x * x + z * z < 3 ? "#ff8a3c" : (x * 5 + z * 3 + 40) % 9 === 0 && y > 1 ? "#ff8a3c" : y < 1 ? "#7fae6a" : y % 2 ? "#665340" : "#584736"));
    for (let i = d.int(8, 14); i > 0; i--) p.put(d.int(-4, 4), h + d.int(2, 6), d.int(-4, 4), d.pick([GOLD, RED, "#ff8a3c", c.main]));
  },
  butterfly(p, d, c) {
    p.box(0, 0, -4, 3, 0, 0, INK).put(0, 4, 0, INK).pair(1, 5, 0, INK).pair(2, 6, 0, INK);
    const [a, b, s] = [d.num(3.4, 4.6), d.num(2.4, 3.6), d.int(3, 5)];
    for (const [cx, cy, rx, ry] of [[a + 0.6, 2, a, 3.6], [b + 0.8, -3.4, b, 2.8]])
      for (let x = 1; x <= 10; x++) for (let y = -8; y <= 8; y++) {
        const q = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2;
        if (q > 1) continue;
        p.pair(x, y, Math.floor(x / 3), q > 0.72 ? c.dark : (x + y + 40) % s === 0 ? c.second : c.main);
      }
  },
  sailboat(p, d, c) {
    const [long, mast] = [d.int(5, 7), d.int(9, 12)];
    for (let y = 0; y < 3; y++) for (let x = -long - y + 1; x <= long + y; x++) for (let z = -2; z <= 2; z++) if (Math.abs(z) < 2 || Math.abs(x) < long - 1 + y) p.put(x, y, z, y === 2 ? CREAM : c.dark);
    p.box(0, 0, 3, mast + 2, 0, 0, WOOD);
    for (let y = 4; y <= mast; y++) {
      const w = Math.round((mast - y) * 0.7);
      p.box(1, 1 + w, y, y, 0, 0, y % d.int(2, 4) ? CREAM : c.main).box(-1 - Math.floor(w * 0.6), -1, y, y, 0, 0, c.second);
    }
    p.put(1, mast + 2, 0, RED).disc(-1, 9, (x, z) => ((x * 2 + z * 3 + 50) % 5 ? "#4f86b8" : SKY));
  },
  snowman(p, d, c) {
    p.disc(-1, 6, CREAM).ball(0, 3, 0, 4.4, 4, 4.4, CREAM).ball(0, 9, 0, 3.2, 3, 3.2, CREAM);
    eyes(p, 1, 10, 3).put(0, 9, 4, "#ef8b2c").put(0, 9, 5, "#ef8b2c").put(0, 4, 4, INK).put(0, 2, 4, INK).disc(6, 3.2, c.main).box(2, 2, 3, 6, 3, 3, c.main);
    const hat = d.int(2, 5);
    p.disc(12, 3.2, c.dark);
    for (let i = 0; i < hat; i++) p.disc(13 + i, 1.8, i ? c.dark : c.second);
    for (let i = 0; i < 4; i++) p.pair(4 + i, 5 + Math.floor(i / 2), 0, WOOD);
  },
  train(p, d, c) {
    p.facing = -1;
    const cars = d.int(1, 2);
    const x0 = 5;
    const wheels = (x: number) => { for (const z of [-3, 3]) p.box(x, x + 1, -1, 0, z, z, INK); };
    p.box(-1, x0, 1, 4, -2, 2, c.main).box(-3, -1, 1, 7, -2, 2, (_x, y, z) => (y === 5 || (y === 6 && Math.abs(z) < 2) ? SKY : c.dark)).box(-4, 0, 8, 8, -3, 3, c.second).box(4, 4, 5, 7, 0, 0, INK).box(3, 5, 8, 8, -1, 1, INK).put(x0 + 1, 3, 0, GOLD).box(x0 + 1, x0 + 1, 0, 1, -2, 2, RED);
    wheels(-3);
    wheels(1);
    wheels(4);
    for (let i = 0; i < cars; i++) {
      const x = -10 - i * 7;
      p.box(x, x + 5, 1, 3, -2, 2, i ? c.light : c.second).box(x + 1, x + 4, 4, 4, -1, 1, d.pick([GOLD, LEAF, INK, RED])).put(x + 6, 1, 0, INK);
      wheels(x);
      wheels(x + 4);
    }
    for (let i = 1; i <= 3; i++) p.ball(4 - i * 1.6, 8 + i * 1.8, 0, 0.7 + i * 0.3, 0.7 + i * 0.3, 0.7 + i * 0.3, CREAM);
  },
  helix(p, d, c) {
    const [r, turn] = [d.num(3.6, 5), d.num(0.36, 0.62)];
    for (let y = -9; y <= 9; y++) {
      const [x, z] = [Math.cos(y * turn) * r, Math.sin(y * turn) * r];
      p.ball(x, y, z, 1.1, 1.1, 1.1, c.main).ball(-x, y, -z, 1.1, 1.1, 1.1, c.second);
      if (y % 2 === 0) for (let k = -0.7; k <= 0.7; k += 0.2) p.put(x * k, y, z * k, CREAM);
    }
  },
  knot(p, d, c) {
    const [a, b] = d.pick([[2, 3], [3, 2], [2, 5], [3, 4]] as const);
    for (let i = 0; i < 260; i++) {
      const t = (i / 260) * Math.PI * 2;
      const r = 5 + 2.4 * Math.cos(b * t);
      p.ball(r * Math.cos(a * t), r * Math.sin(a * t), 2.8 * Math.sin(b * t), 1, 1, 1, i % 52 < 26 ? c.main : c.second);
    }
  },
  wave(p, d, c) {
    const [a, b, q] = [d.num(0.35, 0.75), d.num(0.35, 0.75), d.num(1.6, 3)];
    const ring = d.odds(0.5);
    for (let x = -8; x <= 8; x++) for (let z = -8; z <= 8; z++) {
      const y = Math.round((ring ? Math.cos(Math.hypot(x, z) * a * 1.6) : Math.sin(x * a) + Math.cos(z * b)) * q * (ring ? 1.4 : 0.8));
      p.put(x, y, z, y > q * 0.6 ? c.light : y < -q * 0.6 ? c.deep : c.main).put(x, y - 1, z, c.dark);
    }
  },
  // A shape that is nothing in particular: a random pattern, mirrored in every direction.
  sculpture(p, d, c) {
    const [size, fill] = [d.int(4, 5), d.num(0.42, 0.62)];
    for (let x = 0; x <= size; x++) for (let y = 0; y <= size + 1; y++) for (let z = 0; z <= x; z++) {
      if (x + y + z > size * 2 || !(x + y + z < 3 || d.odds(fill))) continue;
      const tone = [c.main, c.light, c.second, c.dark, c.deep][(x + y * 2 + z) % 5];
      for (const [u, v] of [[x, z], [z, x]]) for (const s of [1, -1]) for (const t of [1, -1]) p.put(u * s, y, v * t, tone).put(u * s, -y, v * t, tone);
    }
  },
};
export const KIND_NAMES = Object.keys(KINDS);

/** Makes one up. The same kind and seed always give the same thing. */
export function make(kind: string, seed: number): Build {
  const d = dice(seed);
  const c = paints(d);
  const p = new Pile();
  const name = KINDS[kind](p, d, c) || kind;
  return p.build(`${c.word} ${name}`);
}

let left: string[] = [];
let last = "";
const seen = new Set<string>();
/** A new shape on every call. Every kind has its turn before one comes back, and never in the same form. */
export function surprise(): Build {
  for (;;) {
    if (!left.length) {
      left = [...KIND_NAMES].sort(() => Math.random() - 0.5);
      if (left[left.length - 1] === last) left.reverse();
    }
    const kind = left.pop()!;
    // A kind that keeps repeating itself gives its turn to the next.
    for (let tries = 0; tries < 20; tries++) {
      const b = make(kind, Math.floor(Math.random() * 2 ** 32));
      const mark = b.voxels.join();
      if (b.voxels.length > MOST || seen.has(mark)) continue;
      seen.add(mark);
      last = kind;
      return b;
    }
  }
}
