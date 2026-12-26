/*
 * Pictures made of loose grains. A drawing is read at one pixel per grain, and every filled pixel becomes
 * a place where a grain belongs.
 */

/** Places as x, y pairs, for a drawing of `w` by `h` with one grain every `step` pixels. */
export function sampleGrains(w: number, h: number, step: number, paint: (ctx: CanvasRenderingContext2D) => void): Float32Array<ArrayBuffer> {
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.ceil(w / step));
  c.height = Math.max(1, Math.ceil(h / step));
  const ctx = c.getContext("2d", { willReadFrequently: true })!;
  ctx.scale(1 / step, 1 / step);
  ctx.fillStyle = "#fff";
  paint(ctx);
  const px = ctx.getImageData(0, 0, c.width, c.height).data;
  const out: number[] = [];
  for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) if (px[(y * c.width + x) * 4 + 3] > 120) out.push((x + 0.5) * step, (y + 0.5) * step);
  return Float32Array.from(out);
}

/** Writes a word as large as fits, standing in the middle of the box. Returns the width it took. */
export function paintWord(ctx: CanvasRenderingContext2D, text: string, font: string, w: number, h: number, align: "left" | "center" = "center") {
  const at = (size: number) => {
    ctx.font = `800 ${size}px ${font}`;
    return ctx.measureText(text);
  };
  const m = at(100);
  const tall = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent;
  const wide = m.actualBoundingBoxLeft + m.actualBoundingBoxRight;
  const size = 100 * Math.min(w / wide, h / tall);
  const n = at(size);
  const width = (wide * size) / 100;
  ctx.textBaseline = "alphabetic";
  ctx.fillText(text, (align === "left" ? 0 : (w - width) / 2) + n.actualBoundingBoxLeft, h / 2 + (n.actualBoundingBoxAscent - n.actualBoundingBoxDescent) / 2);
  return width;
}

/** A repeatable random number between 0 and 1. */
export const chance = (i: number, k = 0) => {
  const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
  return s - Math.floor(s);
};
