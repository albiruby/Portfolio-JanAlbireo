import { DataTexture, DataUtils, HalfFloatType, RGBAFormat, Texture, UnsignedByteType } from "three";
import { finish } from "../village/textures";
import type { Town } from "./model";

/** r: metres into a pavement, g: closeness to the water, b: openness to the sky. */
export const groundMap = (t: Town) => finish(new DataTexture(t.ground.data as Uint8Array<ArrayBuffer>, t.ground.n, t.ground.n, RGBAFormat, UnsignedByteType));

/** The current: two numbers for its direction, then how far the nearest pier or boat is, then depth. */
export const flowMap = (t: Town) => finish(new DataTexture(t.water.data as Uint8Array<ArrayBuffer>, t.water.cols, t.water.rows, RGBAFormat, UnsignedByteType));

/** Warm light around lanterns, string lights and shop windows. r: how much, g and b: which way it comes from. */
export function glowMap(t: Town) {
  const n = 384;
  const { x: x0, y: y0, size } = t.ground;
  const light = new Float32Array(n * n * 4);
  const m = size / n;
  const add = (x: number, z: number, power: number, reach: number) => {
    const ci = ((x - x0) / size) * n;
    const cj = ((-z - y0) / size) * n;
    const r = reach / m;
    for (let j = Math.max(0, Math.ceil(cj - r)); j <= Math.min(n - 1, cj + r); j++) {
      for (let i = Math.max(0, Math.ceil(ci - r)); i <= Math.min(n - 1, ci + r); i++) {
        const dx = (ci - i - 0.5) * m;
        const dz = -(cj - j - 0.5) * m;
        const d = Math.hypot(dx, dz);
        if (d >= reach) continue;
        const k = (power * (1 - d / reach) ** 2) / (1 + (d / 1.6) ** 2);
        const at = (j * n + i) * 4;
        light[at] += k;
        light[at + 1] += (k * dx) / (d + 0.5);
        light[at + 2] += (k * dz) / (d + 0.5);
      }
    }
  };
  const each = (kind: string, power: number, reach: number) => {
    const { where, count } = t.spots[kind];
    for (let i = 0; i < count; i++) add(where[i * 4], where[i * 4 + 2], power, reach);
  };
  each("LAMP", 1.5, 8);
  each("WALL_LAMP", 1, 6);
  each("BULB", 0.16, 6);
  // Only the big panes on the ground floor, which belong to the shops.
  const { where, size: wide, count, turn } = t.spots.PANE;
  for (let i = 0; i < count; i++) {
    const w = wide[i * 3] * wide[i * 3 + 1];
    if (w < 1.6 || where[i * 4 + 1] > 3) continue;
    // One step in front of the glass, so the light falls on the street and not behind the wall.
    const a = 2 * Math.atan2(turn[i * 4 + 1], turn[i * 4 + 3]);
    add(where[i * 4] + Math.sin(a) * 1.1, where[i * 4 + 2] + Math.cos(a) * 1.1, Math.min(1.1, w * 0.32), 6);
  }
  const half = new Uint16Array(light.length);
  for (let i = 0; i < half.length; i++) half[i] = DataUtils.toHalfFloat(light[i]);
  return finish(new DataTexture(half, n, n, RGBAFormat, HalfFloatType));
}

/** One of the pictures taken from the Blender project, decoded off the main thread. */
export async function picture(name: string, onDone: () => void) {
  const res = await fetch(`/models/canal/${name}.webp`);
  if (!res.ok) throw new Error(`${name}.webp: ${res.status}`);
  const t = finish(new Texture(await createImageBitmap(await res.blob(), { colorSpaceConversion: "none", premultiplyAlpha: "none" })), false, true);
  t.flipY = false;
  t.anisotropy = 4;
  onDone();
  return t;
}
