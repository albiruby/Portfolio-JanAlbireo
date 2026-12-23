/*
 * The print engine. One hidden WebGL2 canvas prints every image on the site, then each
 * result is copied to that image's own 2D canvas. Browsers allow only a handful of WebGL
 * contexts per page, so sharing one is what lets a whole grid of projects be printed live.
 *
 * Styles: halftone dots, Bayer bitmap, vertical bars, horizontal lines, mixed shapes and ASCII. A second style
 * can be painted in along the pointer trail, and `px` starts an image in coarse blocks.
 */

export type PrintMode = "photo" | "dots" | "bitmap" | "bars" | "shapes" | "ascii" | "lines";
const MODE_ID: Record<PrintMode, number> = { photo: 0, dots: 1, bitmap: 2, bars: 3, shapes: 4, ascii: 5, lines: 6 };

export type RGB = [number, number, number];
export type Plate = { tex: WebGLTexture; w: number; h: number; used: number };

export type PrintOptions = {
  mode: PrintMode;
  /** Style shown under the pointer trail. */
  trailMode?: PrintMode;
  trail?: HTMLCanvasElement | null;
  /** Cell size in device pixels. */
  cell: number;
  /** 1 is the final print, higher values are coarser blocks. */
  px?: number;
  ink: RGB;
  paper: RGB;
  /** Warm pixels (fire, lamps, skin) print in this ink when `warm` is above 0. */
  accent?: RGB;
  warm?: number;
  /** 0 prints in ink, 1 keeps the colours of the photo. */
  hue?: number;
  brightness?: number;
  contrast?: number;
  invert?: boolean;
  fit?: "cover" | "contain";
  /** Vertical anchor of a cover fit: 0 top, 0.5 centre. */
  anchor?: number;
  zoom?: number;
  /** Second image, dissolved in cell by cell. */
  next?: Plate | null;
  mix?: number;
  nextZoom?: number;
};

const RAMP = " .:-=+*%#@";

const VERT = `#version 300 es
in vec2 p; void main(){ gl_Position = vec4(p, 0.0, 1.0); }`;

