import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { chance } from "@/lib/grains";
import { TAN } from "./Landmarks";
import { bare, base, box, canalTown, cone, roof, tint, village } from "./Outposts";

/*
 * Six small islands around the reactor of the 3D page, each one modelled after a Blender world of the
 * portfolio. The reactor sends out a wave, and every island it reaches goes one step further through
 * production: wireframe, clay, colour, night. One shader draws all four, so an island is one mesh.
 */

export const WORLDS = [
  { id: "canal", name: "Golden Hour Canal Town", href: "/canal-town" },
  { id: "village", name: "Four Seasons Village", href: "/village" },
  { id: "tropico", name: "Tropico", href: "/work/tropico" },
  { id: "abyss", name: "Abyssal Living City", href: "/work/abyssal-living-city" },
  { id: "room", name: "Kamar Kerjaku", href: "/work/kamar-kerjaku" },
  { id: "lotus", name: "Paradise After Dark", href: "/work/paradise-after-dark" },
] as const;
type World = (typeof WORLDS)[number]["id"];

/** Middle and size on the screen, as parts of its width and height. */
const SPOTS: Record<World, { wide: [number, number, number]; tall: [number, number, number]; turn: number; stage: number }> = {
  canal: { wide: [0.42, 0.3, 0.25], tall: [0.2, 0.17, 0.115], turn: 0.5, stage: 2 },
  village: { wide: [0.16, 0.36, 0.25], tall: [0.81, 0.18, 0.115], turn: -0.4, stage: 1 },
  tropico: { wide: [0.51, 0.62, 0.17], tall: [0.18, 0.53, 0.12], turn: 0.3, stage: 0 },
  abyss: { wide: [0.93, 0.25, 0.17], tall: [0.82, 0.55, 0.12], turn: 0.2, stage: 3 },
  room: { wide: [0.29, 0.21, 0.14], tall: [0.34, 0.645, 0.085], turn: 0.75, stage: 2 },
  lotus: { wide: [0.94, 0.8, 0.16], tall: [0.63, 0.65, 0.085], turn: 0, stage: 3 },
};
/** Units that `size` covers. */
const TALL = 2;
const PULSE = { every: 5.2, seconds: 2.6, squash: 0.72 };

/* ---------- Shapes ---------- */

type Parts = { solid: THREE.BufferGeometry; lit: THREE.BufferGeometry };
const parts = (solid: THREE.BufferGeometry[], lit: THREE.BufferGeometry[]): Parts => ({ solid: mergeGeometries(solid.map(bare)), lit: mergeGeometries(lit.map(bare)) });
const disc = (r: number, h: number, y: number, hex: string, sides = 12) => tint(new THREE.CylinderGeometry(r, r * 0.96, h, sides).translate(0, y, 0), hex);
const ball = (r: number, x: number, y: number, z: number, hex: string, sy = 1) => tint(new THREE.IcosahedronGeometry(r, 1).scale(1, sy, 1).translate(x, y, z), hex);

