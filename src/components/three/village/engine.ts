import {
  AddEquation,
  BufferAttribute,
  BufferGeometry,
  CustomBlending,
  DepthTexture,
  DynamicDrawUsage,
  Frustum,
  GLSL3,
  HalfFloatType,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  InterleavedBuffer,
  InterleavedBufferAttribute,
  LessEqualCompare,
  LinearFilter,
  Matrix4,
  Mesh,
  NearestFilter,
  NoBlending,
  NormalBlending,
  OneFactor,
  OrthographicCamera,
  PerspectiveCamera,
  RawShaderMaterial,
  RedFormat,
  Scene,
  UnsignedByteType,
  UnsignedIntType,
  Vector2,
  Vector3,
  Vector4,
  WebGLRenderer,
  WebGLRenderTarget,
  type IUniform,
  type Texture,
} from "three";
import { heightAt, type Kind, type Village } from "./model";
import * as S from "./shaders";
import { glowTexture, glyphTexture, heightTexture, leafTexture, noiseTexture, softTexture, warpTexture } from "./textures";

export type Season = "spring" | "summer" | "autumn" | "winter";
export type Look = "colour" | "clay" | "dots" | "type" | "pixels";
export type Place = "village" | "plaza" | "terraces" | "lake" | "mill" | "ice" | "window";
export const SEASONS: Season[] = ["spring", "summer", "autumn", "winter"];
export const LOOKS: Look[] = ["colour", "clay", "dots", "type", "pixels"];

/** What the outside may want to follow. Called at most a few times a second. */
export type Report = { weights: number[]; night: number; water: number; walking: boolean };

/** Where the camera looks: a point, two angles, the size of what must fit, and how long the lens is. */
type View = { x: number; y: number; z: number; yaw: number; pitch: number; w: number; h: number; fov: number };

const PLACES: Record<Place, View> = {
  village: { x: 0, y: 0, z: 0.5, yaw: 0, pitch: 0.62, w: 101, h: 60, fov: 20 },
  plaza: { x: 0, y: 1.2, z: 0, yaw: 0.45, pitch: 0.36, w: 27, h: 15, fov: 34 },
  terraces: { x: -36, y: 1.4, z: -28, yaw: -0.5, pitch: 0.42, w: 34, h: 19, fov: 32 },
  lake: { x: 22, y: 0.4, z: -22, yaw: 0.3, pitch: 0.3, w: 34, h: 18, fov: 34 },
  mill: { x: 29, y: 1.6, z: 21, yaw: 0.14, pitch: 0.32, w: 20, h: 11.5, fov: 34 },
  window: { x: 3.8, y: 2, z: 9.2, yaw: 0.2, pitch: 0.12, w: 9, h: 5.4, fov: 34 },
  ice: { x: -26, y: 0.6, z: 27, yaw: -0.35, pitch: 0.34, w: 36, h: 20, fov: 34 },
};
/** The camera of the Cycles render, taken from the Blender file: 248 mm, 700 metres away, 36 degrees up. */
const RENDER_VIEW: View = { x: 0, y: 0, z: -0.5, yaw: 0, pitch: Math.atan2(411.45, 566.31), w: 101.61, h: 57.15, fov: 4.676 };
const RENDER_ASPECT = 16 / 9;

const rgb = (hex: string) => new Vector3(...[1, 3, 5].map((i) => Math.pow(parseInt(hex.slice(i, i + 2), 16) / 255, 2.2)));
const ramp = (...hex: string[]) => hex.map(rgb);

const SNOWY = ["#b9c8d5", "#d5dee6", "#f1f4f6"];
/** Leaf colours for spring, summer, autumn and winter, dark to light. */
const LEAVES: Record<string, string[]> = {
  cherry: ["#e08aa6", "#f2b9c8", "#fbf0ea", "#47692e", "#648a3c", "#94b056", "#93331a", "#cd5f22", "#e6a13a", ...SNOWY],
  oak: ["#5d7d2a", "#8aa840", "#c2d470", "#3a5a26", "#5c8037", "#98b255", "#7a3a14", "#bd6a1e", "#dca636", ...SNOWY],
  maple: ["#6f8f34", "#a5b94e", "#d9a07c", "#34602a", "#527f34", "#84a84a", "#7d1d14", "#c64c1b", "#e5b338", ...SNOWY],
  orchard: ["#64782f", "#8f9f49", "#f3e4dc", "#55702c", "#76913d", "#a8bb62", "#84501a", "#c07a24", "#dfb24a", ...SNOWY],
  bush: ["#5f7f30", "#8eab49", "#e9a9bd", "#3f622a", "#5d8237", "#90ab50", "#852a16", "#c05a1e", "#dda23a", ...SNOWY],
};
const CORES: Record<string, string[]> = {
  cherry: ["#dca5b0", "#466529", "#a54a1f", "#d5dee6"],
  oak: ["#6f8d36", "#466529", "#9b5a1d", "#d5dee6"],
  maple: ["#86993f", "#3f662c", "#983016", "#d5dee6"],
  orchard: ["#738438", "#5f7a33", "#a5651f", "#d5dee6"],
  bush: ["#6d8a38", "#48692d", "#98451b", "#d5dee6"],
};
/** How full a crown is, and how big the whole thing is, through the four seasons. */
const FULL: Record<string, number[]> = { bush: [1, 1, 0.92, 0.62] };
const GROW: Record<string, number[]> = { flower: [1, 0.86, 0.35, 0], pumpkin: [0, 0.55, 1, 0], hay: [0, 1, 1, 0], veg: [0.7, 1, 1, 0], crop: [1, 1, 1, 0.9] };
const TILES: Record<string, number[]> = { cherry: [1, 0, 0, 0], maple: [2, 2, 2, 0], bush: [1, 0, 0, 0] };

type Hour = { sun: number[]; light: number[]; sky: number[]; bounce: number[]; horizon: number[]; zenith: number[]; night: number; exposure: number };
/** Midday, late sun, dusk, moonlight. */
const HOURS: [number, Hour][] = [
  [0, { sun: [-0.62, 0.95, -0.52], light: [1.62, 1.46, 1.2], sky: [0.3, 0.37, 0.47], bounce: [0.25, 0.22, 0.17], horizon: [0.6, 0.71, 0.8], zenith: [0.15, 0.32, 0.62], night: 0, exposure: 1.16 }],
  [0.42, { sun: [-0.92, 0.36, -0.4], light: [2.1, 1.12, 0.5], sky: [0.27, 0.25, 0.34], bounce: [0.25, 0.17, 0.11], horizon: [0.96, 0.58, 0.34], zenith: [0.2, 0.28, 0.5], night: 0.22, exposure: 1.16 }],
  [0.62, { sun: [-0.97, 0.12, -0.24], light: [0, 0, 0], sky: [0.13, 0.13, 0.24], bounce: [0.07, 0.06, 0.08], horizon: [0.4, 0.25, 0.32], zenith: [0.05, 0.07, 0.19], night: 0.75, exposure: 1.4 }],
  [1, { sun: [0.5, 0.78, 0.42], light: [0.17, 0.23, 0.38], sky: [0.036, 0.05, 0.098], bounce: [0.02, 0.023, 0.036], horizon: [0.024, 0.038, 0.074], zenith: [0.004, 0.007, 0.02], night: 1, exposure: 1.7 }],
];

/** From best to lightest: samples per pixel, shadow taps, steps of a water reflection, how much of the page's resolution is drawn, and how much of a far tree. */
const LEVELS = [
  { samples: 4, taps: 9, steps: 26, scale: 1.5, leaves: 1 },
  { samples: 0, taps: 6, steps: 16, scale: 1, leaves: 0.75 },
  { samples: 0, taps: 5, steps: 10, scale: 0.8, leaves: 0.6 },
  { samples: 0, taps: 4, steps: 0, scale: 0.62, leaves: 0.5 },
];