const FRAG = `#version 300 es
precision highp float;
uniform sampler2D tA, tB, tTrail, tGlyph;
uniform vec2 uRes;
uniform vec4 uFitA, uFitB;
uniform vec2 uSizeA, uSizeB;
uniform float uMix, uCell, uPx, uMode, uTrailMode, uHasTrail, uWarm, uHue, uBright, uContrast, uInvert;
uniform vec3 uInk, uPaper, uAccent;
out vec4 outColor;

float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }

float bayer2(vec2 a) { a = floor(a); return fract(a.x / 2.0 + a.y * a.y * 0.75); }
float bayer8(vec2 a) {
  return bayer2(a * 0.25) * 0.0625 + bayer2(a * 0.5) * 0.25 + bayer2(a) + 0.0078125;
}

// Average colour of the footprint of one cell, read from the matching mip level.
vec4 plate(sampler2D t, vec4 fit, vec2 size, vec2 at, float foot) {
  vec2 uv = at / uRes * fit.xy + fit.zw;
  float inside = step(0.0, uv.x) * step(uv.x, 1.0) * step(0.0, uv.y) * step(uv.y, 1.0);
  float lod = max(0.0, log2(max(foot, 1.0) * fit.x * size.x / uRes.x));
  return vec4(textureLod(t, clamp(uv, 0.0, 1.0), lod).rgb, inside);
}

vec4 grab(vec2 at, float foot, vec2 id) {
  vec4 a = plate(tA, uFitA, uSizeA, at, foot);
  if (uMix <= 0.0) return a;
  vec4 b = plate(tB, uFitB, uSizeB, at, foot);
  // Cells turn over from left to right, with a ragged edge.
  float th = at.x / uRes.x * 0.55 + hash(id) * 0.45;
  return mix(a, b, step(th, uMix * 1.001));
}

float tone(vec3 c) {
  float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
  l = clamp((l - 0.5) * uContrast + 0.5 + uBright, 0.0, 1.0);
  return mix(l, 1.0 - l, uInvert);
}

vec3 stylePrint(float mode, vec2 p, float cell) {
  if (mode < 0.5) {
    vec2 id = floor(p / cell);
    bool coarse = uPx > 1.01;
    vec4 c = coarse ? grab((id + 0.5) * cell, cell, id) : grab(p, 1.0, id);
    return mix(uPaper, c.rgb, c.a);
  }
  bool lines = mode > 5.5;
  vec2 box = mode > 4.5 && !lines ? vec2(cell, cell * 1.7) : vec2(cell);
  vec2 id = floor(p / box);
  vec2 f = p / box - id;
  // Lines stay continuous: they read the picture along x and only step in y.
  vec4 c = grab(lines ? vec2(p.x, (id.y + 0.5) * cell) : (id + 0.5) * box, box.x, id);
  float l = tone(c.rgb) * c.a;
  float aa = 1.0 / box.x;
  float m = 0.0;
  if (lines) {
    float w = clamp(l, 0.0, 1.0) * 0.5;
    m = (1.0 - smoothstep(w - aa, w + aa, abs(f.y - 0.5))) * step(0.03, l);
  } else if (mode < 1.5) {
    float r = sqrt(l) * 0.66;
    m = (1.0 - smoothstep(r - aa, r + aa, length(f - 0.5))) * step(0.004, l);
  } else if (mode < 2.5) {
    m = step(bayer8(id), l);
  } else if (mode < 3.5) {
    float w = clamp(l, 0.0, 1.0) * 0.5;
    m = (1.0 - smoothstep(w - aa, w + aa, abs(f.x - 0.5))) * step(0.03, l);
  } else if (mode < 4.5) {
    // One shape per tone: plus, dot, hollow square, solid square.
    vec2 q = abs(f - 0.5);
    float sq = max(q.x, q.y);
    float lv = l + (bayer8(id) - 0.5) * 0.16;
    if (lv > 0.72) m = 1.0 - step(0.44, sq);
    else if (lv > 0.5) m = step(0.26, sq) * (1.0 - step(0.42, sq));
    else if (lv > 0.28) m = 1.0 - smoothstep(0.26 - aa, 0.26 + aa, length(f - 0.5));
    else if (lv > 0.12) m = (1.0 - step(0.07 + aa * 0.5, min(q.x, q.y))) * (1.0 - step(0.26, sq));
  } else {
    float g = floor(clamp(l * 1.15, 0.0, 0.999) * ${RAMP.length}.0);
    m = texture(tGlyph, vec2((g + f.x) / ${RAMP.length}.0, f.y)).a;
  }
  float warmth = smoothstep(0.14, 0.3, c.r - c.b) * uWarm;
  vec3 ink = mix(uInk, uAccent, warmth);
  float peak = max(c.r, max(c.g, c.b));
  ink = mix(ink, c.rgb / max(peak, 0.001) * (0.35 + 0.65 * peak), uHue);
  return mix(uPaper, ink, m);
}

void main() {
  vec2 p = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);
  float cell = uCell * floor(max(uPx, 1.0));
  if (uHasTrail < 0.5) { outColor = vec4(stylePrint(uMode, p, cell), 1.0); return; }
  // The trail is read per block, so its edge breaks up into squares and runs coarser first.
  float blk = uCell * 2.0;
  vec2 bid = floor(p / blk);
  float heat = texture(tTrail, (bid + 0.5) * blk / uRes).r + (hash(bid) - 0.5) * 0.16;
  if (heat > 0.42) outColor = vec4(stylePrint(uTrailMode, p, uCell), 1.0);
  else outColor = vec4(stylePrint(uMode, p, heat > 0.16 ? cell * 2.0 : cell), 1.0);
}`;