function tropico(): Parts {
  const solid = [base(31), disc(1.03, 0.1, 0.02, "#49b7c4", 14), tint(new THREE.CylinderGeometry(0.7, 0.86, 0.14, 11).translate(-0.12, 0.1, 0.02), "#ecd59a"), tint(new THREE.CylinderGeometry(0.44, 0.55, 0.12, 9).translate(-0.2, 0.2, -0.08), "#7fae4f")];
  const palm = (x: number, z: number, h: number, lean: number) => {
    for (let i = 0; i < 4; i++) solid.push(box(0.05 - i * 0.006, h / 4 + 0.02, 0.05 - i * 0.006, x + lean * i * i * 0.012, 0.16 + (h / 4) * i, z, "#8a6238"));
    for (let i = 0; i < 6; i++) {
      const leaf = new THREE.ConeGeometry(0.055, 0.36, 3).scale(1, 1, 0.35).translate(0, 0.17, 0).rotateZ(-1.85);
      solid.push(tint(leaf.rotateY((i / 6) * Math.PI * 2).translate(x + lean * 0.11, 0.18 + h, z), i % 2 ? "#4f8f45" : "#6dab4e"));
    }
  };
  palm(-0.55, 0.2, 0.62, 1);
  palm(-0.3, -0.42, 0.78, -1);
  palm(0.28, 0.42, 0.5, 1);
  palm(-0.62, -0.22, 0.46, -1);
  solid.push(box(0.3, 0.2, 0.26, -0.08, 0.26, 0.08, "#f0dfb8"), roof(0.42, 0.22, 0.36, -0.08, 0.46, 0.08, "#c0703f"));
  // the lighthouse on its own headland
  solid.push(tint(new THREE.CylinderGeometry(0.2, 0.26, 0.16, 8).translate(0.62, 0.1, -0.32), "#8d8a86"));
  for (let i = 0; i < 4; i++) solid.push(tint(new THREE.CylinderGeometry(0.1 - i * 0.012, 0.112 - i * 0.012, 0.18, 10).translate(0.62, 0.27 + i * 0.18, -0.32), i % 2 ? "#f3efe4" : "#cf4a3a"));
  solid.push(cone(0.1, 0.12, 0.62, 1.02, -0.32, "#cf4a3a", 10));
  return parts(solid, [tint(new THREE.CylinderGeometry(0.06, 0.06, 0.1, 10).translate(0.62, 0.97, -0.32), "#ffffff"), box(0.07, 0.08, 0.02, -0.02, 0.32, 0.215, "#ffffff")]);
}

/** Towers under a dome of ribs, on a reef. */
function abyss(): Parts {
  const solid = [base(32), disc(1.02, 0.1, 0.02, "#2f5d6b", 14)];
  const lit: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 13; i++) {
    const a = chance(i, 1) * Math.PI * 2;
    const r = i ? 0.18 + chance(i, 2) * 0.42 : 0;
    const tall = (0.78 - r) * (0.6 + chance(i, 3) * 0.5);
    const [x, z] = [Math.cos(a) * r, Math.sin(a) * r];
    solid.push(box(0.12, tall, 0.12, x, 0.07, z, ["#4f8a93", "#6fa6a4", "#3b6c7c"][i % 3]));
    for (let k = 0; k < 4 * tall; k++) lit.push(box(0.05, 0.03, 0.126, x, 0.14 + k * 0.17, z, "#ffffff"), box(0.126, 0.03, 0.05, x, 0.21 + k * 0.17, z, "#ffffff"));
  }
  for (let i = 0; i < 5; i++) solid.push(tint(new THREE.TorusGeometry(0.8, 0.014, 4, 20, Math.PI).rotateY((i / 5) * Math.PI).translate(0, 0.07, 0), "#b8dede"));
  for (const y of [0.3, 0.58]) solid.push(tint(new THREE.TorusGeometry(Math.sqrt(0.64 - y * y), 0.012, 4, 26).rotateX(Math.PI / 2).translate(0, 0.07 + y, 0), "#b8dede"));
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + 0.3;
    solid.push(cone(0.05 + chance(i, 5) * 0.03, 0.16 + chance(i, 6) * 0.2, Math.cos(a) * 0.93, 0.07, Math.sin(a) * 0.93, i % 2 ? "#d9786a" : "#c9569a", 5));
  }
  return parts(solid, lit);
}