const CORE = 2; // the number of this part in shaders.ts
const EYE = 1.62;
const FAR_SHARE = 0.44;
const FAR_WOOD = 0.42;
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const step = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

/** One batch of instances: which are in view is worked out again whenever the camera moves. */
type Batch = {
  kind: Kind;
  radius: number;
  near: InstancedBufferGeometry;
  far: InstancedBufferGeometry | null;
  /** Only the wood, for a tree that has lost its leaves. */
  bare: InstancedBufferGeometry | null;
  /** What throws the shadows: with leaves, and without. */
  cast: [InstancedBufferGeometry, InstancedBufferGeometry | null];
  full: number[];
  thin?: (part: number) => void;
};

type Options = { small: boolean; reduce: boolean; onReport?: (r: Report) => void; onWalk?: (walking: boolean) => void };

/**
 * Draws the village. React only tells it what the visitor chose; everything that changes per frame
 * lives in here.
 */
export class VillageEngine {
  private gl: WebGLRenderer;
  private camera = new PerspectiveCamera(20, 1, 1, 2000);
  private sunCam = new OrthographicCamera(-80, 80, 80, -80, 1, 260);
  private world = new Scene();
  private casters = new Scene();
  private water = new Scene();
  private air = new Scene();
  private screen = new Scene();
  private quad: Mesh<BufferGeometry, RawShaderMaterial>;
  private batches: Batch[] = [];
  private U: Record<string, IUniform>;
  private main!: WebGLRenderTarget;
  private full!: WebGLRenderTarget;
  private blur: WebGLRenderTarget[] = [];
  private shadow: WebGLRenderTarget;
  private copy: RawShaderMaterial;
  private down: RawShaderMaterial;
  private up: RawShaderMaterial;
  private film: RawShaderMaterial;
  private spin = { value: 0 };
  private trash: { dispose(): void }[] = [];

  private size = new Vector2(1, 1);
  private scale = 1;
  private level: number;
  private frames = 0;
  private slow = 0;
  private raf = 0;
  private last = 0;
  private clock = 0;
  private running = false;
  private stale = true;
  private shadowStale = true;
  private shadowAt = new Vector3(0, 0, 0);
  private shadowReach = 0;
  private seen = new Matrix4();
  private turning = true; // the year was moving at the last sort
  private lastReport = 0;

  private view: View = { ...PLACES.village };
  private flight: { from: View; to: View; t: number; time: number } | null = null;
  private pad = { left: 0, right: 0, top: 0, bottom: 0 };
  private room = { ...this.pad }; // follows pad smoothly
  private cover = 0; // 1 when the picture fills the stage the way the Blender render does
  private drag = { yaw: 0, pitch: 0 };
  private rest = 0;
  private sway = 0;
  private place: Place | "render" | null = "village";

  private feet: { x: number; z: number; y: number; yaw: number; pitch: number; bob: number } | null = null;
  private keys = new Set<string>();
  private stick = { x: 0, y: 0 };

  private hour = 0;
  private hourGoal = 0;
  private playing = false;

