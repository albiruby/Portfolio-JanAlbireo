"use client";

import { Suspense, useEffect, useMemo, useRef, type RefObject } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { flight, setPhase } from "@/lib/flight";
import { beat, LandmarkModel, park, PARK, SITES, type Landmark } from "./Landmarks";
import { makeArchipelago } from "./archipelago";
import { drawGlyphs, fineness, GLYPH_SHEET, lookShader, lookUniforms, STYLE, wireMaterials } from "./looks";
import { FOV } from "./WatchDrawing";

/*
 * The landmark of a craft on its own page, drawn in that page's style. It starts exactly where the flight
 * from the home page ends, and goes back there before the flight home.
 */

const { smoothstep, lerp } = THREE.MathUtils;
const SITE_SECONDS = 4.5;

const uniforms = (m: THREE.ShaderMaterial) => m.uniforms;

/** What a finger or a mouse does on the 3D page. Plain values, read once per frame. */
export type Play = { speed: number; spin: number; pulse: boolean; hot: number; links: (HTMLElement | null)[] };
type Props = { id: Landmark; progress: RefObject<number>; reduce: boolean; playRef: RefObject<Play> };

function Stage({ id, progress, reduce, playRef }: Props) {
  const { gl, scene, camera } = useThree();
  const three = useThree((s) => s.get);
  const root = useRef<THREE.Group>(null);
  const site = useRef(0);
  const frames = useRef(0);
  /** Seconds since the page took over. */
  const age = useRef(0);
  const parked = useRef(false);
  const mouse = useRef({ x: 0, y: 0, in: false });
  const lean = useRef({ x: 0, y: 0 });
  const box = useRef(new THREE.Vector3());
  const split = useRef(0);

  const kit = useMemo(() => {
    const model = new THREE.WebGLRenderTarget(1, 1, { samples: 4, type: THREE.HalfFloatType });
    const wire = new THREE.WebGLRenderTarget(1, 1, { samples: 4 });
    const sheet = document.createElement("canvas");
    [sheet.width, sheet.height] = GLYPH_SHEET;
    const glyphs = new THREE.CanvasTexture(sheet);
    const mat = new THREE.ShaderMaterial({
      vertexShader: "void main(){ gl_Position = vec4(position.xy, 0.0, 1.0); }",
      // There is no world around the landmark here, only the page.
      fragmentShader: `${lookShader}
        uniform sampler2D tFar;
        uniform float uFar;
        uniform vec4 uPulse;
        vec3 scene(vec2 px) { return vec3(0.0); }
        void main() {
          vec2 frag = gl_FragCoord.xy;
          vec3 c = page(frag);
          if (uFar > 0.0) {
            vec2 css = vec2(frag.x, uRes.y - frag.y) / uDpr;
            vec4 m = texture2D(tModel, frag / uRes);
            // The landmark stays in front of the islands. Its wireframe can be looked through.
            float wire = step(frag.x, uSplit);
            float front = max(m.a * (1.0 - wire), texture2D(tWire, frag / uRes).g * wire);
            // The wave runs over the floor grid and lights it up.
            float d = length((css - uPulse.xy) * vec2(1.0, 1.0 / 0.72));
            float ring = 1.0 - smoothstep(0.0, 1.6, abs(d - uPulse.z));
            float wake = smoothstep(uPulse.z - 210.0, uPulse.z, d) * step(d, uPulse.z);
            vec3 hot = vec3(0.914, 0.529, 0.227);
            c += hot * uPulse.w * (1.0 - front) * (ring * 0.6 + wake * (0.4 * sheet(css, 40.0) + 0.035));
            vec4 e = texture2D(tFar, frag / uRes);
            c = mix(c, develop(e.rgb / max(e.a, 1e-4)), e.a * (1.0 - front));
          }
          gl_FragColor = vec4(c, 1.0);
        }`,
      depthTest: false,
      depthWrite: false,
      uniforms: { ...lookUniforms(), tFar: { value: null as THREE.Texture | null }, uFar: { value: 0 }, uPulse: { value: new THREE.Vector4() } },
    });
    const post = new THREE.Scene();
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat);
    quad.frustumCulled = false;
    post.add(quad);
    const far = id === "3d" ? { target: new THREE.WebGLRenderTarget(1, 1, { samples: 4, type: THREE.HalfFloatType }), isles: makeArchipelago() } : null;
    return { far, model, wire, sheet, glyphs, mat, post, quad, ink: wireMaterials(), cam: new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1) };
  }, [id]);

  useEffect(() => {
    let alive = true;
    const paint = () => {
      if (!alive) return;
      const ctx = kit.sheet.getContext("2d")!;
      ctx.clearRect(0, 0, ...GLYPH_SHEET);
      drawGlyphs(ctx);
      refresh(kit.glyphs);
    };
    paint();
    document.fonts?.ready.then(paint);
    return () => {
      alive = false;
      kit.far?.target.dispose();
      kit.far?.isles.dispose();
      kit.model.dispose();
      kit.wire.dispose();
      kit.glyphs.dispose();
      kit.mat.dispose();
      kit.quad.geometry.dispose();
      kit.ink.world.dispose();
      kit.ink.model.dispose();
    };
  }, [kit]);

  useEffect(() => {
    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      mouse.current = { x: (e.clientX / window.innerWidth) * 2 - 1, y: (e.clientY / window.innerHeight) * 2 - 1, in: true };
    };
    const out = () => {
      mouse.current.in = false;
    };
    window.addEventListener("pointermove", move, { passive: true });
    document.documentElement.addEventListener("pointerleave", out);
    return () => {
      window.removeEventListener("pointermove", move);
      document.documentElement.removeEventListener("pointerleave", out);
    };
  }, []);

  useEffect(() => {
    flight.picture = () => {
      if (!frames.current) return null;
      parked.current = true;
      three().advance(performance.now());
      return gl.domElement;
    };
    return () => {
      flight.picture = null;
      parked.current = false;
      frames.current = age.current = 0;
    };
  }, [three, gl]);

  useFrame(({ size, clock }, dt) => {
    const g = root.current;
    if (!g) return;
    // While a flight leaves, the landmark waits where the flight will pick it up.
    const home = parked.current;
    if (home && flight.phase === "idle") parked.current = false;
    const step = Math.min(dt, 0.1);
    const moving = !reduce && !home && flight.phase === "idle";
    if (moving) {
      beat.t += step;
      age.current += step;
    }
    const t = clock.elapsedTime;
    const k = 1 - Math.exp(-step * 3);
    lean.current.x += ((moving ? mouse.current.x * 0.3 + Math.sin(t * 0.5) * 0.05 : 0) - lean.current.x) * k;
    lean.current.y += ((moving ? mouse.current.y * 0.16 + Math.sin(t * 0.37) * 0.03 : 0) - lean.current.y) * k;
    if (home) lean.current.x = lean.current.y = 0;
    const away = reduce || home ? 0 : progress.current;
    const { turn } = PARK[id];
    const hand = playRef.current;
    hand.spin += hand.speed * step;
    hand.speed *= Math.exp(-step * 1.6);
    g.rotation.set(turn.x + lean.current.y - away * 0.3, turn.y + lean.current.x + away * 1.2 + (home ? 0 : hand.spin), turn.z);
    park(g.position, id, size.width, size.height);
    site.current = home ? 0 : Math.floor(age.current / SITE_SECONDS) % SITES.length;

    const u = uniforms(kit.mat);
    const dpr = gl.getPixelRatio();
    const w = Math.max(1, Math.floor(size.width * dpr));
    const h = Math.max(1, Math.floor(size.height * dpr));
    // Middle and width of the landmark on the screen.
    const p = PARK[id].fit(size.width, size.height, Math.min(size.width, 1400));
    u.uSplit.value = -1;
    if (id === "3d" && !home) {
      // The render line follows the pointer. Without one it walks over the reactor by itself.
      const auto = 0.5 - 0.5 * Math.cos(Math.max(0, age.current - 0.6) * 0.55);
      const over = mouse.current.in && Math.abs((mouse.current.x * 0.5 + 0.5) * size.width - p.x) < p.size * 0.6;
      const want = reduce ? p.x : over ? (mouse.current.x * 0.5 + 0.5) * size.width : p.x + (auto - 0.62) * p.size * 0.92;
      const start = p.x - p.size * 0.62;
      split.current = age.current < 0.05 && !reduce ? start : lerp(split.current, want, reduce ? 1 : k * 1.4);
      u.uSplit.value = split.current * dpr;
    }
    u.uFar.value = kit.far && !home ? 1 : 0;
    if (kit.far && !home) {
      const { isles, target } = kit.far;
      if (hand.pulse) isles.fire();
      hand.pulse = false;
      if (target.width !== w || target.height !== h) target.setSize(w, h);
      isles.update({ time: reduce ? 0 : t, dt: step, w: size.width, h: size.height, dpr, heart: p, age: age.current, away, lean: lean.current, spin: hand.spin, still: reduce, hot: hand.hot, links: hand.links });
      u.tFar.value = target.texture;
      u.uPulse.value.copy(isles.pulse);
      gl.setClearColor("#000000", 0);
      gl.setRenderTarget(target);
      gl.render(isles.scene, camera);
    }
    if (id === "game") {
      // Colour returns around the pointer. Without one a light wanders over the island.
      const spot = u.uSpot.value as THREE.Vector3;
      const px = (mouse.current.x * 0.5 + 0.5) * size.width;
      const py = (mouse.current.y * 0.5 + 0.5) * size.height;
      const over = mouse.current.in && Math.hypot(px - p.x, py - p.y) < p.size * 0.75;
      const x = over ? px : p.x + Math.sin(t * 0.6) * p.size * 0.3;
      const y = over ? py : p.y + Math.sin(t * 0.83) * p.size * 0.22;
      box.current.set(x * dpr, h - y * dpr, 0);
      const r = home || reduce ? 0 : p.size * (over ? 0.24 : 0.17) * dpr * smoothstep(age.current, 0.5, 1.6);
      spot.set(lerp(spot.x || box.current.x, box.current.x, k * 1.6), lerp(spot.y || box.current.y, box.current.y, k * 1.6), r);
    }

    if (kit.model.width !== w || kit.model.height !== h) {
      kit.model.setSize(w, h);
      if (id === "3d") kit.wire.setSize(w, h);
    }
    u.tModel.value = kit.model.texture;
    u.tWire.value = kit.wire.texture;
    u.tGlyph.value = kit.glyphs;
    u.uRes.value.set(w, h);
    u.uDpr.value = dpr;
    u.uScreen.value = size.height;
    u.uFine.value = fineness(size.width);
    u.uStyle.value = STYLE[id];

    gl.setClearColor("#000000", 0);
    gl.setRenderTarget(kit.model);
    gl.render(scene, camera);
    if (id === "3d") {
      gl.setRenderTarget(kit.wire);
      renderWith(gl, scene, camera, kit.ink.model);
    }
    gl.setRenderTarget(null);
    gl.render(kit.post, kit.cam);

    if (flight.phase === "out") return;
    if (++frames.current > 2 && flight.phase === "landed") {
      flight.uncover?.(500);
      setPhase("idle", 0);
    }
  }, 1);

  return (
    <group ref={root}>
      <LandmarkModel id={id} site={site} />
    </group>
  );
}

/** Draws the whole scene in one material. */
function renderWith(gl: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera, material: THREE.Material) {
  scene.overrideMaterial = material;
  gl.render(scene, camera);
  scene.overrideMaterial = null;
}

const refresh = (t: THREE.Texture) => {
  t.needsUpdate = true;
};

export default function CraftHeroScene({ active, ...props }: Props & { active: boolean }) {
  return (
    <Canvas flat dpr={[1, 1.5]} gl={{ antialias: false }} frameloop={active ? "always" : "never"} camera={{ position: [0, 0, 0], fov: FOV, near: 0.05, far: 60 }} aria-hidden style={{ pointerEvents: "none" }}>
      <Suspense fallback={null}>
        <Stage {...props} />
      </Suspense>
    </Canvas>
  );
}