/** A corner of a bedroom with a desk, cut open like a dolls' house. */
function room(): Parts {
  const solid = [base(33).scale(0.9, 0.8, 0.9), box(1.5, 0.08, 1.5, 0, 0, 0, "#b98a5c"), box(1.5, 0.95, 0.07, 0, 0.08, -0.72, "#dfe3e6"), box(0.07, 0.95, 1.43, -0.72, 0.08, 0.02, "#cdd4da")];
  solid.push(box(0.98, 0.05, 0.4, 0.06, 0.4, -0.45, "#8a5a34"));
  for (const x of [-0.4, 0.52]) solid.push(box(0.05, 0.33, 0.36, x, 0.08, -0.45, "#6e4526"));
  solid.push(box(0.44, 0.27, 0.03, 0.06, 0.52, -0.58, "#22252b"), box(0.06, 0.1, 0.05, 0.06, 0.44, -0.58, "#22252b"), box(0.3, 0.02, 0.1, 0.06, 0.45, -0.36, "#33373f"));
  solid.push(box(0.3, 0.06, 0.28, 0.1, 0.27, 0.02, "#31414f"), box(0.3, 0.34, 0.05, 0.1, 0.33, 0.16, "#3d5264"), box(0.05, 0.2, 0.05, 0.1, 0.08, 0.02, "#22252b"), box(0.3, 0.03, 0.06, 0.1, 0.07, 0.02, "#22252b"), box(0.06, 0.03, 0.3, 0.1, 0.07, 0.02, "#22252b"));
  solid.push(box(0.6, 0.03, 0.14, 0.3, 0.86, -0.62, "#8a5a34"), tint(new THREE.CylinderGeometry(0.4, 0.4, 0.015, 18).translate(0.1, 0.09, 0.12), "#c98f7a"));
  ["#cf5f4a", "#4a7fb0", "#e0b257", "#6f9a4c"].forEach((c, i) => solid.push(box(0.045, 0.14 + (i % 2) * 0.03, 0.1, 0.12 + i * 0.055, 0.89, -0.62, c)));
  solid.push(box(0.12, 0.14, 0.12, 0.6, 0.08, 0.5, "#e9e2d2"), ball(0.17, 0.6, 0.36, 0.5, "#5d8f4c", 1.2), box(0.5, 0.2, 0.6, -0.42, 0.08, 0.36, "#eceff2"), box(0.5, 0.05, 0.4, -0.42, 0.26, 0.46, "#7d9bb8"));
  return parts(solid, [box(0.4, 0.23, 0.01, 0.06, 0.54, -0.56, "#ffffff"), box(0.01, 0.42, 0.44, -0.68, 0.42, -0.1, "#ffffff")]);
}

/** The lotus pavilion: two rings of petals around a glowing heart, on dark water. */
function lotus(): Parts {
  const solid = [base(34), disc(1.02, 0.1, 0.02, "#2f7f86", 16), disc(0.6, 0.1, 0.1, "#d9d2de", 16)];
  const petal = (r: number, h: number, lean: number, count: number, off: number, hex: string) => {
    for (let i = 0; i < count; i++) {
      const g = new THREE.ConeGeometry(0.2, h, 5, 3).scale(1, 1, 0.32).translate(0, h / 2, 0).rotateX(lean);
      solid.push(tint(g.translate(0, 0.14, r).rotateY(((i + off) / count) * Math.PI * 2), hex));
    }
  };
  petal(0.3, 0.86, 0.2, 7, 0, "#f3ebf4");
  petal(0.46, 0.66, 0.66, 9, 0.5, "#dcc4e2");
  petal(0.56, 0.4, 1.05, 11, 0, "#c79fd1");
  const lit: THREE.BufferGeometry[] = [ball(0.17, 0, 0.42, 0, "#ffffff", 1.5)];
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    lit.push(ball(0.035, Math.cos(a) * 0.92, 0.12, Math.sin(a) * 0.92, "#ffffff"));
  }
  return parts(solid, lit);
}

/** Puts both parts in one shape, and marks the corners of every triangle so the shader can draw its edges. */
function prepare({ solid, lit }: Parts) {
  const mark = (g: THREE.BufferGeometry, v: number) => g.setAttribute("lit", new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).fill(v), 1));
  mark(solid, 0);
  mark(lit, 1);
  const g = mergeGeometries([solid, lit]);
  solid.dispose();
  lit.dispose();
  return corners(g);
}
function corners(g: THREE.BufferGeometry) {
  const n = g.attributes.position.count;
  const c = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) c[i * 3 + (i % 3)] = 1;
  return g.setAttribute("corner", new THREE.BufferAttribute(c, 3));
}
const plain = (list: THREE.BufferGeometry[]) => {
  const g = mergeGeometries(list.map(bare));
  g.setAttribute("lit", new THREE.BufferAttribute(new Float32Array(g.attributes.position.count), 1));
  return corners(g);
};

/* ---------- Materials ---------- */