  constructor(
    private canvas: HTMLCanvasElement,
    private v: Village,
    private opts: Options,
  ) {
    const { small, reduce } = opts;
    this.gl = new WebGLRenderer({ canvas, antialias: false, alpha: false, depth: false, stencil: false, powerPreference: "high-performance" });
    this.gl.autoClear = false;
    this.gl.info.autoReset = false;
    // Every corner of a triangle holds the same flat values here, so any corner may supply them. Direct3D is a third faster when it is the first.
    const corner = this.gl.getContext().getExtension("WEBGL_provoking_vertex");
    corner?.provokingVertexWEBGL(corner.FIRST_VERTEX_CONVENTION_WEBGL);
    // Graphics built into a laptop's processor start one level lower. adapt() goes on from there.
    const info = this.gl.getContext().getExtension("WEBGL_debug_renderer_info");
    const card = info ? String(this.gl.getContext().getParameter(info.UNMASKED_RENDERER_WEBGL)) : "";
    this.level = small || /Intel|Radeon\(TM\) Graphics|SwiftShader|Basic Render/i.test(card) ? 1 : 0;

    const n = small ? 2048 : 4096;
    const depth = new DepthTexture(n, n, UnsignedIntType);
    depth.compareFunction = LessEqualCompare;
    depth.minFilter = depth.magFilter = LinearFilter;
    this.shadow = new WebGLRenderTarget(n, n, { format: RedFormat, type: UnsignedByteType, depthTexture: depth, minFilter: NearestFilter, magFilter: NearestFilter });

    const tex = <T extends Texture>(t: T) => (this.trash.push(t), { value: t });
    this.U = {
      uWarp: tex(warpTexture(v)),
      uSoft: tex(softTexture(v)),
      uHeight: tex(heightTexture(v)),
      uNoise: tex(noiseTexture()),
      uLeaves: tex(leafTexture()),
      uGlow: tex(glowTexture(v)),
      uHeightFit: { value: new Vector2((v.grid - 1) / v.grid, 0.5 / v.grid) },
      uFrom: { value: new Vector4(0, 0, 0, 0) },
      uTo: { value: new Vector4(0, 0, 0, 0) },
      uFront: { value: 999 },
      uTime: { value: 0 },
      uBuild: { value: reduce ? 999 : 0 },
      uSunDir: { value: new Vector3(0, 1, 0) },
      uSunCol: { value: new Vector3() },
      uSkyCol: { value: new Vector3() },
      uBounce: { value: new Vector3() },
      uHorizon: { value: new Vector3() },
      uZenith: { value: new Vector3() },
      uEye: { value: new Vector3() },
      uAir: { value: new Vector4() },
      uNight: { value: 0 },
      uClay: { value: 0 },
      uFrozen: { value: 1 },
      uTaps: { value: 9 },
      uCut: { value: 0.03 },
      uShadow: { value: depth },
      uShadowMat: { value: new Matrix4() },
      uShadowPx: { value: new Vector3() },
      uWind: { value: new Vector2(1, 0.55) },
      uSpring: { value: null },
      uSummer: { value: null },
      uAutumn: { value: null },
      uWinter: { value: null },
      uScene: { value: null },
      uDepth: { value: null },
      uLens: { value: new Vector4() },
      uView: { value: new Matrix4() },
      uProject: { value: new Matrix4() },
      uUnproject: { value: new Matrix4() },
      uRight: { value: new Vector3() },
      uUp: { value: new Vector3() },
      uPixel: { value: 0 },
      uSteps: { value: 26 },
    };

    this.addKinds(small);
    this.addTerrain(small ? 2 : 1);
    this.addGrass(small ? 5000 : 16000);
    this.addBirds();
    this.addSky();
    this.addWater();
    this.addMotes(small ? 900 : 2600);
    this.addSmoke();

    const page = new BufferGeometry();
    page.setAttribute("position", new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
    this.trash.push(page);
    const flat = { depthTest: false, depthWrite: false, blending: NoBlending } as const;
    this.copy = this.plain(S.SCREEN_VERT, S.COPY_FRAG, { uScene: { value: null } }, flat);
    this.down = this.plain(S.SCREEN_VERT, S.DOWN_FRAG, { uScene: { value: null }, uStep: { value: new Vector2() }, uKnee: { value: 0 } }, flat);
    this.up = this.plain(S.SCREEN_VERT, S.UP_FRAG, { uScene: { value: null }, uStep: { value: new Vector2() } }, { ...flat, blending: CustomBlending, blendEquation: AddEquation, blendSrc: OneFactor, blendDst: OneFactor });
    this.film = this.plain(S.SCREEN_VERT, S.FINAL_FRAG, { uScene: { value: null }, uBloom: { value: null }, uGlyphs: tex(glyphTexture()), uPage: { value: new Vector4(1, 1, 0, 6) }, uExposure: { value: 1.16 }, uSmooth: { value: 0 }, uTime: this.U.uTime }, flat);
    this.quad = new Mesh(page, this.copy);
    this.quad.frustumCulled = false;
    this.screen.add(this.quad);

    this.setHour(0);
    this.first = this.level;
    this.setLevel(this.level);
  }

  /* ---------------------------------------------------------------- building the scene */

  private plain(vert: string, frag: string, uniforms: Record<string, IUniform>, extra: object = {}) {
    const m = new RawShaderMaterial({ glslVersion: GLSL3, vertexShader: `precision highp float;\n${vert}`, fragmentShader: `precision highp float;\n${frag}`, uniforms, ...extra });
    this.trash.push(m);
    return m;
  }

  private material(vert: string, frag: string, own: Record<string, IUniform> = {}, extra: object = {}, light = true) {
    const head = "precision highp float;\nprecision highp int;\nprecision highp sampler2DShadow;\nuniform mat4 projectionMatrix, viewMatrix;\n";
    const m = new RawShaderMaterial({
      glslVersion: GLSL3,
      vertexShader: head + S.COMMON + vert,
      fragmentShader: head + S.COMMON + (light ? S.LIGHT : "") + frag,
      uniforms: { ...this.U, ...own },
      ...extra,
    });
    this.trash.push(m);
    return m;
  }

  private place3d(scene: Scene, geometry: BufferGeometry, material: RawShaderMaterial | RawShaderMaterial[], order = 0) {
    const m = new Mesh(geometry, material);
    m.frustumCulled = false;
    m.matrixAutoUpdate = false;
    m.renderOrder = order;
    scene.add(m);
    return m;
  }

  private addKinds(small: boolean) {
    for (const kind of Object.values(this.v.kinds)) {
      if (!kind.count) continue; // the light version of another one
      const family = kind.name.replace(/[0-9]$/, "").replace(/[AB]$/, "");
      const pack = (k: Kind) => {
        const all = new InterleavedBuffer(k.shape, 8);
        const parts = {
          aShape: new InterleavedBufferAttribute(all, 4, 0, true),
          aAnchor: new InterleavedBufferAttribute(all, 4, 4, true),
          aNormal: new BufferAttribute(k.normal, 4, true),
          aPaint: new BufferAttribute(k.paint, 4, true),
        };
        return { k, parts, index: new BufferAttribute(k.index, 1) };
      };
      const whole = pack(kind);
      const light = this.v.kinds[`far_${kind.name}`] && pack(this.v.kinds[`far_${kind.name}`]);
      const leafy = family in LEAVES;

      // The crown's core comes first in the model, then the wood from thick to thin, then the leaves.
      let core = 0;
      while (leafy && core < kind.solid && kind.paint[kind.index[core * 3] * 4 + 3] === CORE) core++;
      const build = (share: number, wood = 1, model = whole, bare = false) => {
        const g = new InstancedBufferGeometry();
        for (const [name, a] of Object.entries(model.parts)) g.setAttribute(name, a);
        g.setIndex(model.index);
        const { solid, tris } = model.k;
        const cards = tris - solid;
        const own = (a: Float32Array | Uint8Array, unit: boolean) => new InstancedBufferAttribute(a.slice(), 4, unit).setUsage(DynamicDrawUsage);
        g.setAttribute("iWhere", own(kind.where, false)).setAttribute("iTurn", own(kind.turn, false)).setAttribute("iTone", own(kind.tone, true));
        g.instanceCount = kind.count;
        if (bare) g.addGroup(core * 3, (solid - core) * 3, 0);
        else if (solid) g.addGroup(0, Math.floor(solid * wood) * 3, 0);
        if (cards && !bare) g.addGroup(solid * 3, Math.floor((cards * share) / 2) * 6 || cards * 3, 1);
        this.trash.push(g);
        return g;
      };

      const four = (table: Record<string, number[]>, other: number[]) => ({ value: new Vector4(...((table[family] ?? other) as [number, number, number, number])) });
      const own = (card: number, k = kind): Record<string, IUniform> => ({
        uScale: { value: k.scale },
        uUv: { value: k.uv },
        uCard: { value: card },
        uSpin: kind.name === "wheel" ? this.spin : { value: 0 },
        uBob: { value: family === "sailboat" || family === "rowboat" ? 1 : 0 },
        uHouse: { value: family === "cottage" ? 1 : 0 },
        uGrow: four(GROW, [1, 1, 1, 1]),
        uFull: four(FULL, [1, 1, 0.9, 0]),
        uTiles: four(TILES, [0, 0, 0, 0]),
        uLeaf: { value: ramp(...(LEAVES[family] ?? LEAVES.oak)) },
        uCore: { value: ramp(...(CORES[family] ?? CORES.oak)) },
      });
      const pair = (uniforms: Record<string, IUniform>) => {
        return [
          this.material(S.OBJECT_VERT, S.OBJECT_FRAG, uniforms, { side: 2 }),
          this.material(S.OBJECT_VERT, S.OBJECT_FRAG, uniforms, { side: 2, defines: { MASKED: 1 }, alphaToCoverage: true }),
        ];
      };

      const nearShare = small && leafy ? 0.62 : 1;
      const full = FULL[family] ?? [1, 1, 0.9, 0];
      const near = build(nearShare);
      this.place3d(this.world, near, pair(own(1 / Math.sqrt(nearShare))));
      let far: InstancedBufferGeometry | null = null;
      let bare: InstancedBufferGeometry | null = null;
      let thin: Batch["thin"];
      if (leafy) {
        const share = small ? 0.3 : FAR_SHARE;
        const some = (far = build(share, FAR_WOOD));
        const uniforms = own(1);
        this.place3d(this.world, far, pair(uniforms));
        if (!full[3]) this.place3d(this.world, (bare = build(0, 1, whole, true)), pair(own(1)));
        // Fewer leaves, each a little larger, cover the same crown.
        thin = (part) => {
          some.groups[1].count = Math.floor(((kind.tris - kind.solid) * share * part) / 2) * 6;
          uniforms.uCard.value = 0.98 / Math.sqrt(share * part);
        };
      } else if (light) {
        far = build(1, 1, light);
        this.place3d(this.world, far, pair(own(1, light.k)));
      }
      let reach = 0;
      for (let i = 0; i < kind.shape.length; i += 8) reach = Math.max(reach, Math.hypot(kind.shape[i], kind.shape[i + 1], kind.shape[i + 2]));
      const uniforms = own(leafy ? 1.42 : 1, light?.k);
      const dark = [{}, { MASKED: 1 }].map((extra) => this.material(S.OBJECT_VERT, S.OBJECT_DEPTH_FRAG, uniforms, { side: 2, defines: { DEPTH: 1, ...extra } }, false));
      const cast: Batch["cast"] = [build(leafy ? 0.5 : 1, leafy ? FAR_WOOD : 1, light), bare && build(0, 1, whole, true)];
      for (const g of cast) if (g) this.place3d(this.casters, g, dark);
      this.batches.push({ kind, radius: (reach / 32767) * kind.scale * 1.15, near, far, bare, cast, full, thin });
    }
  }

  /** The ground as a height map, with sides so the slab reads as cut out of the land. */
  private addTerrain(every: number) {
    const { grid, size, height } = this.v;
    const n = (grid - 1) / every + 1;
    const cell = size / (n - 1);
    const at = (i: number, j: number) => height[Math.min(n - 1, Math.max(0, j)) * every * grid + Math.min(n - 1, Math.max(0, i)) * every];
    const total = n * n + n * 8 + 4;
    const pos = new Float32Array(total * 3);
    const nor = new Int8Array(total * 4);
    const index = new Uint32Array((n - 1) * (n - 1) * 6 + (n - 1) * 24 + 6);
    let p = 0;
    let q = 0;
    const put = (x: number, y: number, z: number, a: number, b: number, c: number) => {
      pos.set([x, y, z], p * 3);
      const l = 127 / Math.hypot(a, b, c);
      nor.set([a * l, b * l, c * l, 0], p * 4);
      return p++;
    };
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        const wide = (i > 0 && i < n - 1 ? 2 : 1) * cell;
        const deep = (j > 0 && j < n - 1 ? 2 : 1) * cell;
        put(i * cell - size / 2, at(i, j), j * cell - size / 2, (at(i - 1, j) - at(i + 1, j)) / wide, 1, (at(i, j - 1) - at(i, j + 1)) / deep);
      }
    for (let j = 0; j < n - 1; j++)
      for (let i = 0; i < n - 1; i++) {
        const a = j * n + i;
        index.set([a, a + n, a + 1, a + 1, a + n, a + n + 1], q);
        q += 6;
      }
    const half = size / 2;
    for (const [nx, nz] of [
      [0, 1],
      [0, -1],
      [1, 0],
      [-1, 0],
    ]) {
      for (let k = 0; k < n; k++) {
        const s = k * cell - half;
        const x = nx ? nx * half : s;
        const z = nz ? nz * half : s;
        const top = Math.max(0, nx ? at(nx > 0 ? n - 1 : 0, k) : at(k, nz > 0 ? n - 1 : 0));
        const a = put(x, top, z, nx, 0, nz);
        put(x, -7, z, nx, 0, nz);
        if (k) {
          index.set([a - 2, a - 1, a, a, a - 1, a + 1], q);
          q += 6;
        }
      }
    }
    const b = put(-half, -7, -half, 0, -1, 0);
    put(half, -7, -half, 0, -1, 0);
    put(-half, -7, half, 0, -1, 0);
    put(half, -7, half, 0, -1, 0);
    index.set([b, b + 1, b + 2, b + 1, b + 3, b + 2], q);

    const g = new BufferGeometry();
    g.setAttribute("aPlace", new BufferAttribute(pos, 3)).setAttribute("aFacing", new BufferAttribute(nor, 4, true));
    g.setIndex(new BufferAttribute(index, 1));
    this.trash.push(g);
    this.place3d(this.world, g, this.material(S.TERRAIN_VERT, S.TERRAIN_FRAG, {}, { side: 2 }), 1);
    const flat = "out vec4 c; void main(){ c = vec4(1.); }";
    this.place3d(this.casters, g, this.material(S.TERRAIN_VERT, flat, {}, { side: 2 }, false));
  }