/* Flowing folds of light, printed as halftone dots (the glow behind the contact section). */
const FIELD = `#version 300 es
precision highp float;
uniform vec2 uRes, uPointer;
uniform float uCell, uTime;
uniform vec3 uInk, uPaper, uAccent;
out vec4 outColor;
void main() {
  vec2 p = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);
  vec2 id = floor(p / uCell);
  vec2 c = (id + 0.5) * uCell;
  vec2 q = (c - 0.5 * uRes) / uRes.y;
  vec2 m = (uPointer - 0.5) * vec2(uRes.x / uRes.y, 1.0);
  vec2 away = q - m;
  q += away * 0.16 * exp(-dot(away, away) * 5.0);
  float t = uTime * 0.14;
  float bend = q.y + 0.34 * sin(q.x * 1.7 + t * 2.0) + 0.12 * sin(q.x * 4.1 - t * 3.1);
  float f = 0.0;
  for (int i = 0; i < 4; i++) {
    float k = float(i);
    float y = bend + (k - 1.5) * 0.2 + 0.07 * sin(q.x * (2.4 + k) + t * (2.0 + k) + k);
    f += pow(max(0.0, 1.0 - abs(y) * (4.6 + k * 1.3)), 3.0) * (0.9 - 0.13 * k);
  }
  f *= smoothstep(1.25, 0.2, abs(q.x));
  f += 0.32 * exp(-dot(away, away) * 12.0);
  f = clamp(f, 0.0, 1.0);
  float r = sqrt(f) * 0.6;
  float aa = 1.0 / uCell;
  float dotMask = (1.0 - smoothstep(r - aa, r + aa, length(p / uCell - id - 0.5))) * step(0.006, f);
  vec3 ink = mix(uAccent, uInk, smoothstep(0.05, 0.75, f));
  outColor = vec4(mix(uPaper, ink, dotMask * (0.25 + 0.75 * f)), 1.0);
}`;

type Program = { prog: WebGLProgram; loc: (name: string) => WebGLUniformLocation | null };
type Engine = {
  canvas: HTMLCanvasElement;
  gl: WebGL2RenderingContext;
  print: Program;
  field: Program;
  plates: Map<string, Promise<Plate>>;
  ready: Map<string, Plate>;
  trail: WebGLTexture;
  glyph: WebGLTexture;
};

let engine: Engine | null = null;
let unavailable = false;
let clock = 0;
const MAX_PLATES = 26;

function compile(gl: WebGL2RenderingContext, frag: string): Program {
  const prog = gl.createProgram()!;
  for (const [type, src] of [
    [gl.VERTEX_SHADER, VERT],
    [gl.FRAGMENT_SHADER, frag],
  ] as const) {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? "shader");
    gl.attachShader(prog, s);
  }
  gl.bindAttribLocation(prog, 0, "p");
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog) ?? "link");
  const cache = new Map<string, WebGLUniformLocation | null>();
  return {
    prog,
    loc: (name) => {
      if (!cache.has(name)) cache.set(name, gl.getUniformLocation(prog, name));
      return cache.get(name)!;
    },
  };
}

function texture(gl: WebGL2RenderingContext, min: number) {
  const t = gl.createTexture()!;
  gl.bindTexture(gl.TEXTURE_2D, t);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, min);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  return t;
}

function getEngine(): Engine | null {
  if (engine || unavailable) return engine;
  const canvas = document.createElement("canvas");
  const gl = canvas.getContext("webgl2", { alpha: false, antialias: false, depth: false });
  if (!gl) {
    unavailable = true;
    return null;
  }
  // A lost context is dropped whole. The next draw builds a new one.
  canvas.addEventListener("webglcontextlost", () => {
    if (engine?.canvas === canvas) engine = null;
  });
  try {
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

    const atlas = document.createElement("canvas");
    atlas.width = RAMP.length * 24;
    atlas.height = 40;
    const ctx = atlas.getContext("2d")!;
    ctx.font = "700 30px ui-monospace, Consolas, monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#fff";
    [...RAMP].forEach((g, i) => ctx.fillText(g, i * 24 + 12, 21));
    const glyph = texture(gl, gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, atlas);

    engine = {
      canvas,
      gl,
      print: compile(gl, FRAG),
      field: compile(gl, FIELD),
      plates: new Map(),
      ready: new Map(),
      trail: texture(gl, gl.LINEAR),
      glyph,
    };
  } catch (e) {
    console.error("Print engine unavailable:", e);
    unavailable = true;
  }
  return engine;
}

