/** One kind of thing in the village: its mesh and every place it stands. */
export type Kind = {
  name: string;
  /** Metres that the packed value 1 stands for, for positions and for texture coordinates. */
  scale: number;
  uv: number;
  /** position xyz + u, then anchor xyz + v. */
  shape: Int16Array;
  /** normal xyz + openness (ambient occlusion). */
  normal: Int8Array;
  /** colour rgb + part number. */
  paint: Uint8Array;
  index: Uint16Array;
  /** Triangles drawn solid. The rest, up to `tris`, are leaf cards in random order. */
  solid: number;
  tris: number;
  count: number;
  /** Per instance: position xyz + scale, quaternion, colour rgb + a random byte. */
  where: Float32Array;
  turn: Float32Array;
  tone: Uint8Array;
};

export type Village = {
  size: number;
  /** Height samples per side, from north-west, in metres. */
  grid: number;
  height: Float32Array;
  /** 0 walk on the ground, -32768 blocked, anything else is a deck height in millimetres. */
  walk: Int16Array;
  /** Maps of soft x soft pixels: lake, flow x, flow z, grass; and the wobble of the season borders. */
  soft: number;
  maps: Uint8Array;
  warp: Uint8Array;
  kinds: Record<string, Kind>;
};

type Head = {
  size: number;
  grid: number;
  soft: number;
  height: number;
  walk: number;
  softAt: number;
  warpAt: number;
  meshes: {
    name: string;
    scale: number;
    uv: number;
    verts: number;
    solid: number;
    tris: number;
    count: number;
    short: number;
    byte: number;
    index: number;
    where: number;
    tone: number;
  }[];
};

let pending: Promise<Village> | null = null;

/** The packed Blender scene. See scripts/village-export.py for the file layout. */
export function loadVillage(onPart?: (done: number) => void): Promise<Village> {
  pending ??= fetchVillage(onPart).catch((e) => {
    pending = null;
    throw e;
  });
  return pending;
}

async function fetchVillage(onPart?: (done: number) => void) {
  const res = await fetch("/models/village.bin");
  if (!res.ok || !res.body) throw new Error(`village.bin: ${res.status}`);
  const total = Number(res.headers.get("content-length")) || 1.5e6;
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
function sums(raw: Int16Array, from: number, n: number, out: Int16Array | Uint16Array, step = 1, at = 0) {
  for (let i = 0, v = 0; i < n; i++) out[at + i * step] = v = (v + raw[from + i]) | 0;
}

function unpack(raw: ArrayBuffer): Village {
  const length = new DataView(raw).getUint32(0, true);
  const head = JSON.parse(new TextDecoder().decode(new Uint8Array(raw, 4, length))) as Head;
  const base = 4 + length;
  const { grid, soft } = head;

  const kinds: Record<string, Kind> = {};
  for (const m of head.meshes) {
    const n = m.verts;
    const shorts = new Int16Array(raw, base + m.short, n * 8);
    const bytes = new Uint8Array(raw, base + m.byte, n * 9);
    const shape = new Int16Array(n * 8);
    // Packed as px py pz ax ay az u v; the graphics card gets px py pz u ax ay az v.
    [0, 1, 2, 4, 5, 6, 3, 7].forEach((slot, column) => sums(shorts, column * n, n, shape, 8, slot));
    const normal = new Int8Array(n * 4);
    const paint = new Uint8Array(n * 4);
    for (let i = 0; i < n; i++) {
      for (let k = 0; k < 3; k++) {
        normal[i * 4 + k] = (bytes[k * n + i] << 24) >> 24;
        paint[i * 4 + k] = bytes[(4 + k) * n + i];
      }
      normal[i * 4 + 3] = bytes[3 * n + i] >> 1;
      paint[i * 4 + 3] = bytes[7 * n + i];
    }
    const index = new Uint16Array(m.tris * 3);
    sums(new Int16Array(raw, base + m.index, m.tris * 3), 0, m.tris * 3, index);

    const rows = new Float32Array(raw, base + m.where, m.count * 8);
    const tones = new Uint8Array(raw, base + m.tone, m.count * 3);
    const where = new Float32Array(m.count * 4);
    const turn = new Float32Array(m.count * 4);
    const tone = new Uint8Array(m.count * 4);
    for (let i = 0; i < m.count; i++) {
      for (let k = 0; k < 4; k++) {
        where[i * 4 + k] = rows[k * m.count + i];
        turn[i * 4 + k] = rows[(4 + k) * m.count + i];
      }
      for (let k = 0; k < 3; k++) tone[i * 4 + k] = tones[i * 3 + k];
      tone[i * 4 + 3] = (i * 157 + 31) & 255;
    }
    kinds[m.name] = { name: m.name, scale: m.scale, uv: m.uv, shape, normal, paint, index, solid: m.solid, tris: m.tris, count: m.count, where, turn, tone };
  }

  const steps = new Int16Array(raw, base + head.height, grid * grid);
  const row = new Int16Array(grid);
  const height = new Float32Array(grid * grid);
  for (let j = 0; j < grid; j++) {
    sums(steps, j * grid, grid, row);
    for (let i = 0; i < grid; i++) height[j * grid + i] = row[i] / 1000;
  }
  return {
    size: head.size,
    grid,
    height,
    walk: new Int16Array(raw, base + head.walk, grid * grid),
    soft,
    maps: new Uint8Array(raw, base + head.softAt, soft * soft * 4),
    warp: new Uint8Array(raw, base + head.warpAt, soft * soft * 2),
    kinds,
  };
}

/** Reads the height map between its samples. */
export function heightAt(v: Village, x: number, z: number) {
  const { grid, size, height } = v;
  const u = Math.min(grid - 1.001, Math.max(0, (x / size + 0.5) * (grid - 1)));
  const w = Math.min(grid - 1.001, Math.max(0, (z / size + 0.5) * (grid - 1)));
  const i = u | 0;
  const j = w | 0;
  const a = u - i;
  const b = w - j;
  const at = j * grid + i;
  return (height[at] * (1 - a) + height[at + 1] * a) * (1 - b) + (height[at + grid] * (1 - a) + height[at + grid + 1] * a) * b;
}