  private grass!: Mesh;
  private addGrass(count: number) {
    const blade: number[] = [];
    for (let i = 0; i < 4; i++) {
      const a = i * 1.7 + 0.4;
      const c = Math.cos(a);
      const s = Math.sin(a);
      const lean = 0.1 + 0.05 * i;
      const at = (across: number, up: number) => [c * 0.05 * i + -s * across + c * lean * up * up, up, s * 0.05 * i + c * across + s * lean * up * up];
      blade.push(...at(-0.012, 0), ...at(0.012, 0), ...at(-0.009, 0.55), ...at(0.009, 0.55), ...at(0, 1));
    }
    const index = [0, 1, 2, 3].flatMap((i) => [0, 1, 2, 1, 3, 2, 2, 3, 4].map((k) => k + i * 5));
    const g = new InstancedBufferGeometry();
    g.setAttribute("aBlade", new BufferAttribute(new Float32Array(blade), 3));
    g.setAttribute("iSeed", new InstancedBufferAttribute(Float32Array.from({ length: count * 4 }, Math.random), 4));
    g.setIndex(index);
    g.instanceCount = count;
    this.trash.push(g);
    this.grass = this.place3d(this.world, g, this.material(S.GRASS_VERT, S.GRASS_FRAG, { uSpan: { value: count > 9000 ? 30 : 20 } }, { side: 2 }), 2);
    this.grass.visible = false;
  }

  private addBirds() {
    const g = new InstancedBufferGeometry();
    g.setAttribute("aWing", new BufferAttribute(new Float32Array([0, 0, 0.35, 0, 0, -0.3, 1, 0, -0.12, 0, 0, -0.3, 0, 0, 0.35, -1, 0, -0.12]), 3));
    const seeds = Array.from({ length: 22 }, (_, i) => [Math.random() * 1.6 - 0.8, Math.random(), Math.random(), i % 5 < 3 ? 0 : 1]);
    g.setAttribute("iSeed", new InstancedBufferAttribute(new Float32Array(seeds.flat()), 4));
    g.instanceCount = 22;
    this.trash.push(g);
    this.place3d(this.world, g, this.material(S.BIRD_VERT, S.BIRD_FRAG, {}, { side: 2 }), 3);
  }

