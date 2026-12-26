import type { Shape } from "./introShapes";

/*
 * Draws the opening with plain WebGL. Every dot is one stretched quad whose place is a function of time, so
 * nothing is simulated and fast dots leave a streak. It runs in a worker where the browser allows it
 * (intro.worker.ts), because the page itself is busy loading the islands at the same moment.
 */

export type IntroMessage =
  | { type: "size"; width: number; height: number; dpr: number }
  | { type: "shapes"; shapes: Shape[]; paper: [number, number, number] }
  | { type: "figure"; index: number }
  | { type: "pointer"; x: number; y: number }
  /** The dots fall into two stars and the stars into each other, in this many seconds. */
  | { type: "collapse"; seconds: number }
  | { type: "crash" }
  | { type: "stop" };

/** Units of the shapes that fit the screen, across and down. */
export const STAGE = { wide: 44, tall: 34 };
const MORPH = 0.55;
/** Part of the dots that fly out of the crash. More would only cover each other. */
const SPARKS = 0.42;

const dotVertex = /* glsl */ `#version 300 es
precision highp float;
layout(location=0) in vec2 aQuad;
layout(location=1) in vec4 aFrom;
layout(location=2) in vec4 aTo;
layout(location=3) in vec4 aInkFrom;
layout(location=4) in vec4 aInkTo;
uniform vec2 uHalf;     // half the screen in units
uniform float uPx;      // pixels per unit
uniform vec4 uNow;      // morph, collapse, seconds since the crash, spin
uniform vec4 uThen;     // the same a moment ago
uniform vec4 uTurn;     // yaw now, pitch now, yaw then, pitch then
uniform vec4 uStars;    // place of the gold and the blue star
out vec2 vAt;
out vec4 vInk;
flat out float vLong;
const float TAU = 6.2831853;
const float EYE = 60.0;
const float TUNNEL = 190.0;

vec4 hash(uint n) {
  uvec4 v = uvec4(n, n ^ 0x9e3779b9u, n * 7u + 3u, n * 13u + 11u) * 1664525u + 1013904223u;
  v += v.yzwx * v.wxyz; v ^= v >> 16u; v += v.yzwx * v.wxyz; v ^= v >> 16u;
  return vec4(v) / 4294967295.0;
}
mat2 rot(float a) { float s = sin(a), c = cos(a); return mat2(c, s, -s, c); }

vec3 place(vec4 u, vec2 turn, vec4 h) {
  vec3 dir = normalize(h.yzw - 0.5 + 1e-4);
  vec3 p;
  if (h.w < 0.13) {
    // Part of the dust never joins a figure: two arms that circle it.
    float r = mix(17.0, 40.0, h.y);
    float a = h.x * 1.4 + (h.z < 0.6 ? 0.0 : TAU * 0.5) + r * 0.16 + u.w * (0.7 + 9.0 / r);
    p = vec3(cos(a) * r, sin(a) * r * 0.36 + (h.z - 0.5) * 3.0, sin(a) * r * 0.8);
    p.xy = rot(-0.3) * p.xy;
  } else {
    float k = smoothstep(0.0, 1.0, clamp(u.x * 1.5 - h.x * 0.5, 0.0, 1.0));
    p = mix(aFrom.xyz, aTo.xyz, k);
    float out_ = sin(3.14159 * k);
    p += dir * out_ * (2.5 + 12.0 * h.y * h.y);
    p.xy = rot(out_ * (h.z - 0.3) * 2.2) * p.xy;
    p.xz = rot(turn.x) * p.xz;
    p.yz = rot(turn.y) * p.yz;
    // Room for the words below.
    p = p * 0.86 + vec3(0.0, 2.2, 0.0);
  }
  if (u.y > 0.0) {
    float c = clamp(u.y * 1.6 - h.x * 0.6, 0.0, 1.0);
    float e = c * c * (2.0 - c);
    p.xy = rot(e * (4.0 + 3.0 * h.y)) * p.xy;
    vec2 star = h.z < 0.66 ? uStars.xy : uStars.zw;
    p = mix(p, vec3(star, 0.0) + dir * (h.z < 0.66 ? 1.5 : 1.0) * (0.4 + h.y), e);
  }
  return p;
}
/** After the crash: a tunnel of sparks that rushes past the viewer. */
vec3 tunnel(float t, float z, vec4 h) {
  float a = h.x * TAU + t * 0.9;
  float r = (1.2 + sqrt(h.y) * 34.0) * (1.0 - exp(-t * 7.0)) + 0.5;
  return vec3(cos(a) * r, sin(a) * r, z);
}
float way(float t) { return 420.0 * (1.0 - exp(-t * 1.05)); }

void main() {
  vec4 h = hash(uint(gl_InstanceID));
  float t = uNow.z;
  vec3 now, then;
  float ink = smoothstep(0.25, 0.75, clamp(uNow.x * 1.5 - h.x * 0.5, 0.0, 1.0));
  vec3 color = mix(aInkFrom.rgb, aInkTo.rgb, ink);
  float size = mix(aFrom.w, aTo.w, ink);
  float show = 1.0;
  if (h.w < 0.13) { color = h.z < 0.6 ? vec3(0.91, 0.71, 0.3) : vec3(0.36, 0.55, 1.0); size = 0.45; show = 0.75; }
  color = mix(color, h.z < 0.66 ? vec3(1.0, 0.72, 0.26) : vec3(0.42, 0.62, 1.0), smoothstep(0.35, 0.9, uNow.y));
  if (t < 0.0) {
    now = place(uNow, uTurn.xy, h);
    then = place(uThen, uTurn.zw, h);
  } else {
    float step_ = way(t) - way(max(0.0, uThen.z));
    float z = mod(h.z * TUNNEL + way(t), TUNNEL) - TUNNEL + 58.0;
    now = tunnel(t, z, h);
    then = tunnel(max(0.0, uThen.z), z - step_, h);
    float few = mix(1.0, 0.45, smoothstep(0.1, 0.5, t));
    show = step(h.w, few) * smoothstep(-TUNNEL + 58.0, -70.0, z) * (1.0 - smoothstep(1.1, 2.3, t));
    size = 0.4 + h.y * 0.3;
    color = h.w < few * 0.3 ? vec3(1.0, 0.95, 0.85) : color;
  }
  float fNow = EYE / max(EYE - now.z, 0.8);
  float fThen = EYE / max(EYE - then.z, 0.8);
  vec2 a = now.xy * fNow * uPx;
  vec2 b = then.xy * fThen * uPx;
  vec2 d = a - b;
  float len = min(length(d), uHalf.y * uPx * 1.2);
  vec2 dir = length(d) > 0.01 ? normalize(d) : vec2(1.0, 0.0);
  float rad = clamp(size * 0.17 * uPx * fNow, 0.75, uPx * 0.42);
  vAt = vec2(aQuad.x * (rad + len * 0.5), aQuad.y * rad) / rad;
  vLong = len * 0.5 / rad;
  // Closer dots shine, those at the back fade. A streak spreads the light of its dot.
  float light = clamp(0.62 + now.z * 0.022, 0.2, 1.25);
  vInk = vec4(color * light, show * min(1.0, 1.1 / (1.0 + vLong * 0.32)));
  vec2 at = a - dir * len * 0.5 + dir * aQuad.x * (rad + len * 0.5) + vec2(-dir.y, dir.x) * aQuad.y * rad;
  gl_Position = vec4(at / (uHalf * uPx), 0.0, show > 0.0 ? 1.0 : 0.0);
}`;