const paint = (stage: number) =>
  new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: { uFrom: { value: stage }, uTo: { value: stage }, uWipe: { value: 2 }, uHome: { value: new THREE.Matrix4() }, uTime: { value: 0 } },
    vertexShader: /* glsl */ `
      attribute vec3 color;
      attribute vec3 corner;
      attribute float lit;
      uniform mat4 uHome;
      varying vec3 vColor;
      varying vec3 vCorner;
      varying vec3 vView;
      varying float vLit;
      varying float vY;
      void main() {
        vec4 p = vec4(position, 1.0);
        #ifdef USE_INSTANCING
          p = instanceMatrix * p;
        #endif
        vec4 world = modelMatrix * p;
        vec4 view = viewMatrix * world;
        vColor = color;
        vCorner = corner;
        vLit = lit;
        vView = view.xyz;
        vY = (uHome * world).y;
        gl_Position = projectionMatrix * view;
      }`,
    fragmentShader: /* glsl */ `
      uniform float uFrom;
      uniform float uTo;
      uniform float uWipe;
      uniform float uTime;
      varying vec3 vColor;
      varying vec3 vCorner;
      varying vec3 vView;
      varying float vLit;
      varying float vY;
      void main() {
        vec3 n = normalize(cross(dFdx(vView), dFdy(vView)));
        float stage = vY < uWipe ? uTo : uFrom;
        vec3 w = fwidth(vCorner);
        vec3 e = vCorner / max(w, vec3(1e-4));
        float edge = min(e.x, min(e.y, e.z));
        float sun = max(dot(n, normalize(vec3(-0.45, 0.75, 0.55))), 0.0);
        float back = max(dot(n, normalize(vec3(0.9, 0.2, -0.1))), 0.0);
        vec3 light = vec3(0.26, 0.29, 0.38) + sun * vec3(1.15, 0.98, 0.76) + back * vec3(0.1, 0.16, 0.34);
        vec3 c;
        if (stage < 0.5) {
          if (edge > 1.15) discard;
          c = vec3(0.62, 0.17, 0.028);
        } else if (stage < 1.5) {
          c = light * 0.34 * mix(0.72, 1.0, smoothstep(0.3, 1.3, edge));
        } else if (stage < 2.5) {
          c = light * mix(vColor, vec3(0.16, 0.24, 0.3), vLit) * 0.92;
        } else {
          c = vColor * (vec3(0.035, 0.05, 0.1) + (sun * 0.5 + back) * vec3(0.09, 0.15, 0.34));
          c = mix(c, vec3(2.3, 1.12, 0.32) * (0.9 + 0.1 * sin(uTime * 3.0 + vView.x * 40.0)), vLit);
        }
        // The line where one step of the work turns into the next.
        c = mix(c, vec3(2.0, 0.75, 0.16), smoothstep(0.05, 0.0, abs(vY - uWipe)));
        gl_FragColor = vec4(c, 1.0);
      }`,
  });

const specks = () =>
  new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { uScale: { value: 1 } },
    vertexShader: /* glsl */ `
      attribute vec4 tone;
      attribute float size;
      uniform float uScale;
      varying vec4 vTone;
      void main() {
        vTone = tone;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = size * uScale;
      }`,
    fragmentShader: /* glsl */ `
      varying vec4 vTone;
      void main() {
        if (length(gl_PointCoord - 0.5) > 0.5) discard;
        gl_FragColor = vTone;
      }`,
  });

/* ---------- The islands together ---------- */

type Frame = {
  time: number;
  dt: number;
  w: number;
  h: number;
  dpr: number;
  /** Middle of the reactor on the screen, in pixels. */
  heart: { x: number; y: number };
  /** Seconds since the page took over from a flight. */
  age: number;
  /** How far the first screen has been scrolled away, 0 to 1. */
  away: number;
  lean: { x: number; y: number };
  spin: number;
  still: boolean;
  hot: number;
  links: (HTMLElement | null)[];
};

const SPECKS = 420;
const BIRDS = 13;
const ROCKS = 26;
const SHAPES: Record<World, () => Parts> = { canal: canalTown, village, tropico, abyss, room, lotus };