  private addSky() {
    const g = new BufferGeometry();
    g.setAttribute("position", new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
    this.trash.push(g);
    this.place3d(this.world, g, this.material(S.SKY_VERT, S.SKY_FRAG, {}, { depthWrite: false }), 10);
  }

  private card(count: number, seeds: [string, Float32Array, number][]) {
    const g = new InstancedBufferGeometry();
    g.setAttribute("position", new BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0]), 3));
    g.setIndex([0, 1, 2, 1, 3, 2]);
    for (const [name, data, n] of seeds) g.setAttribute(name, new InstancedBufferAttribute(data, n));
    g.instanceCount = count;
    this.trash.push(g);
    return g;
  }

  private addWater() {
    const g = this.card(1, []);
    this.place3d(this.water, g, this.material(S.WATER_VERT, S.WATER_FRAG, {}, { depthTest: false, depthWrite: false, side: 2, blending: NoBlending }));
  }

  private motes = { value: new Vector4(0, 0, 100, 16) };
  private mote = { value: 0.1 };
  private addMotes(count: number) {
    const g = this.card(count, [["iSeed", Float32Array.from({ length: count * 4 }, Math.random), 4]]);
    this.place3d(this.air, g, this.material(S.MOTE_VERT, S.MOTE_FRAG, { uBox: this.motes, uMote: this.mote }, { depthTest: false, depthWrite: false, transparent: true, blending: NormalBlending, side: 2 }), 1);
  }

  private addSmoke() {
    const stack: number[] = [];
    const puff: number[] = [];
    for (const name of ["cottageA", "cottageB"]) {
      const k = this.v.kinds[name];
      for (let i = 0; i < k.count; i++) {
        const [x, y, z, s] = k.where.subarray(i * 4, i * 4 + 4);
        const q = k.turn.subarray(i * 4, i * 4 + 4);
        const top = new Vector3(-1.45, 4.5, -0.42).applyQuaternion({ x: q[0], y: q[1], z: q[2], w: q[3] } as never).multiplyScalar(s);
        for (let p = 0; p < 7; p++) {
          stack.push(top.x + x, top.y + y, top.z + z, (i * 0.37 + (name === "cottageA" ? 0 : 0.5)) % 1);
          puff.push(p / 7);
        }
      }
    }
    const g = this.card(puff.length, [
      ["iStack", new Float32Array(stack), 4],
      ["iPuff", new Float32Array(puff), 1],
    ]);
    this.place3d(this.air, g, this.material(S.SMOKE_VERT, S.SMOKE_FRAG, {}, { depthTest: false, depthWrite: false, transparent: true, blending: NormalBlending, side: 2 }), 0);
  }

  setGround(season: Season, t: Texture) {
    this.U[`u${season[0].toUpperCase()}${season.slice(1)}`].value = t;
    this.trash.push(t);
    this.stale = true;
  }

  /* ---------------------------------------------------------------- what the visitor can change */

  /** The year around the fountain, as built (0) or turned by this many radians. */
  wheel(turn: number, wave = false) {
    this.playing = false;
    this.change(new Vector4(0, turn, 0, 0), wave || this.U.uTo.value.x !== 0);
  }

  /** One season everywhere. It spreads out from the fountain. */
  season(s: Season) {
    this.playing = false;
    this.change(new Vector4(1, SEASONS.indexOf(s), 0, 0), true);
  }

  /** Lets the seasons follow each other until something else is chosen. */
  play(on: boolean) {
    this.playing = on;
    if (on) this.change(new Vector4(1, 0, 0.012, 0), true);
  }

  private change(to: Vector4, wave: boolean) {
    const { uFrom, uTo, uFront } = this.U;
    if (wave && !this.opts.reduce) {
      (uFrom.value as Vector4).copy(uTo.value);
      uFront.value = -8;
    } else uFront.value = 999;
    (uTo.value as Vector4).copy(to);
    this.turning = true;
    this.touch(true);
  }

  /** 0 is midday, 1 is a moonlit night. */
  setHour(t: number, jump = this.opts.reduce) {
    this.hourGoal = t;
    if (jump) this.hour = t;
    this.applyHour();
    this.touch(true);
  }

  private applyHour() {
    const t = this.hour;
    let i = 0;
    while (i < HOURS.length - 2 && t > HOURS[i + 1][0]) i++;
    const [t0, a] = HOURS[i];
    const [t1, b] = HOURS[i + 1];
    const k = clamp((t - t0) / (t1 - t0), 0, 1);
    const set = (u: string, key: "light" | "sky" | "bounce" | "horizon" | "zenith") => (this.U[u].value as Vector3).fromArray(a[key].map((v, n) => mix(v, b[key][n], k)));
    set("uSunCol", "light");
    set("uSkyCol", "sky");
    set("uBounce", "bounce");
    set("uHorizon", "horizon");
    set("uZenith", "zenith");
    // The sun sets in the west; the moon is already up in the south-east when its light fades in.
    const dir = this.U.uSunDir.value as Vector3;
    if (t0 >= 0.62) dir.fromArray(b.sun);
    else dir.fromArray(a.sun.map((v, n) => mix(v, b.sun[n], k)));
    dir.normalize();
    this.U.uNight.value = mix(a.night, b.night, k);
    this.film.uniforms.uExposure.value = mix(a.exposure, b.exposure, k);
  }

  setLook(look: Look) {
    this.U.uClay.value = look === "clay" ? 1 : 0;
    this.film.uniforms.uPage.value.z = Math.max(0, LOOKS.indexOf(look) - 1);
    this.resize(true);
  }

  /** Room taken by the controls, in CSS pixels, so the village sits in what is left. */
  setPadding(left: number, right: number, top: number, bottom: number) {
    this.pad = { left, right, top, bottom };
    this.touch();
  }

  go(place: Place | "render") {
    const to = place === "render" ? { ...RENDER_VIEW } : { ...PLACES[place] };
    this.place = place;
    if (this.feet) this.leave();
    this.rest = this.sway = 0;
    // Take the short way round.
    to.yaw += Math.round((this.view.yaw - to.yaw) / (Math.PI * 2)) * Math.PI * 2;
    if (this.opts.reduce) {
      this.view = to;
      this.flight = null;
    } else this.flight = { from: { ...this.view }, to, t: 0, time: 2.6 };
    this.touch();
  }

  /** Raises the village from the drawing board again. */
  build() {
    if (this.opts.reduce) return;
    if (this.feet) this.leave();
    this.U.uBuild.value = 0;
    this.place = "village";
    this.flight = { from: { ...PLACES.plaza, yaw: this.view.yaw + 1.1, pitch: 0.42 }, to: { ...PLACES.village }, t: 0, time: 7.5 };
    this.flight.to.yaw += Math.round(this.view.yaw / (Math.PI * 2)) * Math.PI * 2;
    this.view = { ...this.flight.from };
    this.touch(true);
  }

  /** Drag in CSS pixels. */
  turn(dx: number, dy: number) {
    if (this.feet) {
      this.feet.yaw += dx * 0.0042;
      this.feet.pitch = clamp(this.feet.pitch + dy * 0.0036, -1.1, 1.1);
    } else {
      this.flight = null;
      this.place = null;
      this.rest = 9;
      this.view.yaw -= dx * 0.0052;
      this.view.pitch = clamp(this.view.pitch + dy * 0.004, 0.1, 1.45);
      this.drag.yaw = -dx * 0.0052 * 60;
    }
    this.touch();
  }

  zoom(by: number) {
    if (this.feet) return;
    this.flight = null;
    this.place = null;
    const v = this.view;
    const k = clamp(v.w * by, 9, 150) / v.w;
    v.w *= k;
    v.h *= k;
    if (v.w > 90) {
      v.x *= 0.8;
      v.z *= 0.8;
    }
    this.touch();
  }

  key(code: string, down: boolean) {
    if (down) this.keys.add(code);
    else this.keys.delete(code);
    this.touch();
  }

  push(x: number, y: number) {
    this.stick = { x, y };
    this.touch();
  }

  /** Goes down to the ground, by default next to the fountain. */
  walk(at?: { x: number; z: number }) {
    const spot = at && this.floor(at.x, at.z) !== null ? at : { x: 0.6, z: 7 };
    this.U.uBuild.value = 999;
    this.flight = null;
    this.feet = { x: spot.x, z: spot.z, y: this.floor(spot.x, spot.z) ?? heightAt(this.v, spot.x, spot.z), yaw: at ? this.view.yaw : 0, pitch: 0.02, bob: 0 };
    this.keys.clear();
    this.stick = { x: 0, y: 0 };
    this.opts.onWalk?.(true);
    this.touch(true);
  }

  leave() {
    if (!this.feet) return;
    const f = this.feet;
    this.feet = null;
    this.view = { x: f.x, y: f.y + 1.2, z: f.z, yaw: f.yaw, pitch: 0.3, w: 20, h: 12, fov: 40 };
    this.opts.onWalk?.(false);
    this.touch(true);
  }

  /** The point of the ground under a place on the canvas (0..1), if there is one. */
  pick(u: number, v: number) {
    const dir = new Vector3(u * 2 - 1, 1 - v * 2, 0.5).unproject(this.camera).sub(this.camera.position).normalize();
    const p = this.camera.position.clone();
    if (dir.y > -0.02) return null;
    p.addScaledVector(dir, Math.max(0, (p.y - 8) / -dir.y));
    for (let i = 0; i < 400; i++) {
      p.addScaledVector(dir, 0.12);
      if (Math.max(Math.abs(p.x), Math.abs(p.z)) > 53) {
        if (p.y < -1) return null;
        continue;
      }
      if (p.y < heightAt(this.v, p.x, p.z)) return { x: p.x, z: p.z };
    }
    return null;
  }

  /** The seasons at a point, as the shader works them out. */
  weights(x: number, z: number): number[] {
    const { uTo } = this.U;
    const [mode, turn, delay] = (uTo.value as Vector4).toArray();
    const r = Math.hypot(x, z);
    const s = this.v.soft;
    const at = (clamp(Math.floor((z / 108 + 0.5) * s), 0, s - 1) * s + clamp(Math.floor((x / 108 + 0.5) * s), 0, s - 1)) * 2;
    const nx = this.v.warp[at] / 127.5 - 1;
    const nz = this.v.warp[at + 1] / 127.5 - 1;
    if (mode > 0.5)
      return [0, 1, 2, 3].map((i) => {
        const d = ((((turn - r * delay + nx * 0.1 - i + 2) % 4) + 4) % 4) - 2;
        return 1 - step(0.25, 0.75, Math.abs(d));
      });
    const px = x - 0.6 + 5.5 * nx;
    const py = -z - 5.5 * nz;
    const c = Math.cos(turn);
    const n = Math.sin(turn);
    const b = 5 + 0.19 * r;
    const e = step(-b, b, c * px - n * py);
    const h = step(-b, b, n * px + c * py);
    return [(1 - e) * h, e * h, e * (1 - h), (1 - e) * (1 - h)];
  }

  /** Height to stand on, or null where nobody can walk. Water carries you once it is frozen. */
  private floor(x: number, z: number): number | null {
    if (Math.max(Math.abs(x), Math.abs(z)) > 53.2) return null;
    const { grid, walk } = this.v;
    const i = Math.round((x / 108 + 0.5) * (grid - 1));
    const j = Math.round((z / 108 + 0.5) * (grid - 1));
    const w = walk[j * grid + i];
    if (w > 0) return w / 1000;
    const h = heightAt(this.v, x, z);
    if (h < -0.12) return this.weights(x, z)[3] > 0.55 ? 0.02 : null;
    return w === -32768 ? null : Math.max(h, 0);
  }

  /* ---------------------------------------------------------------- every frame */

  /** Something changed: draw again, and redo the shadows if light or shapes moved. */
  private touch(shapes = false) {
    this.stale = true;
    if (shapes) this.shadowStale = true;
  }

  private setLevel(level: number) {
    const { samples, taps, steps, scale, leaves } = LEVELS[level];
    const { small } = this.opts;
    for (const { thin } of this.batches) thin?.(leaves);
    this.seen.elements[0] = 1e9; // sorts near and far again
    this.level = level;
    this.scale = Math.min(window.devicePixelRatio || 1, small ? scale * 1.5 : scale);
    this.U.uTaps.value = small ? Math.min(5, taps) : taps;
    this.U.uSteps.value = small ? 0 : steps;
    this.U.uCut.value = samples ? 0.03 : 0.5;
    this.resize(true);
  }

  resize(force = false) {
    const box = this.canvas.getBoundingClientRect();
    if (!box.width || !box.height) return;
    this.size.set(box.width, box.height);
    const w = Math.max(2, Math.round(box.width * this.scale));
    const h = Math.max(2, Math.round(box.height * this.scale));
    if (!force && this.main && this.main.width === w && this.main.height === h) return;
    this.gl.setPixelRatio(1);
    // Dots, letters and pixels are printed sharp, whatever the size of the picture they are made from.
    const print = this.film.uniforms.uPage.value.z > 0.5;
    const fine = print ? Math.min(2, window.devicePixelRatio || 1) : this.scale;
    this.gl.setSize(Math.round(box.width * fine), Math.round(box.height * fine), false);
    this.film.uniforms.uSmooth.value = print || LEVELS[this.level].samples ? 0 : 1;
    this.main?.dispose();
    this.main?.depthTexture?.dispose();
    this.full?.dispose();
    this.blur.forEach((b) => b.dispose());
    const depthTexture = new DepthTexture(w, h, UnsignedIntType);
    this.main = new WebGLRenderTarget(w, h, { type: HalfFloatType, samples: LEVELS[this.level].samples, depthTexture });
    this.full = new WebGLRenderTarget(w, h, { type: HalfFloatType, depthBuffer: false });
    this.blur = Array.from({ length: 5 }, (_, i) => new WebGLRenderTarget(Math.max(1, w >> (i + 1)), Math.max(1, h >> (i + 1)), { type: HalfFloatType, depthBuffer: false }));
    this.U.uScene.value = this.main.texture;
    this.U.uDepth.value = depthTexture;
    this.touch();
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.tick);
  }

  stop() {
    this.running = false;
    cancelAnimationFrame(this.raf);
  }

  private tick = (now: number) => {
    if (!this.running) return;
    this.raf = requestAnimationFrame(this.tick);
    const gap = now - this.last;
    this.last = now;
    const dt = Math.min(0.25, gap / 1000);
    this.move(dt);
    if (!this.main || (this.opts.reduce && !this.stale)) return;
    this.stale = false;
    this.adapt(gap); // before drawing, because a new size wipes the canvas
    this.draw();
    this.report(now);
  };

  /** The page changed size. Draws at once, so the wiped canvas is never shown. */
  fit() {
    const { main } = this;
    this.resize();
    if (this.running && this.main && this.main !== main) this.draw();
  }

  private easy = 0;
  /** Goes down a level on machines that cannot keep up, and tries the better one again once if all is smooth. */
  private adapt(gap: number) {
    if (document.hidden || gap > 250) return;
    this.slow += gap;
    if (++this.frames < 30) return;
    const mean = this.slow / this.frames;
    this.frames = this.slow = 0;
    this.easy = mean < 18 ? this.easy + 1 : 0;
    if (mean > 29 && this.level < LEVELS.length - 1) {
      this.setLevel(this.level + 1);
    } else if (this.easy > 5 && this.level > this.first && !this.retried) {
      this.easy = 0;
      this.retried = true;
      this.setLevel(this.level - 1);
    }
  }
  private first = 0;
  private retried = false;

  private report(now: number) {
    if (!this.opts.onReport || now - this.lastReport < 300) return;
    this.lastReport = now;
    const at = this.feet ?? this.view;
    let water = 1 - step(3, 13, Math.hypot(at.x, at.z));
    for (const [x, z] of [
      [22, -21],
      [-26, 27],
      [30, 21],
    ])
      water = Math.max(water, 1 - step(5, 18, Math.hypot(at.x - x, at.z - z)));
    if (!this.feet) water *= 1 - step(30, 90, this.view.w);
    this.opts.onReport({ weights: this.weights(at.x, at.z), night: this.U.uNight.value, water, walking: !!this.feet });
  }

  private move(dt: number) {
    const { uFront, uTo, uBuild, uTime } = this.U;
    const { reduce } = this.opts;
    if (!reduce) {
      this.clock += dt;
      uTime.value = this.clock;
      const ice = this.weights(30, 21)[3];
      this.spin.value -= dt * 0.75 * (1 - step(0.4, 0.7, ice));
    }
    if (uFront.value < 100) {
      uFront.value += dt * 34;
      this.shadowStale = true;
    }
    if (uBuild.value < 120) {
      uBuild.value += dt * (9 + uBuild.value * 0.14);
      this.shadowStale = true;
      if (uBuild.value >= 120) uBuild.value = 999;
    }
    if (this.playing) {
      uTo.value.y += dt * (reduce ? 0.12 : 0.24);
      this.shadowStale = this.stale = true;
    }
    if (Math.abs(this.hour - this.hourGoal) > 0.0005) {
      this.hour += (this.hourGoal - this.hour) * (1 - Math.exp(-dt * 5));
      this.applyHour();
      this.shadowStale = true;
    }
    // Short strides, so that nobody steps through a wall on a slow machine.
    if (this.feet) for (let left = dt; left > 0; left -= 0.05) this.stepFeet(Math.min(left, 0.05));
    else this.stepView(dt);
  }

  private stepView(dt: number) {
    const f = this.flight;
    if (f) {
      f.t = Math.min(1, f.t + dt / f.time);
      const k = ease(f.t);
      const v = this.view;
      const { from: a, to: b } = f;
      for (const key of ["x", "y", "z", "yaw", "pitch", "fov"] as const) v[key] = mix(a[key], b[key], k);
      // Sizes change evenly to the eye when their ratio does. A small rise makes long trips readable.
      const rise = 1 + 0.5 * Math.sin(Math.PI * k) * Math.min(1, Math.hypot(a.x - b.x, a.z - b.z) / 40);
      v.w = a.w * Math.pow(b.w / a.w, k) * rise;
      v.h = a.h * Math.pow(b.h / a.h, k) * rise;
      if (f.t >= 1) this.flight = null;
      this.cover += ((this.place === "render" ? 1 : 0) - this.cover) * (f.t >= 1 ? 1 : 1 - Math.exp(-dt * 4));
    } else if (!this.opts.reduce) {
      this.drag.yaw *= Math.exp(-dt * 4);
      this.view.yaw += this.drag.yaw * dt * 0.5;
      this.rest = Math.max(0, this.rest - dt);
      if (!this.rest && this.place !== "render") {
        // Round and round the whole village; close by only a slow sway, so no tree gets in the way.
        const all = !this.place || this.place === "village";
        this.sway += dt * 0.22;
        this.view.yaw += dt * 0.018 * (all ? 1 : Math.cos(this.sway));
      }
    }

    const v = this.view;
    if (!this.flight) this.cover = this.place === "render" ? 1 : 0;
    const { room, pad, cover } = this;
    for (const side of ["left", "right", "top", "bottom"] as const) {
      const gap = pad[side] - room[side];
      if (Math.abs(gap) < 0.5 || this.opts.reduce) room[side] = pad[side];
      else {
        room[side] += gap * (1 - Math.exp(-dt * 2.6));
        this.stale = true;
      }
    }
    const [left, right, top, bottom] = [room.left, room.right, room.top, room.bottom].map((side) => side * (1 - cover));
    const { x: w, y: h } = this.size;
    const freeW = Math.max(120, w - left - right);
    const freeH = Math.max(120, h - top - bottom);
    // The render fills the stage like a cover picture; everything else has to fit in the free part.
    const span = mix(Math.max(v.h * (h / freeH), v.w / (freeW / h)), Math.min(v.h, v.h * (RENDER_ASPECT / (w / h))), cover);
    const cam = this.camera;
    const far = span / 2 / Math.tan((v.fov * Math.PI) / 360);
    cam.fov = v.fov;
    cam.aspect = w / h;
    const c = Math.cos(v.pitch);
    cam.position.set(v.x + Math.sin(v.yaw) * c * far, v.y + Math.sin(v.pitch) * far, v.z + Math.cos(v.yaw) * c * far);
    const ground = Math.max(0, heightAt(this.v, clamp(cam.position.x, -54, 54), clamp(cam.position.z, -54, 54)));
    cam.position.y = Math.max(cam.position.y, ground + 0.9);
    cam.lookAt(v.x, v.y, v.z);
    cam.near = Math.max(0.12, far - 130);
    cam.far = far + 420;
    cam.updateProjectionMatrix();
    cam.projectionMatrix.elements[8] = -(left - right) / w;
    cam.projectionMatrix.elements[9] = -(bottom - top) / h;
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
    // Haze starts behind what the camera looks at, so the picture itself stays clear.
    this.U.uAir.value.set(0.0016, Math.max(far - 12, far * 0.75), Math.tan((v.fov * Math.PI) / 360) / 0.47, 0);
    const box = clamp(Math.max(v.w, v.h * (w / h)) * 1.3, 22, 108);
    this.motes.value.set(box > 90 ? 0 : v.x, box > 90 ? 0 : v.z, box, mix(7, 17, step(22, 108, box)));
    this.mote.value = mix(0.045, 0.11, step(22, 108, box));
    this.grass.visible = far * this.U.uAir.value.z < 16;
    this.aim(0, 0, 78);
  }

  private stepFeet(dt: number) {
    const f = this.feet!;
    const on = (...codes: string[]) => (codes.some((c) => this.keys.has(c)) ? 1 : 0);
    let ahead = on("KeyW", "ArrowUp") - on("KeyS", "ArrowDown") - this.stick.y;
    let side = on("KeyD") - on("KeyA") + this.stick.x;
    f.yaw += (on("ArrowLeft", "KeyQ") - on("ArrowRight", "KeyE")) * dt * 1.9;
    const l = Math.hypot(ahead, side);
    if (l > 1) {
      ahead /= l;
      side /= l;
    }
    if (l > 0.05) {
      const speed = (on("ShiftLeft", "ShiftRight") ? 8.5 : 4.4) * dt;
      const s = Math.sin(f.yaw);
      const c = Math.cos(f.yaw);
      const dx = (-s * ahead + c * side) * speed;
      const dz = (-c * ahead - s * side) * speed;
      const free = (x: number, z: number) =>
        [
          [0.3, 0],
          [-0.3, 0],
          [0, 0.3],
          [0, -0.3],
        ].every(([a, b]) => {
          const h = this.floor(x + a, z + b);
          return h !== null && h - f.y < 0.75;
        });
      if (free(f.x + dx, f.z + dz)) {
        f.x += dx;
        f.z += dz;
      } else if (free(f.x + dx, f.z)) f.x += dx;
      else if (free(f.x, f.z + dz)) f.z += dz;
      if (!this.opts.reduce) f.bob += speed * 1.9;
      this.stale = true;
    }
    const ground = this.floor(f.x, f.z) ?? f.y;
    f.y += (ground - f.y) * (1 - Math.exp(-dt * 11));
    if (Math.abs(ground - f.y) > 0.004) this.stale = true;

    const { x: w, y: h } = this.size;
    const cam = this.camera;
    cam.fov = w > h ? 62 : 74;
    cam.aspect = w / h;
    cam.position.set(f.x, f.y + EYE + Math.sin(f.bob) * 0.028, f.z);
    const c = Math.cos(f.pitch);
    cam.lookAt(f.x - Math.sin(f.yaw) * c, cam.position.y + Math.sin(f.pitch), f.z - Math.cos(f.yaw) * c);
    cam.near = 0.08;
    cam.far = 420;
    cam.updateProjectionMatrix();
    this.U.uAir.value.set(0.0085, 9, 1, 0);
    this.motes.value.set(f.x, f.z, 30, 9);
    this.mote.value = 0.03;
    this.grass.visible = true;
    this.aim(f.x, f.z, 34);
  }

  /** Points the shadow camera. On foot it covers less ground, so shadows are finer. */
  private aim(x: number, z: number, reach: number) {
    if (this.shadowReach !== reach || Math.hypot(this.shadowAt.x - x, this.shadowAt.z - z) > reach * 0.18) {
      this.shadowAt.set(x, 0, z);
      this.shadowReach = reach;
      this.shadowStale = true;
    }
  }

  private waited = 0;
  private busy() {
    return this.playing || this.U.uFront.value < 100 || this.U.uBuild.value < 120 || Math.abs(this.hour - this.hourGoal) > 0.0005;
  }

  private drawShadows() {
    for (const { kind, cast, full } of this.batches) {
      const [leafy, bare] = cast;
      if (!bare) continue;
      let a = 0;
      let b = 0;
      for (let i = 0; i < kind.count; i++)
        if (this.naked(full, kind.where[i * 4], kind.where[i * 4 + 2])) this.put(kind, bare, i, b++);
        else this.put(kind, leafy, i, a++);
      this.fill(leafy, a);
      this.fill(bare, b);
    }
    const cam = this.sunCam;
    const r = this.shadowReach;
    cam.left = cam.bottom = -r;
    cam.right = cam.top = r;
    cam.position.copy(this.shadowAt).addScaledVector(this.U.uSunDir.value, 130);
    cam.lookAt(this.shadowAt);
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
    const m = this.U.uShadowMat.value as Matrix4;
    m.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse);
    const texel = (r * 2) / this.shadow.width;
    this.U.uShadowPx.value.set(1 / (r * 2), texel, Math.max(texel * 1.6, r > 50 ? 0.09 : 0.05));
    // The map cannot be read while it is being written.
    const map = this.U.uShadow.value;
    this.U.uShadow.value = null;
    this.gl.setRenderTarget(this.shadow);
    this.gl.clear(true, true, false);
    this.gl.render(this.casters, cam);
    this.U.uShadow.value = map;
  }

  /** Whether the tree at a place has no leaves left, and no wave of another season on its way. */
  private naked(full: number[], x: number, z: number) {
    if (this.U.uFront.value < Math.hypot(x, z) + 16) return false;
    return this.weights(x, z).reduce((sum, w, i) => sum + w * full[i], 0) < 0.02;
  }

  /** Hands a tree over to the picture of its choice. */
  private put({ where, turn, tone }: Kind, g: InstancedBufferGeometry, i: number, to: number) {
    const from = i * 4;
    (g.attributes.iWhere.array as Float32Array).set(where.subarray(from, from + 4), to * 4);
    (g.attributes.iTurn.array as Float32Array).set(turn.subarray(from, from + 4), to * 4);
    (g.attributes.iTone.array as Uint8Array).set(tone.subarray(from, from + 4), to * 4);
  }

  private fill(g: InstancedBufferGeometry | null, n: number) {
    if (!g) return;
    g.instanceCount = n;
    if (n) for (const key of ["iWhere", "iTurn", "iTone"]) g.attributes[key].needsUpdate = true;
  }

  private frustum = new Frustum();
  private sort() {
    const cam = this.camera;
    const all = new Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
    if (all.equals(this.seen) && !this.turning) return;
    this.turning = this.playing || this.U.uFront.value < 100;
    this.seen.copy(all);
    this.frustum.setFromProjectionMatrix(all);
    const planes = this.frustum.planes.map((p) => [p.normal.x, p.normal.y, p.normal.z, p.constant]);
    const { x: ex, y: ey, z: ez } = cam.position;
    const perMetre = this.size.y / 2 / Math.tan((cam.fov * Math.PI) / 360);
    const close = this.opts.small || this.level ? 230 : 170;
    for (const { kind, radius, near, far, bare, full } of this.batches) {
      let a = 0;
      let b = 0;
      let c = 0;
      const solid = far && !this.feet;
      const { where, count } = kind;
      for (let i = 0; i < count; i++) {
        const x = where[i * 4];
        const y = where[i * 4 + 1];
        const z = where[i * 4 + 2];
        const r = radius * where[i * 4 + 3];
        let out = false;
        for (const p of planes)
          if (p[0] * x + p[1] * y + p[2] * z + p[3] < -r) {
            out = true;
            break;
          }
        if (out) continue;
        // Never look out from inside a tree or a house.
        if (solid && Math.hypot(x - ex, y + r * 0.55 - ey, z - ez) < r * 0.75) continue;
        const px = (2 * r * perMetre) / Math.max(0.5, Math.hypot(x - ex, y - ey, z - ez));
        if (px < 1.6) continue;
        if (bare && this.naked(full, x, z)) this.put(kind, bare, i, c++);
        else if (far && px < close) this.put(kind, far, i, b++);
        else this.put(kind, near, i, a++);
      }
      this.fill(near, a);
      this.fill(far, b);
      this.fill(bare, c);
    }
  }

  private pass(material: RawShaderMaterial, to: WebGLRenderTarget | null) {
    this.quad.material = material;
    this.gl.setRenderTarget(to);
    this.gl.render(this.screen, this.camera);
  }

  private draw() {
    const { gl, camera: cam, U } = this;
    gl.info.reset();
    cam.updateMatrixWorld();
    // While the light or the year keeps moving, weaker machines redo the shadows every third frame.
    if (this.shadowStale && (this.level === 0 || ++this.waited > 2 || !this.busy())) {
      this.shadowStale = false;
      this.waited = 0;
      this.drawShadows();
    }
    this.sort();

    const { width: w, height: h } = this.main;
    U.uEye.value.copy(cam.position);
    U.uLens.value.set(cam.near, cam.far, 1 / w, 1 / h);
    U.uView.value.copy(cam.matrixWorldInverse);
    U.uProject.value.copy(cam.projectionMatrix);
    U.uUnproject.value.multiplyMatrices(cam.matrixWorld, cam.projectionMatrixInverse);
    U.uRight.value.setFromMatrixColumn(cam.matrixWorld, 0);
    U.uUp.value.setFromMatrixColumn(cam.matrixWorld, 1);
    U.uPixel.value = Math.tan((cam.fov * Math.PI) / 360) / h;
    const to = U.uTo.value as Vector4;
    U.uFrozen.value = to.x < 0.5 ? 1 : 1 - step(0.25, 0.75, Math.abs(((((to.y - 1) % 4) + 4) % 4) - 2));

    // The solid scene first. Water and air then read its colour and depth.
    U.uScene.value = U.uDepth.value = null;
    gl.setRenderTarget(this.main);
    gl.clear(true, true, false);
    gl.render(this.world, cam);
    this.copy.uniforms.uScene.value = this.main.texture;
    this.pass(this.copy, this.full);
    U.uScene.value = this.main.texture;
    U.uDepth.value = this.main.depthTexture;
    gl.render(this.water, cam);
    gl.render(this.air, cam);

    let from = this.full;
    this.blur.forEach((b, i) => {
      this.down.uniforms.uScene.value = from.texture;
      this.down.uniforms.uStep.value.set(1 / from.width, 1 / from.height);
      this.down.uniforms.uKnee.value = i ? 0 : 1.15;
      this.pass(this.down, b);
      from = b;
    });
    for (let i = this.blur.length - 2; i >= 0; i--) {
      const b = this.blur[i + 1];
      this.up.uniforms.uScene.value = b.texture;
      this.up.uniforms.uStep.value.set(1 / b.width, 1 / b.height);
      this.pass(this.up, this.blur[i]);
    }
    const film = this.film.uniforms;
    film.uScene.value = this.full.texture;
    film.uBloom.value = this.blur[0].texture;
    const { width, height } = this.canvas;
    const look = film.uPage.value.z;
    film.uPage.value.set(width, height, look, ((look < 1.5 ? 6 : look < 2.5 ? 7 : 5) * width) / this.size.x);
    this.pass(this.film, null);
  }

  /** For tests: what the last frame cost and where the camera is. */
  get stats() {
    const { render } = this.gl.info;
    return { calls: render.calls, triangles: render.triangles, scale: this.scale, level: this.level, feet: this.feet && { ...this.feet }, view: { ...this.view }, building: this.U.uBuild.value < 120 };
  }

  dispose() {
    this.stop();
    this.trash.forEach((t) => t.dispose());
    this.main.depthTexture?.dispose();
    this.shadow.depthTexture?.dispose();
    [this.main, this.full, this.shadow, ...this.blur].forEach((t) => t.dispose());
    this.gl.dispose();
  }
}
