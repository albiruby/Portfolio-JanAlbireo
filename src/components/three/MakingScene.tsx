"use client";

import { useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { BONE_COUNT, FINE, Swan, WIDTH, boneGeometry, clamp, ramp, swanGeometry, type Timeline } from "./swan";
import { stageFragment, stageVertex, swanFragment, swanVertex } from "./swanShaders";

const GOLD = "#e9b44c";
/** Dots along the path of the beak and the wing tips. */
const DOTS = 72;
/** One full round of the animation, in seconds of its own time. */
const LOOP = Math.PI * 2;

/** All the values the shaders read, for one moment of the show. */
function moment(step: number, t: number) {
  const past = (n: number) => (step > n ? 1 : 0);
  const on = (n: number, a: number, b: number) => (step === n ? ramp(a, b, t) : past(n));
  const during = (n: number, a: number, b: number, c: number, d: number) => (step === n ? ramp(a, b, t) * (1 - ramp(c, d, t)) : 0);
  const sweep = (n: number, a: number, b: number) => (step === n ? clamp((t - a) / (b - a)) * 1.15 - 0.03 : step > n ? 2 : -1);
  return {
    build: step === 0 ? clamp(t / 0.92) : 1,
    square: 1 - on(0, 0.84, 0.98),
    smooth: on(1, 0.1, 0.34),
    wire: 1 - on(1, 0.1, 0.4),
    fine: during(1, 0.06, 0.2, 0.32, 0.48),
    sculpt: sweep(1, 0.38, 0.96),
    seam: during(2, 0, 0.12, 0.84, 1),
    checker: on(2, 0.04, 0.2),
    flat: during(2, 0.2, 0.48, 0.74, 0.98),
    paint: sweep(3, 0.04, 0.95),
    bones: step === 4 ? ramp(0, 0.55, t) : step === 5 ? 1 : 0,
    boneFade: step === 4 ? 1 : step === 5 ? 1 - ramp(0.9, 1, t) : 0,
    weights: step === 4 ? ramp(0.3, 0.42, t) * (1 - ramp(0.92, 1, t)) : 0,
    bone: 6 + ramp(0.4, 0.95, t) * 10,
    move: during(5, 0, 0.1, 0.88, 1) + during(4, 0.4, 0.55, 0.85, 1) * 0.5,
    wings: during(5, 0.12, 0.3, 0.8, 0.97),
    look: during(5, 0.04, 0.3, 0.78, 1),
    low: on(7, 0, 0.3),
    paths: during(5, 0.06, 0.2, 0.86, 0.97),
    work: 1 - on(6, 0, 0.14),
    key: on(6, 0.16, 0.3),
    fill: on(6, 0.42, 0.56),
    rim: on(6, 0.68, 0.82),
    lamps: during(6, 0.02, 0.12, 0.999, 1.2) + (step === 7 ? 1 - ramp(0, 0.05, t) : 0),
    tiles: step === 7 ? clamp((t - 0.05) / 0.85) : 0,
    idle: past(5),
  };
}

const LAMPS = [
  { at: [3.3, 2.5, 1.2], color: "#ffc26b" },
  { at: [-3.1, 1.9, 2.1], color: "#8b9dc0" },
  { at: [-2.1, 2.6, -2.8], color: "#6b99ff" },
] as const;

/** Owns every object on the stage and moves them together. */
class Studio {
  scene = new THREE.Group();
  swan = new Swan();
  spin = 0;
  tilt = 0;
  drag = false;
  private u = {
    uRings: { value: this.swan.texture },
    uLengths: { value: this.swan.lengths },
    uHot: { value: this.swan.hot },
    uBrush: { value: new THREE.Vector3() },
    uRes: { value: new THREE.Vector2(1, 1) },
    uUnproject: { value: new THREE.Matrix4() },
    uEye: { value: new THREE.Vector3() },
    ...Object.fromEntries(
      ["Square", "Smooth", "Flat", "Time", "Wire", "Fine", "Sculpt", "Checker", "Paint", "Seam", "Weights", "Bone", "Work", "Key", "Fill", "Rim", "Tiles", "BrushOn", "Grid"].map((n) => [`u${n}`, { value: 0 }]),
    ),
  } as Record<string, THREE.IUniform>;
  private mirror: THREE.Mesh;
  private boneMesh: THREE.InstancedMesh;
  private boneSkin = new THREE.MeshBasicMaterial({ color: GOLD, vertexColors: true, transparent: true, depthTest: false });
  private dots: THREE.Points;
  private dotSkin = new THREE.PointsMaterial({ color: GOLD, size: 4, sizeAttenuation: false, transparent: true });
  private lamps: { group: THREE.Group; skin: THREE.MeshBasicMaterial; ray: THREE.LineBasicMaterial }[] = [];
  private shift = 0;

  constructor() {
    const grid = swanGeometry();
    const skin = (mirror: number) =>
      new THREE.ShaderMaterial({
        uniforms: { ...this.u, uMirror: { value: mirror } },
        vertexShader: swanVertex,
        fragmentShader: swanFragment,
        side: THREE.DoubleSide,
      });
    const add = <T extends THREE.Object3D>(o: T, order: number) => {
      o.frustumCulled = false;
      o.renderOrder = order;
      this.scene.add(o);
      return o;
    };
    add(
      new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: this.u, vertexShader: stageVertex, fragmentShader: stageFragment, depthTest: false, depthWrite: false })),
      -2,
    );
    this.mirror = add(new THREE.Mesh(grid, skin(1)), -1);
    add(new THREE.Mesh(grid, skin(0)), 0);
    this.boneMesh = add(new THREE.InstancedMesh(boneGeometry(), this.boneSkin, BONE_COUNT), 3);

    const path = new THREE.BufferGeometry();
    const at = new Float32Array(DOTS * 9);
    for (let i = 0; i < DOTS; i++) {
      this.swan.pose({ build: 1, time: (i / DOTS) * LOOP, move: 1, wings: 1, idle: 0 });
      this.swan.tips().forEach((p, k) => p.toArray(at, (k * DOTS + i) * 3));
    }
    path.setAttribute("position", new THREE.BufferAttribute(at, 3));
    this.dots = add(new THREE.Points(path, this.dotSkin), 2);

    for (const { at: spot, color } of LAMPS) {
      const group = new THREE.Group();
      const material = new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, transparent: true });
      const ray = new THREE.LineBasicMaterial({ color, transparent: true });
      const target = new THREE.Vector3(0.1, 1.1, 0);
      const from = new THREE.Vector3(...spot);
      const disc = new THREE.Mesh(new THREE.CircleGeometry(0.17, 24), material);
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.24, 0.27, 32), material);
      disc.position.copy(from);
      ring.position.copy(from);
      disc.lookAt(target);
      ring.lookAt(target);
      const end = from.clone().lerp(target, 0.42);
      group.add(disc, ring, new THREE.Line(new THREE.BufferGeometry().setFromPoints([from, end]), ray));
      this.lamps.push({ group: add(group, 1), skin: material, ray });
    }
  }

  turn(x: number, y: number) {
    this.spin += x;
    this.tilt = clamp(this.tilt + y, -0.25, 0.55);
  }
  grab(on: boolean) {
    this.drag = on;
  }

  update(show: Timeline, camera: THREE.PerspectiveCamera, gl: THREE.WebGLRenderer, seconds: number, dt: number, reduce: boolean) {
    const m = moment(show.step, show.t);
    const u = this.u;
    const set = (name: string, v: number) => (u[`u${name}`].value = v);
    const time = show.step === 5 || show.step === 4 ? show.t * (show.step === 5 ? 8 : 5) : reduce ? 0 : seconds;
    this.swan.pose({ build: m.build, time, move: m.move, wings: m.wings, idle: m.idle });

    set("Square", m.square);
    set("Smooth", m.smooth);
    set("Flat", m.flat);
    set("Time", reduce ? 4 : seconds);
    set("Wire", m.wire);
    set("Fine", m.fine);
    set("Sculpt", m.sculpt);
    set("Checker", m.checker);
    set("Paint", m.paint);
    set("Seam", m.seam);
    set("Weights", m.weights);
    set("Bone", m.bone);
    set("Work", m.work);
    set("Key", m.key);
    set("Fill", m.fill);
    set("Rim", m.rim);
    set("Tiles", m.tiles);
    set("Grid", 1 - m.flat * 0.7);
    this.brush(m.sculpt, m.paint, seconds);

    this.mirror.visible = m.tiles > 0;
    this.boneMesh.visible = m.boneFade > 0;
    this.boneSkin.opacity = m.boneFade * 0.9;
    if (this.boneMesh.visible) this.swan.bones(this.boneMesh, m.bones);
    this.dots.visible = m.paths > 0;
    this.dotSkin.opacity = m.paths * 0.75;
    [m.key, m.fill, m.rim].forEach((power, i) => {
      const lamp = this.lamps[i];
      lamp.group.visible = m.lamps > 0;
      lamp.skin.opacity = m.lamps * (0.22 + power * 0.78);
      lamp.ray.opacity = m.lamps * power * 0.8;
    });

    this.frame(camera, m.flat, m.look, m.low, seconds, dt, reduce);
    gl.getDrawingBufferSize(u.uRes.value);
    u.uEye.value.copy(camera.position);
    u.uUnproject.value.multiplyMatrices(camera.matrixWorld, camera.projectionMatrixInverse);
  }

  /** The brush rides on the edge of whatever is being carved or painted, on the side that faces the viewer. */
  private brush(sculpt: number, paint: number, seconds: number) {
    const carving = sculpt > 0 && sculpt < 1.05;
    const painting = paint > 0 && paint < 1.05;
    this.u.uBrushOn.value = carving || painting ? 1 : 0;
    if (!carving && !painting) return;
    const at = Math.round(clamp(carving ? sculpt : 1 - paint) * (WIDTH - 1));
    const d = this.swan.data;
    const o = at * 4;
    const uRow = WIDTH * 4 + o;
    const sRow = WIDTH * 8 + o;
    const a = Math.PI * (0.5 + 0.32 * Math.sin(seconds * 9));
    const wing = at > 1.5 * FINE && at < 6 * FINE ? 1.18 : 1;
    const p = this.u.uBrush.value as THREE.Vector3;
    p.fromArray([0, 1, 2].map((k) => d[o + k] - Math.cos(a) * d[uRow + k] + Math.sin(a) * d[sRow + k] * wing));
  }

  /** Keeps the bird in the picture on wide and tall screens, and faces the flat sheet when there is one. */
  private frame(camera: THREE.PerspectiveCamera, flat: number, look: number, low: number, seconds: number, dt: number, reduce: boolean) {
    if (!this.drag && flat > 0) {
      const home = Math.min(1, dt * 3);
      this.spin -= this.spin * home;
      this.tilt -= this.tilt * home;
    }
    const sway = reduce ? 0 : Math.sin(seconds * 0.22) * 0.13;
    const yaw = (this.spin + 0.42 + look * 0.4 + sway) * (1 - flat);
    const pitch = (this.tilt + 0.2 + look * 0.16 - low * 0.11) * (1 - flat);
    // Wide enough for 6.4 units across, or 4.4 up and down, whichever needs more room.
    const half = Math.tan((camera.fov * Math.PI) / 360);
    const want = Math.max((4.5 + look * 0.8 + low * 0.2) / 2 / half, (5.6 + flat * 0.9 + look * 1.4) / 2 / half / camera.aspect);
    this.shift += (want - this.shift) * (this.shift && !reduce ? Math.min(1, dt * 3) : 1);
    const far = this.shift;
    // The final picture sits lower, to leave room for the reflection.
    const middle = 1.32 - low * 0.17;
    camera.position.set(Math.sin(yaw) * Math.cos(pitch) * far, middle + Math.sin(pitch) * far, Math.cos(yaw) * Math.cos(pitch) * far);
    camera.lookAt(0, middle, 0);
    camera.updateMatrixWorld();
  }

  dispose() {
    this.scene.traverse((o) => {
      if (!(o instanceof THREE.Mesh || o instanceof THREE.Points || o instanceof THREE.Line)) return;
      o.geometry.dispose();
      (o.material as THREE.Material).dispose();
    });
    this.boneMesh.dispose();
    this.swan.texture.dispose();
  }
}

