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
  LessEqualCompare,
  LinearFilter,
  LinearMipmapLinearFilter,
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
  RepeatWrapping,
  Scene,
  ShapeUtils,
  Sphere,
  UnsignedByteType,
  UnsignedIntType,
  Vector2,
  Vector3,
  Vector4,
  WebGLArrayRenderTarget,
  WebGLRenderer,
  WebGLRenderTarget,
  type IUniform,
  type Texture,
} from "three";
import { COPY_FRAG, DOWN_FRAG, FINAL_FRAG, SCREEN_VERT, UP_FRAG } from "../village/shaders";
import { glyphTexture, leafTexture, noiseTexture } from "../village/textures";
import { bankAt, onCanal, PARTS, type Shape, type Spots, type Town } from "./model";
import * as S from "./shaders";
import { flowMap, glowMap, groundMap } from "./textures";

export type Look = "colour" | "clay" | "dots" | "type" | "pixels";
export const LOOKS: Look[] = ["colour", "clay", "dots", "type", "pixels"];
/** The whole town, then the ten cameras of the Blender file. */
export const PLACES = ["town", "hero", "plaza", "bakery", "canal", "cafe", "market", "steps", "roofs", "quay", "sun"] as const;
export type Place = (typeof PLACES)[number];
export type Mode = "view" | "walk" | "boat";
/** What the outside may want to follow. Called at most a few times a second. */
export type Report = { night: number; fountain: number; canal: number; mode: Mode };

/** Where the camera looks: a point, two angles, the size of what must fit, and how long the lens is. */
type View = { x: number; y: number; z: number; yaw: number; pitch: number; w: number; h: number; fov: number };

/** A camera as Blender describes it: place, tilt, turn, lens, and how far away the thing it looks at is. */
const camera = (x: number, y: number, z: number, rx: number, rz: number, lens: number, far: number): View => {
  const pitch = Math.PI / 2 - rx;
  const fov = (2 * Math.atan(10.125 / lens) * 180) / Math.PI;
  const h = 2 * far * (10.125 / lens);
  const c = Math.cos(pitch) * far;
  return { x: x - Math.sin(rz) * c, y: z - Math.sin(pitch) * far, z: -y - Math.cos(rz) * c, yaw: rz, pitch, w: (h * 16) / 9, h, fov };
};
const VIEWS: Record<Place, View> = {
  town: { x: 4, y: 3, z: -6, yaw: -0.16, pitch: 0.34, w: 78, h: 40, fov: 30 },
  hero: camera(2.3, -52, 19, 1.3568, 0, 35, 53),
  plaza: camera(1.5, -16.4, 2, 1.6195, 0.0977, 27, 17),
  bakery: camera(-9.3, -11, 1.9, 1.6648, 0.66, 23, 8.5),
  canal: camera(7.6, -16.6, 0.35, 1.5442, -0.4597, 27, 22),
  cafe: camera(4.6, 17.2, 2.5, 1.5569, 0.6965, 27, 14),
  market: camera(1, 5.6, 2.3, 1.4641, -0.7551, 27, 9),
  steps: camera(15, -15.3, 2, 1.3884, 0.7792, 25, 11),
  roofs: camera(-10, -21.5, 11.8, 1.352, 0.2124, 36, 26),
  quay: camera(19.3, 15.4, 3.1, 1.531, -0.4701, 27, 28),
  sun: camera(-31, -25, 16.5, 1.3037, -0.7354, 30, 58),
};
const RENDER_ASPECT = 16 / 9;

type Hour = {
  /** Height and direction of the light in degrees, as in Blender. */
  sun: [number, number];
  light: number[];
  ambient: number[];
  bounce: number[];
  /** Horizon, middle and top: away from the sun and towards it. */
  sky: number[][];
  glow: number[];
  cloud: number[][];
  air: number[];
  night: number;
  exposure: number;
};
/** Late afternoon, golden hour (the hour of the Blender file), dusk, moonlight. */
const HOURS: [number, Hour][] = [
  [0, { sun: [41, 58], light: [3.3, 2.85, 2.2], ambient: [0.44, 0.52, 0.68], bounce: [0.34, 0.29, 0.21], sky: [[0.78, 0.84, 0.92], [1.2, 1.08, 0.86], [0.44, 0.6, 0.92], [0.7, 0.76, 0.9], [0.12, 0.26, 0.64], [0.22, 0.36, 0.7]], glow: [0.7, 0.56, 0.36], cloud: [[0.62, 0.64, 0.76], [0.86, 0.78, 0.74], [1.35, 1.3, 1.26], [1.7, 1.55, 1.3]], air: [0.00048, 70, 0.0003, 0.24], night: 0, exposure: 1.12 }],
  [0.32, { sun: [20, 25], light: [5.3, 3.6, 1.95], ambient: [0.32, 0.24, 0.245], bounce: [0.34, 0.2, 0.105], sky: [[1.11, 0.6, 0.34], [1.83, 0.83, 0.16], [0.4, 0.4, 0.76], [1.54, 0.88, 0.33], [0.127, 0.19, 0.51], [0.38, 0.37, 0.71]], glow: [1.9, 1.08, 0.45], cloud: [[0.29, 0.23, 0.42], [0.68, 0.27, 0.18], [1.41, 0.77, 0.47], [2.14, 1.4, 0.54]], air: [0.00036, 90, 0.0001, 0.3], night: 0, exposure: 1.3 }],
  [0.64, { sun: [3, 14], light: [0, 0, 0], ambient: [0.15, 0.14, 0.26], bounce: [0.09, 0.07, 0.08], sky: [[0.3, 0.17, 0.26], [0.95, 0.34, 0.12], [0.12, 0.12, 0.3], [0.42, 0.2, 0.28], [0.03, 0.045, 0.15], [0.055, 0.065, 0.2]], glow: [0.5, 0.16, 0.05], cloud: [[0.09, 0.07, 0.16], [0.26, 0.1, 0.14], [0.3, 0.14, 0.2], [0.8, 0.26, 0.16]], air: [0.0005, 70, 0.0004, 0], night: 0.78, exposure: 1.6 }],
  [1, { sun: [24, 74], light: [0.17, 0.23, 0.38], ambient: [0.036, 0.05, 0.1], bounce: [0.022, 0.022, 0.034], sky: [[0.03, 0.046, 0.09], [0.045, 0.062, 0.115], [0.018, 0.03, 0.07], [0.026, 0.042, 0.09], [0.004, 0.008, 0.024], [0.006, 0.012, 0.034]], glow: [0.03, 0.04, 0.06], cloud: [[0.012, 0.018, 0.036], [0.016, 0.024, 0.046], [0.05, 0.066, 0.11], [0.08, 0.1, 0.16]], air: [0.0005, 70, 0.0004, 0], night: 1, exposure: 1.95 }],
];
export const GOLDEN = 0.32;

/** From best to lightest. fine: look into the joints between stones, mirror: size of the reflected picture, shaft: march through the air. */
const LEVELS = [
  { samples: 4, taps: 9, scale: 1.5, mirror: 0.6, fine: 1, shaft: 1, near: 1 },
  { samples: 0, taps: 6, scale: 1, mirror: 0.5, fine: 1, shaft: 1, near: 0.75 },
  { samples: 0, taps: 5, scale: 0.8, mirror: 0.4, fine: 0, shaft: 0, near: 0.55 },
  { samples: 0, taps: 4, scale: 0.62, mirror: 0, fine: 0, shaft: 0, near: 0.4 },
];

/** When a thing appears: seconds after the start, how long the wave from the square takes, how long one piece takes, and how: 0 grows out of the ground, 1 comes down, 2 pops up, 3 is just there. */
type Stage = [number, number, number, number];
const STAGES: [RegExp, Stage][] = [
  [/^hills/, [0.2, 1, 1.6, 0]],
  [/^(TREEFAR|CYPRESS)/, [1.6, 1.8, 0.7, 2]],
  [/^(quay|bed|bridges)|block_(BED|BRIDGE)/, [1.4, 2.6, 1.1, 0]],
  [/^fountain|block_DARKSTONE/, [2.8, 2.4, 1.4, 0]],
  [/^falls/, [11, 0.1, 0.1, 3]],
  [/^walls/, [3.6, 3.4, 1.5, 0]],
  [/^block/, [4.6, 3.2, 0.9, 0]],
  [/^(roofs|RIDGE|CHIMPOT)/, [5.8, 3.2, 0.9, 1]],
  [/^(PANE|CASEMENT|SHUTTER|DOOR|GRILLE|BALCONY)/, [6.9, 3, 0.5, 2]],
  [/^TREE|^GRASS|^IVY|^TOPIARY/, [7.6, 2.8, 1.1, 2]],
  [/^(shops|market)/, [7.8, 2.4, 1, 0]],
  [/^(cables|signs)/, [9.4, 2, 0.4, 3]],
  [/^(BULB|LAMP|WALL_LAMP)/, [9.2, 2.2, 0.5, 2]],
  [/^people|^PIGEON/, [10, 2.4, 0.6, 0]],
  [/./, [8.4, 2.6, 0.6, 2]],
];
const DONE = 13.6;