const dotFragment = /* glsl */ `#version 300 es
precision highp float;
in vec2 vAt;
in vec4 vInk;
flat in float vLong;
out vec4 color;
void main() {
  float d = length(vec2(max(abs(vAt.x) - vLong, 0.0), vAt.y));
  float a = (1.0 - smoothstep(0.6, 1.0, d)) * vInk.a;
  // Half paint, half light: dense places glow without turning white.
  color = vec4(vInk.rgb * a, a * 0.55);
}`;

const skyVertex = /* glsl */ `#version 300 es
layout(location=0) in vec2 aQuad;
void main() { gl_Position = vec4(aQuad, 0.0, 1.0); }`;

/** The paper behind the dots: a grid that bends towards the stars, their glow, the blast and the hole it leaves. */
const skyFragment = /* glsl */ `#version 300 es
precision highp float;
uniform vec2 uRes;
uniform float uDpr;
uniform float uPx;
uniform float uCell;
uniform vec3 uPaper;
uniform vec4 uStars;
uniform float uFall;
uniform float uCrash;
out vec4 color;
void main() {
  vec2 q = gl_FragCoord.xy - uRes * 0.5;
  float far = length(uRes) * 0.5;

  // Space sinks towards the middle while the stars fall.
  float well = uCrash < 0.0 ? uFall * uFall : 0.0;
  vec2 bent = q * (1.0 + well * 2.6 * exp(-length(q) / (far * 0.3)));
  float grid = uCell * 1.6;
  vec2 g = abs(fract(bent / grid) - 0.5) * grid;
  float rest = (1.0 - smoothstep(0.7, 1.4, length(g) / uDpr)) * (0.13 + well * 0.5 * exp(-length(q) / (far * 0.35)));

  vec2 mid = (floor(q / uCell) + 0.5) * uCell;
  float dGold = length(mid - uStars.xy * uPx);
  float dBlue = length(mid - uStars.zw * uPx);
  float gold = 0.0;
  float blue = 0.0;
  if (uCrash < 0.0) {
    float s = uFall * uFall;
    gold = s * 1.5 * exp(-dGold / (uPx * mix(1.0, 4.2, s)));
    blue = s * 1.1 * exp(-dBlue / (uPx * mix(0.8, 3.0, s)));
  } else {
    float d = length(mid);
    float flash = exp(-uCrash * 9.0);
    gold = flash * 2.4 * exp(-d / (far * (0.22 + uCrash * 1.6)));
    float front = far * 2.0 * (1.0 - exp(-uCrash * 2.6));
    float wide = far * (0.05 + uCrash * 0.16);
    float fade = exp(-uCrash * 2.4);
    gold += fade * 1.1 * exp(-pow((d - front) / wide, 2.0));
    blue += fade * 0.9 * exp(-pow((d - front * 0.72) / (wide * 0.8), 2.0));
  }
  float power = clamp(gold + blue, 0.0, 1.0);
  float r = sqrt(power) * uCell * 0.74;
  float lit = power < 0.012 ? 0.0 : 1.0 - smoothstep(r - uDpr, r + uDpr * 0.4, length(q - mid));
  vec3 hue = mix(vec3(1.0, 0.71, 0.27), vec3(0.32, 0.52, 1.0), blue / max(gold + blue, 1e-4));
  hue = mix(hue, vec3(1.0, 0.95, 0.84), clamp(gold - 0.95, 0.0, 1.0) * 0.8);

  // The hole opens in growing dots, from the middle outwards.
  float paper = 1.0;
  if (uCrash >= 0.0) {
    float big = uCell * 1.7;
    vec2 m = (floor(q / big) + 0.5) * big;
    float h = clamp((uCrash / 0.46 * 1.5 - length(m) / far) / 0.5, 0.0, 1.0) * big * 0.76;
    paper = 1.0 - (1.0 - smoothstep(h - uDpr, h + uDpr, length(q - m))) * step(0.5, h);
  }
  vec3 c = mix(uPaper, vec3(0.93), rest) * paper;
  color = vec4(mix(c, hue, lit), max(paper, lit));
}`;