/** Loads an image once and keeps it on the GPU. The least recently used plates are dropped. */
export function loadPlate(src: string): Promise<Plate> {
  const e = getEngine();
  if (!e) return Promise.reject(new Error("WebGL2 unavailable"));
  const known = e.plates.get(src);
  if (known) return known;
  const p = (async () => {
    const img = new Image();
    img.src = src;
    await img.decode();
    if (engine !== e) return loadPlate(src);
    const { gl } = e;
    const tex = texture(gl, gl.LINEAR_MIPMAP_LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    gl.generateMipmap(gl.TEXTURE_2D);
    const plate = { tex, w: img.naturalWidth, h: img.naturalHeight, used: ++clock };
    e.ready.set(src, plate);
    if (e.ready.size > MAX_PLATES) {
      const [old, stale] = [...e.ready.entries()].sort((a, b) => a[1].used - b[1].used)[0];
      gl.deleteTexture(stale.tex);
      e.ready.delete(old);
      e.plates.delete(old);
    }
    return plate;
  })();
  e.plates.set(src, p);
  p.catch(() => e.plates.delete(src));
  return p;
}

/** Puts a moving picture on the GPU. Pass the plate of the last frame to reuse its texture. */
export function framePlate(frame: HTMLCanvasElement, last: Plate | null): Plate | null {
  const e = getEngine();
  if (!e) return null;
  const { gl } = e;
  const tex = last && gl.isTexture(last.tex) ? last.tex : texture(gl, gl.LINEAR_MIPMAP_LINEAR);
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, frame);
  gl.generateMipmap(gl.TEXTURE_2D);
  return { tex, w: frame.width, h: frame.height, used: 0 };
}

export function dropPlate(plate: Plate | null) {
  if (plate && engine?.gl.isTexture(plate.tex)) engine.gl.deleteTexture(plate.tex);
}

/** The plate if it is on the GPU right now; otherwise starts loading it. */
export function getPlate(src: string): Plate | null {
  const plate = engine?.ready.get(src);
  if (!plate) {
    loadPlate(src).catch(() => {});
    return null;
  }
  plate.used = ++clock;
  return plate;
}

function fitOf(plate: Plate, w: number, h: number, o: PrintOptions, zoom = 1): [number, number, number, number] {
  const box = w / h;
  const img = plate.w / plate.h;
  let sx = 1;
  let sy = 1;
  const wider = img > box;
  if ((o.fit ?? "cover") === "cover" ? wider : !wider) sx = box / img;
  else sy = img / box;
  sx /= zoom;
  sy /= zoom;
  return [sx, sy, (1 - sx) / 2, (1 - sy) * (o.anchor ?? 0.5)];
}

function begin(e: Engine, program: Program, w: number, h: number) {
  const { gl, canvas } = e;
  if (canvas.width < w) canvas.width = w;
  if (canvas.height < h) canvas.height = h;
  gl.viewport(0, 0, w, h);
  gl.useProgram(program.prog);
  gl.uniform2f(program.loc("uRes"), w, h);
}

function finish(e: Engine, ctx: CanvasRenderingContext2D, w: number, h: number) {
  e.gl.drawArrays(e.gl.TRIANGLES, 0, 3);
  ctx.drawImage(e.canvas, 0, e.canvas.height - h, w, h, 0, 0, w, h);
}