/** The lighter version of a thing and the height in pixels below which it is used. */
const FAR: Record<string, [string, number]> = {
  SHUTTER: ["SHUTTERfar", 105],
  RAIL: ["RAILfar", 80],
  TREE0: ["TREE0far", 300],
  TREE1: ["TREE1far", 300],
  TREE2: ["TREE2far", 300],
  CYPRESS: ["CYPRESSfar", 170],
};
const PUFF = 90;

const EYE = 1.62;
const RIDE: [number, number] = [-30, 96];
const BOAT_SPEED = 2.3;
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const step = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
const around = (a: number) => a - Math.round(a / (Math.PI * 2)) * Math.PI * 2;

type Instances = Pick<Spots, "where" | "size" | "turn" | "tone"> & { count: number };
/** One kind of thing. Which are in view, and in which version, is worked out again when the camera has moved. */
type Batch = { spots: Instances; reach: Float32Array; near: InstancedBufferGeometry; far: InstancedBufferGeometry | null; puff: InstancedBufferGeometry | null; swap: number };
type Bird = { x: number; y: number; z: number; a: number; home: [number, number]; air: number; from: number[]; to: number[]; kind: number; seed: number };

type Options = { small: boolean; reduce: boolean; onReport?: (r: Report) => void; onMode?: (m: Mode) => void };

/** Draws the canal town. React only tells it what the visitor chose; everything that changes per frame lives in here. */
export class CanalEngine {
  private gl: WebGLRenderer;
  private camera = new PerspectiveCamera(30, 1, 0.1, 1800);
  private mirrorCam = new PerspectiveCamera();
  private sunCam = new OrthographicCamera(-80, 80, 80, -80, 1, 300);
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
  private mirror!: WebGLRenderTarget;
  private half!: WebGLRenderTarget;
  private blur: WebGLRenderTarget[] = [];
  private shadow: WebGLRenderTarget;
  private relief: WebGLArrayRenderTarget;
  private copy: RawShaderMaterial;
  private down: RawShaderMaterial;
  private up: RawShaderMaterial;
  private film: RawShaderMaterial;
  private shaft: RawShaderMaterial;
  private add: RawShaderMaterial;
  private trash: { dispose(): void }[] = [];

  private size = new Vector2(1, 1);
  private scale = 1;
  private level: number;
  private first: number;
  private retried = false;
  private easy = 0;
  private frames = 0;
  private slow = 0;
  private raf = 0;
  private last = 0;
  private clock = 0;
  private running = false;
  private stale = true;
  private shadowStale = true;
  private shadowAt = new Vector3();
  private shadowReach = 0;
  private waited = 0;
  private lastReport = 0;

  private view: View = { ...VIEWS.town };
  private flight: { from: View; to: View; t: number; time: number; cover: number } | null = null;
  private pad = { left: 0, right: 0, top: 0, bottom: 0 };
  private room = { ...this.pad };
  /** 1 when the picture fills the stage the way the Blender render does. */
  private cover = 0;
  /** At one of the ten cameras the eye stays where it is and dragging turns the head. */
  private still = false;
  private exact = false;
  private drift = 0;
  private rest = 0;

  private feet: { x: number; z: number; y: number; yaw: number; pitch: number; bob: number } | null = null;
  private keys = new Set<string>();
  private stick = { x: 0, y: 0 };
  private boat: { y: number; way: number; turn: number; yaw: number; pitch: number; speed: number; heading: number } | null = null;
  private boatMesh!: Mesh<InstancedBufferGeometry>;

  private birds: Bird[] = [];
  private flocks: InstancedBufferGeometry[] = [];

  private hour = GOLDEN;
  private hourGoal = GOLDEN;

