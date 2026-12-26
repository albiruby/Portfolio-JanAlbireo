import * as THREE from "three";
import type { Discipline } from "@/data/projects";
import { SHEET } from "@/lib/flight";

/*
 * How the world is drawn in the style of each craft page: amber ASCII, a line drawing, a 3D viewport and
 * one-bit pixels. The home page and the craft pages run this same shader code. That is why the last
 * picture of a flight and the first picture of a page are the same.
 */

export const STYLE: Record<Discipline, number> = { web: 0, watch: 1, "3d": 2, game: 3 };

export const GLYPHS = " .:-=+*#%@";
export const drawGlyphs = (ctx: CanvasRenderingContext2D) => {
  const font = getComputedStyle(document.body).getPropertyValue("--font-data").trim() || "monospace";
  ctx.fillStyle = "#fff";
  ctx.font = `600 30px ${font}, monospace`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  for (let i = 0; i < GLYPHS.length; i++) ctx.fillText(GLYPHS[i], i * 24 + 12, 21);
};
export const GLYPH_SHEET = [GLYPHS.length * 24, 40] as const;

/** Materials with this opacity are screens and lamps: they keep their own sharp picture in the ASCII style. */
export const LIT = 2;

/** A display colour, exactly as CSS would paint it. */
const raw = (hex: string) => {
  const c = new THREE.Color().setStyle(hex, THREE.LinearSRGBColorSpace);
  return `vec3(${c.r.toFixed(4)}, ${c.g.toFixed(4)}, ${c.b.toFixed(4)})`;
};

export const lookUniforms = () => ({
  /** The landmark alone, on a clear background. */
  tModel: { value: null as THREE.Texture | null },
  /** Wireframes: the world in red, the landmark in green. */
  tWire: { value: null as THREE.Texture | null },
  tGlyph: { value: null as THREE.Texture | null },
  uRes: { value: new THREE.Vector2(1, 1) },
  uDpr: { value: 1 },
  /** Height of the visible screen in CSS pixels. */
  uScreen: { value: 800 },
  /** Finer patterns on small screens. */
  uFine: { value: 1 },
  uStyle: { value: 0 },
  uWorld: { value: 0 },
  uModel: { value: 1 },
  /** 3D page: left of this pixel the landmark is a wireframe. */
  uSplit: { value: -1 },
  /** Games page: colour comes back in this circle (x, y, radius in pixels). */
  uSpot: { value: new THREE.Vector3() },
});

