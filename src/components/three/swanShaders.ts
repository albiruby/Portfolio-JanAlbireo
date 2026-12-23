import { FINE, ROUGH } from "./swan";

/** Which tiles of the final picture are finished. Everything on the stage asks the same question. */
const TILES = /* glsl */ `
uniform vec2 uRes;
uniform float uTiles;
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
/* x: 0 waiting to 1 finished. y: 1 while the tile is being worked on. */
vec2 tileState() {
  if (uTiles <= 0.0) return vec2(0.0);
  float rows = uRes.x > uRes.y ? 6.0 : 9.0;
  float side = uRes.y / rows;
  vec2 tile = (floor(gl_FragCoord.xy / side) + 0.5) * side;
  vec2 off = (tile - uRes * 0.5) / uRes.y;
  float order = length(off) / length(vec2(uRes.x / uRes.y, 1.0) * 0.5) * 0.9 + (atan(off.y, off.x) / 6.2832 + 0.5) * 0.06;
  float s = (uTiles * 1.12 - order) / 0.09;
  return vec2(step(0.0, s), step(0.0, s) * step(s, 1.0));
}
vec3 tileEdge(vec3 c, float working, vec3 accent) {
  float side = uRes.y / (uRes.x > uRes.y ? 6.0 : 9.0);
  vec2 q = fract(gl_FragCoord.xy / side) * side;
  vec2 near = min(q, side - q);
  float edge = step(min(near.x, near.y), 2.0) * step(max(near.x, near.y), side * 0.22);
  c *= 1.0 + working * (hash(gl_FragCoord.xy + uTiles * 91.0) - 0.5) * 0.9;
  return mix(c, accent, edge * working);
}
`;

const COLORS = /* glsl */ `
const vec3 GOLD = vec3(0.914, 0.706, 0.298);
const vec3 STAR_GOLD = vec3(1.0, 0.85, 0.62);
const vec3 STAR_BLUE = vec3(0.42, 0.6, 1.0);
const vec3 WATER = vec3(0.045, 0.075, 0.12);
`;

export const swanVertex = /* glsl */ `
uniform sampler2D uRings;
uniform float uSquare, uSmooth, uFlat, uMirror, uTime;
uniform vec3 uLengths;
varying vec3 vView, vWorld, vNormal2;
varying vec3 vAt;
varying vec2 vArc;

const float FINE = ${FINE}.0;
const float ROUGH = ${ROUGH}.0;

vec4 ring(float r, float part, int row) {
  return texelFetch(uRings, ivec2(int(r + 0.5), int(part + 0.5) * 3 + row), 0);
}
/* A point on ring r at angle a, counted in turns from the belly. */
vec3 spot(float r, float a, float part) {
  float t = a * 6.2831853;
  vec2 q = vec2(sin(t), -cos(t));
  q = mix(q, q / max(abs(q.x), abs(q.y)), uSquare);
  return ring(r, part, 0).xyz + ring(r, part, 1).xyz * q.y + ring(r, part, 2).xyz * q.x;
}
vec3 rough(float r, float a, float part) {
  float r0 = floor(r / FINE) * FINE;
  float a0 = floor(a * ROUGH) / ROUGH;
  float fr = (r - r0) / FINE;
  float fa = (a - a0) * ROUGH;
  float r1 = fr > 0.0 ? r0 + FINE : r0;
  float a1 = a0 + 1.0 / ROUGH;
  return mix(mix(spot(r0, a0, part), spot(r0, a1, part), fa), mix(spot(r1, a0, part), spot(r1, a1, part), fa), fr);
}

void main() {
  float r = position.x;
  float a = position.y;
  float part = position.z;
  float last = (part < 0.5 ? 17.0 : 8.0) * FINE;
  vec3 p = spot(r, a, part);
  vec3 along = spot(min(r + 1.0, last), a, part) - spot(max(r - 1.0, 0.0), a, part);
  vec3 around = spot(r, a + 0.01, part) - spot(r, a - 0.01, part);
  vec3 n = cross(around, along);
  n = length(n) > 1e-7 ? normalize(n) : normalize(r < last * 0.5 ? -along : along);
  if (uSmooth < 1.0) p = mix(rough(r, a, part), p, uSmooth);

  float arc = ring(r, part, 0).w;
  float wide = ring(r, part, 1).w;
  vArc = vec2(arc, (a - 0.5) * wide);
  if (uFlat > 0.0) {
    float whole = part < 0.5 ? uLengths.x : uLengths.y;
    vec2 at = part < 0.5 ? vec2(-0.75, 1.25) : vec2(2.05, part < 1.5 ? 1.95 : 0.55);
    vec3 sheet = vec3(at + vec2(arc - whole * 0.5, (a - 0.5) * wide) * 0.52, 0.0);
    // The seam side opens first and the back follows.
    float k = smoothstep(0.0, 1.0, clamp(uFlat * 1.5 - (0.5 - abs(a - 0.5)), 0.0, 1.0));
    p = mix(p, sheet, k);
    p.z += sin(k * 3.14159) * 0.5;
    n = normalize(mix(n, vec3(0.0, 0.0, 1.0), k) + vec3(0.0, 0.0, 1e-4));
  }
  if (uMirror > 0.5) {
    p.y = -p.y;
    n.y = -n.y;
    p.x += sin(p.y * 16.0 + uTime * 1.8) * 0.02 * min(1.0, -p.y * 2.0);
  }
  vAt = vec3(r / FINE, a, part);
  vWorld = p;
  vec4 view = viewMatrix * vec4(p, 1.0);
  vView = view.xyz;
  vNormal2 = (viewMatrix * vec4(n, 0.0)).xyz;
  gl_Position = projectionMatrix * view;
}
`;

