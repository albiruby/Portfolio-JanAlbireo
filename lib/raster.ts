// Helpers shared by the canvas renderers (ASCII portrait, halftone covers).

/** Next's image optimizer serves a downscaled copy, so canvases never decode multi-MB PNGs. */
export function optimizedSrc(src: string, width: 256 | 384 | 640 | 750 | 828 = 640) {
  return `/_next/image?url=${encodeURIComponent(src)}&w=${width}&q=70`;
}

export function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = "async";
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

/** Source rect that reproduces `object-fit: cover` with a focal point (0..1 on each axis). */
export function coverRect(
  imgW: number,
  imgH: number,
  targetAspect: number,
  focusX = 0.5,
  focusY = 0.5
) {
  const imgAspect = imgW / imgH;
  let sw = imgW;
  let sh = imgH;
  if (imgAspect > targetAspect) sw = imgH * targetAspect;
  else sh = imgW / targetAspect;
  const sx = (imgW - sw) * focusX;
  const sy = (imgH - sh) * focusY;
  return { sx, sy, sw, sh };
}

/**
 * Samples an image into a cols x rows grid of luminance values (0 = black, 1 = white),
 * with a contrast stretch so flat photos still produce a readable ramp.
 */
export function sampleLuminance(
  img: HTMLImageElement,
  cols: number,
  rows: number,
  cellAspect: number,
  focusX = 0.5,
  focusY = 0.5,
  /** >1 crops tighter around the focal point. */
  zoom = 1
) {
  const canvas = document.createElement("canvas");
  canvas.width = cols;
  canvas.height = rows;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return new Float32Array(cols * rows);

  const cover = coverRect(img.naturalWidth, img.naturalHeight, (cols * cellAspect) / rows, focusX, focusY);
  const sw = cover.sw / zoom;
  const sh = cover.sh / zoom;
  // zoom 1 matches CSS object-position; tighter crops centre on the focal point instead.
  const sx =
    zoom === 1
      ? cover.sx
      : Math.min(img.naturalWidth - sw, Math.max(0, img.naturalWidth * focusX - sw / 2));
  const sy =
    zoom === 1
      ? cover.sy
      : Math.min(img.naturalHeight - sh, Math.max(0, img.naturalHeight * focusY - sh / 2));
  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, cols, rows);
  const { data } = ctx.getImageData(0, 0, cols, rows);

  const lum = new Float32Array(cols * rows);
  let min = 1;
  let max = 0;
  for (let i = 0; i < lum.length; i++) {
    const r = data[i * 4];
    const g = data[i * 4 + 1];
    const b = data[i * 4 + 2];
    const a = data[i * 4 + 3] / 255;
    // Transparent pixels read as paper white.
    const l = ((0.2126 * r + 0.7152 * g + 0.0722 * b) / 255) * a + (1 - a);
    lum[i] = l;
    if (l < min) min = l;
    if (l > max) max = l;
  }
  const span = Math.max(0.0001, max - min);
  for (let i = 0; i < lum.length; i++) lum[i] = (lum[i] - min) / span;
  return lum;
}

/** Reads a custom property as resolved on `el` (font variables live on <body>, not <html>). */
/** Unsharp mask on a luminance grid: pushes edges (eyes, glasses, hairline) apart. */
export function sharpen(lum: Float32Array, cols: number, rows: number, amount = 1) {
  const out = new Float32Array(lum.length);
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      let sum = 0;
      let n = 0;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const xx = x + dx;
          const yy = y + dy;
          if (xx < 0 || yy < 0 || xx >= cols || yy >= rows) continue;
          sum += lum[yy * cols + xx];
          n++;
        }
      }
      const i = y * cols + x;
      out[i] = Math.min(1, Math.max(0, lum[i] + amount * (lum[i] - sum / n)));
    }
  }
  return out;
}

export function readCssVar(name: string, el: Element = document.body) {
  return getComputedStyle(el).getPropertyValue(name).trim();
}

export function prefersReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}