  constructor(
    private canvas: HTMLCanvasElement,
    private t: Town,
    pictures: { signs: Texture; leaves: Texture; rooms: Texture },
    private opts: Options,
  ) {
    const { small, reduce } = opts;
    this.gl = new WebGLRenderer({ canvas, antialias: false, alpha: false, depth: false, stencil: false, powerPreference: "high-performance" });
    this.gl.autoClear = false;
    this.gl.info.autoReset = false;
    const context = this.gl.getContext();
    // Graphics built into a laptop's processor start one level lower. adapt() goes on from there.
    const info = context.getExtension("WEBGL_debug_renderer_info");
    const card = info ? String(context.getParameter(info.UNMASKED_RENDERER_WEBGL)) : "";
    this.level = this.first = small || /Intel|Radeon\(TM\) Graphics|SwiftShader|Basic Render/i.test(card) ? 1 : 0;

    const n = small ? 2048 : 4096;
    const depth = new DepthTexture(n, n, UnsignedIntType);
    depth.compareFunction = LessEqualCompare;
    depth.minFilter = depth.magFilter = LinearFilter;
    this.shadow = new WebGLRenderTarget(n, n, { format: RedFormat, type: UnsignedByteType, depthTexture: depth, minFilter: NearestFilter, magFilter: NearestFilter });
    const r = small ? 512 : 1024;
    this.relief = new WebGLArrayRenderTarget(r, r, 5, { depthBuffer: false, generateMipmaps: true, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter, wrapS: RepeatWrapping, wrapT: RepeatWrapping, anisotropy: small ? 4 : 8 });

    const { ground, water, waterZ } = t;
    const tex = <T extends Texture>(x: T) => (this.trash.push(x), { value: x });
    const colours = (k: number) => ({ value: Array.from({ length: k }, () => new Vector3()) });
    this.U = {
      uNoise: tex(noiseTexture()),
      uLeaves: tex(leafTexture()),
      uGround: tex(groundMap(t)),
      uGlow: tex(glowMap(t)),
      uWater: tex(flowMap(t)),
      uSigns: tex(pictures.signs),
      uFoliage: tex(pictures.leaves),
      uRooms: tex(pictures.rooms),
      uRelief: { value: this.relief.texture },
      uMap: { value: new Vector4(ground.x, ground.y, ground.size, waterZ) },
      uTime: { value: 0 },
      uNight: { value: 0 },
      uClay: { value: 0 },
      uBuild: { value: reduce ? 999 : 0 },
      uClip: { value: -999 },
      uSunDir: { value: new Vector3(0, 1, 0) },
      uSunCol: { value: new Vector3() },
      uAmbient: { value: new Vector3() },
      uBounce: { value: new Vector3() },
      uEye: { value: new Vector3() },
      uSky: colours(6),
      uGlowSky: { value: new Vector3() },
      uCloud: colours(4),
      uMoon: { value: new Vector3(0.22, 0.3, -0.93).normalize() },
      uAir: { value: new Vector4() },
      uTaps: { value: 9 },
      uShadow: { value: depth },
      uShadowMat: { value: new Matrix4() },
      uShadowPx: { value: new Vector3() },
      uFine: { value: 1 },
      uCut: { value: 0.03 },
      uPaneMax: { value: t.paneMax },
      uScene: { value: null },
      uDepth: { value: null },
      uLens: { value: new Vector4() },
      uUnproject: { value: new Matrix4() },
      uRight: { value: new Vector3() },
      uUp: { value: new Vector3() },
      uPixel: { value: 0 },
      uMirror: { value: null },
      uMirrored: { value: 0 },
      uBoat: { value: new Vector4(0, 0, 0, 0) },
      uBridge: { value: t.bridges.map((y) => new Vector2(bankAt(t, y) - t.shore[0] * t.width * 0.5, y - t.shore[1] * t.width * 0.5)) },
      uStencil: { value: t.decals.map((d) => new Vector4(d[0], d[1], d[2], d[3])) },
      uFlow: { value: new Vector4(water.y0, water.step * water.cols, water.t0, water.dt * water.rows) },
    };

    const page = new BufferGeometry();
    page.setAttribute("position", new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
    this.trash.push(page);
    const flat = { depthTest: false, depthWrite: false, blending: NoBlending } as const;
    const plus = { ...flat, blending: CustomBlending, blendEquation: AddEquation, blendSrc: OneFactor, blendDst: OneFactor };
    this.copy = this.plain(COPY_FRAG, { uScene: { value: null } }, flat);
    this.down = this.plain(DOWN_FRAG, { uScene: { value: null }, uStep: { value: new Vector2() }, uKnee: { value: 0 } }, flat);
    this.up = this.plain(UP_FRAG, { uScene: { value: null }, uStep: { value: new Vector2() } }, plus);
    this.add = this.plain(S.ADD_FRAG, { uScene: { value: null }, uStep: { value: new Vector2() } }, plus);
    this.film = this.plain(FINAL_FRAG, { uScene: { value: null }, uBloom: { value: null }, uGlyphs: tex(glyphTexture()), uPage: { value: new Vector4(1, 1, 0, 6) }, uExposure: { value: 1.3 }, uSmooth: { value: 0 }, uTime: this.U.uTime }, flat);
    this.shaft = this.material(SCREEN_VERT, S.SHAFT_FRAG, {}, flat);
    this.quad = new Mesh(page, this.copy);
    this.quad.frustumCulled = false;
    this.screen.add(this.quad);
    this.engrave(r);

    this.addStill();
    this.addKinds(small);
    this.addGround();
    this.addWater();
    this.addFountain();
    this.addBirds();
    this.addAir(small);
    this.place3d(this.world, page, this.material(S.SKY_VERT, S.SKY_FRAG, {}, { depthWrite: false }), 10);

    this.applyHour();
    this.setLevel(this.level);
  }

  /* ---------------------------------------------------------------- building the scene */

  private plain(frag: string, uniforms: Record<string, IUniform>, extra: object = {}) {
    const m = new RawShaderMaterial({ glslVersion: GLSL3, vertexShader: `precision highp float;\n${SCREEN_VERT}`, fragmentShader: `precision highp float;\nprecision highp int;\n${frag}`, uniforms, ...extra });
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

  private place3d<G extends BufferGeometry>(scene: Scene, geometry: G, material: RawShaderMaterial | RawShaderMaterial[], order = 0) {
    const m = new Mesh(geometry, material);
    m.frustumCulled = false;
    m.matrixAutoUpdate = false;
    m.renderOrder = order;
    scene.add(m);
    return m;
  }

  /** Draws the five patterns of stone into the layers of one texture. */
  private engrave(size: number) {
    const m = this.plain(S.PATTERN_FRAG, { uLayer: { value: 0 }, uSize: { value: size } }, { depthTest: false, depthWrite: false, blending: NoBlending });
    this.quad.material = m;
    for (let i = 0; i < 5; i++) {
      m.uniforms.uLayer.value = i;
      this.gl.setRenderTarget(this.relief, i);
      this.gl.render(this.screen, this.camera);
    }
    this.gl.setRenderTarget(null);
  }

  private parts = new Map<Shape, Record<string, BufferAttribute>>();
  /** Shares the vertices of a shape between everything that draws it. */
  private shape(s: Shape, instances: Instances, room = instances.count) {
    let a = this.parts.get(s);
    if (!a) {
      a = {
        aPlace: new BufferAttribute(s.place, 4, true),
        aMore: new BufferAttribute(s.more, 2, true),
        aNormal: new BufferAttribute(s.normal, 4, true),
        aPaint: new BufferAttribute(s.paint, 4, true),
        index: new BufferAttribute(s.index, 1),
      };
      this.parts.set(s, a);
    }
    const g = new InstancedBufferGeometry();
    for (const name of ["aPlace", "aMore", "aNormal", "aPaint"]) g.setAttribute(name, a[name]);
    g.setIndex(a.index);
    this.instances(g, instances, room);
    if (s.solid) g.addGroup(0, s.solid * 3, 0);
    if (s.tris > s.solid) g.addGroup(s.solid * 3, (s.tris - s.solid) * 3, 1);
    this.trash.push(g);
    return g;
  }

  private instances(g: InstancedBufferGeometry, from: Instances, room = from.count) {
    const own = (name: string, a: Float32Array | Int8Array | Uint8Array, n: number, unit: boolean) => {
      const copy = a.length === room * n ? a.slice() : new (a.constructor as Float32ArrayConstructor)(room * n);
      g.setAttribute(name, new InstancedBufferAttribute(copy, n, unit).setUsage(DynamicDrawUsage));
    };
    own("iWhere", from.where, 4, false);
    own("iSize", from.size, 3, false);
    own("iTurn", from.turn, 4, true);
    own("iTone", from.tone, 4, true);
    g.instanceCount = from.count;
  }

  private stage(name: string): Stage {
    return STAGES.find(([r]) => r.test(name))![1];
  }

  private own(s: Shape, name: string, more: Record<string, number> = {}): Record<string, IUniform> {
    const block = name.startsWith("block_") ? PARTS.indexOf(name.slice(6)) : -1;
    const values: Record<string, number> = { uScale: s.scale, uUv: s.uv, uPart: block, uSway: 0, uAlone: 0, uSlats: 0, uBoard: 0, ...more };
    return { ...Object.fromEntries(Object.entries(values).map(([k, v]) => [k, { value: v }])), uStage: { value: new Vector4(...this.stage(name)) } };
  }

  private pair(own: Record<string, IUniform>) {
    return [this.material(S.OBJECT_VERT, S.OBJECT_FRAG, own, { side: 2 }), this.material(S.OBJECT_VERT, S.OBJECT_FRAG, own, { side: 2, defines: { MASKED: 1 }, alphaToCoverage: true })];
  }

  private dark(own: Record<string, IUniform>) {
    return [{}, { MASKED: 1 }].map((defines) => this.material(S.OBJECT_VERT, S.OBJECT_DEPTH_FRAG, own, { side: 2, defines }, false));
  }

  private one: Instances = { count: 1, where: new Float32Array(4), size: new Float32Array([1, 1, 1]), turn: new Int8Array([0, 0, 0, 127]), tone: new Uint8Array([255, 255, 255, 128]) };

  /** Walls, roofs, bridges, people: everything that exists once. */
  private addStill() {
    const once = /^(walls\d|roofs|quay|bed|bridges|fountain|shops|market|cables|people\d|hills|signs|falls)$/;
    for (const s of Object.values(this.t.shapes)) {
      if (!once.test(s.name)) continue;
      const g = this.shape(s, this.one);
      let far = 0;
      for (let i = 0; i < s.place.length; i += 4) far = Math.max(far, Math.hypot(s.place[i], s.place[i + 1], s.place[i + 2]));
      const own = this.own(s, s.name, { uAlone: 1, uSway: s.name.startsWith("people") ? 0.5 : 0 });
      g.boundingSphere = new Sphere(new Vector3(), (far / 32767) * s.scale + 2);
      if (s.name === "hills") this.place3d(this.world, g, this.material(S.OBJECT_VERT, S.HILL_FRAG, own, { side: 2 }), 4);
      else if (s.name === "signs") this.place3d(this.world, g, this.material(S.OBJECT_VERT, S.SIGN_FRAG, own, { side: 2, defines: { SIGN: 1 }, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }), 12);
      else if (s.name === "falls") this.place3d(this.world, g, this.material(S.OBJECT_VERT, S.FALL_FRAG, own, { side: 2, transparent: true, depthWrite: false }), 14);
      else {
        this.place3d(this.world, g, this.pair(own), s.name === "bed" ? 5 : 0);
        if (s.name !== "bed") this.place3d(this.casters, g, this.dark(own));
      }
    }
  }

  private addKinds(small: boolean) {
    const { shapes, spots } = this.t;
    for (const k of Object.values(spots)) {
      if (/^PIGEON/.test(k.name)) continue;
      const block = k.name.startsWith("block_");
      const s = shapes[block ? "BLOCK" : k.name];
      const hill = k.name.startsWith("TREEFAR");
      const more: Record<string, number> = { uSway: /^(TREE|CYPRESS|GRASS)/.test(k.name) ? 2 : 0, uBoard: k.name === "BOARD_b" ? 1 : 0 };
      const [lightName, swap] = FAR[k.name] ?? ["", 0];
      const light = lightName ? shapes[lightName] : null;

      const near = this.shape(s, k);
      if (k.name === "PANE") this.place3d(this.world, near, this.material(S.OBJECT_VERT, S.PANE_FRAG, this.own(s, k.name), { side: 2, defines: { PANE: 1 } }));
      else this.place3d(this.world, near, this.pair(this.own(s, k.name, more)));
      let far: InstancedBufferGeometry | null = null;
      if (light) {
        far = this.shape(light, k);
        this.place3d(this.world, far, this.pair(this.own(light, k.name, { ...more, uSlats: k.name === "SHUTTER" ? 1 : 0 })));
      }
      let puff: InstancedBufferGeometry | null = null;
      if (hill) {
        puff = this.card(k.count, []);
        this.instances(puff, k);
        this.place3d(this.world, puff, this.material(S.PUFF_VERT, S.PUFF_FRAG, { uStage: { value: new Vector4(...this.stage(k.name)) } }, { side: 2 }), 3);
      }

      let reach = 0;
      for (let i = 0; i < s.place.length; i += 4) reach = Math.max(reach, Math.hypot(s.place[i], s.place[i + 1], s.place[i + 2]));
      reach = (reach / 32767) * s.scale;
      const each = Float32Array.from({ length: k.count }, (_, i) => reach * Math.max(k.size[i * 3], k.size[i * 3 + 1], k.size[i * 3 + 2]) * 1.05);
      this.batches.push({ spots: k, reach: each, near, far, puff, swap: hill ? PUFF : small ? swap * 1.4 : swap });

      // Small things and far hills throw no shadow anybody would miss.
      if (hill || /^(FRUIT|LONGFRUIT|GRASS|PANE|BULB|CYPRESS|LETTUCE)$/.test(k.name)) continue;
      const c = light ?? s;
      this.place3d(this.casters, this.shape(c, k), this.dark(this.own(c, k.name, more)));
    }
  }

  /** Streets and pavements, cut along the line of the canal. */
  private addGround() {
    const { t } = this;
    const pos: number[] = [];
    const side: number[] = [];
    const put = (x: number, y: number, h: number, s = 0) => {
      pos.push(x, h, -y);
      side.push(s);
    };
    const quad = (a: number[], b: number[], c: number[], d: number[], h: number) => [a, b, c, a, c, d].forEach((p) => put(p[0], p[1], h));
    const [sx, sy] = t.shore;
    const [y0, y1] = t.steps;
    const at = (y: number, across: number): number[] => [bankAt(t, y) + sx * across, y + sy * across];
    const ys = [...new Set([...Array.from({ length: 196 }, (_, i) => i - 80), y0, y1])].sort((a, b) => a - b);
    for (let i = 0; i < ys.length - 1; i++) {
      const [a, b] = [ys[i], ys[i + 1]];
      // The landing is cut 3.24 metres into the left bank.
      const from = a >= y0 && b <= y1 ? 3.24 : 0;
      quad(at(a, from), at(b, from), at(b, 120), at(a, 120), 0.035);
      quad(at(a, -t.width), at(b, -t.width), at(b, -t.width - 95), at(a, -t.width - 95), 0.035);
    }
    for (const p of t.pavements) {
      const line = p.map(([x, y]) => new Vector2(x, y));
      for (const f of ShapeUtils.triangulateShape(line, [])) for (const i of f) put(p[i][0], p[i][1], 0.135);
      p.forEach((a, i) => {
        const b = p[(i + 1) % p.length];
        for (const [q, h] of [[a, 0.135], [a, 0.03], [b, 0.03], [a, 0.135], [b, 0.03], [b, 0.135]] as [number[], number][]) put(q[0], q[1], h, 1);
      });
    }
    const g = new BufferGeometry();
    g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3)).setAttribute("aSide", new BufferAttribute(new Float32Array(side), 1));
    this.trash.push(g);
    this.place3d(this.world, g, this.material(S.GROUND_VERT, S.GROUND_FRAG, {}, { side: 2 }), 2);
  }