export const swanFragment = /* glsl */ `
uniform float uWire, uFine, uSculpt, uChecker, uPaint, uSeam, uWeights, uBone, uSmooth, uMirror, uWork, uKey, uFill, uRim;
uniform vec3 uHot, uBrush;
uniform float uBrushOn;
varying vec3 vView, vWorld, vNormal2;
varying vec3 vAt;
varying vec2 vArc;
${COLORS}
${TILES}

float lines(float v, float wide) {
  float f = fwidth(v);
  float d = abs(fract(v - 0.5) - 0.5);
  return 1.0 - smoothstep(f * (wide - 0.6), f * (wide + 0.6), d);
}
/* Rows of overlapping feathers, their tips towards the tail. */
float feathers(vec2 p) {
  float column = floor(p.y);
  float y = fract(p.y) - 0.5;
  float x = p.x + mod(column, 2.0) * 0.5 - 1.6 * y * y;
  float f = 1.0 - fract(x);
  return f * 0.8 + 0.2 * smoothstep(0.1, 0.0, abs(y)) + 0.05 * sin((p.x + abs(y) * 1.5) * 42.0);
}
float relief(float part, float c) {
  if (part < 0.5) {
    float small = smoothstep(6.0, 8.5, c);
    float body = feathers(vArc * vec2(4.2, 4.6));
    float neck = feathers(vArc * vec2(9.0, 11.0));
    float beak = smoothstep(13.6, 13.8, c);
    return mix(body * 0.55 + 0.4, neck * 0.1 + 0.85, small) * (1.0 - beak) + beak * 0.25;
  }
  // Short feathers cover the shoulder, long ones run out to the tip.
  float around = abs(vAt.y - 0.5) * 2.0;
  float covert = feathers(vec2(-vArc.x * 4.4, vArc.y * 5.0));
  float across = around * 7.0 + vArc.x * 0.55;
  float flight = (1.0 - fract(across)) * 0.95 + 0.05 * sin(vArc.x * 60.0 + across * 20.0);
  return mix(covert, flight, smoothstep(3.0, 3.5, c + 0.35 * sin(around * 22.0)));
}
/* How far a brush has got: it sweeps from one end to the other with a ragged edge. */
float swept(float front, float at) {
  float edge = at + 0.035 * sin(vArc.y * 9.0) + 0.02 * sin(vArc.y * 23.0 + 1.0);
  return smoothstep(0.0, 0.05, front - edge);
}
vec3 heat(float w) {
  return clamp(vec3(w * 3.0 - 1.1, w < 0.6 ? w * 2.0 : (1.0 - w) * 2.4, 0.95 - w * 2.0), 0.03, 0.92);
}

void main() {
  float part = floor(vAt.z + 0.5);
  float c = vAt.x;
  vec2 tile = tileState();
  float done = tile.x;
  if (uMirror > 0.5 && (done < 0.5 || vWorld.y > 0.0)) discard;
  if (uMirror < 0.5 && done > 0.5 && vWorld.y < 0.0) discard;

  float side = gl_FrontFacing ? 1.0 : -1.0;
  vec3 dx = dFdx(vView);
  vec3 dy = dFdy(vView);
  vec3 flatN = normalize(cross(dx, dy));
  vec3 n = normalize(vNormal2);
  n *= dot(n, flatN) < 0.0 ? -1.0 : 1.0;
  n = normalize(mix(flatN, n, smoothstep(0.2, 1.0, uSmooth)));

  // The brush starts at the tail. Wings are done together with the back.
  float along = part < 0.5 ? c / 17.0 : 0.08 + 0.36 * (1.0 - c / 8.0);
  float carved = swept(uSculpt, along);
  float h = relief(part, c);
  float depth = 0.028 * carved;
  if (depth > 0.0) {
    float fade = clamp(1.4 - fwidth(vArc.x) * 26.0, 0.0, 1.0);
    vec3 r1 = cross(dy, n);
    vec3 r2 = cross(n, dx);
    float det = dot(dx, r1);
    vec3 slope = sign(det) * (clamp(dFdx(h), -0.35, 0.35) * r1 + clamp(dFdy(h), -0.35, 0.35) * r2);
    n = normalize(abs(det) * n - depth * fade * slope + n * 1e-9);
  }

  // What the surface is made of
  vec3 clay = vec3(0.70, 0.66, 0.61);
  vec3 skin = mix(clay, vec3(0.62, 0.62, 0.63), smoothstep(0.0, 1.0, uChecker));
  float check = mod(floor(vArc.x * 4.0) + floor(vArc.y * 4.0 + 64.0), 2.0);
  vec3 checks = mix(vec3(0.30, 0.31, 0.34), vec3(0.80, 0.80, 0.79), check);
  skin = mix(skin, checks, uChecker);
  float painted = swept(uPaint, 1.0 - (part < 0.5 ? c / 17.0 : along));
  vec3 coat = mix(vec3(0.78, 0.81, 0.86), vec3(0.985, 0.98, 0.965), smoothstep(0.02, 0.5, h));
  float gloss = 0.0;
  if (part < 0.5) {
    coat = mix(coat, vec3(0.95, 0.88, 0.76), smoothstep(8.0, 12.5, c) * 0.55);
    float up = abs(vAt.y - 0.5) * 2.0;
    float mask = smoothstep(13.25, 13.34, c - 0.55 * smoothstep(0.55, 0.0, abs(up - 0.42)) * -0.6);
    float beak = smoothstep(13.86, 13.92, c + 0.12 * sin(up * 6.0));
    coat = mix(coat, vec3(0.055, 0.055, 0.065), mask);
    coat = mix(coat, vec3(0.90, 0.42, 0.14), beak);
    coat = mix(coat, vec3(0.09, 0.07, 0.07), smoothstep(15.8, 15.95, c));
    vec2 eye = vec2((c - 12.95) * 0.28, (up - 0.38) * 0.46);
    float e = length(eye);
    coat = mix(coat, vec3(0.04, 0.035, 0.04), smoothstep(0.036, 0.031, e));
    coat = mix(coat, vec3(1.0), smoothstep(0.011, 0.007, length(eye - vec2(0.010, -0.013))));
    gloss = max(mask, smoothstep(0.036, 0.031, e)) * 0.7;
  }
  skin = mix(skin, coat, painted);
  gloss *= painted;
  if (uWeights > 0.0) {
    float w = part < 0.5 ? exp(-pow((c - uBone) / 1.5, 2.0)) : exp(-pow((c + 9.0 - uBone) / 1.5, 2.0)) * step(8.5, uBone);
    skin = mix(skin, heat(w), uWeights * 0.88);
  }

  // Light
  vec3 eyeDir = normalize(-vView);
  vec3 up3 = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);
  vec3 keyDir = normalize((viewMatrix * vec4(0.55, 0.75, 0.75, 0.0)).xyz);
  vec3 fillDir = normalize((viewMatrix * vec4(-0.9, 0.35, 0.6, 0.0)).xyz);
  vec3 rimDir = normalize((viewMatrix * vec4(-0.55, 0.45, -0.9, 0.0)).xyz);
  float sky = dot(n, up3) * 0.5 + 0.5;
  float hold = 0.72 + 0.28 * smoothstep(0.0, 0.6, h * carved + 1.0 - carved);
  float soft = max(0.0, dot(n, normalize(vec3(-0.35, 0.6, 0.8))));
  float shine = pow(max(0.0, dot(reflect(-normalize(vec3(-0.35, 0.6, 0.8)), n), eyeDir)), 24.0);
  vec3 work = skin * (0.34 + 0.2 * sky + 0.62 * soft) * hold + shine * (0.06 + gloss * 0.5);
  float key = max(0.0, (dot(n, keyDir) + 0.25) / 1.25);
  float fill = max(0.0, dot(n, fillDir) * 0.6 + 0.4);
  float rim = pow(1.0 - max(0.0, dot(n, eyeDir)), 2.4) * smoothstep(-0.2, 0.7, dot(n, rimDir)) * 1.6 + max(0.0, dot(n, rimDir)) * 0.35;
  float glint = pow(max(0.0, dot(reflect(-keyDir, n), eyeDir)), 40.0);
  vec3 lit = skin * hold * (0.035 + STAR_GOLD * key * 0.98 * uKey + vec3(0.42, 0.5, 0.68) * fill * 0.4 * uFill)
    + STAR_BLUE * rim * 0.95 * uRim + STAR_GOLD * glint * (0.05 + gloss) * uKey;
  vec3 color = mix(lit, work, uWork);

  // The finished picture adds light bounced from the water and sky.
  if (done > 0.5) {
    float low = smoothstep(0.75, 0.0, vWorld.y);
    vec3 beauty = lit + skin * hold * (vec3(0.17, 0.19, 0.25) * sky + vec3(0.05, 0.08, 0.13) * (1.0 - sky));
    beauty *= 1.0 - low * 0.34;
    beauty = beauty / (1.0 + max(0.0, max(beauty.r, max(beauty.g, beauty.b)) - 0.9) * 0.6);
    if (uMirror > 0.5) beauty = mix(beauty * vec3(0.50, 0.58, 0.72), WATER, clamp(0.28 - vWorld.y * 0.2, 0.0, 0.92));
    color = beauty;
  }

  // Marks an artist sees while working
  float mark = 1.0 - done;
  // The flat end of a box has no lines running to its middle.
  float end = step(1.0, c) * step(c, part < 0.5 ? 16.0 : 7.0);
  float cage = max(lines(c, 0.9), lines(vAt.y * ${ROUGH}.0, 0.9) * end);
  float net = max(lines(c * 4.0, 0.6), lines(vAt.y * ${ROUGH * 3}.0, 0.6));
  color = mix(color, vec3(0.09, 0.09, 0.10), max(cage * uWire * 0.85, net * uFine * 0.5) * mark);
  float hot = step(abs(part - uHot.x), 0.1) * step(uHot.y, c) * step(c, uHot.y + 1.0) * uHot.z;
  color = mix(color, GOLD, hot * 0.6 * mark);
  float seam = smoothstep(0.018, 0.008, min(vAt.y, 1.0 - vAt.y));
  color = mix(color, GOLD, seam * uSeam * mark);
  float reach = distance(vWorld, uBrush);
  float px = fwidth(reach) * 1.4;
  color = mix(color, GOLD, (1.0 - smoothstep(px, px * 2.0, abs(reach - 0.34))) * uBrushOn * mark);
  color = tileEdge(color, tile.y, GOLD);
  gl_FragColor = vec4(color, 1.0);
}
`;