function program(gl: WebGL2RenderingContext, vertex: string, fragment: string) {
  const p = gl.createProgram()!;
  for (const [type, source] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ] as const) {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, source);
    gl.compileShader(s);
    gl.attachShader(p, s);
  }
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(`Opening: ${gl.getProgramInfoLog(p)}`);
  const uniforms = new Map<string, WebGLUniformLocation | null>();
  return {
    use: () => gl.useProgram(p),
    at(name: string) {
      if (!uniforms.has(name)) uniforms.set(name, gl.getUniformLocation(p, name));
      return uniforms.get(name)!;
    },
  };
}

/** Starts drawing on a canvas and returns the function that takes messages. Calls `onReady` after the first picture. */
export function startIntro(canvas: HTMLCanvasElement | OffscreenCanvas, onReady: () => void): (m: IntroMessage) => void {
  const gl = canvas.getContext("webgl2", { alpha: true, antialias: false, premultipliedAlpha: true, powerPreference: "high-performance" }) as WebGL2RenderingContext | null;
  if (!gl) return () => {};
  const dots = program(gl, dotVertex, dotFragment);
  const sky = program(gl, skyVertex, skyFragment);
  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);
  const quad = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.enable(gl.BLEND);

  let raf = 0;
  let live = true;
  let shapes: { at: WebGLBuffer; ink: WebGLBuffer }[] = [];
  let count = 0;
  let paper: [number, number, number] = [0, 0, 0];
  let size = { width: 1, height: 1, dpr: 1 };
  const waiting: number[] = [];
  let from = 0;
  let to = 0;
  let last = 0;
  let slow = 0;
  let ready = false;
  /** Seconds since the figure began, the pull into the stars from 0 to 1, seconds since the crash, and turns. */
  const s = { shown: 0, morph: 1, fall: 0, fallSeconds: 0, crash: -1, spin: 0, orbit: 0.6 };
  const aim = { x: 0, y: 0 };
  const tilt = { x: 0, y: 0 };

  const link = (slot: number, buffer: WebGLBuffer, bytes: boolean) => {
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.enableVertexAttribArray(slot);
    gl.vertexAttribPointer(slot, 4, bytes ? gl.UNSIGNED_BYTE : gl.FLOAT, bytes, 0, 0);
    gl.vertexAttribDivisor(slot, 1);
  };
  const next = () => {
    const n = waiting.shift();
    if (n === undefined) return;
    from = to;
    to = n;
    s.shown = 0;
    s.morph = 0;
    link(1, shapes[from].at, false);
    link(2, shapes[to].at, false);
    link(3, shapes[from].ink, true);
    link(4, shapes[to].ink, true);
  };
  const turn = () => [-1.3 * Math.exp(-s.shown * 2.4) + s.shown * 0.3 + tilt.x * 0.5, 0.14 - tilt.y * 0.4] as const;
  const state = () => [s.morph, s.fall, s.crash, s.spin] as const;

  const draw = (now: number) => {
    if (!live) return;
    raf = requestAnimationFrame(draw);
    if (!shapes.length) return;
    const gap = (now - (last || now - 16)) / 1000;
    last = now;
    const dt = Math.min(gap, 0.05);
    // A device that cannot keep up draws fewer dots.
    slow = gap < 0.2 ? slow * 0.9 + gap * 0.1 : slow;
    if (slow > 0.026 && count > 5000) {
      count = Math.round(count * 0.7);
      slow = 0.016;
    }

    const then = state();
    const before = turn();
    if (s.morph >= 0.86 && waiting.length) next();
    s.shown += dt;
    s.morph = Math.min(1, s.morph + (dt / MORPH) * (waiting.length ? 2 : 1));
    s.spin += dt * (1 + s.fall * 7);
    s.orbit += dt * (1.5 + s.fall * s.fall * 26);
    if (s.fallSeconds) s.fall = Math.min(1, s.fall + dt / s.fallSeconds);
    if (s.crash >= 0) s.crash += dt;
    tilt.x += (aim.x - tilt.x) * Math.min(1, dt * 5);
    tilt.y += (aim.y - tilt.y) * Math.min(1, dt * 5);

    const { width, height, dpr } = size;
    const w = Math.round(width * dpr);
    const h = Math.round(height * dpr);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    gl.viewport(0, 0, w, h);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    const px = Math.min(w / STAGE.wide, h / STAGE.tall);
    // The stars circle each other closer and faster until they touch.
    const apart = 10.5 * Math.sqrt(Math.max(0, 1 - s.fall ** 3));
    const [cx, cy] = [Math.cos(s.orbit) * apart, Math.sin(s.orbit) * apart * 0.62];
    const stars = [cx * 0.42, cy * 0.42, -cx * 0.72, -cy * 0.72] as const;

    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    sky.use();
    gl.uniform2f(sky.at("uRes"), w, h);
    gl.uniform1f(sky.at("uDpr"), dpr);
    gl.uniform1f(sky.at("uPx"), px);
    gl.uniform1f(sky.at("uCell"), (width < 768 ? 6 : 9) * dpr);
    gl.uniform3f(sky.at("uPaper"), ...paper);
    gl.uniform4f(sky.at("uStars"), ...stars);
    gl.uniform1f(sky.at("uFall"), s.fall);
    gl.uniform1f(sky.at("uCrash"), s.crash);
    if (s.crash < 1.5) gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

    if (s.crash < 2.3) {
      dots.use();
      gl.uniform2f(dots.at("uHalf"), w / 2 / px, h / 2 / px);
      gl.uniform1f(dots.at("uPx"), px);
      gl.uniform4f(dots.at("uNow"), ...state());
      gl.uniform4f(dots.at("uThen"), ...then);
      gl.uniform4f(dots.at("uTurn"), ...turn(), ...before);
      gl.uniform4f(dots.at("uStars"), ...stars);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, s.crash < 0 ? count : Math.round(count * SPARKS));
    }
    if (!ready) {
      ready = true;
      onReady();
    }
  };
  raf = requestAnimationFrame(draw);

  return (m) => {
    if (!live) return;
    if (m.type === "size") size = m;
    else if (m.type === "pointer") Object.assign(aim, { x: m.x, y: m.y });
    else if (m.type === "figure") waiting.push(m.index);
    else if (m.type === "collapse") {
      s.fallSeconds = m.seconds;
    } else if (m.type === "crash") {
      s.fall = 1;
      s.crash = 0;
    } else if (m.type === "shapes") {
      const first = !shapes.length;
      const load = (data: AllowSharedBufferSource) => {
        const b = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, b);
        gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
        return b;
      };
      shapes = m.shapes.map((shape) => ({ at: load(shape.at), ink: load(shape.ink) }));
      if (first) count = m.shapes[0].at.length / 4;
      paper = m.paper;
      link(1, shapes[from].at, false);
      link(2, shapes[to].at, false);
      link(3, shapes[from].ink, true);
      link(4, shapes[to].ink, true);
    } else {
      live = false;
      cancelAnimationFrame(raf);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    }
  };
}
