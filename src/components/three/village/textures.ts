import {
  CanvasTexture,
  ClampToEdgeWrapping,
  DataTexture,
  DataUtils,
  HalfFloatType,
  LinearFilter,
  LinearMipmapLinearFilter,
  RedFormat,
  RepeatWrapping,
  RGBAFormat,
  RGFormat,
  Texture,
  UnsignedByteType,
} from "three";
import type { Village } from "./model";

/* Everything here is computed when the page opens, so none of it has to be downloaded. */

export function random(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Gradient noise that repeats after n pixels, levelled to an average of a half. */
function clouds(n: number, period: number, octaves: number, seed: number) {
  const out = new Float32Array(n * n);
  const rnd = random(seed);
  for (let o = 0, amp = 1; o < octaves; o++, amp *= 0.5, period *= 2) {
    const gx = new Float32Array(period * period);
    const gy = new Float32Array(period * period);
    for (let i = 0; i < gx.length; i++) {
      const a = rnd() * Math.PI * 2;
      gx[i] = Math.cos(a) * amp;
      gy[i] = Math.sin(a) * amp;
    }
    const cell = n / period;
    for (let y = 0; y < n; y++) {
      const v = y / cell;
      const j = v | 0;
      const fy = v - j;
      const sy = fy * fy * fy * (fy * (fy * 6 - 15) + 10);
      const j0 = j * period;
      const j1 = ((j + 1) % period) * period;
      for (let x = 0; x < n; x++) {
        const u = x / cell;
        const i = u | 0;
        const fx = u - i;
        const sx = fx * fx * fx * (fx * (fx * 6 - 15) + 10);
        const i1 = (i + 1) % period;
        const a = gx[j0 + i] * fx + gy[j0 + i] * fy;
        const b = gx[j0 + i1] * (fx - 1) + gy[j0 + i1] * fy;
        const c = gx[j1 + i] * fx + gy[j1 + i] * (fy - 1);
        const d = gx[j1 + i1] * (fx - 1) + gy[j1 + i1] * (fy - 1);
        out[y * n + x] += (a + (b - a) * sx) * (1 - sy) + (c + (d - c) * sx) * sy;
      }
    }
  }
  let sum = 0;
  for (const v of out) sum += v * v;
  const k = 0.17 / Math.sqrt(sum / out.length);
  for (let i = 0; i < out.length; i++) out[i] = 0.5 + out[i] * k;
  return out;
}

/** Distance to the nearest border between cells: the shape of cracks in ice and of light under water. */
function cells(n: number, count: number, seed: number) {
  const rnd = random(seed);
  const px = Float32Array.from({ length: count * count }, () => 0.12 + rnd() * 0.76);
  const py = Float32Array.from({ length: count * count }, () => 0.12 + rnd() * 0.76);
  const out = new Float32Array(n * n);
  const dx = new Float32Array(25);
  const dy = new Float32Array(25);
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const u = (x / n) * count;
      const v = (y / n) * count;
      const i = u | 0;
      const j = v | 0;
      let best = 9;
      let at = 0;
      for (let k = 0; k < 25; k++) {
        const ci = i + (k % 5) - 2;
        const cj = j + ((k / 5) | 0) - 2;
        const c = ((cj + count) % count) * count + ((ci + count) % count);
        dx[k] = ci + px[c] - u;
        dy[k] = cj + py[c] - v;
        const d = dx[k] * dx[k] + dy[k] * dy[k];
        if (d < best) {
          best = d;
          at = k;
        }
      }
      let edge = 9;
      for (let k = 0; k < 25; k++) {
        if (k === at) continue;
        const ex = dx[k] - dx[at];
        const ey = dy[k] - dy[at];
        edge = Math.min(edge, ((dx[k] + dx[at]) * ex + (dy[k] + dy[at]) * ey) / (2 * Math.hypot(ex, ey)));
      }
      out[y * n + x] = edge;
    }
  }
  return out;
}

const byte = (v: number) => Math.max(0, Math.min(255, Math.round(v * 255)));

