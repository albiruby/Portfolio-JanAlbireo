/** The packed Blender scene. See scripts/canal-export.py for the file layout. */

/** Parts of the town, in the order of the exporter. The shaders know them by the same names. */
export const PARTS = [
  "PLASTER", "STONE", "DARKSTONE", "HOUSESTONE", "BRIDGE", "QUAY", "FOUNTAIN", "ROOF", "WOOD", "PAINT", "IRON", "BRASS", "TINT", "CLOTH", "SKIN", "AWNING",
  "BARK", "CARD", "LEAF", "PANE", "GLASS", "BULB", "STRING", "DECAL", "BED", "FALLING", "SOIL", "GLAZE", "HILL", "TERRACOTTA", "MARBLE", "DARK",
];
const MASKED = new Set([PARTS.indexOf("CARD"), PARTS.indexOf("LEAF")]);

export type Shape = {
  name: string;
  /** Metres that the packed value 1 stands for, for positions and for texture coordinates. */
  scale: number;
  uv: number;
  /** position xyz + u. */
  place: Int16Array;
  /** v + how late this piece appears while the town is built. */
  more: Int16Array;
  /** normal xyz + openness (ambient occlusion). */
  normal: Int8Array;
  /** colour rgb + part number. */
  paint: Uint8Array;
  index: Uint16Array;
  /** Triangles drawn solid. The rest, up to `tris`, are cut-out leaves. */
  solid: number;
  tris: number;
};

/** Everywhere one thing stands. */
export type Spots = {
  name: string;
  count: number;
  /** position xyz + how late it appears. */
  where: Float32Array;
  size: Float32Array;
  turn: Int8Array;
  /** colour rgb + a byte: light on a block, the room behind a pane, otherwise chance. */
  tone: Uint8Array;
};

export type Town = {
  shapes: Record<string, Shape>;
  spots: Record<string, Spots>;
  /** How bright the brightest room is. */
  paneMax: number;
  /** r: metres into a pavement, g: closeness to water, b: openness to the sky. */
  ground: { x: number; y: number; size: number; n: number; data: Uint8Array };
  /** flow x, flow y, distance to a boat or pier, depth. */
  water: { y0: number; step: number; cols: number; rows: number; t0: number; dt: number; data: Uint8Array };
  /** 0 where nobody can walk, else the height in centimetres + 200. */
  walk: { x: number; y: number; w: number; h: number; cell: number; data: Int16Array };
  /** x of the left bank for y = -80, -79, … and the direction that points away from the water. */
  bank: number[];
  shore: [number, number];
  width: number;
  waterZ: number;
  steps: [number, number];
  bridges: [number, number];
  glow: number[][];
  smoke: number[][];
  decals: number[][];
  pavements: [number, number][][];
};

type Head = Omit<Town, "shapes" | "spots" | "ground" | "water" | "walk"> & {
  meshes: { name: string; scale: number; uv: number; verts: number; tris: number; short: number; byte: number; index: number }[];
  kinds: { name: string; count: number; reach: number; size: number; short: number; byte: number }[];
  map: Omit<Town["ground"], "data">;
  water: Omit<Town["water"], "data">;
  walk: Omit<Town["walk"], "data">;
  groundAt: number;
  waterAt: number;
  walkAt: number;
};

let pending: Promise<Town> | null = null;

export function loadTown(onPart?: (done: number) => void): Promise<Town> {
  pending ??= fetchTown(onPart).catch((e) => {
    pending = null;
    throw e;
  });
  return pending;
}

async function fetchTown(onPart?: (done: number) => void) {
  const res = await fetch("/models/canal.bin");
  if (!res.ok || !res.body) throw new Error(`canal.bin: ${res.status}`);
  const total = Number(res.headers.get("content-length")) || 1.86e6;
  let got = 0;
  const count = new TransformStream<Uint8Array<ArrayBuffer>, Uint8Array<ArrayBuffer>>({
    transform(part, out) {
      got += part.byteLength;
      onPart?.(Math.min(1, got / total));
      out.enqueue(part);
    },
  });
  return unpack(await new Response(res.body.pipeThrough(count).pipeThrough(new DecompressionStream("gzip"))).arrayBuffer());
}

/** Undoes the "difference from the one before" that makes each column pack better. */
function sums(raw: ArrayLike<number>, from: number, n: number, out: Int16Array | Uint16Array | Int8Array | Uint8Array, step = 1, at = 0, by = 1) {
  for (let i = 0, v = 0; i < n; i++) out[at + i * step] = (v = (v + raw[from + i]) | 0) * by;
}

/** Things near the fountain appear first. */
export const lateness = (x: number, z: number, reach = 110) => Math.min(1, Math.hypot(x, z + 6) / reach);