export function makeArchipelago() {
  const scene = new THREE.Scene();
  const isles = WORLDS.map(({ id }, i) => {
    const group = new THREE.Group();
    const material = paint(SPOTS[id].stage);
    const mesh = new THREE.Mesh(prepare(SHAPES[id]()), material);
    group.add(mesh);
    scene.add(group);
    return { id, i, group, material, moving: [] as THREE.Mesh[], wipe: 9, hop: 0, seen: 0, x: 0, y: 0, reach: 0, size: 0.001 };
  });
  const add = (id: World, geometry: THREE.BufferGeometry, x: number, y: number, z: number) => {
    const isle = isles.find((k) => k.id === id)!;
    const m = new THREE.Mesh(geometry, isle.material);
    m.position.set(x, y, z);
    isle.group.add(m);
    isle.moving.push(m);
    return m;
  };
  // Things that turn or swim on their island.
  const mill = add("village", plain([0, 1, 2, 3].map((k) => box(0.07, 0.5, 0.02, 0, 0.05, 0, "#efe6d2").rotateZ((k * Math.PI) / 2))), 0.02, 0.86, 0.13);
  add("village", plain([tint(new THREE.CylinderGeometry(0.1, 0.17, 0.72, 8).translate(0, -0.36, -0.13), "#d9c7a5"), cone(0.14, 0.18, 0, 0, -0.13, "#8c4636", 8)]), 0.02, 0.8, 0);
  const boat = add("canal", plain([box(0.12, 0.05, 0.3, 0, 0, 0, "#7a3f33"), box(0.08, 0.05, 0.1, 0, 0.05, -0.04, "#ecd9b4")]), 0, 0.07, 0);
  const sub = add("abyss", plain([tint(new THREE.CapsuleGeometry(0.07, 0.17, 3, 8).rotateX(Math.PI / 2), "#e9b44c"), box(0.05, 0.08, 0.08, 0, 0.05, 0, "#e9b44c"), box(0.12, 0.02, 0.04, 0, -0.01, -0.16, "#8a6420")]), 0, 0.4, 0);

  // Loose rocks between the islands, half of them not finished yet.
  const stone = plain([tint(new THREE.DodecahedronGeometry(1, 0).scale(1, 0.8, 0.9), "#565d70")]);
  const rockMats = [paint(0), paint(1)];
  const rocks = rockMats.map((m) => {
    const mesh = new THREE.InstancedMesh(stone, m, ROCKS / 2);
    mesh.frustumCulled = false;
    scene.add(mesh);
    return mesh;
  });

  // An airship that carries a crate from island to island.
  const ship = new THREE.Mesh(
    plain([tint(new THREE.IcosahedronGeometry(0.5, 2).scale(0.62, 0.62, 1.35), "#e8dcc0"), box(0.24, 0.14, 0.46, 0, -0.46, 0, "#7a4a2c"), box(0.03, 0.34, 0.26, 0, -0.02, -0.68, "#cf5f3f").translate(0, -0.1, 0), box(0.42, 0.03, 0.24, 0, 0, -0.66, "#cf5f3f"), box(0.2, 0.2, 0.2, 0, -0.86, 0, "#e9b44c"), box(0.02, 0.28, 0.02, 0, -0.72, 0, "#7a4a2c")]),
    paint(2),
  );
  scene.add(ship);

  const flock = new THREE.BufferGeometry();
  const wings = new Float32Array(BIRDS * 18);
  flock.setAttribute("position", new THREE.BufferAttribute(wings, 3).setUsage(THREE.DynamicDrawUsage));
  const birds = new THREE.Mesh(flock, new THREE.MeshBasicMaterial({ color: "#c9cbd6", side: THREE.DoubleSide }));
  birds.frustumCulled = false;
  scene.add(birds);

  const dust = new THREE.BufferGeometry();
  const spot = new Float32Array(SPECKS * 3);
  const tone = new Float32Array(SPECKS * 4);
  const grain = new Float32Array(SPECKS);
  dust.setAttribute("position", new THREE.BufferAttribute(spot, 3).setUsage(THREE.DynamicDrawUsage));
  dust.setAttribute("tone", new THREE.BufferAttribute(tone, 4).setUsage(THREE.DynamicDrawUsage));
  dust.setAttribute("size", new THREE.BufferAttribute(grain, 1).setUsage(THREE.DynamicDrawUsage));
  const dustMat = specks();
  const points = new THREE.Points(dust, dustMat);
  points.frustumCulled = false;
  scene.add(points);

  /** The wave on the screen: x, y, radius in pixels, and strength. The page shader draws it. */
  const pulse = new THREE.Vector4(0, 0, 0, 0);
  let pulseAge = Infinity;
  let next = 2.4;
  let leg = 0;
  let trip = 0;
  let depth = 1;
  const v = new THREE.Vector3();
  const q = new THREE.Vector3();
  const m4 = new THREE.Matrix4();
  const quat = new THREE.Quaternion();
  const turn = new THREE.Euler();
  const PETALS = ["#f0a9bd", "#9ec46a", "#d8622b", "#f2f6fa"].map((c) => new THREE.Color(c));

  const advance = (k: number) => {
    const isle = isles[k];
    if (isle.wipe < 1.6) return;
    const u = isle.material.uniforms;
    u.uFrom.value = u.uTo.value;
    u.uTo.value = (u.uTo.value + 1) % 4;
    isle.wipe = -1.35;
    isle.hop = 1;
  };
  const fire = () => {
    pulseAge = 0;
    isles.forEach((k) => (k.reach = 1));
  };

  function update(f: Frame) {
    const { time, dt, w, h, still } = f;
    const narrow = w <= h;
    // Pixels to world units at the distance of the islands.
    const unit = 2.3 / (h * 0.6);
    depth = (h * unit) / (2 * TAN);
    const X = (px: number) => (px - w / 2) * unit;
    const Y = (py: number) => (h / 2 - py) * unit;

    if (!still && f.age > next) {
      fire();
      next = f.age + PULSE.every;
    }
    pulseAge += dt;
    const far = Math.hypot(w, h) * 1.05;
    const p = pulseAge / PULSE.seconds;
    const radius = p < 1 ? far * (1 - (1 - p) ** 1.6) : 0;
    pulse.set(f.heart.x, f.heart.y, radius, p < 1 ? (1 - p) ** 0.8 : 0);

    for (const k of isles) {
      const s = SPOTS[k.id];
      const [sx, sy, size] = narrow ? s.tall : s.wide;
      const { group, material, i } = k;
      k.seen = still ? 1 : Math.min(1, Math.max(0, (f.age - 0.25 - i * 0.13) / 1.1));
      const rise = 1 - (1 - k.seen) ** 4;
      const bob = still ? 0 : Math.sin(time * 0.7 + i * 2.1) * h * 0.009;
      const px = sx * w + f.lean.x * w * (0.02 + size * 0.1) * (i % 2 ? -1 : 1);
      const py = sy * h + bob + (1 - rise) * h * 0.35 - f.away * h * (0.12 + 0.09 * (i % 3)) - f.lean.y * h * 0.03;
      if (k.reach && radius && Math.hypot(px - f.heart.x, (py - f.heart.y) / PULSE.squash) < radius) {
        k.reach = 0;
        advance(i);
      }
      k.hop = Math.max(0, k.hop - dt * 1.5);
      k.wipe = Math.min(9, k.wipe + dt * 2.6);
      material.uniforms.uWipe.value = still ? 9 : k.wipe;
      material.uniforms.uTime.value = time;
      const jump = Math.sin(k.hop * Math.PI) * 0.16;
      const want = ((size * h * unit) / TALL) * rise * (f.hot === i ? 1.16 : 1);
      k.size += (want - k.size) * (still ? 1 : Math.min(1, dt * 9));
      group.visible = rise > 0;
      group.position.set(X(px), Y(py) + jump * k.size * 2, -depth);
      group.rotation.set(0.42 + f.lean.y * 0.4, s.turn + (still ? 0 : Math.sin(time * 0.16 + i) * 0.35) + f.lean.x * 0.6 + f.spin, 0);
      group.scale.set(k.size * (1 - jump * 0.6), k.size * (1 + jump), k.size * (1 - jump * 0.6));
      group.updateMatrixWorld();
      material.uniforms.uHome.value.copy(group.matrixWorld).invert();
      k.x = px;
      k.y = py;
      const link = f.links[i];
      if (link) {
        const side = Math.max(size * h, 60);
        link.style.width = link.style.height = `${side}px`;
        link.style.transform = `translate(${px - side / 2}px, ${py - side / 2}px)`;
        link.style.visibility = rise > 0.9 && f.away < 0.6 ? "visible" : "hidden";
      }
    }
    mill.rotation.z = time * 1.4;
    boat.position.z = Math.sin(time * 0.35) * 0.66;
    boat.rotation.y = Math.cos(time * 0.35) > 0 ? 0 : Math.PI;
    sub.position.set(Math.cos(time * 0.5) * 1.08, 0.42 + Math.sin(time * 0.9) * 0.14, Math.sin(time * 0.5) * 1.08);
    sub.rotation.y = -time * 0.5;

    const drift = still ? 0 : time;
    rocks.forEach((mesh, set) => {
      for (let n = 0; n < ROCKS / 2; n++) {
        const id = n * 2 + set;
        const small = (0.006 + chance(id, 3) ** 2 * 0.02) * h * unit;
        const rx = ((chance(id, 1) * 1.2 + drift * 0.0022 * (1 + chance(id, 4))) % 1.2) - 0.1;
        // They keep clear of the title in the lower left corner.
        const ry = 0.12 + chance(id, 2) * (narrow || rx < 0.5 ? 0.54 : 0.8);
        v.set(X(rx * w), Y(ry * h + Math.sin(drift * 0.4 + id) * 6 - f.away * h * 0.3), -depth * 1.12);
        turn.set(drift * 0.2 + id, drift * 0.16 * (id % 3) + id, 0);
        m4.compose(v, quat.setFromEuler(turn), q.setScalar(small * Math.min(1, still ? 1 : f.age * 0.8)));
        mesh.setMatrixAt(n, m4);
      }
      mesh.instanceMatrix.needsUpdate = true;
    });

    // The airship flies in arcs. It reads the islands where they are now, so it always lands.
    const route = [0, 2, 4, 1, 5, 3];
    trip += dt / 6.5;
    if (trip > 1.15) {
      trip = 0;
      isles[route[(leg + 1) % 6]].hop = 1;
      leg++;
    }
    const from = isles[route[leg % 6]];
    const to = isles[route[(leg + 1) % 6]];
    const e = THREE.MathUtils.smootherstep(Math.min(1, trip), 0, 1);
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const lift = h * (narrow ? 0.08 : 0.13);
    const big = h * (narrow ? 0.018 : 0.026) * unit;
    ship.position.set(X(from.x + dx * e), Y(from.y + dy * e - lift * (0.6 + Math.sin(e * Math.PI) * 0.6)), -depth * 0.94);
    ship.rotation.set(0.25, dx > 0 ? 1.25 : -1.25, 0);
    ship.scale.setScalar(big * (still ? 0 : Math.min(1, Math.max(0, f.age - 1.6))));

    for (let b = 0; b < BIRDS; b++) {
      const a = drift * 0.32 + chance(b, 1) * 1.3;
      const px = f.heart.x + Math.cos(a) * w * (narrow ? 0.42 : 0.3) * (0.85 + chance(b, 2) * 0.3);
      const py = f.heart.y - h * 0.12 + Math.sin(a * 2 + 0.6) * h * 0.12 + (chance(b, 3) - 0.5) * h * 0.09 - f.away * h * 0.4;
      const s = h * 0.008 * unit * (0.7 + chance(b, 4) * 0.6);
      const flap = Math.sin(drift * 9 + b * 1.7) * 0.8;
      const way = Math.sin(a) > 0 ? -1 : 1;
      v.set(X(px), Y(py), -depth * (Math.sin(a) > 0 ? 0.9 : 1.1));
      wings.set([v.x, v.y, v.z, v.x - s * 0.5 * way, v.y + s * 0.25, v.z, v.x - s * 0.7 * way, v.y + s * (0.35 + flap), v.z - s * 1.4], b * 18);
      wings.set([v.x, v.y, v.z, v.x - s * 0.5 * way, v.y + s * 0.25, v.z, v.x - s * 0.5 * way, v.y + s * (0.25 + flap * 0.8), v.z + s * 1.4], b * 18 + 9);
    }
    birds.visible = !still && f.age > 1.2;
    flock.attributes.position.needsUpdate = true;

    dustMat.uniforms.uScale.value = f.dpr * Math.max(0.75, h / 900);
    const put = (n: number, at: THREE.Vector3, c: THREE.Color, alpha: number, size: number) => {
      spot.set([at.x, at.y, at.z], n * 3);
      tone.set([c.r, c.g, c.b, alpha], n * 4);
      grain[n] = size;
    };
    const [canal, vill, trop, deep, , lily] = isles;
    for (let n = 0; n < SPECKS; n++) {
      const r1 = chance(n, 1);
      const r2 = chance(n, 2);
      const r3 = chance(n, 3);
      let isle = canal;
      let size = 1.6;
      let alpha = 0.9;
      let c = PETALS[3];
      if (n < 130) {
        // Water runs off the edge of two islands and turns to mist.
        isle = n % 2 ? canal : trop;
        const fall = (r1 + drift * (0.42 + r2 * 0.1)) % 1;
        const out = isle === canal ? 0.95 : 1;
        const wide = (r3 - 0.5) * (0.36 + fall * 0.2);
        const face = isle === canal ? 0 : 0.5;
        v.set(Math.sin(face) * (out + fall * 0.22) + Math.cos(face) * wide, 0.06 - fall * fall * 1.7, Math.cos(face) * (out + fall * 0.22) - Math.sin(face) * wide);
        c = WATER;
        alpha = 0.9 * (1 - fall) ** 0.6;
        size = 1.8 + fall * 1.6;
      } else if (n < 230) {
        // Every quarter of the village drops what its season drops.
        isle = vill;
        const quarter = n % 4;
        const a = ((quarter + r1) * Math.PI) / 2;
        const fall = (r2 + drift * 0.09 * (0.7 + r3)) % 1;
        const far = 0.3 + r3 * 0.75;
        v.set(Math.sin(a) * far + Math.sin(drift + n) * 0.06, 1.1 - fall * 1.15, Math.cos(a) * far + Math.cos(drift * 0.8 + n) * 0.06);
        c = PETALS[quarter];
        alpha = Math.min(1, (1 - fall) * 4);
        size = 2.1;
      } else if (n < 290) {
        isle = deep;
        const up = (r1 + drift * 0.16 * (0.6 + r2)) % 1;
        const a = r3 * Math.PI * 2;
        v.set(Math.cos(a) * 0.9 + Math.sin(drift * 2 + n) * 0.03, 0.1 + up * 1.3, Math.sin(a) * 0.9);
        c = WATER;
        alpha = 0.7 * (1 - up);
        size = 1.4 + r2 * 1.8;
      } else if (n < 340) {
        isle = lily;
        const up = (r1 + drift * 0.08 * (0.6 + r2)) % 1;
        const a = r3 * Math.PI * 2 + drift * 0.3;
        v.set(Math.cos(a) * (0.3 + up * 0.7), 0.3 + up * 1.2, Math.sin(a) * (0.3 + up * 0.7));
        c = SPARK;
        alpha = Math.sin(up * Math.PI);
        size = 2;
      } else {
        // Far lights behind everything.
        v.set(X(r1 * w), Y(r2 * h * (r1 < 0.5 || narrow ? 0.68 : 1) - f.away * h * 0.1), -depth * 1.3);
        v.multiplyScalar(1.3).setZ(-depth * 1.3);
        const wink = 0.25 + 0.2 * Math.sin(drift * (0.6 + r3) + n);
        put(n, v, PETALS[3], wink * Math.min(1, still ? 1 : f.age), 1 + r3);
        continue;
      }
      put(n, v.applyMatrix4(isle.group.matrixWorld), c, still ? 0 : alpha * (isle.seen > 0.95 ? 1 : 0), size);
    }
    for (const a of ["position", "tone", "size"]) dust.attributes[a].needsUpdate = true;
  }

  return {
    scene,
    pulse,
    update,
    fire,
    dispose() {
      scene.traverse((o) => {
        if (o instanceof THREE.Mesh || o instanceof THREE.Points) {
          o.geometry.dispose();
          (o.material as THREE.Material).dispose();
        }
        if (o instanceof THREE.InstancedMesh) o.dispose();
      });
    },
  };
}
const WATER = new THREE.Color("#a8dcf0");
const SPARK = new THREE.Color("#ffc46a");
export type Archipelago = ReturnType<typeof makeArchipelago>;