export function finish<T extends Texture>(t: T, repeat = false, mips = false) {
  t.wrapS = t.wrapT = repeat ? RepeatWrapping : ClampToEdgeWrapping;
  t.magFilter = LinearFilter;
  t.minFilter = mips ? LinearMipmapLinearFilter : LinearFilter;
  t.generateMipmaps = mips;
  t.needsUpdate = true;
  return t;
}

/** r and g: two soft noises. b: fine grain. a: distance to the border between cells. */
export function noiseTexture() {
  const n = 512;
  const soft = clouds(n, 4, 6, 11);
  const other = clouds(n, 5, 5, 23);
  const fine = clouds(n, 32, 3, 37);
  const edge = cells(n, 8, 41);
  const data = new Uint8Array(n * n * 4);
  for (let i = 0; i < n * n; i++) {
    data[i * 4] = byte(soft[i]);
    data[i * 4 + 1] = byte(other[i]);
    data[i * 4 + 2] = byte(fine[i]);
    data[i * 4 + 3] = byte(edge[i]);
  }
  const t = finish(new DataTexture(data, n, n, RGBAFormat, UnsignedByteType), true, true);
  t.anisotropy = 4;
  return t;
}

/** How far a point is inside one leaf of half-length 1. Negative is outside. */
const LEAF: ((x: number, y: number) => number)[] = [
  // oak: a long leaf with soft lobes
  (x, y) => {
    const t = (x + 1) / 2;
    if (t <= 0 || t >= 1) return -Math.hypot(Math.max(0, Math.abs(x) - 1), y) - 0.02;
    return 0.46 * Math.pow(Math.sin(Math.PI * Math.pow(t, 0.8)), 0.75) * (1 + 0.2 * Math.sin(t * 19)) - Math.abs(y);
  },
  // cherry: a flower with five petals
  (x, y) => 0.62 + 0.3 * Math.pow(Math.abs(Math.cos(Math.atan2(y, x) * 2.5)), 0.7) - Math.hypot(x, y),
  // maple: five points
  (x, y) => {
    const a = Math.atan2(y, x);
    const back = Math.abs(a) > 2.6 ? 0.25 : 1;
    return (0.36 + 0.62 * Math.pow(Math.abs(Math.cos(a * 2.45)), 1.7) * back - Math.hypot(x, y)) * 0.8;
  },
  // ivy: three blunt lobes
  (x, y) => 0.56 + 0.36 * Math.abs(Math.cos(Math.atan2(y, x) * 1.5)) - Math.hypot(x, y),
];

/** Four cards of leaves. r: distance to the edge (a half is the edge), g: which leaf, b: veins. */
export function leafTexture() {
  const n = 256;
  const data = new Uint8Array(n * n * 16);
  LEAF.forEach((shape, tile) => {
    const rnd = random(70 + tile);
    const many = [17, 14, 10, 9][tile];
    const big = [0.105, 0.1, 0.14, 0.155][tile];
    const leaves = Array.from({ length: many }, (_, i) => {
      const a = i * 2.4 + rnd();
      const r = i === 0 ? 0 : 0.1 + 0.27 * Math.sqrt(i / many);
      const turn = a + (rnd() - 0.5) * 1.6;
      return { x: 0.5 + Math.cos(a) * r, y: 0.5 + Math.sin(a) * r, c: Math.cos(turn), s: Math.sin(turn), size: big * (0.8 + rnd() * 0.4), id: rnd() };
    });
    const ox = (tile % 2) * n;
    const oy = (tile >> 1) * n;
    for (let j = 0; j < n; j++) {
      for (let i = 0; i < n; i++) {
        const u = (i + 0.5) / n;
        const v = (j + 0.5) / n;
        let far = -1;
        let top = -1;
        let id = 0.5;
        let vein = 0.5;
        for (const l of leaves) {
          const x = ((u - l.x) * l.c + (v - l.y) * l.s) / l.size;
          const y = (-(u - l.x) * l.s + (v - l.y) * l.c) / l.size;
          const d = shape(x, y) * l.size;
          far = Math.max(far, d);
          if (d > -0.012 && l.id > top) {
            top = id = l.id;
            const rib = tile === 1 ? Math.exp(-Math.hypot(x, y) * 5) * 0.7 : Math.exp(-Math.abs(y) * 14) * 0.4;
            vein = 0.62 + 0.3 * Math.min(1, d * 14) - rib * (tile === 1 ? 1 : -0.6);
          }
        }
        const at = ((oy + j) * n * 2 + ox + i) * 4;
        data[at] = byte(0.5 + far * 4);
        data[at + 1] = byte(id);
        data[at + 2] = byte(vein);
        data[at + 3] = 255;
      }
    }
  });
  const t = finish(new DataTexture(data, n * 2, n * 2, RGBAFormat, UnsignedByteType), false, true);
  t.anisotropy = 4;
  return t;
}