function unpack(raw: ArrayBuffer): Town {
  const length = new DataView(raw).getUint32(0, true);
  const head = JSON.parse(new TextDecoder().decode(new Uint8Array(raw, 4, length))) as Head;
  const base = 4 + length;

  const shapes: Town["shapes"] = {};
  for (const m of head.meshes) {
    const n = m.verts;
    const shorts = new Int16Array(raw, base + m.short, n * 5);
    const bytes = new Uint8Array(raw, base + m.byte, n * 9);
    const place = new Int16Array(n * 4);
    const more = new Int16Array(n * 2);
    for (let k = 0; k < 4; k++) sums(shorts, k * n, n, place, 4, k);
    sums(shorts, 4 * n, n, more, 2, 0);
    const normal = new Int8Array(n * 4);
    const paint = new Uint8Array(n * 4);
    for (let k = 0; k < 4; k++) sums(bytes, k * n, n, normal, 4, k);
    for (let k = 0; k < 4; k++) sums(bytes, (4 + k) * n, n, paint, 4, k);
    const late = new Uint8Array(n);
    sums(bytes, 8 * n, n, late);
    for (let i = 0; i < n; i++) more[i * 2 + 1] = late[i] * 258;

    const packed = new Uint16Array(m.tris * 3);
    sums(new Int16Array(raw, base + m.index, m.tris * 3), 0, m.tris * 3, packed);
    // Leaves are cut out of cards by another program, so they go last.
    const index = new Uint16Array(m.tris * 3);
    let q = 0;
    let solid = 0;
    for (const cards of [false, true]) {
      for (let i = 0; i < packed.length; i += 3)
        if (MASKED.has(paint[packed[i] * 4 + 3]) === cards) {
          index[q++] = packed[i];
          index[q++] = packed[i + 1];
          index[q++] = packed[i + 2];
        }
      if (!cards) solid = q / 3;
    }
    shapes[m.name] = { name: m.name, scale: m.scale, uv: m.uv, place, more, normal, paint, index, solid, tris: m.tris };
  }

  const spots: Town["spots"] = {};
  for (const m of head.kinds) {
    const n = m.count;
    const shorts = new Int16Array(raw, base + m.short, n * 6);
    const bytes = new Uint8Array(raw, base + m.byte, n * 8);
    const row = new Int16Array(n);
    const where = new Float32Array(n * 4);
    const size = new Float32Array(n * 3);
    const turn = new Int8Array(n * 4);
    const tone = new Uint8Array(n * 4);
    for (let k = 0; k < 6; k++) {
      sums(shorts, k * n, n, row);
      if (k < 3) for (let i = 0; i < n; i++) where[i * 4 + k] = (row[i] / 32767) * m.reach;
      else for (let i = 0; i < n; i++) size[i * 3 + k - 3] = (row[i] / 32767) * m.size;
    }
    const far = /^TREEFAR|CYPRESS/.test(m.name) ? 1500 : 110;
    for (let i = 0; i < n; i++) {
      for (let k = 0; k < 4; k++) {
        turn[i * 4 + k] = bytes[k * n + i];
        tone[i * 4 + k] = bytes[(4 + k) * n + i];
      }
      where[i * 4 + 3] = lateness(where[i * 4], where[i * 4 + 2], far);
    }
    spots[m.name] = { name: m.name, count: n, where, size, turn, tone };
  }

  const plane = (at: number, rows: number, cols: number, planes: number, by: number, out: Uint8Array, channels: number) => {
    const bytes = new Uint8Array(raw, base + at, rows * cols * planes);
    for (let p = 0; p < planes; p++) for (let j = 0; j < rows; j++) sums(bytes, (p * rows + j) * cols, cols, out, channels, j * cols * channels + p, by);
    return out;
  };
  const { map, water, walk } = head;
  const paces = new Int16Array(walk.w * walk.h);
  const steps = new Int16Array(raw, base + head.walkAt, walk.w * walk.h);
  for (let j = 0; j < walk.h; j++) sums(steps, j * walk.w, walk.w, paces, 1, j * walk.w);
  return {
    ...head,
    shapes,
    spots,
    ground: { ...map, data: plane(head.groundAt, map.n, map.n, 3, 1, new Uint8Array(map.n * map.n * 4), 4) },
    water: { ...water, data: plane(head.waterAt, water.rows, water.cols, 4, 1, new Uint8Array(water.rows * water.cols * 4), 4) },
    walk: { ...walk, data: paces },
  };
}

/** x of the left bank at a y of the Blender file. */
export function bankAt(t: Town, y: number) {
  const v = Math.min(t.bank.length - 1.001, Math.max(0, y + 80));
  const i = v | 0;
  return t.bank[i] + (t.bank[i + 1] - t.bank[i]) * (v - i);
}

/** A point of the canal, `across` metres from the left bank. In the page's axes: x east, z south. */
export function onCanal(t: Town, y: number, across: number) {
  return { x: bankAt(t, y) - t.shore[0] * across, z: -(y - t.shore[1] * across) };
}
