import { FIGURES, type Figure, type Inks } from "./DotStage";

/** Where every dot goes for one shape: x, y, z and size per dot, and its colour. */
export type Shape = { at: Float32Array<ArrayBuffer>; ink: Uint8Array<ArrayBuffer> };

/* Shapes live in a box about 40 by 30 units around 0,0, with y up and z towards the viewer. */
const PX = 5;
const TALL = 34;

/** Half the thickness of each figure, in the order of FIGURES. The cube is built on its own. */
const THICK = [1.8, 1.6, 2.6, 0, 3, 1.8];

const blank = (count: number): Shape => ({ at: new Float32Array(count * 4), ink: new Uint8Array(count * 4) });

function put(s: Shape, i: number, x: number, y: number, z: number, size: number, r: number, g: number, b: number, light: number) {
  s.at.set([x, y, z, size], i * 4);
  s.ink.set([r * light, g * light, b * light, 255], i * 4);
}

/** Cuts a drawing out of a thick plate: dots on its front, its back and its sides. */
function plateOf(figure: Figure, count: number, wide: number, thick: number, ink: Inks, font: string): Shape {
  const s = blank(count);
  const canvas = document.createElement("canvas");
  const W = (canvas.width = Math.round(wide * PX));
  const H = (canvas.height = TALL * PX);
  const c = canvas.getContext("2d", { willReadFrequently: true });
  if (!c) return s;
  c.translate(W / 2, H / 2);
  c.scale(PX, PX);
  figure(c, ink, wide * 0.9, font);
  const px = c.getImageData(0, 0, W, H).data;
  const alpha = (x: number, y: number) => (x < 0 || y < 0 || x >= W || y >= H ? 0 : px[(y * W + x) * 4 + 3]);
  const face: number[] = [];
  const side: number[] = [];
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const a = alpha(x, y);
      if (a < 24) continue;
      // Pale parts get fewer dots.
      if (Math.random() < 0.25 + (a / 255) * 0.75) face.push(y * W + x);
      if (Math.min(alpha(x - 1, y), alpha(x + 1, y), alpha(x, y - 1), alpha(x, y + 1)) < 24) side.push(y * W + x);
    }
  if (!face.length) return s;
  for (let i = 0; i < count; i++) {
    const kind = Math.random();
    const list = kind > 0.78 && side.length ? side : face;
    const at = list[Math.floor(Math.random() * list.length)];
    const tone = px[at * 4 + 3] / 255;
    const z = list === side ? (Math.random() * 2 - 1) * thick : kind < 0.6 ? thick + tone * 0.9 : -thick;
    const light = (list === side ? 0.75 : kind < 0.6 ? 1 : 0.4) * (0.35 + 0.65 * tone);
    put(s, i, ((at % W) + Math.random() - W / 2) / PX, (H / 2 - Math.floor(at / W) - Math.random()) / PX, z, 0.6 + Math.random() * 0.5, px[at * 4], px[at * 4 + 1], px[at * 4 + 2], light);
  }
  return s;
}

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as [number, number, number];

/** A cube as a modelling program shows it: coloured faces under a mesh of lines. */
function cube(count: number, ink: Inks): Shape {
  const s = blank(count);
  const [fg, gold, blue] = [ink.fg, ink.gold, ink.blue].map(rgb);
  const R = 9.5;
  const CUTS = 4;
  for (let i = 0; i < count; i++) {
    const axis = i % 3;
    const way = Math.random() < 0.5 ? -1 : 1;
    let u = Math.random() * 2 - 1;
    const v = Math.random() * 2 - 1;
    const line = Math.random() < 0.62;
    if (line) u = Math.round(((u + 1) / 2) * CUTS) / CUTS * 2 - 1;
    const flip = Math.random() < 0.5;
    const [a, b] = flip ? [u, v] : [v, u];
    const p = [a, b];
    p.splice(axis, 0, way);
    const [r, g, bl] = line && Math.abs(u) === 1 ? fg : axis === 1 ? fg : axis === 0 ? blue : gold;
    // Tipped forward, so three faces show while it turns.
    const [x, y, z] = [p[0] * R, p[1] * R, p[2] * R];
    const [sn, cs] = [Math.sin(0.55), Math.cos(0.55)];
    const [qx, qz] = [(x + z) * Math.SQRT1_2, (z - x) * Math.SQRT1_2];
    put(s, i, qx, y * cs - qz * sn, y * sn + qz * cs, 0.55 + Math.random() * 0.45, r, g, bl, line ? 1 : 0.5);
  }
  return s;
}

/** Dust all around, the place where every dot starts. */
function dust(count: number, ink: Inks): Shape {
  const s = blank(count);
  const inks = [ink.fg, ink.gold, ink.blue].map(rgb);
  for (let i = 0; i < count; i++) {
    const [r, g, b] = inks[i % 5 > 2 ? 0 : i % 3];
    const a = Math.random() * Math.PI * 2;
    const d = 8 + Math.random() * 46;
    put(s, i, Math.cos(a) * d, Math.sin(a) * d * 0.7, (Math.random() - 0.5) * 60, 0.35 + Math.random() * 0.4, r, g, b, 0.6);
  }
  return s;
}

/** The dust, the greeting, the four crafts and the name, for a stage that is `wide` units across. */
export function buildShapes(count: number, wide: number, ink: Inks, font: string): Shape[] {
  return [dust(count, ink), ...FIGURES.map((f, i) => (THICK[i] ? plateOf(f, count, i === 0 || i === FIGURES.length - 1 ? wide : 44, THICK[i], ink, font) : cube(count, ink)))];
}