export const stageVertex = /* glsl */ `
varying vec2 vNdc;
void main() {
  vNdc = position.xy;
  gl_Position = vec4(position.xy, 1.0, 1.0);
}
`;

/** Everything behind the swan: the grid floor of the editor, or water and sky in the final picture. */
export const stageFragment = /* glsl */ `
uniform mat4 uUnproject;
uniform vec3 uEye;
uniform float uWork, uTime, uGrid;
varying vec2 vNdc;
${COLORS}
${TILES}

float grid(vec2 p, float size) {
  vec2 q = p / size;
  vec2 f = fwidth(q);
  vec2 d = abs(fract(q - 0.5) - 0.5);
  vec2 l = 1.0 - smoothstep(f * 0.4, f * 1.3, d);
  return max(l.x, l.y) * (1.0 - clamp(max(f.x, f.y) * 2.5, 0.0, 1.0));
}
vec3 sky(vec3 dir) {
  float up = max(0.0, dir.y);
  vec3 c = mix(vec3(0.20, 0.22, 0.31), vec3(0.04, 0.06, 0.12), smoothstep(0.0, 0.3, up));
  c += vec3(0.62, 0.33, 0.14) * exp(-up * 17.0) * 0.8;
  vec2 cell = floor(dir.xy / max(0.2, abs(dir.z)) * 34.0);
  vec2 at = fract(dir.xy / max(0.2, abs(dir.z)) * 34.0) - 0.5;
  float star = step(0.972, hash(cell)) * smoothstep(0.16, 0.02, length(at)) * smoothstep(0.05, 0.3, up);
  c += star * mix(STAR_GOLD, STAR_BLUE, step(0.5, hash(cell + 7.0))) * 0.8;
  return c;
}
void main() {
  vec4 far = uUnproject * vec4(vNdc, 1.0, 1.0);
  vec3 dir = normalize(far.xyz / far.w - uEye);
  vec3 editor = mix(vec3(0.075, 0.078, 0.09), vec3(0.150, 0.150, 0.158), uWork) * (1.0 + 0.12 * vNdc.y);
  if (dir.y < 0.0) {
    vec3 p = uEye + dir * ((-0.28 - uEye.y) / dir.y);
    float dim = exp(-dot(p.xz, p.xz) * 0.012);
    editor += (grid(p.xz, 1.0) * 0.075 + grid(p.xz, 5.0) * 0.05) * dim * uGrid * mix(0.6, 1.0, uWork);
  }
  vec3 color = editor;
  vec2 tile = tileState();
  if (tile.x > 0.5) {
    if (dir.y >= 0.0) color = sky(dir);
    else {
      vec3 p = uEye + dir * (-uEye.y / dir.y);
      float away = length(p.xz - uEye.xz);
      float calm = 1.0 / (1.0 + away * 0.14);
      float d = length(p.xz - vec2(0.0, 0.0));
      vec3 n = vec3(0.0, 1.0, 0.0);
      n.x += calm * (0.05 * sin(p.x * 3.1 + p.z * 1.7 + uTime * 0.9) + 0.03 * sin(p.x * 7.3 - p.z * 5.1 - uTime * 1.3));
      n.z += calm * (0.06 * sin(p.z * 4.3 - p.x * 1.1 + uTime * 0.7) + 0.03 * sin(p.z * 9.1 + p.x * 3.3 + uTime * 1.6));
      // Rings spread out from the bird.
      n.xz += normalize(p.xz + 1e-4) * 0.09 * sin(d * 7.0 - uTime * 2.4) * exp(-abs(d - 2.4) * 0.55);
      n = normalize(n);
      vec3 back = reflect(dir, n);
      back.y = abs(back.y);
      float fresnel = 0.06 + 0.94 * pow(1.0 - max(0.0, dot(-dir, n)), 4.0);
      color = mix(WATER, sky(back), fresnel);
      color += STAR_GOLD * pow(max(0.0, dot(back, normalize(vec3(0.55, 0.32, -0.75)))), 160.0) * 0.9;
      color += STAR_BLUE * pow(max(0.0, dot(back, normalize(vec3(-0.5, 0.28, -0.8)))), 220.0) * 0.7;
      color = mix(color, vec3(0.20, 0.22, 0.31) + vec3(0.62, 0.33, 0.14) * 0.8, smoothstep(16.0, 110.0, away) * 0.85);
    }
    color *= 1.0 - 0.26 * dot(vNdc, vNdc) * 0.5;
  }
  gl_FragColor = vec4(tileEdge(color, tile.y, GOLD), 1.0);
}
`;