type Props = { show: Timeline; reduce: boolean; onFrame: () => void };

function Stage({ show, reduce, onFrame }: Props) {
  const studio = useMemo(() => new Studio(), []);
  const el = useThree((s) => s.gl.domElement);
  const clock = useRef(0);
  useEffect(() => () => studio.dispose(), [studio]);

  useEffect(() => {
    let x = 0;
    let y = 0;
    const down = (e: PointerEvent) => {
      x = e.clientX;
      y = e.clientY;
      studio.grab(true);
    };
    const move = (e: PointerEvent) => {
      if (!studio.drag) return;
      // A finger moving up or down scrolls the page, so touch only turns sideways.
      studio.turn((x - e.clientX) * 0.008, e.pointerType === "mouse" ? (e.clientY - y) * 0.005 : 0);
      x = e.clientX;
      y = e.clientY;
    };
    const up = () => studio.grab(false);
    el.addEventListener("pointerdown", down);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    return () => {
      el.removeEventListener("pointerdown", down);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
  }, [el, studio]);

  useFrame(({ camera, gl }, delta) => {
    const dt = Math.min(delta, 0.1);
    clock.current += dt;
    show.advance(dt);
    onFrame();
    studio.update(show, camera as THREE.PerspectiveCamera, gl, clock.current, dt, reduce);
  });
  return <primitive object={studio.scene} />;
}

/** A swan going through every step of 3D work, driven by one timeline. */
export default function MakingScene({ active, ...stage }: Props & { active: boolean }) {
  return (
    <Canvas flat dpr={[1, 1.75]} frameloop={active ? "always" : "never"} camera={{ fov: 30, near: 0.5, far: 80 }} style={{ touchAction: "pan-y" }}>
      <Stage {...stage} />
    </Canvas>
  );
}