/** The twelve characters of the typed print, from empty to full. */
export function glyphTexture() {
  const w = 24;
  const h = 40;
  const c = document.createElement("canvas");
  c.width = w * 12;
  c.height = h;
  const g = c.getContext("2d")!;
  g.fillStyle = "#000";
  g.fillRect(0, 0, c.width, h);
  g.fillStyle = "#fff";
  g.font = "700 33px ui-monospace, Menlo, Consolas, monospace";
  g.textAlign = "center";
  g.textBaseline = "middle";
  [..." .:-=+*xo%#@"].forEach((s, i) => g.fillText(s, (i + 0.5) * w, h / 2 + 1));
  const t = finish(new CanvasTexture(c), false, true);
  t.flipY = false;
  return t;
}

export function heightTexture(v: Village) {
  const half = new Uint16Array(v.height.length);
  for (let i = 0; i < half.length; i++) half[i] = DataUtils.toHalfFloat(v.height[i]);
  return finish(new DataTexture(half, v.grid, v.grid, RedFormat, HalfFloatType));
}

export const softTexture = (v: Village) => finish(new DataTexture(v.maps as Uint8Array<ArrayBuffer>, v.soft, v.soft, RGBAFormat, UnsignedByteType));

export function warpTexture(v: Village) {
  const t = new DataTexture(v.warp as Uint8Array<ArrayBuffer>, v.soft, v.soft, RGFormat, UnsignedByteType);
  t.unpackAlignment = 1;
  return finish(t);
}

/** Warm light on the ground around lanterns and houses. r: how much, g and b: which way it comes from. */
export function glowTexture(v: Village) {
  const n = 256;
  const light = new Float32Array(n * n * 4);
  const m = v.size / n;
  const add = (x: number, z: number, power: number, reach: number) => {
    const ci = (x / v.size + 0.5) * n;
    const cj = (z / v.size + 0.5) * n;
    const r = reach / m;
    for (let j = Math.max(0, Math.ceil(cj - r)); j <= Math.min(n - 1, cj + r); j++) {
      for (let i = Math.max(0, Math.ceil(ci - r)); i <= Math.min(n - 1, ci + r); i++) {
        const dx = (ci - i - 0.5) * m;
        const dz = (cj - j - 0.5) * m;
        const d = Math.hypot(dx, dz);
        if (d >= reach) continue;
        const k = (power * (1 - d / reach) ** 2) / (1 + (d / 1.4) ** 2);
        const at = (j * n + i) * 4;
        light[at] += k;
        light[at + 1] += (k * dx) / (d + 0.5);
        light[at + 2] += (k * dz) / (d + 0.5);
      }
    }
  };
  const each = (kind: string, fn: (x: number, z: number) => void) => {
    const k = v.kinds[kind];
    for (let i = 0; i < k.count; i++) fn(k.where[i * 4], k.where[i * 4 + 2]);
  };
  each("lantern0", (x, z) => add(x, z, 1.5, 7));
  for (const house of ["cottageA", "cottageB", "mill"]) each(house, (x, z) => add(x, z, 2.2, 8.5));
  const half = new Uint16Array(light.length);
  for (let i = 0; i < half.length; i++) half[i] = DataUtils.toHalfFloat(light[i]);
  return finish(new DataTexture(half, n, n, RGBAFormat, HalfFloatType));
}

/** A picture of the ground, decoded off the main thread. */
export async function groundTexture(url: string) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url}: ${res.status}`);
  const picture = await createImageBitmap(await res.blob(), { colorSpaceConversion: "none", premultiplyAlpha: "none" });
  const t = finish(new Texture(picture), false, true);
  t.flipY = false;
  t.anisotropy = 8;
  return t;
}