/** Needs `vec3 scene(vec2 px)`: the world in display colours. Gives `vec3 page(vec2 frag)`. */
export const lookShader = /* glsl */ `
  uniform sampler2D tModel;
  uniform sampler2D tWire;
  uniform sampler2D tGlyph;
  uniform vec2 uRes;
  uniform float uDpr;
  uniform float uScreen;
  uniform float uFine;
  uniform float uStyle;
  uniform float uWorld;
  uniform float uModel;
  uniform float uSplit;
  uniform vec3 uSpot;
  const float NG = ${GLYPHS.length.toFixed(1)};
  vec3 scene(vec2 px);

  float top3(vec3 c) { return max(c.r, max(c.g, c.b)); }
  vec3 srgb(vec3 c) {
    return mix(c * 12.92, 1.055 * pow(max(c, 0.0), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
  }
  vec3 develop(vec3 c) { return pow(1.0 - exp(-max(c, 0.0) * 1.35), vec3(1.0 / 2.2)); }
  float sheet(vec2 css, float step_) {
    vec2 g = mod(css, step_);
    return 1.0 - step(1.0, min(g.x, g.y));
  }
  float bayer2(vec2 a) { a = floor(a); return fract(a.x / 2.0 + a.y * a.y * 0.75); }
  float bayer(vec2 a) { return bayer2(a * 0.25) / 16.0 + bayer2(a * 0.5) / 4.0 + bayer2(a) + 0.008; }

  // Amber phosphor. The body of the computer is made of letters, its glass shows the real site.
  vec3 terminal(vec2 frag, vec2 css) {
    vec2 cell = vec2(7.0, 12.0) * uFine * uDpr;
    vec2 id = floor(frag / cell);
    vec2 mid = (id + 0.5) * cell;
    float b = uWorld > 0.0 ? pow(top3(scene(mid)), 0.75) * 0.62 * uWorld : 0.0;
    vec4 m = texture2D(tModel, mid / uRes);
    float body = pow(top3(develop(m.rgb / max(m.a, 1e-3))), 1.25);
    body = mix(0.16 + 0.84 * body, 0.0, step(1.3, m.a));
    b = mix(b, body, step(0.4, m.a) * uModel);
    float g = floor(clamp(b * 1.25, 0.0, 0.999) * NG);
    vec2 f = (frag - id * cell) / cell;
    float a = texture2D(tGlyph, vec2((g + f.x) / NG, f.y)).a;
    vec3 c = mix(${raw("#050706")}, ${raw("#ffcf73")} * (0.34 + 0.78 * b), a);
    vec4 s = texture2D(tModel, frag / uRes);
    vec3 glass = srgb(s.rgb / max(s.a * 0.5, 1e-3)) * (0.84 + 0.16 * step(1.0, mod(css.y, 3.0)));
    return mix(c, glass, smoothstep(1.2, 1.8, s.a) * uModel);
  }

  // The world as a line drawing: ink where the colour changes, on the paper of the watch pages.
  vec3 drawing(vec2 frag, vec2 css) {
    vec3 ink = ${raw(SHEET.ink)};
    vec3 c = mix(${raw(SHEET.paper)}, ink, ${SHEET.fine.opacity} * sheet(css, ${SHEET.fine.step.toFixed(1)}));
    c = mix(c, ink, ${SHEET.bold.opacity} * sheet(css, ${SHEET.bold.step.toFixed(1)}));
    if (uWorld > 0.0) {
      vec2 o = vec2(0.7 * uDpr);
      float e = length(scene(frag + o) - scene(frag - o)) + length(scene(frag + vec2(o.x, -o.y)) - scene(frag + vec2(-o.x, o.y)));
      c = mix(c, ink, smoothstep(0.07, 0.4, e) * 0.62 * uWorld);
    }
    vec4 w = texture2D(tModel, frag / uRes);
    return mix(c, srgb(w.rgb / max(w.a, 1e-4)), w.a * uModel);
  }

  // A 3D editor. Left of the split the landmark is a wireframe, right of it the render is done.
  vec3 viewport(vec2 frag, vec2 css) {
    vec3 c = ${raw("#1d1d1f")};
    c += 0.036 * sheet(css, 40.0) * (1.0 - smoothstep(0.45, 0.95, css.y / uScreen));
    vec4 w = texture2D(tWire, frag / uRes);
    vec4 m = texture2D(tModel, frag / uRes);
    c = mix(c, ${raw("#9b9ba3")}, w.r * 0.55 * uWorld * (1.0 - m.a * uModel));
    float wire = step(frag.x, uSplit);
    c = mix(c, develop(m.rgb / max(m.a, 1e-4)), m.a * uModel * (1.0 - wire));
    c = mix(c, ${raw("#e9873a")}, w.g * 0.75 * uModel * wire);
    float near = texture2D(tModel, vec2(uSplit, frag.y) / uRes).a * step(0.0, uSplit);
    return mix(c, ${raw("#ecebe6")}, (1.0 - step(0.75 * uDpr, abs(frag.x - uSplit))) * near * uModel);
  }

  // One bit per pixel: paper or ink, with gold for whatever glows.
  vec3 arcade(vec2 frag) {
    float cell = max(1.0, floor(4.0 * uFine * uDpr + 0.5));
    vec2 id = floor(frag / cell);
    vec2 mid = (id + 0.5) * cell;
    float th = bayer(id);
    vec3 paper = ${raw("#0a0a0a")};
    vec3 ink = ${raw("#f2f0e6")};
    float b = uWorld > 0.0 ? top3(scene(mid)) * uWorld : 0.0;
    vec3 c = b * 0.8 > th ? ink * 0.5 : paper;
    vec4 m = texture2D(tModel, mid / uRes);
    if (m.a > 0.5 && uModel > th) {
      vec3 s = develop(m.rgb / m.a);
      float l = dot(s, vec3(0.35, 0.5, 0.15));
      float warm = step(0.34, s.r - s.b) * step(0.6, s.r);
      c = l * 1.12 > th ? mix(ink, ${raw("#e9b44c")}, warm) : paper;
      if (distance(mid, uSpot.xy) < uSpot.z) c = floor(s * 7.0 + 0.5) / 7.0;
    } else if (uModel > th) {
      // A dark rim keeps the landmark apart from the world behind it.
      float rim = max(max(texture2D(tModel, (mid + vec2(cell, 0.0)) / uRes).a, texture2D(tModel, (mid - vec2(cell, 0.0)) / uRes).a),
        max(texture2D(tModel, (mid + vec2(0.0, cell)) / uRes).a, texture2D(tModel, (mid - vec2(0.0, cell)) / uRes).a));
      if (rim > 0.5) c = paper;
    }
    return c;
  }

  vec3 page(vec2 frag) {
    vec2 css = vec2(frag.x, uRes.y - frag.y) / uDpr;
    if (uStyle < 0.5) return terminal(frag, css);
    if (uStyle < 1.5) return drawing(frag, css);
    if (uStyle < 2.5) return viewport(frag, css);
    return arcade(frag);
  }
`;

/** Triangles only: red for the world, green for the landmark, so one picture can hold both. */
export const wireMaterials = () => {
  const make = (color: string) => new THREE.MeshBasicMaterial({ color, wireframe: true, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false });
  return { world: make("#ff0000"), model: make("#00ff00") };
};

/** Finer patterns on small screens, where everything is smaller. */
export const fineness = (width: number) => (width < 768 ? 0.72 : 1);