  private spans: Vector3[] = [];
  private addWater() {
    const { t } = this;
    const { y0, step: by, cols, t0, dt, rows } = t.water;
    const pos: number[] = [];
    const flow: number[] = [];
    const put = (y: number, across: number) => {
      const p = onCanal(t, y, across);
      pos.push(p.x, t.waterZ, p.z);
      flow.push(((y - y0) / by + 0.5) / cols, ((across - t0) / dt + 0.5) / rows);
    };
    const strip = (ys: number[], as: number[]) => {
      for (let i = 0; i < ys.length - 1; i++)
        for (let k = 0; k < as.length - 1; k++) {
          const [a, b, c, d] = [ys[i], ys[i + 1], as[k], as[k + 1]];
          for (const [y, x] of [[a, c], [b, c], [b, d], [a, c], [b, d], [a, d]]) put(y, x);
        }
    };
    strip(Array.from({ length: 193 }, (_, i) => i - 78), [-0.02, t.width / 2, t.width + 0.02]);
    strip(Array.from({ length: 9 }, (_, i) => mix(t.steps[0], t.steps[1], i / 8)), [-3.2, 0]);
    const g = new BufferGeometry();
    g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3)).setAttribute("aFlow", new BufferAttribute(new Float32Array(flow), 2));
    this.trash.push(g);
    this.place3d(this.water, g, this.material(S.WATER_VERT, S.WATER_FRAG, {}, { depthTest: false, depthWrite: false, side: 2, blending: NoBlending }));
    for (let y = -70; y < 112; y += 3) for (const a of [0.4, t.width / 2, t.width - 0.4]) this.spans.push(new Vector3(onCanal(t, y, a).x, t.waterZ, onCanal(t, y, a).z));

    // The visitor's own boat.
    const s = t.shapes.BOAT;
    const own = this.own(s, "BOAT");
    const tone = new Uint8Array([214, 160, 98, 60]);
    this.boatMesh = this.place3d(this.world, this.shape(s, { ...this.one, tone }), this.pair(own));
    this.boatMesh.visible = false;
  }

  /** Three round pools of water. */
  private addFountain() {
    const pos: number[] = [];
    for (const [r, y] of [[3.24, 1.48], [1.56, 3.09], [0.9, 4.45]])
      for (let i = 0; i < 48; i++) {
        const [a, b] = [i, i + 1].map((k) => (k / 48) * Math.PI * 2);
        pos.push(0, y, 0, Math.cos(a) * r, y, Math.sin(a) * r, Math.cos(b) * r, y, Math.sin(b) * r);
      }
    const g = new BufferGeometry();
    g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
    this.trash.push(g);
    this.place3d(this.world, g, this.material(S.POOL_VERT, S.POOL_FRAG, { uStage: { value: new Vector4(10.6, 0, 0, 0) } }, { side: 2, transparent: true }), 13);
  }

  private addBirds() {
    const { spots, shapes } = this.t;
    ["PIGEON0", "PIGEON1"].forEach((name, kind) => {
      const k = spots[name];
      for (let i = 0; i < k.count; i++) {
        const [x, y, z] = k.where.subarray(i * 4);
        const a = 2 * Math.atan2(k.turn[i * 4 + 1], k.turn[i * 4 + 3]);
        this.birds.push({ x, y, z, a, home: [x, z], air: 0, from: [], to: [], kind, seed: Math.random() });
      }
      this.place3d(this.world, (this.flocks[kind] = this.shape(shapes[name], { ...k, count: 0 }, 60)), this.pair(this.own(shapes[name], name)));
    });
    // Four are always on their way over the square.
    for (let i = 0; i < spots.PIGEONFLY.count; i++) this.birds.push({ x: 0, y: 0, z: 0, a: 0, home: [0, 0], air: 0, from: [], to: [], kind: 2, seed: i / spots.PIGEONFLY.count });
    const own = this.own(shapes.PIGEONFLY, "PIGEON");
    const wings = this.shape(shapes.PIGEONFLY, { ...spots.PIGEONFLY, count: 0 }, 60);
    this.flocks[2] = wings;
    this.place3d(this.world, wings, this.material(S.OBJECT_VERT, S.OBJECT_FRAG, own, { side: 2, defines: { FLAP: 1 } }));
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

  private box = { value: new Vector4(0, 0, 60, 9) };
  private addAir(small: boolean) {
    const many = small ? [260, 160, 500, 90, 90] : [620, 380, 1500, 170, 220];
    const kinds = many.flatMap((n, k) => new Array<number>(n).fill(k));
    const g = this.card(kinds.length, [
      ["iSeed", Float32Array.from({ length: kinds.length * 4 }, Math.random), 4],
      ["iKind", new Float32Array(kinds), 1],
    ]);
    const flat = { depthTest: false, depthWrite: false, transparent: true, blending: NormalBlending, side: 2 };
    this.place3d(this.air, g, this.material(S.MOTE_VERT, S.MOTE_FRAG, { uBox: this.box }, flat), 1);
    const stack: number[] = [];
    const puff: number[] = [];
    this.t.smoke.forEach(([x, y, z], i) => {
      for (let p = 0; p < 9; p++) {
        stack.push(x + 0.9, z - 2.4, -y, i * 0.27);
        puff.push(p / 9);
      }
    });
    const smoke = this.card(puff.length, [
      ["iStack", new Float32Array(stack), 4],
      ["iPuff", new Float32Array(puff), 1],
    ]);
    this.place3d(this.air, smoke, this.material(S.SMOKE_VERT, S.SMOKE_FRAG, {}, flat), 0);
  }

  /** Lets the graphics card build all programs before the first picture, without freezing the page. */
  async prepare() {
    this.resize(true);
    this.gl.setRenderTarget(this.main ?? null);
    await Promise.all([this.world, this.casters, this.water, this.air].map((s) => this.gl.compileAsync(s, s === this.casters ? this.sunCam : this.camera)));
    this.gl.setRenderTarget(null);
  }

  /* ---------------------------------------------------------------- what the visitor can change */

  /** 0 is late afternoon, 0.32 golden hour, 1 a moonlit night. */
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
    const set = (v: Vector3, p: number[], q: number[]) => v.set(mix(p[0], q[0], k), mix(p[1], q[1], k), mix(p[2], q[2], k));
    const { U } = this;
    set(U.uSunCol.value, a.light, b.light);
    set(U.uAmbient.value, a.ambient, b.ambient);
    set(U.uBounce.value, a.bounce, b.bounce);
    set(U.uGlowSky.value, a.glow, b.glow);
    (U.uSky.value as Vector3[]).forEach((v, n) => set(v, a.sky[n], b.sky[n]));
    (U.uCloud.value as Vector3[]).forEach((v, n) => set(v, a.cloud[n], b.cloud[n]));
    U.uAir.value.set(...(a.air.map((v, n) => mix(v, b.air[n], k)) as [number, number, number, number]));
    U.uNight.value = mix(a.night, b.night, k);
    this.film.uniforms.uExposure.value = mix(a.exposure, b.exposure, k);
    // The moon is already up when its light fades in, so nobody sees the light jump across the sky.
    const [up, way] = (t0 >= HOURS[2][0] ? b.sun : a.sun.map((v, n) => mix(v, b.sun[n], k))).map((v) => (v * Math.PI) / 180);
    U.uSunDir.value.set(Math.cos(way) * Math.cos(up), Math.sin(up), -Math.sin(way) * Math.cos(up));
  }

  setLook(look: Look) {
    this.U.uClay.value = look === "clay" ? 1 : 0;
    this.film.uniforms.uPage.value.z = Math.max(0, LOOKS.indexOf(look) - 1);
    this.resize(true);
  }

  /** Room taken by the controls, in CSS pixels, so the town sits in what is left. */
  setPadding(left: number, right: number, top: number, bottom: number) {
    this.pad = { left, right, top, bottom };
    this.touch();
  }

  go(place: Place) {
    const to = { ...VIEWS[place] };
    if (this.feet || this.boat) this.leave();
    this.still = this.exact = place !== "town";
    this.rest = this.drift = 0;
    // Take the short way round.
    to.yaw += Math.round((this.view.yaw - to.yaw) / (Math.PI * 2)) * Math.PI * 2;
    if (this.opts.reduce) {
      this.view = to;
      this.flight = null;
      this.cover = this.still ? 1 : 0;
    } else this.flight = { from: { ...this.view }, to, t: 0, time: 2.8, cover: this.cover };
    this.touch();
  }

  /** Raises the town from an empty file again. */
  build() {
    if (this.opts.reduce) return;
    if (this.feet || this.boat) this.leave();
    this.U.uBuild.value = 0;
    this.still = this.exact = false;
    const yaw = Math.round(this.view.yaw / (Math.PI * 2)) * Math.PI * 2;
    this.flight = { from: { ...VIEWS.town, x: 0, z: -2, yaw: yaw + 0.85, pitch: 0.72, w: 60, h: 33 }, to: { ...VIEWS.town, yaw: yaw + VIEWS.town.yaw }, t: 0, time: DONE - 1, cover: 0 };
    this.view = { ...this.flight.from };
    this.touch(true);
  }

  /** Seconds of the building film, or nothing when the town stands. */
  get building() {
    const b = this.U.uBuild.value as number;
    return b < DONE ? b : null;
  }

  /** Drag in CSS pixels. */
  turn(dx: number, dy: number) {
    const head = this.feet ?? this.boat;
    if (head) {
      head.yaw += dx * 0.0042;
      head.pitch = clamp(head.pitch + dy * 0.0036, -1.1, 1.1);
      return this.touch();
    }
    this.flight = null;
    this.exact = false;
    this.rest = 9;
    const v = this.view;
    if (this.still) {
      // The eye stays, the point it looks at moves round it.
      const eye = this.eyeOf(v);
      const k = v.fov / 900;
      v.yaw += dx * k * 0.9;
      v.pitch = clamp(v.pitch - dy * k * 0.9, -0.9, 1.1);
      const far = this.farOf(v);
      const c = Math.cos(v.pitch) * far;
      v.x = eye[0] - Math.sin(v.yaw) * c;
      v.y = eye[1] - Math.sin(v.pitch) * far;
      v.z = eye[2] - Math.cos(v.yaw) * c;
    } else {
      v.yaw -= dx * 0.0052;
      v.pitch = clamp(v.pitch + dy * 0.004, 0.12, 1.4);
      this.drift = -dx * 0.0052 * 60;
    }
    this.touch();
  }

  private farOf = (v: View) => v.h / 2 / Math.tan((v.fov * Math.PI) / 360);
  private eyeOf(v: View) {
    const far = this.farOf(v);
    const c = Math.cos(v.pitch) * far;
    return [v.x + Math.sin(v.yaw) * c, v.y + Math.sin(v.pitch) * far, v.z + Math.cos(v.yaw) * c];
  }

  zoom(by: number) {
    if (this.feet || this.boat) return;
    this.flight = null;
    this.exact = false;
    const v = this.view;
    if (this.still) {
      // Zooming at a camera changes its lens.
      const far = this.farOf(v);
      v.fov = clamp(v.fov * by, 12, 62);
      v.h = 2 * far * Math.tan((v.fov * Math.PI) / 360);
      v.w = v.h * RENDER_ASPECT;
    } else {
      const k = clamp(v.w * by, 16, 170) / v.w;
      v.w *= k;
      v.h *= k;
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

  /** Goes down to the street, by default on the square in front of the fountain. */
  walk(at?: { x: number; z: number }) {
    const spot = at && this.floor(at.x, at.z) !== null ? at : { x: 1.5, z: 13 };
    if (this.boat) this.leave(true);
    this.finish();
    this.feet = { ...spot, y: this.floor(spot.x, spot.z) ?? 0.035, yaw: at ? this.view.yaw : 0.06, pitch: 0.04, bob: 0 };
    this.keys.clear();
    this.stick = { x: 0, y: 0 };
    this.opts.onMode?.("walk");
    this.touch(true);
  }

  /** Steps into a boat below the square and drifts up the canal. */
  sail() {
    if (this.feet) this.leave(true);
    this.finish();
    const y = -19;
    this.boat = { y, way: 1, turn: 0, yaw: 0, pitch: 0.02, speed: 0, heading: this.heading(y, 1) };
    this.boatMesh.visible = true;
    this.opts.onMode?.("boat");
    this.touch(true);
  }

  private finish() {
    if ((this.U.uBuild.value as number) < 999) this.shadowStale = true;
    this.U.uBuild.value = 999;
    this.flight = null;
    this.still = this.exact = false;
    this.cover = 0;
  }

  leave(quiet = false) {
    const f = this.feet;
    const b = this.boat;
    if (!f && !b) return;
    const p = f ?? this.afloat(b!.y);
    const yaw = f ? f.yaw : b!.heading + b!.yaw;
    this.feet = this.boat = null;
    this.boatMesh.visible = false;
    this.U.uBoat.value.set(0, 0, 0, 0);
    this.view = { x: p.x, y: 1.4, z: p.z, yaw, pitch: 0.42, w: 34, h: 19, fov: 38 };
    this.rest = 6;
    if (!quiet) this.opts.onMode?.("view");
    this.touch(true);
  }

  /** The point of the street under a place on the canvas (0..1), if there is one. */
  pick(u: number, v: number) {
    const dir = new Vector3(u * 2 - 1, 1 - v * 2, 0.5).unproject(this.camera).sub(this.camera.position).normalize();
    const p = this.camera.position;
    if (dir.y > -0.02) return null;
    const far = (p.y - 0.05) / -dir.y;
    if (far > 160) return null;
    const x = p.x + dir.x * far;
    const z = p.z + dir.z * far;
    // The nearest free spot within three steps.
    for (let r = 0; r < 3.2; r += 0.4) for (let i = 0; i < (r ? 10 : 1); i++) {
      const q = { x: x + Math.cos(i * 0.628) * r, z: z + Math.sin(i * 0.628) * r };
      if (this.floor(q.x, q.z) !== null) return q;
    }
    return null;
  }

  /** Height to stand on, or null where nobody can walk. */
  private floor(x: number, z: number): number | null {
    const { x: x0, y: y0, w, h, cell, data } = this.t.walk;
    const i = Math.floor((x - x0) / cell);
    const j = Math.floor((-z - y0) / cell);
    if (i < 0 || j < 0 || i >= w || j >= h) return null;
    const v = data[j * w + i];
    return v ? (v - 200) / 100 : null;
  }

  /* ---------------------------------------------------------------- the boat */

  /** Down the middle, and round the boat that lies there. */
  private lane = (y: number) => 3.75 + 1.9 * Math.exp(-(((y - 62.5) / 5.5) ** 2)) - 0.35 * Math.exp(-(((y - 16) / 9) ** 2));
  private afloat(y: number) {
    return onCanal(this.t, y, this.lane(y));
  }
  private heading(y: number, way: number) {
    const a = this.afloat(y - 1.2);
    const b = this.afloat(y + 1.2);
    return Math.atan2(-(b.x - a.x) * way, -(b.z - a.z) * way);
  }

  private stepBoat(dt: number) {
    const b = this.boat!;
    const { reduce } = this.opts;
    const on = (...codes: string[]) => (codes.some((c) => this.keys.has(c)) ? 1 : 0);
    const push = on("KeyW", "ArrowUp") - on("KeyS", "ArrowDown") - this.stick.y;
    b.yaw += (on("ArrowLeft", "KeyA", "KeyQ") - on("ArrowRight", "KeyD", "KeyE") - this.stick.x) * dt * 1.6;
    // Slow down before the end of the ride, turn round on the spot, come back.
    const [lo, hi] = RIDE;
    const left = b.way > 0 ? hi - b.y : b.y - lo;
    const goal = this.heading(b.y, b.way);
    const off = around(goal - b.heading);
    const want = (reduce ? Math.max(0, push) * BOAT_SPEED : BOAT_SPEED * (1 + 0.8 * push)) * clamp(left / 5, 0, 1) * (1 - step(0.25, 0.9, Math.abs(off)));
    b.speed += (want - b.speed) * (1 - Math.exp(-dt * 1.2));
    const p = this.afloat(b.y);
    const q = this.afloat(b.y + 0.5);
    b.y += ((b.speed * dt) / (Math.hypot(q.x - p.x, q.z - p.z) * 2)) * b.way;
    if (left < 0.6) b.way *= -1;
    b.heading += off * (1 - Math.exp(-dt * (Math.abs(off) > 0.5 ? 0.55 : 1.6)));
    if (b.speed > 0.01 || Math.abs(off) > 0.01) this.stale = true;

    const { waterZ } = this.t;
    const bob = reduce ? 0 : Math.sin(this.clock * 1.1) * 0.018;
    const roll = reduce ? 0 : Math.sin(this.clock * 0.83) * 0.012;
    const [s, c] = [Math.sin(b.heading), Math.cos(b.heading)];
    const { attributes: at } = this.boatMesh.geometry;
    (at.iWhere.array as Float32Array).set([p.x, waterZ + 0.05 + bob, p.z, 0]);
    // The bow of the model points along +x.
    const a = b.heading + Math.PI / 2;
    (at.iTurn.array as Int8Array).set([roll * 60, Math.sin(a / 2) * 127, 0, Math.cos(a / 2) * 127]);
    at.iWhere.needsUpdate = at.iTurn.needsUpdate = true;
    this.U.uBoat.value.set(p.x, -p.z, -s * mix(0.35, 1, b.speed / BOAT_SPEED), c * mix(0.35, 1, b.speed / BOAT_SPEED));

    this.look(p.x + s * 1.15, waterZ + 1.28 + bob * 1.4, p.z + c * 1.15, b.heading + b.yaw, b.pitch, roll);
    this.aim(p.x, p.z, 42);
  }

  /* ---------------------------------------------------------------- every frame */

  /** Something changed: draw again, and redo the shadows if light or shapes moved. */
  private touch(shapes = false) {
    this.stale = true;
    if (shapes) this.shadowStale = true;
  }

  private setLevel(level: number) {
    const { samples, taps, scale, fine } = LEVELS[level];
    const { small } = this.opts;
    this.sorted.set(1e9, 0, 0); // sorts near and far again
    this.level = level;
    this.scale = Math.min(window.devicePixelRatio || 1, small ? scale * 1.4 : scale);
    this.U.uTaps.value = small ? Math.min(5, taps) : taps;
    this.U.uFine.value = small ? 0 : fine;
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
    const { samples, mirror } = LEVELS[this.level];
    this.film.uniforms.uSmooth.value = print || samples ? 0 : 1;
    this.drop();
    const depthTexture = new DepthTexture(w, h, UnsignedIntType);
    this.main = new WebGLRenderTarget(w, h, { type: HalfFloatType, samples, depthTexture });
    this.full = new WebGLRenderTarget(w, h, { type: HalfFloatType, depthBuffer: false });
    const m = mirror || 0.02;
    this.mirror = new WebGLRenderTarget(Math.max(1, Math.round(w * m)), Math.max(1, Math.round(h * m)), { type: HalfFloatType });
    this.half = new WebGLRenderTarget(Math.max(1, w >> 1), Math.max(1, h >> 1), { type: HalfFloatType, depthBuffer: false });
    this.blur = Array.from({ length: 5 }, (_, i) => new WebGLRenderTarget(Math.max(1, w >> (i + 1)), Math.max(1, h >> (i + 1)), { type: HalfFloatType, depthBuffer: false }));
    this.touch();
  }

  private drop() {
    this.main?.depthTexture?.dispose();
    for (const t of [this.main, this.full, this.mirror, this.half, ...this.blur]) t?.dispose();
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
    this.move(Math.min(0.25, gap / 1000));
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

  /** Goes down a level on machines that cannot keep up, and tries the better one again once if all is smooth. */
  private adapt(gap: number) {
    if (document.hidden || gap > 250) return;
    this.slow += gap;
    if (++this.frames < 30) return;
    const mean = this.slow / this.frames;
    this.frames = this.slow = 0;
    this.easy = mean < 18 ? this.easy + 1 : 0;
    if (mean > 29 && this.level < LEVELS.length - 1) this.setLevel(this.level + 1);
    else if (this.easy > 5 && this.level > this.first && !this.retried) {
      this.easy = 0;
      this.retried = true;
      this.setLevel(this.level - 1);
    }
  }

  private report(now: number) {
    if (!this.opts.onReport || now - this.lastReport < 300) return;
    this.lastReport = now;
    const { x, y, z } = this.camera.position;
    const near = (d: number, reach: number) => (1 - step(0, 1, d / reach)) ** 1.5;
    let canal = 99;
    for (const p of this.spans) canal = Math.min(canal, p.distanceTo(this.camera.position));
    this.opts.onReport({ night: this.U.uNight.value, fountain: near(Math.hypot(x, y - 2, z) - 3, 26), canal: near(canal - 1, 18), mode: this.feet ? "walk" : this.boat ? "boat" : "view" });
  }

  private move(dt: number) {
    const { uBuild, uTime } = this.U;
    if (!this.opts.reduce) {
      this.clock += dt;
      uTime.value = this.clock;
    }
    if (uBuild.value < DONE) {
      uBuild.value += dt;
      this.shadowStale = true;
      if (uBuild.value >= DONE) uBuild.value = 999;
    }
    if (Math.abs(this.hour - this.hourGoal) > 0.0005) {
      this.hour += (this.hourGoal - this.hour) * (1 - Math.exp(-dt * 5));
      this.applyHour();
      this.shadowStale = true;
    }
    // Short strides, so that nobody steps through a wall on a slow machine.
    if (this.feet) for (let left = dt; left > 0; left -= 0.05) this.stepFeet(Math.min(left, 0.05));
    else if (this.boat) this.stepBoat(dt);
    else this.stepView(dt);
    this.stepBirds(dt);
  }

  private stepView(dt: number) {
    const f = this.flight;
    const v = this.view;
    if (f) {
      f.t = Math.min(1, f.t + dt / f.time);
      const k = ease(f.t);
      const { from: a, to: b } = f;
      for (const key of ["x", "y", "z", "yaw", "pitch", "fov"] as const) v[key] = mix(a[key], b[key], k);
      // Sizes change evenly to the eye when their ratio does. The rise lifts long trips over the roofs.
      const trip = Math.min(1, Math.hypot(a.x - b.x, a.z - b.z) / 30);
      const rise = 1 + 0.7 * Math.sin(Math.PI * k) * trip;
      v.w = a.w * Math.pow(b.w / a.w, k) * rise;
      v.h = a.h * Math.pow(b.h / a.h, k) * rise;
      v.pitch += 0.34 * Math.sin(Math.PI * k) * trip * (a.pitch < 0.3 || b.pitch < 0.3 ? 1 : 0);
      this.cover = mix(f.cover, this.still ? 1 : 0, k);
      if (f.t >= 1) this.flight = null;
    } else if (!this.opts.reduce && !this.still) {
      this.drift *= Math.exp(-dt * 4);
      v.yaw += this.drift * dt * 0.5;
      this.rest = Math.max(0, this.rest - dt);
      if (!this.rest) v.yaw += dt * 0.016 * Math.cos(this.clock * 0.05);
    }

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
    // A render fills the stage like a cover picture by changing the lens; the whole town has to fit in the free part.
    const fits = Math.max(v.h * (h / freeH), v.w / (freeW / h));
    const wide = Math.min(1, RENDER_ASPECT / (w / h));
    const far = mix(fits, v.h, cover) / 2 / Math.tan((v.fov * Math.PI) / 360);
    const cam = this.camera;
    cam.fov = (2 * Math.atan(Math.tan((v.fov * Math.PI) / 360) * mix(1, wide, cover)) * 180) / Math.PI;
    cam.aspect = w / h;
    const c = Math.cos(v.pitch);
    cam.position.set(v.x + Math.sin(v.yaw) * c * far, v.y + Math.sin(v.pitch) * far, v.z + Math.cos(v.yaw) * c * far);
    cam.position.y = Math.max(cam.position.y, 0.3);
    cam.rotation.set(-v.pitch, v.yaw, 0, "YXZ");
    cam.near = far > 60 && !this.still ? 2 : 0.1;
    cam.far = 1800;
    cam.updateProjectionMatrix();
    cam.projectionMatrix.elements[8] = -(left - right) / w;
    cam.projectionMatrix.elements[9] = -(bottom - top) / h;
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
    const span = clamp(far * 1.1, 24, 90);
    this.box.value.set(v.x, v.z, span, span > 60 ? 16 : 8);
    // Shadows cover what the camera looks at, finer when it is close.
    const reach = far > 45 ? 74 : far > 24 ? 58 : 44;
    this.aim(this.still ? cam.position.x - Math.sin(v.yaw) * reach * 0.62 : v.x, this.still ? cam.position.z - Math.cos(v.yaw) * reach * 0.62 : v.z - 8, reach);
  }

  private look(x: number, y: number, z: number, yaw: number, pitch: number, roll = 0) {
    const { x: w, y: h } = this.size;
    const cam = this.camera;
    cam.fov = w > h ? 58 : 74;
    cam.aspect = w / h;
    cam.position.set(x, y, z);
    cam.rotation.set(pitch, yaw, roll, "YXZ");
    cam.near = 0.08;
    cam.far = 1800;
    cam.updateProjectionMatrix();
    this.box.value.set(x - Math.sin(yaw) * 8, z - Math.cos(yaw) * 8, 26, 7);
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
      const speed = (on("ShiftLeft", "ShiftRight") ? 7 : 3.4) * dt;
      const s = Math.sin(f.yaw);
      const c = Math.cos(f.yaw);
      const dx = (-s * ahead + c * side) * speed;
      const dz = (-c * ahead - s * side) * speed;
      const free = (x: number, z: number) =>
        [[0.2, 0], [-0.2, 0], [0, 0.2], [0, -0.2]].every(([a, b]) => {
          const h = this.floor(x + a, z + b);
          return h !== null && Math.abs(h - f.y) < 0.62;
        });
      if (free(f.x + dx, f.z + dz)) {
        f.x += dx;
        f.z += dz;
      } else if (free(f.x + dx, f.z)) f.x += dx;
      else if (free(f.x, f.z + dz)) f.z += dz;
      if (!this.opts.reduce) f.bob += speed * 2.1;
      this.stale = true;
    }
    const ground = this.floor(f.x, f.z) ?? f.y;
    f.y += (ground - f.y) * (1 - Math.exp(-dt * 11));
    if (Math.abs(ground - f.y) > 0.004) this.stale = true;
    this.look(f.x, f.y + EYE + Math.sin(f.bob) * 0.022, f.z, f.yaw, f.pitch);
    this.aim(f.x, f.z, 38);
  }

  /** Pigeons keep to their corner of the square, and take off when somebody comes close. */
  private stepBirds(dt: number) {
    const f = this.feet;
    const n = [0, 0, 0];
    const set = (b: Bird, kind: number, x: number, y: number, z: number, a: number, beat: number, tilt = 0) => {
      const g = this.flocks[kind].attributes;
      const i = n[kind]++;
      (g.iWhere.array as Float32Array).set([x, y, z, beat], i * 4);
      (g.iSize.array as Float32Array).fill(1, i * 3, i * 3 + 3);
      const [s, c] = [Math.sin(a / 2), Math.cos(a / 2)];
      const [p, q] = [Math.sin(tilt / 2), Math.cos(tilt / 2)];
      (g.iTurn.array as Int8Array).set([c * p * 127, s * q * 127, -s * p * 127, c * q * 127], i * 4);
      (g.iTone.array as Uint8Array).set([255, 255, 255, b.seed * 255], i * 4);
    };
    const still = this.opts.reduce;
    for (const b of this.birds) {
      if (b.kind === 2) {
        // wide rounds over the square
        const t = (still ? 3 : this.clock) * 0.16 + b.seed * 6.283;
        const r = 13 + 5 * Math.sin(t * 0.7 + b.seed * 9);
        const glide = step(0.1, 0.5, Math.sin(t * 5 + b.seed * 20));
        set(b, 2, Math.cos(t) * r + 2, 9.5 + 2.4 * Math.sin(t * 1.3 + b.seed * 5), Math.sin(t) * r - 2, -t + Math.PI, 1 - glide * 0.85);
        continue;
      }
      if (b.air > 0) {
        const long = b.to[3];
        b.air = Math.min(long, b.air + dt);
        const k = b.air / long;
        const e = k * k * (3 - 2 * k);
        const x = mix(b.from[0], b.to[0], e);
        const z = mix(b.from[2], b.to[2], e);
        const y = mix(b.from[1], b.to[1], e) + Math.sin(Math.PI * Math.pow(k, 0.7)) * b.to[4];
        set(b, 2, x, y, z, b.a, 1 - 0.5 * step(0.6, 0.95, k), (k < 0.4 ? 0.5 : -0.3) * Math.sin(Math.PI * k));
        if (k >= 1) [b.x, b.y, b.z, b.air] = [b.to[0], b.to[1], b.to[2], 0];
        this.stale = true;
        continue;
      }
      if (f && Math.hypot(b.x - f.x, b.z - f.z) < 2.6 + b.seed * 1.4) {
        // Somewhere else near home, away from the visitor.
        for (let i = 0; i < 14; i++) {
          const a = Math.atan2(b.z - f.z, b.x - f.x) + (Math.random() - 0.5) * (1.6 + i * 0.3);
          const r = 5 + Math.random() * 7;
          const [x, z] = [b.x + Math.cos(a) * r, b.z + Math.sin(a) * r];
          const y = this.floor(x, z);
          if (y === null || y > 0.3 || Math.hypot(x - f.x, z - f.z) < 5) continue;
          b.from = [b.x, b.y, b.z];
          b.to = [x, y, z, 1.5 + r * 0.12 + b.seed * 0.5, 1.6 + b.seed * 2.4];
          b.a = Math.atan2(-(x - b.x), -(z - b.z)) + Math.PI;
          b.air = 0.001;
          break;
        }
      }
      // A peck now and then.
      const t = still ? 0 : this.clock * 0.5 + b.seed * 40;
      const peck = Math.sin(t * 7) > 0 && Math.sin(t * 0.9) > 0.55 ? Math.abs(Math.sin(t * 7)) * 0.22 : 0;
      set(b, b.kind, b.x, b.y, b.z, b.a + (still ? 0 : Math.sin(Math.floor(t) * 12.9) * 0.4), 0, -peck);
    }
    this.flocks.forEach((g, i) => this.fill(g, n[i]));
  }

  /** Points the shadow camera. The smaller the area, the finer the shadows. */
  private aim(x: number, z: number, reach: number) {
    if (this.shadowReach !== reach || Math.hypot(this.shadowAt.x - x, this.shadowAt.z - z) > reach * 0.16) {
      this.shadowAt.set(x, 0, z);
      this.shadowReach = reach;
      this.shadowStale = true;
    }
  }

  private busy() {
    return !!this.flight || this.U.uBuild.value < DONE || Math.abs(this.hour - this.hourGoal) > 0.0005;
  }

  private drawShadows() {
    const cam = this.sunCam;
    const r = this.shadowReach;
    cam.left = cam.bottom = -r;
    cam.right = cam.top = r;
    cam.far = 340;
    cam.position.copy(this.shadowAt).addScaledVector(this.U.uSunDir.value, 170);
    cam.lookAt(this.shadowAt);
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
    // Whole steps of the map, so that shadows do not crawl while the camera travels.
    const texel = (r * 2) / this.shadow.width;
    const e = cam.projectionMatrix.elements;
    const o = new Vector4(0, 0, 0, 1).applyMatrix4(cam.matrixWorldInverse).applyMatrix4(cam.projectionMatrix);
    const half = this.shadow.width / 2;
    e[12] += (Math.round(o.x * half) - o.x * half) / half;
    e[13] += (Math.round(o.y * half) - o.y * half) / half;
    this.U.uShadowMat.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse);
    this.U.uShadowPx.value.set(1 / (r * 2), texel, Math.max(texel * 1.6, 0.05));
    // The map cannot be read while it is being written.
    const map = this.U.uShadow.value;
    this.U.uShadow.value = null;
    this.gl.setRenderTarget(this.shadow);
    this.gl.clear(true, true, false);
    this.gl.render(this.casters, cam);
    this.U.uShadow.value = map;
  }

  /** Copies one thing into the list of what is drawn. */
  private put({ where, size, turn, tone }: Instances, g: InstancedBufferGeometry, i: number, to: number) {
    const a = i * 4;
    const b = to * 4;
    const { iWhere, iSize, iTurn, iTone } = g.attributes;
    for (let k = 0; k < 4; k++) {
      iWhere.array[b + k] = where[a + k];
      iTurn.array[b + k] = turn[a + k];
      iTone.array[b + k] = tone[a + k];
      if (k < 3) iSize.array[to * 3 + k] = size[i * 3 + k];
    }
  }

  private fill(g: InstancedBufferGeometry | null, n: number) {
    if (!g) return;
    g.instanceCount = n;
    if (!n) return;
    for (const [key, k] of [["iWhere", 4], ["iSize", 3], ["iTurn", 4], ["iTone", 4]] as const) {
      const a = g.attributes[key] as BufferAttribute;
      a.clearUpdateRanges();
      a.addUpdateRange(0, n * k);
      a.needsUpdate = true;
    }
  }

  private frustum = new Frustum();
  private sorted = new Vector3(1e9, 0, 0);
  private facing = new Vector3();
  private sortedFov = 0;
  private sortedMirror = false;
  /** Picks what is in view, straight or in the water, and how detailed. Only after the camera has moved far enough to matter. */
  private sort(mirrored: boolean) {
    const cam = this.camera;
    const { position: eye } = cam;
    const dir = cam.getWorldDirection(new Vector3());
    const slack = clamp(eye.y * 0.05, 0.6, 3);
    if (eye.distanceTo(this.sorted) < slack && dir.dot(this.facing) > 0.9994 && Math.abs(cam.fov - this.sortedFov) < 0.8 && mirrored === this.sortedMirror) return;
    this.sorted.copy(eye);
    this.facing.copy(dir);
    this.sortedFov = cam.fov;
    this.sortedMirror = mirrored;
    this.frustum.setFromProjectionMatrix(new Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    // The far side needs no test: nothing of the town is beyond it.
    const p = this.frustum.planes.filter((_, i) => i !== 4).map((q) => [q.normal.x, q.normal.y, q.normal.z, q.constant]);
    const perMetre = this.size.y / 2 / Math.tan((cam.fov * Math.PI) / 360);
    const { near: rich } = LEVELS[this.level];
    const flip = 2 * this.t.waterZ;
    const { x: ex, y: ey, z: ez } = eye;
    for (const { spots, reach, near, far, puff, swap } of this.batches) {
      let a = 0;
      let b = 0;
      let c = 0;
      const { where, count } = spots;
      const limit = swap / rich;
      for (let i = 0; i < count; i++) {
        const x = where[i * 4];
        const y = where[i * 4 + 1];
        const z = where[i * 4 + 2];
        const r = reach[i];
        const d = Math.hypot(x - ex, y - ey, z - ez);
        const px = (2 * r * perMetre) / Math.max(0.5, d);
        if (px < 1.5) continue;
        const loose = r + slack + d * 0.036;
        let seen = true;
        for (let k = 0; k < p.length; k++)
          if (p[k][0] * x + p[k][1] * y + p[k][2] * z + p[k][3] < -loose) {
            seen = false;
            break;
          }
        if (!seen) {
          if (!mirrored || px < 5) continue;
          seen = true;
          for (let k = 0; k < p.length; k++)
            if (p[k][0] * x + p[k][1] * (flip - y) + p[k][2] * z + p[k][3] < -loose) {
              seen = false;
              break;
            }
          if (!seen) continue;
        }
        if (puff && px < limit) this.put(spots, puff, i, c++);
        else if (far && px < limit) this.put(spots, far, i, b++);
        else this.put(spots, near, i, a++);
      }
      this.fill(near, a);
      this.fill(far, b);
      this.fill(puff, c);
    }
  }

  private pass(material: RawShaderMaterial, to: WebGLRenderTarget | null) {
    this.quad.material = material;
    this.gl.setRenderTarget(to);
    this.gl.render(this.screen, this.camera);
  }

  private eyes(cam: PerspectiveCamera, w: number, h: number) {
    const { U } = this;
    U.uEye.value.setFromMatrixPosition(cam.matrixWorld);
    U.uLens.value.set(cam.near, cam.far, 1 / w, 1 / h);
    U.uUnproject.value.multiplyMatrices(cam.matrixWorld, cam.projectionMatrixInverse);
    U.uRight.value.setFromMatrixColumn(cam.matrixWorld, 0);
    U.uUp.value.setFromMatrixColumn(cam.matrixWorld, 1);
    U.uPixel.value = Math.tan((cam.fov * Math.PI) / 360) / h;
  }

  private draw() {
    const { gl, camera: cam, U } = this;
    gl.info.reset();
    cam.updateMatrixWorld();
    // While the light or the camera keeps moving, weaker machines redo the shadows every third frame.
    if (this.shadowStale && (this.level === 0 || ++this.waited > 2 || !this.busy())) {
      this.shadowStale = false;
      this.waited = 0;
      this.drawShadows();
    }

    // The town upside down, for the canal to reflect. Only when some water is in view.
    const rules = LEVELS[this.level];
    const { waterZ } = this.t;
    const view = new Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
    const wet = !!rules.mirror && U.uBuild.value > 4 && this.spans.some((p) => ((this.probe.copy(p).applyMatrix4(view), Math.abs(this.probe.x) < 1.15 && Math.abs(this.probe.y) < 1.15 && this.probe.z < 1)));
    this.sort(wet);
    U.uMirrored.value = wet ? 1 : 0;
    if (wet) {
      const m = this.mirrorCam;
      m.matrixAutoUpdate = m.matrixWorldAutoUpdate = false;
      m.matrixWorld.set(1, 0, 0, 0, 0, -1, 0, 2 * waterZ, 0, 0, 1, 0, 0, 0, 0, 1).multiply(cam.matrixWorld);
      m.matrixWorldInverse.copy(m.matrixWorld).invert();
      m.projectionMatrix.copy(cam.projectionMatrix);
      m.projectionMatrixInverse.copy(cam.projectionMatrixInverse);
      m.near = cam.near;
      m.far = cam.far;
      m.fov = cam.fov;
      this.eyes(m, this.mirror.width, this.mirror.height);
      U.uClip.value = waterZ;
      const { uFine, uTaps } = U;
      const kept = [uFine.value, uTaps.value];
      uFine.value = 0;
      uTaps.value = 3;
      U.uMirror.value = null;
      gl.setRenderTarget(this.mirror);
      gl.clear(true, true, false);
      gl.render(this.world, m);
      [uFine.value, uTaps.value] = kept;
      U.uClip.value = -999;
    }
    U.uMirror.value = this.mirror.texture;

    // The solid scene first. Water and air then read its colour and depth.
    const { width: w, height: h } = this.main;
    this.eyes(cam, w, h);
    U.uScene.value = U.uDepth.value = null;
    gl.setRenderTarget(this.main);
    gl.clear(true, true, false);
    gl.render(this.world, cam);
    this.copy.uniforms.uScene.value = this.main.texture;
    this.pass(this.copy, this.full);
    U.uScene.value = this.main.texture;
    U.uDepth.value = this.main.depthTexture;
    if (U.uBuild.value > 3.4) gl.render(this.water, cam);
    gl.render(this.air, cam);
    if (rules.shaft && U.uSunCol.value.x > 0.3 && U.uClay.value < 0.5) {
      this.pass(this.shaft, this.half);
      this.add.uniforms.uScene.value = this.half.texture;
      this.add.uniforms.uStep.value.set(1 / w, 1 / h);
      this.pass(this.add, this.full);
    }

    let from = this.full;
    this.blur.forEach((b, i) => {
      this.down.uniforms.uScene.value = from.texture;
      this.down.uniforms.uStep.value.set(1 / from.width, 1 / from.height);
      this.down.uniforms.uKnee.value = i ? 0 : 1.7;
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
  private probe = new Vector3();

  /** For tests: what the last frame cost and where the camera is. */
  get stats() {
    const { render } = this.gl.info;
    return { calls: render.calls, triangles: render.triangles, scale: this.scale, level: this.level, feet: this.feet && { ...this.feet }, boat: this.boat && { ...this.boat }, view: { ...this.view }, building: this.building };
  }

  dispose() {
    this.stop();
    this.trash.forEach((t) => t.dispose());
    this.drop();
    this.shadow.depthTexture?.dispose();
    this.shadow.dispose();
    this.relief.dispose();
    this.gl.dispose();
  }
}