/** Prints `plate` into a 2D canvas. Returns false when the engine is not available. */
export function print(ctx: CanvasRenderingContext2D, plate: Plate, o: PrintOptions) {
  const e = getEngine();
  if (!e) return false;
  const { width: w, height: h } = ctx.canvas;
  if (!w || !h) return false;
  const { gl } = e;
  const { loc } = e.print;
  begin(e, e.print, w, h);
  const bind = (unit: number, name: string, t: WebGLTexture) => {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.uniform1i(loc(name), unit);
  };
  const next = o.next ?? plate;
  bind(0, "tA", plate.tex);
  bind(1, "tB", next.tex);
  bind(2, "tTrail", e.trail);
  if (o.trail) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, o.trail);
  bind(3, "tGlyph", e.glyph);
  gl.uniform4fv(loc("uFitA"), fitOf(plate, w, h, o, o.zoom));
  gl.uniform4fv(loc("uFitB"), fitOf(next, w, h, o, o.nextZoom));
  gl.uniform2f(loc("uSizeA"), plate.w, plate.h);
  gl.uniform2f(loc("uSizeB"), next.w, next.h);
  const set = (name: string, v: number) => gl.uniform1f(loc(name), v);
  set("uMix", o.next ? (o.mix ?? 0) : 0);
  set("uCell", Math.max(1, o.cell));
  set("uPx", o.px ?? 1);
  set("uMode", MODE_ID[o.mode]);
  set("uTrailMode", MODE_ID[o.trailMode ?? "photo"]);
  set("uHasTrail", o.trail ? 1 : 0);
  set("uWarm", o.warm ?? 0);
  set("uHue", o.hue ?? 0);
  set("uBright", o.brightness ?? 0);
  set("uContrast", o.contrast ?? 1);
  set("uInvert", o.invert ? 1 : 0);
  gl.uniform3fv(loc("uInk"), o.ink);
  gl.uniform3fv(loc("uPaper"), o.paper);
  gl.uniform3fv(loc("uAccent"), o.accent ?? o.ink);
  finish(e, ctx, w, h);
  return true;
}

/** Draws the moving light field into a 2D canvas. `pointer` is in 0..1. */
export function printField(
  ctx: CanvasRenderingContext2D,
  o: { cell: number; time: number; pointer: [number, number]; ink: RGB; paper: RGB; accent: RGB },
) {
  const e = getEngine();
  if (!e) return false;
  const { width: w, height: h } = ctx.canvas;
  if (!w || !h) return false;
  const { gl } = e;
  const { loc } = e.field;
  begin(e, e.field, w, h);
  gl.uniform1f(loc("uCell"), o.cell);
  gl.uniform1f(loc("uTime"), o.time);
  gl.uniform2fv(loc("uPointer"), o.pointer);
  gl.uniform3fv(loc("uInk"), o.ink);
  gl.uniform3fv(loc("uPaper"), o.paper);
  gl.uniform3fv(loc("uAccent"), o.accent);
  finish(e, ctx, w, h);
  return true;
}

/* ---------- Colour and canvas helpers ---------- */

export function hexToRgb(hex: string): RGB {
  let h = hex.trim().replace("#", "");
  if (h.length === 3) h = [...h].map((c) => c + c).join("");
  const n = parseInt(h.slice(0, 6), 16);
  return Number.isNaN(n) ? [1, 1, 1] : [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

/** The print colours of the current page theme, read from its CSS variables. */
export function themeInks(el: Element) {
  const s = getComputedStyle(el);
  const read = (name: string, fallback: string) => hexToRgb(s.getPropertyValue(name) || s.getPropertyValue(fallback));
  return {
    ink: read("--print-ink", "--fg"),
    paper: read("--print-paper", "--bg"),
    accent: read("--print-accent", "--gold"),
  };
}

/** Matches a canvas to its CSS box. Returns the pixel ratio used. */
export function sizeCanvas(c: HTMLCanvasElement, maxDpr = 1.5) {
  const dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
  const w = Math.round(c.clientWidth * dpr);
  const h = Math.round(c.clientHeight * dpr);
  if (c.width !== w) c.width = w;
  if (c.height !== h) c.height = h;
  return dpr;
}

/** Calls `frame` while `el` is on screen. Returns a cleanup function. */
export function loopInView(el: Element, frame: (time: number, dt: number) => void, fps = 60) {
  let raf = 0;
  let last = 0;
  const step = (now: number) => {
    raf = requestAnimationFrame(step);
    if (now - last < 1000 / fps - 2) return;
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    frame(now / 1000, dt);
  };
  const io = new IntersectionObserver(([e]) => {
    cancelAnimationFrame(raf);
    if (e.isIntersecting) raf = requestAnimationFrame(step);
  });
  io.observe(el);
  return () => {
    io.disconnect();
    cancelAnimationFrame(raf);
  };
}
