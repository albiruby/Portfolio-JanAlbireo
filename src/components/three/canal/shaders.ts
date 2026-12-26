/*
 * The materials of the canal town, rewritten from its Blender node trees for the browser. Part numbers
 * follow model.ts. Lengths are metres, +x is east, +z is south (Blender's -y), y is up.
 */
import { PARTS } from "./model";

/** Noise, time, light: used by both stages of nearly every program. */
export const COMMON = /* glsl */ `
${PARTS.map((p, i) => `#define P_${p} ${i}`).join("\n")}
uniform sampler2D uNoise, uGround, uGlow;
uniform vec4 uMap; // where the ground map starts (Blender x, y), its size, height of the water
uniform float uTime, uNight, uClay, uBuild, uClip;
uniform vec3 uSunDir, uSunCol, uAmbient, uBounce, uEye;
uniform vec3 uSky[6]; // horizon, middle, top: away from the sun and towards it
uniform vec3 uGlowSky;
uniform vec4 uAir; // thickness, start, thickness of the low mist, light in it
vec4 noise(vec2 p){ return texture(uNoise, p); }
float hash(vec2 p){ p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
vec3 lin(vec3 c){ return c * (c * (c * .305306 + .682171) + .012523); }
vec3 hex(float r, float g, float b){ return lin(vec3(r, g, b) / 255.); }
vec2 mapUv(vec2 p){ return (vec2(p.x, -p.y) - uMap.xy) / uMap.z; }
`;

/** Sun, sky, lanterns and air. */
export const LIGHT = /* glsl */ `
uniform float uTaps;
uniform highp sampler2DShadow uShadow;
uniform mat4 uShadowMat;
uniform vec3 uShadowPx;

float grain(){ return fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))); }
float shadowAt(vec3 p, vec3 n){
  vec3 q = (uShadowMat * vec4(p + n * uShadowPx.y * 1.7 + uSunDir * uShadowPx.y, 1.)).xyz;
  if (any(lessThan(q, vec3(0.))) || any(greaterThan(q, vec3(1.)))) return 1.;
  float a = grain() * 6.2832, s = 0.;
  for (float i = 0.; i < uTaps; i++) {
    float r = sqrt((i + .5) / uTaps) * uShadowPx.z, t = i * 2.39996 + a;
    s += texture(uShadow, vec3(q.xy + vec2(cos(t), sin(t)) * r * uShadowPx.x, q.z));
  }
  return s / uTaps;
}
// The gradient of the Blender world: three bands, warmer towards the sun
vec3 skyAt(vec3 v){
  float up = max(v.y, 0.);
  float toward = dot(normalize(v.xz + 1e-5), normalize(uSunDir.xz + 1e-5));
  float t = smoothstep(-.55, 1., toward);
  vec3 c = mix(mix(uSky[0], uSky[1], t), mix(uSky[2], uSky[3], t), smoothstep(0., .055, up));
  c = mix(c, mix(uSky[4], uSky[5], t), smoothstep(.03, .30, up));
  float g = max(dot(v, uSunDir), 0.);
  return c + uGlowSky * min(1., pow(g, 7.) * .55 + pow(g, 60.) * .9);
}
vec3 airAt(vec3 c, vec3 p){
  vec3 v = p - uEye;
  float d = length(v);
  vec3 u = v / max(d, .001);
  float f = (1. - exp(-max(0., d - uAir.y) * uAir.x)) * .96;
  c = mix(c, skyAt(normalize(vec3(u.x, .012, u.z))), f);
  // the thin warm air over the roofs, brighter when one looks towards the sun
  float low = 1. - exp(-d * uAir.z * exp(-max(min(p.y, uEye.y), 0.) * .045));
  float g = max(dot(u, uSunDir), 0.);
  return mix(c, uSunCol * uAir.w * (.22 + 1.1 * g * g * g) + uSky[2] * .35, low);
}
vec3 lampAt(vec3 p, vec3 n){
  vec4 g = texture(uGlow, mapUv(p.xz));
  vec3 l = normalize(vec3(g.g, g.r * .45 + 1e-4, g.b));
  float y = max(0., abs(p.y - 2.2) - 1.8);
  return vec3(1., .50, .17) * g.r * (.35 + .65 * max(dot(n, l), 0.)) * exp(-y * .42) * (.10 + 1.25 * uNight);
}
vec3 lightAt(vec3 p, vec3 n, float ao, float thin){
  float d = dot(n, uSunDir);
  float front = mix(max(d, 0.), .28 + .5 * max(d, 0.) + .42 * max(-d, 0.), thin);
  float s = front > .001 ? shadowAt(p, n) : 0.;
  vec3 sky = mix(uBounce, uAmbient, n.y * .5 + .5);
  return uSunCol * front * s * mix(.7, 1., ao) + (sky + lampAt(p, n)) * ao;
}
vec3 gleamAt(vec3 p, vec3 n, vec3 v, float rough, float shade){
  vec3 h = normalize(uSunDir - v);
  float k = 2. / (rough * rough * rough * rough) - 2.;
  return uSunCol * pow(max(dot(n, h), 0.), k) * (k + 8.) * .04 * max(dot(n, uSunDir), 0.) * shade;
}
// CAUSTICS: two nets of light slide over each other and burn where they cross
vec3 causticsAt(vec3 p){
  float deep = uMap.w - p.y;
  if (deep < -.02) return vec3(0.);
  vec2 q = p.xz + (noise(p.xz * .11 + uTime * .006).rg - .5) * 1.1;
  float a = noise(q * .20 + uTime * vec2(.0061, .0035)).a, b = noise(q * vec2(.27, .23) - uTime * vec2(.0052, .0044) + .37).a;
  float c = pow(1. - smoothstep(0., .30, a), 3.) + pow(1. - smoothstep(0., .28, b), 3.) + pow(1. - smoothstep(0., .5, a + b), 2.) * 1.1;
  return vec3(1., .86, .58) * c * smoothstep(-.02, .12, deep) * (1. - smoothstep(.5, 1.5, deep));
}
`;

/** Builds a batch: still meshes have one instance at the origin. DEPTH is the version that throws shadows. */
export const OBJECT_VERT = /* glsl */ `
in vec4 aPlace; in vec2 aMore; in vec4 aNormal; in vec4 aPaint;
in vec4 iWhere; in vec3 iSize; in vec4 iTurn; in vec4 iTone;
uniform float uScale, uUv, uPart, uSway, uAlone;
uniform vec4 uStage; // when it starts to appear, how long the wave takes, how long one piece takes, how it appears
out vec3 vPos, vNrm, vCol, vLocal;
out vec4 vInfo; // u, v, openness, chance
flat out int vPart;
#ifdef PANE
out vec3 vSeen, vRoom;
#endif
vec3 turn(vec3 v, vec4 q){ return v + 2. * cross(q.xyz, cross(q.xyz, v) + q.w * v); }
float bounce(float t){ float k = t - 1.; return 1. + 2.4 * k * k * k + 1.4 * k * k; }
void main(){
  vec3 p = aPlace.xyz * uScale, n = normalize(aNormal.xyz);
  vec4 q = normalize(iTurn);
  float part = floor(aPaint.a * 255. + .5), late = uAlone > .5 ? aMore.y : iWhere.w;
  vInfo = vec4(aPlace.w * uUv, aMore.x * uUv, max(aNormal.w, 0.), iTone.a);
#ifdef MASKED
  vInfo.w = fract(iTone.a + aMore.y);
#endif
#ifdef SIGN
  vInfo.w = aMore.y * 127.; late = min(1., length(aPlace.xz * uScale) / 110.);
#endif
  if (uPart >= 0.) {
    // a block: one cube for all, so its size makes its own texture coordinates
    part = uPart;
    vec3 s = p * iSize;
    vInfo.xy = abs(n.y) > .5 ? s.xz : abs(n.x) > .5 ? s.zy : s.xy;
    vInfo.z = iTone.a; vInfo.w = hash(iWhere.xz);
  }
  vPart = int(part);
  vLocal = p * iSize;
#ifdef FLAP
  float beat = sin(uTime * 23. + iTone.a * 40.) * min(1., iWhere.w);
  p.y += abs(p.x) * beat * .95; p.x *= 1. - .25 * abs(beat);
  late = 0.;
#endif
  float t = clamp((uBuild - uStage.x - late * uStage.y) / uStage.z, 0., 1.);
  float grow = uStage.w == 2. ? bounce(t) : 1.;
  vec3 w = turn(p * iSize * grow, q) + iWhere.xyz;
  float e = 1. - (1. - t) * (1. - t) * (1. - t);
  if (uStage.w == 0.) w.y = mix(min(w.y, -.2), w.y, e);
  if (uStage.w == 1.) w.y += (1. - e) * 11.;
  if (uSway > 0.) {
    // people breathe and shift their weight, leaves move in the wind
    if (uSway < 1.) { float h = max(w.y - .2, 0.); w.xz += vec2(sin(uTime * .9 + late * 900.), cos(uTime * .7 + late * 700.)) * h * h * .0045; }
    else { float h = max(p.y * iSize.y - .4, 0.); vec2 g = noise(w.xz * .006 + uTime * .012).rg - .5; w.xz += g * min(h, 4.) * .11 + sin(uTime * 2.6 + w.x * 1.7 + w.y * 2.) * .008 * min(h, 2.); }
  }
  n = turn(n / max(iSize, vec3(1e-3)) , q);
  if (part == float(P_BOAT_NONE)) n = n;
  vNrm = n; vPos = w;
  vec3 tone = lin(iTone.rgb);
  vCol = lin(aPaint.rgb) * (uPart >= 0. ? tone * 1.0 : tone);
#ifdef PANE
  vRoom = vec3(iSize.x, floor(iTone.a * 255. / 64.), iSize.y);
  vec4 back = vec4(-q.xyz, q.w);
  vSeen = turn(w - uEye, back); // in the pane's own axes: x along, y up, -z into the room
  vCol = tone; vInfo.w = fract(iTone.a * 255. / 64.);
#endif
  gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.);
  if (t <= 0.) gl_Position = vec4(0., 0., -9., 1.);
#ifdef LIFT
  gl_Position.z -= LIFT * gl_Position.w;
#endif
}`.replace("  if (part == float(P_BOAT_NONE)) n = n;\n", "");

export const OBJECT_DEPTH_FRAG = /* glsl */ `
in vec3 vPos, vNrm, vCol, vLocal; in vec4 vInfo; flat in int vPart;
#ifdef MASKED
uniform sampler2D uLeaves, uFoliage;
#endif
out vec4 outColor;
void main(){
  if (vPart == P_GLASS || vPart == P_BULB || vPart == P_STRING) discard;
#ifdef MASKED
  float a = vPart == P_LEAF ? texture(uLeaves, vInfo.xy).r : texture(uFoliage, vec2(vInfo.x, 1. - vInfo.y)).a;
  if (a < .5) discard;
#endif
  outColor = vec4(1.);
}`;

const RELIEF = /* glsl */ `
uniform highp sampler2DArray uRelief; // slope x, slope y, height, which stone
uniform float uFine; // 1 on machines that can look into the joints
// the axes of a texture on a surface, from how both change across the screen
mat3 frameAt(vec3 n, vec3 p, vec2 uv){
  vec3 a = dFdx(p), b = dFdy(p); vec2 c = dFdx(uv), d = dFdy(uv);
  vec3 x = cross(b, n), y = cross(n, a);
  vec3 t = x * c.x + y * d.x, u = x * c.y + y * d.y;
  float k = inversesqrt(max(max(dot(t, t), dot(u, u)), 1e-12));
  return mat3(t * k, u * k, n);
}
// PARALLAX: slides along the view until it meets the stones
vec4 stones(vec2 uv, float layer, vec3 v, float deep, float near){
  vec2 dx = dFdx(uv), dy = dFdy(uv);
  if (uFine > .5 && near > .01) {
    vec2 s = -v.xy / max(v.z, .25) * deep * near;
    float a = 1. - textureGrad(uRelief, vec3(uv, layer), dx, dy).b;
    vec2 q = uv - s * a * .5;
    a = mix(a, 1. - textureGrad(uRelief, vec3(q, layer), dx, dy).b, .6);
    q = uv - s * a * .75;
    a = mix(a, 1. - textureGrad(uRelief, vec3(q, layer), dx, dy).b, .6);
    uv -= s * a;
  }
  return textureGrad(uRelief, vec3(uv, layer), dx, dy);
}
vec3 bend(mat3 f, vec4 r, float k){ return normalize(f * vec3(-(r.xy * 2. - 1.) * k, 1.)); }
`;

export const OBJECT_FRAG = /* glsl */ `
in vec3 vPos, vNrm, vCol, vLocal; in vec4 vInfo; flat in int vPart;
uniform float uCut, uSlats, uBoard;
uniform sampler2D uSigns;
#ifdef MASKED
uniform sampler2D uLeaves, uFoliage;
#endif
out vec4 outColor;
${RELIEF}
void main(){
  if (vPos.y < uClip) discard;
  vec3 v = normalize(vPos - uEye), n = normalize(vNrm), c = vCol;
  float far = length(vPos - uEye), ao = vInfo.z, thin = 0., rough = .8, shine = .0;
  vec3 glow = vec3(0.);
#ifdef MASKED
  if (dot(n, v) > 0. && vPart == P_CARD) n = -n;
  if (vPart == P_LEAF) {
    vec4 l = texture(uLeaves, vInfo.xy);
    float a = l.r, w = fwidth(a);
    if (a < mix(.5, .34, smoothstep(40., 120., far))) discard;
    outColor.a = clamp((a - .5) / max(w, 1e-3) + .5, uCut, 1.);
    float k = fract(l.g * 3.7 + vInfo.w);
    c = mix(c * .38, c * 1.05, k) * (.7 + .5 * l.b) * mix(1., .62, smoothstep(40., 110., far));
    c = mix(c, hex(168., 154., 58.), smoothstep(.86, .95, k) * .5);
    thin = .85;
  } else {
    vec4 l = texture(uFoliage, vec2(vInfo.x, 1. - vInfo.y));
    if (l.a < .5) discard;
    outColor.a = 1.;
    vec3 k = lin(l.rgb);
    // petals are grey in the picture and take their colour from the bunch
    float petal = smoothstep(.16, .05, abs(k.r - k.b) + abs(k.g - k.b)) * step(vInfo.y, .5);
    c = mix(k * vec3(1., .86, .80) * (.75 + .5 * vInfo.w), k * c, petal);
    thin = .7;
  }
#else
  outColor.a = 1.;
  // where the noise is read: seen from above on floors, along the wall on walls
  vec3 g = abs(n);
  vec2 q = g.y > .6 ? vPos.xz : g.x > g.z ? vPos.zy : vPos.xy;
  vec4 big = noise(q * .055), med = noise(q * .27), fine = noise(q * 1.1);
  float f = fine.b;
  int part = vPart;
  if (part == P_PLASTER) {
    ao = mix(.66, 1., smoothstep(.1, .9, ao)); // a wall is two big triangles: a strong shade would show them
    vec3 base = c;
    c = mix(c, base * vec3(1.16, 1.13, 1.08), smoothstep(.38, .66, big.r) * .7);
    c = mix(c, base * vec3(.70, .62, .54), smoothstep(.52, .74, med.r) * .34);
    float streak = smoothstep(.50, .78, noise(vec2(vInfo.x * .30, vInfo.y * .02)).g);
    c = mix(c, hex(125., 106., 82.), streak * .20);
    c = mix(c, hex(127., 109., 83.), smoothstep(1.7, .1, vPos.y + (med.g - .5) * 2.) * .38);
    // where the render has fallen off, the old brick shows
    float bare = smoothstep(.73, .75, med.g * .72 + big.g * .20 + smoothstep(2.2, 0., vPos.y) * .15);
    if (bare > .01 && far < 90.) {
      vec4 r = texture(uRelief, vec3(vInfo.xy / vec2(2.6, 2.04), 3.));
      vec3 b = mix(hex(141., 82., 55.), hex(183., 122., 85.), r.a);
      b = mix(hex(164., 147., 122.), b, smoothstep(.15, .5, r.b));
      c = mix(c, b, bare); n = normalize(mix(n, bend(frameAt(n, vPos, vInfo.xy), r, .7), bare));
      ao *= 1. - .35 * bare * (1. - bare) * 4.;
    }
    c *= .92 + .16 * f;
    c = max(mix(vec3(dot(c, vec3(.3, .59, .11))), c, 1.2), 0.);
    n = normalize(n + (fine.rgg - .5).xyx * .10);
    rough = .9;
  } else if (part == P_STONE || part == P_DARKSTONE || part == P_FOUNTAIN || part == P_MARBLE) {
    c = mix(c * .80, c * 1.12, med.r * .6 + vInfo.w * .4);
    c = mix(c, c * mix(.5, 1.35, f), .55);
    c = mix(c, hex(95., 84., 68.), smoothstep(.52, .76, noise(vec2(q.x * .33, q.y * .06)).g) * .34);
    c = mix(c, hex(70., 59., 45.), smoothstep(.75, .1, ao) * .5);
    n = normalize(n + (fine.rgg - .5).xyx * .16);
    if (part == P_FOUNTAIN) {
      float wet = smoothstep(.44, .62, noise(vec2(q.x * .28, q.y * .035)).r);
      c *= mix(vec3(1.), vec3(.42, .43, .42), wet * .55); shine = wet * .5; rough = .35;
      // fluting and egg-and-dart, around the axis of the fountain
      float turns = atan(vPos.z, vPos.x) * 22., rim = 1. - smoothstep(.55, .75, g.y);
      n = normalize(n + normalize(vec3(-vPos.z, 0., vPos.x)) * cos(turns) * .34 * rim);
      c *= mix(1., .62 + .38 * smoothstep(.0, .5, abs(sin(turns))), rim);
    }
    if (part == P_MARBLE) { shine = .25; rough = .3; }
  } else if (part == P_BRIDGE || part == P_QUAY || part == P_HOUSESTONE) {
    vec2 size = part == P_QUAY ? vec2(4.32, 2.88) : part == P_BRIDGE ? vec2(3.48, 2.4) : vec2(3.12, 2.24);
    mat3 fr = frameAt(n, vPos, vInfo.xy);
    vec4 r = stones(vInfo.xy / size, 2., -v * fr, .02, 1. - smoothstep(6., 16., far));
    c = mix(c * .72, c * 1.15, r.a);
    c = mix(c, c * mix(.45, 1.4, f), .5);
    c = mix(hex(66., 56., 45.), c, smoothstep(.12, .5, r.b));
    c = mix(c, hex(90., 78., 62.), smoothstep(.52, .78, big.r) * .4);
    n = bend(fr, r, part == P_QUAY ? 1.1 : .8);
    ao *= mix(.6, 1., smoothstep(.1, .6, r.b));
    if (part == P_QUAY) {
      float low = smoothstep(-1.05, -1.75, vPos.y + (big.g - .5));
      float moss = clamp(low * smoothstep(.32, .58, f) + smoothstep(.6, .8, big.g) * .5 * smoothstep(.45, .65, f), 0., 1.);
      c = mix(c, mix(hex(44., 58., 24.), hex(95., 112., 48.), f), moss * .85);
      float wet = smoothstep(-1.22, -1.5, vPos.y + (big.r - .5) * .3);
      c *= mix(vec3(1.), vec3(.35, .37, .36), wet); shine = wet * .4; rough = .3;
    }
  } else if (part == P_ROOF) {
    mat3 fr = frameAt(n, vPos, vInfo.xy);
    vec4 r = stones(vInfo.xy / vec2(3.24, 3.2), 4., -v * fr, .035, 1. - smoothstep(14., 40., far));
    // ten clays, one for each tile
    float k = r.a;
    vec3 a = mix(hex(134., 71., 48.), hex(185., 109., 66.), smoothstep(0., .35, k)); a = mix(a, hex(201., 145., 91.), smoothstep(.4, .75, k)); a = mix(a, hex(215., 176., 128.), smoothstep(.82, 1., k));
    c = mix(a, c, .4) * mix(.5, .86, med.r) * vec3(1.06, .82, .68);
    c = mix(c, hex(91., 70., 54.), smoothstep(.55, .74, med.g * .6 + big.r * .4) * .55);
    c = mix(c, mix(hex(140., 133., 88.), hex(201., 185., 140.), f), smoothstep(.60, .67, f * .45 + big.g * .55) * .5);
    float gap = smoothstep(.12, .62, r.b);
    c *= mix(.10, 1.06, gap); ao *= mix(.35, 1., gap);
    n = bend(fr, r, 3.2);
  } else if (part == P_TERRACOTTA) {
    c *= mix(.62, 1.1, med.r); c = mix(c, hex(91., 70., 54.), smoothstep(.55, .74, med.g) * .4);
  } else if (part == P_WOOD || part == P_PAINT) {
    vec3 l = vLocal; float along = max(abs(l.x), abs(l.z)) > l.y ? l.y : l.x;
    float grainy = noise(vec2(l.x + l.z * .7, l.y * .12) * vec2(.9, .5)).g * .6 + noise(vec2(l.x * .1, l.z + l.y)).b * .4;
    if (part == P_WOOD) c *= mix(.6, 1.45, grainy);
    else { vec3 bare = mix(hex(122., 90., 60.), hex(168., 133., 96.), grainy); c = mix(c * mix(.72, 1.12, grainy), bare, smoothstep(.62, .74, grainy * .5 + med.g * .5) * .55); }
    if (uSlats > .5 && abs(vLocal.x) > .045 && g.y < .6) {
      // a shutter seen from afar is a board with its slats drawn on
      float s = fract(vLocal.y / .062); c *= mix(.38, 1.05, smoothstep(0., .55, s)); n = normalize(n + vec3(0., .5 * (1. - s), 0.));
    }
    rough = .55; shine = .06;
  } else if (part == P_IRON || part == P_DARK) {
    c = mix(c, hex(92., 58., 36.), smoothstep(.60, .74, f) * .6); shine = .22; rough = .42;
  } else if (part == P_BRASS) {
    c = mix(c, hex(92., 90., 60.), smoothstep(.50, .70, f) * .7); shine = .7; rough = .3;
  } else if (part == P_AWNING) {
    float s = abs(fract(vInfo.x / .42) * 2. - 1.), w = fwidth(vInfo.x / .42) * 2. + .02;
    c = mix(c, hex(239., 226., 198.), 1. - smoothstep(.5 - w, .5 + w, s));
    c = mix(c, hex(160., 141., 108.), smoothstep(.5, .75, med.r) * .3);
    thin = .75;
  } else if (part == P_CLOTH) {
    c *= mix(.78, 1.2, med.r * .5 + f * .5); n = normalize(n + (med.rgg - .5).xyx * .3); thin = .12;
  } else if (part == P_SKIN) { thin = .25; shine = .03; rough = .5;
  } else if (part == P_TINT || part == P_GLAZE) {
    c *= mix(.8, 1.2, noise((vLocal.xy + vLocal.z) * .9).r); shine = part == P_GLAZE ? .3 : .08; rough = .3;
  } else if (part == P_BARK) { c *= mix(.45, 1.5, noise(vec2(vLocal.x + vLocal.z, vLocal.y * .2) * .8).g);
  } else if (part == P_BED) {
    vec4 r = texture(uRelief, vec3((mat2(.87, .5, -.5, .87) * vPos.xz) / vec2(1.9, 1.5), 0.));
    c *= mix(.82, 1.12, r.a) * mix(.86, 1., smoothstep(.1, .5, r.b)) * mix(.6, 1.3, fine.r); c = mix(c, hex(85., 96., 47.), smoothstep(.5, .7, med.g) * .5);
    ao = .75;
  } else if (part == P_BULB || part == P_STRING || part == P_GLASS) {
    float flick = 1. + .05 * sin(uTime * 9. + vInfo.w * 90.) * sin(uTime * 5.3 + vInfo.w * 40.);
    glow = part == P_GLASS ? vec3(1., .56, .20) * mix(3.4, 3.2, uNight) : part == P_BULB ? vec3(1., .60, .24) * 9. : vec3(1., .52, .16) * mix(3.2, 6., uNight);
    glow *= flick; c = vec3(.02);
    // the flame stands in the middle: hot there, amber towards the edges of the glass
    if (part == P_GLASS) { float m = pow(abs(dot(n, normalize(vec3(v.x, 0., v.z)))), 6.); glow = mix(vec3(1., .42, .11) * .9, vec3(1., .66, .30) * 5., m * .85) * flick * mix(1., 1.5, uNight); }
  } else if (part == P_SOIL) c *= mix(.5, 1.4, f);
  else if (part == P_DECAL) {
    vec4 t = texture(uSigns, (vec2(uBoard * 256., 500.) + 3. + clamp(vec2(vInfo.x, 1. - vInfo.y), 0., 1.) * vec2(250., 378.)) / 1024.);
    c = mix(hex(38., 36., 34.), lin(t.rgb), t.a);
  }
#endif
  if (uClay > .5) { c = mix(vec3(.50, .47, .44), vec3(.60, .57, .53), ao); glow *= .25; shine = 0.; thin *= .5; }
  vec3 l = lightAt(vPos, n, ao, thin);
  if (vPos.y < uMap.w + .02 && uClay < .5) l += causticsAt(vPos) * uSunCol * max(uSunDir.y, 0.) * 2.4;
  vec3 col = c * l + glow;
  if (thin > .3) col += c * vec3(.5, .42, .1) * uSunCol * pow(max(dot(v, uSunDir), 0.), 3.) * .35 * ao;
  if (shine > .01) {
    vec3 r = reflect(v, n);
    float fr = .05 + .95 * pow(1. - max(dot(-v, n), 0.), 5.);
    vec3 tint = vPart == P_BRASS ? c * 2. : vec3(1.);
    col += skyAt(r) * tint * shine * mix(fr, 1., vPart == P_BRASS ? .5 : .0) * ao + gleamAt(vPos, n, v, rough, ao * .6) * shine * tint;
  }
  outColor.rgb = airAt(col, vPos);
}`;

/** INTERIOR MAPPING: one flat pane per window. The room behind it, with its furniture, is worked out per pixel. */
export const PANE_FRAG = /* glsl */ `
in vec3 vPos, vNrm, vCol, vLocal, vSeen, vRoom; in vec4 vInfo; flat in int vPart;
uniform sampler2D uRooms; uniform float uPaneMax;
out vec4 outColor;
vec4 room(float u, float v, float type, float row){
  vec2 q = vec2((clamp(u, 0., 1.) * .994 + .003 + type) * .25, clamp(v, .004, .996) * .5 + row);
  return textureLod(uRooms, vec2(q.x, 1. - q.y), 0.);
}
void main(){
  if (vPos.y < uClip) discard;
  float W = vRoom.x, type = vRoom.y, Hh = vRoom.z;
  vec3 seen = normalize(vSeen);
  float dx = seen.x, dy = max(-seen.z, .02), dz = seen.y;
  float px = vLocal.x, pz = vLocal.y;
  float rw = max(W * .5 + .55, 1.35), zf = -.75, zc = Hh + .45, deep = 2.9;
  float sx = dx < 0. ? -1. : 1., sz = dz < 0. ? -1. : 1.;
  float tx = (sx * rw - px) / (dx + sx * 1e-4), tz = ((dz > 0. ? zc : zf) - pz) / (dz + sz * 1e-4), ty = deep / dy;
  float t = min(min(tx, tz), ty);
  vec3 h = vec3(px + dx * t, dy * t, pz + dz * t);
  float H = zc - zf, vb = (h.z - zf) / H;
  vec3 c;
  if (ty <= min(tx, tz)) c = lin(room(h.x / (rw * 2.) + .5, vb, type, .5).rgb);
  else if (tx < tz) c = lin(room(h.y / deep, vb, type, .5).rgb) * vec3(.62, .56, .50);
  else c = dz > 0. ? hex(217., 189., 142.) : mix(hex(59., 36., 20.), hex(154., 102., 56.), smoothstep(.04, .10, abs(fract(h.x / .18) - .5) * .18) * .4 + .6);
  vec3 l = h - vec3(0., deep * .55, zc - .35);
  c /= .42 + .5 * dot(l, l);
  float tm = deep * .42 / dy, mx = px + dx * tm, vm = (pz + dz * tm - zf) / H;
  if (tm < t && vm > 0. && vm < 1. && Hh > .9) { vec4 m = room(mx / (rw * 2.) + .5, vm, type, 0.); c = mix(c, lin(m.rgb) * vec3(.85, .8, .74), step(.5, m.a)); }
  float tl = deep * .55 / dy; vec2 lamp = vec2(px + dx * tl, pz + dz * tl - (zc - .42));
  c += vec3(1., .72, .36) * exp(-dot(lamp, lamp) * 90.) * 5.;
  float dirt = smoothstep(.45, .8, noise(vec2(px, pz) * .3 + vInfo.w).r);
  // shops stay lit; in the houses some people go to bed
  float shop = step(1.6, W * Hh), awake = shop > .5 ? 1. : smoothstep(.15, .25, vInfo.w + .35 * (1. - uNight));
  vec3 col = c * vCol * vec3(1., .80, .56) * uPaneMax * mix(1., .8, dirt) * 1.2 * mix(1., .72, uNight) * mix(.06, 1., awake);
  vec3 v = normalize(vPos - uEye), n = normalize(vNrm);
  if (dot(n, v) > 0.) n = -n;
  float f = clamp((.04 + .96 * pow(1. - max(dot(-v, n), 0.), 5.)) * 1.15 + .02, 0., 1.);
  col = mix(col, skyAt(reflect(v, n)) * .95, f) + gleamAt(vPos, n, v, .16, .5);
  if (uClay > .5) col = vec3(.34, .32, .30) * lightAt(vPos, n, .7, 0.);
  outColor = vec4(airAt(col, vPos), 1.);
}`;

/** Painted signs and stains on the walls. */
export const SIGN_FRAG = /* glsl */ `
in vec3 vPos, vNrm, vCol, vLocal; in vec4 vInfo; flat in int vPart;
uniform sampler2D uSigns;
out vec4 outColor;
void main(){
  if (vPos.y < uClip) discard;
  int k = int(vInfo.w + .5);
  vec4 r = k == 0 ? vec4(0., 0., 512., 150.) : k == 1 ? vec4(512., 0., 512., 128.) : k == 2 ? vec4(0., 150., 512., 192.) : k == 3 ? vec4(512., 150., 512., 210.) : k == 4 ? vec4(0., 360., 512., 140.)
    : k == 5 ? vec4(512., 360., 288., 384.) : vec4(800., 360., 224., 384.);
  vec2 q = vec2(vInfo.x, 1. - vInfo.y);
  vec4 t = texture(uSigns, (r.xy + 3. + clamp(q, 0., 1.) * (r.zw - 6.)) / 1024.);
  float a = t.a * (k > 4 ? .62 : .88);
  if (a < .01 || uClay > .5) discard;
  outColor = vec4(airAt(lin(t.rgb) * lightAt(vPos, normalize(vNrm), .85, 0.), vPos), a);
}`;

/** A tree on the far hills: one card that shades itself like a round crown. */
export const PUFF_VERT = /* glsl */ `
in vec3 position; in vec4 iWhere; in vec3 iSize; in vec4 iTone;
uniform vec3 uRight; uniform vec4 uStage;
out vec2 vUv; out vec3 vPos; out float vSeed;
void main(){
  float t = clamp((uBuild - uStage.x - iWhere.w * uStage.y) / uStage.z, 0., 1.);
  float s = iSize.x * t; vSeed = iTone.a * 7.;
  vUv = position.xy;
  vPos = iWhere.xyz + uRight * position.x * 3.3 * s + vec3(0., (position.y * 2.7 + 4.4) * iSize.y * t, 0.);
  gl_Position = projectionMatrix * viewMatrix * vec4(vPos, 1.);
  if (t <= 0.) gl_Position = vec4(0., 0., -9., 1.);
}`;
export const PUFF_FRAG = /* glsl */ `
in vec2 vUv; in vec3 vPos; in float vSeed;
uniform vec3 uRight; out vec4 outColor;
void main(){
  if (vPos.y < uClip) discard;
  vec4 k = noise(vUv * .13 + vSeed); float r = length(vUv);
  float edge = 1. - r - (k.r - .5) * .9 + (k.b - .5) * .3 - .1;
  float stem = step(abs(vUv.x), .035) * step(vUv.y, -.2) * step(-1.6, vUv.y);
  if (edge < 0. && stem < .5) discard;
  vec3 toEye = normalize(cross(uRight, vec3(0., 1., 0.)));
  vec3 n = normalize(uRight * vUv.x + vec3(0., vUv.y + .25, 0.) + toEye * sqrt(max(0., 1. - r * r)) + (k.rgb - .5) * .9);
  vec3 c = mix(hex(24., 38., 12.), hex(74., 90., 34.), k.g * .8 + fract(vSeed) * .3);
  if (edge < 0.) c = hex(80., 64., 46.);
  if (uClay > .5) c = vec3(.5, .48, .44);
  float d = dot(n, uSunDir);
  vec3 l = uSunCol * (.10 + .75 * max(d, 0.) + .22 * max(-d, 0.)) + mix(uBounce, uAmbient, n.y * .5 + .5) * (.55 + .4 * vUv.y);
  outColor = vec4(airAt(c * l, vPos), 1.);
}`;

/** The meadows behind the town, as fields with hedges and furrows. */
export const HILL_FRAG = /* glsl */ `
in vec3 vPos, vNrm, vCol, vLocal; in vec4 vInfo; flat in int vPart;
out vec4 outColor;
void main(){
  if (vPos.y < uClip) discard;
  vec2 p = vec2(vPos.x, -vPos.z);
  vec2 q = (p + (noise(p * .0004).rg - .5) * 160.) * .0085, i = floor(q), f = fract(q);
  float best = 9., second = 9.; vec2 who = vec2(0.);
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 g = vec2(float(x), float(y)), o = vec2(hash(i + g), hash(i + g + 41.7));
    float d = length(g + o - f);
    if (d < best) { second = best; best = d; who = i + g; } else if (d < second) second = d;
  }
  float r = hash(who + 3.1);
  vec4 n1 = noise(p * .0035), n2 = noise(p * .035);
  vec3 c = r < .22 ? hex(118., 137., 58.) : r < .42 ? hex(150., 160., 73.) : r < .60 ? hex(100., 126., 51.) : r < .76 ? hex(185., 171., 90.) : r < .9 ? hex(131., 148., 63.) : hex(165., 157., 82.);
  c = mix(c, hex(70., 96., 42.), smoothstep(.4, .66, n1.r) * .45);
  if (r > .56 && r < .72) c = mix(c, hex(122., 106., 56.), smoothstep(.3, .7, abs(fract((p.x * .8 + p.y * .6) / 5.2) * 2. - 1.)) * .35 * (1. - smoothstep(200., 600., length(vPos - uEye))));
  c = mix(c, hex(58., 78., 34.), (1. - smoothstep(.03, .07, second - best)) * .5);
  c *= mix(.8, 1.4, n2.g) * vec3(1.05, 1.12, .8);
  float town = 1. - smoothstep(120., 175., length(p - vec2(10., 60.)));
  c = mix(c, hex(138., 118., 90.), town * smoothstep(.35, .6, n2.r) * .75);
  if (uClay > .5) c = vec3(.52, .49, .45);
  vec3 n = normalize(vNrm);
  vec3 l = uSunCol * max(dot(n, uSunDir), 0.) + mix(uBounce, uAmbient, .8);
  outColor = vec4(airAt(c * l, vPos), 1.);
}`;

export const GROUND_VERT = /* glsl */ `
in vec3 position; in float aSide;
out vec3 vPos; flat out float vSide;
void main(){ vPos = position; vSide = aSide; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }`;

/** TEXTURE SPLATTING: rings of cobbles, streets, slabs and kerbs, with earth, moss and wet stone between them. */
export const GROUND_FRAG = /* glsl */ `
in vec3 vPos; flat in float vSide;
uniform sampler2D uSigns; uniform vec4 uStencil[3];
out vec4 outColor;
${RELIEF}
void main(){
  if (vPos.y < uClip) discard;
  vec2 p = vec2(vPos.x, -vPos.z);
  vec4 m = texture(uGround, mapUv(vPos.xz));
  float in_ = (m.r - .5) * 4., bank = -log(max(m.g, .02)) * 1.2, ao = m.b, r0 = length(p);
  float far = length(vPos - uEye);
  // drawn as a plan first, then paved from the fountain outwards
  float front = uBuild * 34. - 118. - r0, paved = smoothstep(0., 5., front);
  vec3 v = normalize(vPos - uEye), n = vec3(0., 1., 0.);
  vec4 big = noise(p * .085), med = noise(p * .31), fine = noise(p * .95);
  float f = fine.b, slab = smoothstep(-.02, .02, in_), kerb = slab * (1. - smoothstep(.28, .32, in_));
  vec2 q = p + (noise(p * .055).rg - .5) * .5;
  float near = 1. - smoothstep(5., 15., far), r = length(q), ring = step(r, 13.);
  vec3 tv = vec3(-v.x, v.z, -v.y); // Blender's axes on the ground: x east, y north
  vec4 s; vec2 bendv;
  if (vSide > .5) { s = vec4(.5, .5, .8, .5); bendv = vec2(0.); }
  else if (slab > .5) {
    if (kerb > .5) {
      // kerb stones follow the edge: its direction is the slope of the distance map
      vec2 e = vec2(1. / 768., 0.), d = vec2(texture(uGround, mapUv(vPos.xz) + e).r - texture(uGround, mapUv(vPos.xz) - e).r, texture(uGround, mapUv(vPos.xz) + e.yx).r - texture(uGround, mapUv(vPos.xz) - e.yx).r);
      d = normalize(d + 1e-5); float along = dot(p, vec2(-d.y, d.x)) / .95, k = abs(fract(along) - .5) * .95;
      float ce = min(.475 - k, min(in_, .30 - in_));
      s = vec4(.5, .5, smoothstep(0., .04, ce), hash(vec2(floor(along), 5.))); bendv = vec2(0.);
    } else {
      vec2 u = mat2(.8, -.6, .6, .8) * q; vec3 t = vec3(mat2(.8, -.6, .6, .8) * tv.xy, tv.z);
      s = stones(u / vec2(4.92, 4.48), 1., t, .006, near); bendv = transpose(mat2(.8, -.6, .6, .8)) * (s.xy * 2. - 1.) * .5;
    }
  } else if (ring > .5) {
    // rings around the fountain: a row of the same stones, bent
    float k = floor(r / .26), rr = (k + .5) * .26, many = floor(rr * 6.28318 / .36), th = atan(q.y, q.x) / 6.28318 + .5;
    vec2 u = vec2(th * many / 12., r / 4.16), dir = q / max(r, .01), side = vec2(-dir.y, dir.x);
    vec2 dx = dFdx(q), dy = dFdy(q);
    dx = vec2(dot(dx, side) / 4.32, dot(dx, dir) / 4.16); dy = vec2(dot(dy, side) / 4.32, dot(dy, dir) / 4.16);
    vec2 slide = -vec2(dot(tv.xy, side), dot(tv.xy, dir)) / max(tv.z, .25) * .012 * near * step(.5, uFine);
    s = textureGrad(uRelief, vec3(u, 0.), dx, dy);
    s = textureGrad(uRelief, vec3(u - slide * (1. - s.b), 0.), dx, dy);
    bendv = (side * (s.x * 2. - 1.) + dir * (s.y * 2. - 1.)) * 1.7;
  } else {
    const mat2 a = mat2(.8829, -.4695, .4695, .8829);
    s = stones(a * q / vec2(4.32, 4.16), 0., vec3(a * tv.xy, tv.z), .012, near);
    bendv = transpose(a) * (s.xy * 2. - 1.) * 1.7;
  }
  float joint = 1. - smoothstep(.08, .42, s.b), k = s.a;
  vec3 c = mix(hex(117., 104., 90.), hex(148., 132., 112.), smoothstep(0., .22, k)); c = mix(c, hex(173., 154., 126.), smoothstep(.22, .45, k)); c = mix(c, hex(131., 120., 106.), smoothstep(.45, .66, k)); c = mix(c, hex(189., 170., 138.), smoothstep(.66, .84, k));
  float band = ring * max(1. - smoothstep(.34, .36, abs(r - 8.4)), 1. - smoothstep(.34, .36, abs(r - 12.6)));
  c = mix(c, hex(185., 172., 151.), mix(band * .55, .52, slab));
  c = mix(c, c * mix(.5, 1.4, f), .6);
  float edge = max(smoothstep(1.5, 0., bank), smoothstep(.6, 0., abs(in_ + .1)) * step(in_, 0.) * smoothstep(.4, .62, noise(p * .045).r));
  edge = max(edge, smoothstep(.72, .30, ao) * .6);
  float moss = clamp(smoothstep(.57, .76, edge * .52 + med.r * .34 + big.r * .30) + joint * smoothstep(.42, .7, big.r) * .7 * smoothstep(0., .4, edge + .22), 0., 1.);
  float earth = clamp(smoothstep(.47, .74, big.r * .62 + edge * .40) * .6 + joint * .85, 0., 1.);
  float worn = smoothstep(.38, .66, noise(p * .019).g) * smoothstep(.35, .7, med.g) * .45;
  float splash = smoothstep(7.4, 5.9, r0 + (big.g - .5) * 2.2) * smoothstep(.35, .55, med.g);
  float damp = clamp(splash * .9 + smoothstep(1.2, .1, bank) * smoothstep(.45, .6, big.g) * .8, 0., 1.);
  c = mix(c, mix(hex(59., 47., 34.), hex(93., 75., 54.), med.r), earth * .8);
  c = mix(c, hex(160., 138., 104.), worn);
  c = mix(c, mix(hex(53., 67., 28.), hex(110., 124., 52.), f), moss * .88);
  c *= mix(vec3(1.), vec3(.42, .42, .45), damp);
  for (int i = 0; i < 3; i++) {
    vec4 t = uStencil[i]; vec2 d = p - t.xy; float cs = cos(t.z), sn = sin(t.z);
    d = vec2(cs * d.x + sn * d.y, -sn * d.x + cs * d.y) / t.w + .5;
    if (min(d.x, d.y) > 0. && max(d.x, d.y) < 1.) {
      vec4 k = textureLod(uSigns, (vec2(i == 2 ? 768. : 512., 744.) + 3. + vec2(d.x, 1. - d.y) * 250.) / 1024., 0.);
      c = mix(c, lin(k.rgb), k.a * (1. - joint * .8) * (.35 + .4 * f));
    }
  }
  float flat_ = smoothstep(26., 90., far);
  n = normalize(vec3(-bendv.x * (1. - moss * .6), 1., bendv.y * (1. - moss * .6)) + vec3(fine.r - .5, 0., fine.g - .5) * .22);
  if (uClay > .5) { c = vec3(.54, .51, .47) * mix(.6, 1., 1. - joint * .5); damp = 0.; }
  ao *= mix(1., .62, joint);
  vec3 l = lightAt(vPos, n, ao, 0.), col = c * l;
  float fr = .03 + .97 * pow(1. - max(dot(-v, normalize(mix(n, vec3(0., 1., 0.), .5))), 0.), 5.);
  col += skyAt(reflect(v, normalize(mix(n, vec3(0., 1., 0.), .6)))) * fr * (.10 + .55 * damp) * ao;
  col += gleamAt(vPos, n, v, mix(.5, .22, damp), shadowAt(vPos, vec3(0., 1., 0.))) * mix(.25, 1., damp);
  if (paved < 1.) {
    // the plan: contour lines of the pavements, the bank and a grid in metres
    vec2 g = abs(fract(p / 5. - .5) - .5) * 5., w = fwidth(p) * 1.1;
    float line = max(1. - smoothstep(w.x, w.x * 2., g.x), 1. - smoothstep(w.y, w.y * 2., g.y)) * .25;
    line = max(line, 1. - smoothstep(.04, .04 + fwidth(in_) * 1.6, abs(in_)));
    for (float i = 4.; i < 13.; i += 4.2) line = max(line, (1. - smoothstep(.03, .03 + fwidth(r0) * 1.6, abs(r0 - i))) * .7);
    vec3 plan = mix(hex(34., 38., 58.), hex(236., 190., 140.), line) * (.35 + .4 * uAmbient);
    col = mix(plan, col, paved) + vec3(1., .5, .16) * smoothstep(0., 1.5, front) * (1. - smoothstep(1.5, 5., front)) * 1.6;
  }
  outColor = vec4(airAt(col, vPos), 1.);
}`;

export const SKY_VERT = /* glsl */ `
in vec3 position;
uniform mat4 uUnproject;
out vec3 vRay;
void main(){
  vec4 a = uUnproject * vec4(position.xy, 1., 1.), b = uUnproject * vec4(position.xy, -1., 1.);
  vRay = a.xyz / a.w - b.xyz / b.w;
  gl_Position = vec4(position.xy, 1., 1.);
}`;

export const SKY_FRAG = /* glsl */ `
in vec3 vRay;
uniform vec3 uCloud[4]; // unlit and lit, away from the sun and towards it
uniform vec3 uMoon;
out vec4 outColor;
void main(){
  vec3 v = normalize(vRay);
  vec3 c = skyAt(vec3(v.x, max(v.y, 0.), v.z));
  float up = max(v.y, 0.), t = smoothstep(-.55, 1., dot(normalize(v.xz + 1e-5), normalize(uSunDir.xz)));
  if (uNight > .01 && v.y > 0.) {
    vec2 q = v.xz / (v.y + .35) * 46.; vec2 i = floor(q); float h = hash(i);
    float d = length(fract(q) - .5 - (vec2(hash(i + 7.), hash(i + 13.)) - .5) * .7);
    c += vec3(.95, .93, 1.) * step(.90, h) * (1. - smoothstep(.02, .10, d)) * (h - .88) * 9. * uNight * uNight * (.7 + .3 * sin(uTime * 2. + h * 90.)) * smoothstep(.02, .3, v.y);
    float m = dot(v, uMoon);
    c += (vec3(1., .93, .80) * smoothstep(.99935, .9995, m) * (1.6 + noise(v.xy * 9.).r) + vec3(.35, .42, .62) * (pow(max(m, 0.), 220.) * .5 + pow(max(m, 0.), 18.) * .06)) * smoothstep(.45, 1., uNight);
  }
  c += uGlowSky * smoothstep(.99955, .9998, dot(v, uSunDir)) * 9. * (1. - uNight);
  if (v.y > .008) {
    // long streaks of cirrus, stretched along the wind
    float k = 1. / (up + .10);
    vec2 q = vec2(v.x * k * .135 + .31 + uTime * .0004, up * 4.2 - v.z * .11);
    float a = noise(q).r * .68 + noise(q * vec2(2.6, 2.1) + .2).g * .32;
    float b = noise(q + vec2(.012, .024)).r * .68 + noise(q * vec2(2.6, 2.1) + .2 + vec2(.03, .05)).g * .32;
    float cover = smoothstep(.52, .70, a) * smoothstep(.01, .05, up) * smoothstep(.80, .25, up);
    c = mix(c, mix(mix(uCloud[0], uCloud[1], t), mix(uCloud[2], uCloud[3], t), smoothstep(-.03, .05, a - b)), cover * .8);
  }
  if (uClay > .5) c = mix(vec3(.62, .60, .57), vec3(.36, .36, .38), smoothstep(-.1, .7, v.y));
  outColor = vec4(c, 1.);
}`;

const DEPTH = /* glsl */ `
uniform sampler2D uScene, uDepth;
uniform vec4 uLens; // near, far, 1 / width, 1 / height
float farAt(vec2 uv){
  float z = texture(uDepth, uv).r * 2. - 1.;
  return 2. * uLens.x * uLens.y / (uLens.y + uLens.x - z * (uLens.y - uLens.x));
}
`;

export const WATER_VERT = /* glsl */ `
in vec3 position; in vec2 aFlow;
out vec3 vPos; out vec2 vFlow; out float vFar;
void main(){ vPos = position; vFlow = aFlow; vec4 v = viewMatrix * vec4(position, 1.); vFar = -v.z; gl_Position = projectionMatrix * v; }`;

/** PLANAR REFLECTION and FLOW MAP: the town is drawn once more, upside down, and the current bends that picture. */
export const WATER_FRAG = /* glsl */ `
in vec3 vPos; in vec2 vFlow; in float vFar;
uniform sampler2D uWater, uMirror; uniform float uMirrored; uniform vec4 uBoat; uniform vec2 uBridge[2];
out vec4 outColor;
${DEPTH}
void main(){
  vec2 uv = gl_FragCoord.xy * uLens.zw;
  if (farAt(uv) < vFar * .9995 - .004) discard;
  vec4 m = texture(uWater, vFlow);
  vec2 p = vec2(vPos.x, -vPos.z), flow = (m.rg * 2. - 1.) * 1.6; float off = m.b * m.b * 6., deep = m.a * 1.8;
  float speed = length(flow) + 1e-4; vec2 c = flow / speed;
  // a boat with a visitor in it pushes the water aside
  vec2 toBoat = p - uBoat.xy; float sails = length(uBoat.zw); vec2 keel = uBoat.zw / max(sails, .01);
  toBoat -= keel * clamp(dot(toBoat, keel), -1.3, 1.3); float mine = length(toBoat) - .62;
  float t = uTime * .42, h0, h1; vec2 g = vec2(0.);
  float a = fract(t), b = fract(t + .5), w = abs(a * 2. - 1.);
  vec2 qa = p - flow * a * 1.7, qb = p - flow * b * 1.7;
  qa = vec2(dot(qa, c), dot(qa, vec2(-c.y, c.x))); qb = vec2(dot(qb, c), dot(qb, vec2(-c.y, c.x))) + 9.;
  vec2 na = noise(qa * vec2(.045, .13)).rg + noise(qa * vec2(.19, .42)).gr * .55, nb = noise(qb * vec2(.045, .13)).rg + noise(qb * vec2(.19, .42)).gr * .55;
  vec2 rip = mix(na, nb, w) - .775;
  float wake = exp(-off / 1.1), calm = smoothstep(.3, .7, noise(p * .016).r);
  rip *= .30 + calm * .45 + wake * .9;
  rip = rip.x * c + rip.y * vec2(-c.y, c.x);
  rip += normalize(toBoat + 1e-4) * sin(mine * 9. - uTime * 6.) * exp(-max(mine, 0.) * .8) * sails * .28 * step(-.2, mine);
  rip += c * sin(off * 13. - uTime * 6.283) * exp(-off * 1.15) * wake * .10;
  vec3 v = normalize(vPos - uEye), n = normalize(vec3(rip.x * .34, 1., -rip.y * .34));
  float f = clamp((.02 + .98 * pow(1. - max(dot(-v, n), 0.), 5.)) * 1.12 + .02, 0., 1.);
  vec2 bent = uv + n.xz * clamp(deep, .1, 1.) * .22 / vFar;
  if (farAt(bent) < vFar) bent = uv;
  vec3 under = texture(uScene, bent).rgb;
  float shade = shadowAt(vPos, vec3(0., 1., 0.));
  vec3 l = uSunCol * max(uSunDir.y, 0.) * shade + uAmbient + lampAt(vec3(vPos.x, 1., vPos.z), vec3(0., 1., 0.)) * .5;
  vec3 body = mix(hex(28., 47., 42.), hex(44., 68., 56.), smoothstep(.3, .8, noise(p * .03).g)) * l;
  vec3 col = mix(under * mix(vec3(.92, .96, .92), vec3(.34, .50, .42), smoothstep(0., 1.2, deep)), body, smoothstep(.15, 1.5, deep) * .86);
  vec3 sky = skyAt(normalize(reflect(v, normalize(vec3(n.x * .5, 1., n.z * .5)))));
  if (uMirrored > .5) {
    // farther mirrored things swing more; ripples pull reflections into upright streaks
    vec2 d = vec2(n.x * .55, abs(n.z) * .35 + n.x * .15) * (.03 + .07 * smoothstep(1., 24., vFar));
    vec3 a1 = texture(uMirror, uv + d).rgb, a2 = texture(uMirror, uv + d * 1.7 + vec2(0., .004)).rgb;
    sky = min(a1 * .65 + a2 * .35, vec3(mix(6., .3, uNight)));
  }
  col = mix(col, sky, f);
  col += uSunCol * pow(max(dot(normalize(vec3(n.x * 2.2, 1., n.z * 2.2)), normalize(uSunDir - v)), 0.), 500.) * mix(5., .12, uNight) * shade;
  float lace = smoothstep(.42, .62, noise(p * .7 - flow * uTime * .02).b);
  col = mix(col, vec3(.80, .83, .80) * l, clamp((exp(-off / .10) * .55 + exp(-abs(mine) / .12) * sails * .5) * lace, 0., 1.) * .7);
  // BIOLUMINESCENCE: algae under the arches, faint at dusk and bright at night
  float arch = 0.;
  for (int i = 0; i < 2; i++) arch = max(arch, 1. - smoothstep(1.6, 5.5, length(p - uBridge[i])));
  float speck = smoothstep(.60, .78, noise(p * .74 + rip * .03).b) * smoothstep(.42, .62, noise(p * .05 + uTime * .0016).g);
  float stir = exp(-max(mine, 0.) * .9) * sails;
  float where = max(arch, max(stir * 1.3, wake * .5) + smoothstep(.55, .72, noise(p * .021 + .3).r) * .5) * uNight + arch * .06;
  col += vec3(.04, .72, 1.) * speck * where * 2.6 + vec3(.02, .30, .42) * where * smoothstep(.35, .7, noise(p * .13 + uTime * .003).r) * .35;
  if (uClay > .5) col = mix(vec3(.30, .33, .36) * l, sky, f * .8);
  outColor = vec4(airAt(col, vPos), 1.);
}`;

/** The three bowls of the fountain and the water that falls between them. */
export const POOL_VERT = /* glsl */ `
in vec3 position; out vec3 vPos;
void main(){ vPos = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }`;
export const POOL_FRAG = /* glsl */ `
in vec3 vPos; uniform vec4 uStage; out vec4 outColor;
void main(){
  if (vPos.y < uClip || uBuild < uStage.x) discard;
  float r = length(vPos.xz), hit = vPos.y < 2. ? 2.12 : vPos.y < 3.8 ? 1.18 : .22, imp = exp(-pow((r - hit) / .13, 2.));
  vec2 out_ = vPos.xz / max(r, .01);
  vec2 s = (noise(vPos.xz * .5 + uTime * .02).rg - .5) * .5 + out_ * sin(r * 24. - uTime * 9.) * .16 * smoothstep(3.4, .8, r) + (noise(vPos.xz * 1.6 - uTime * .11).rg - .5) * imp;
  vec3 n = normalize(vec3(s.x, 1.6, s.y)), v = normalize(vPos - uEye);
  float f = clamp((.02 + .98 * pow(1. - max(dot(-v, n), 0.), 5.)) * 1.2 + .05, 0., 1.);
  vec3 l = lightAt(vPos, vec3(0., 1., 0.), 1., 0.);
  vec3 c = mix(hex(56., 92., 92.) * l, skyAt(reflect(v, n)), f) + gleamAt(vPos, n, v, .18, 1.) * .4;
  c = mix(c, vec3(.92, .94, .92) * l, clamp(imp * smoothstep(.35, .6, noise(vPos.xz * 1.4 + uTime * .1).b), 0., 1.) * .75);
  if (uClay > .5) c = vec3(.45) * l;
  outColor = vec4(airAt(c, vPos), .86);
}`;
export const FALL_FRAG = /* glsl */ `
in vec3 vPos, vNrm, vCol, vLocal; in vec4 vInfo; flat in int vPart; out vec4 outColor;
void main(){
  if (vPos.y < uClip) discard;
  float a = atan(vPos.z, vPos.x), k = noise(vec2(a * 1.4, vPos.y * .22 + uTime * .55)).b;
  vec3 v = normalize(vPos - uEye), n = normalize(vNrm);
  float rim = pow(1. - abs(dot(v, n)), 2.);
  vec3 c = vec3(.90, .94, .97) * lightAt(vPos, n, 1., .8) + gleamAt(vPos, n, v, .3, .8);
  outColor = vec4(airAt(c, vPos), clamp(.10 + smoothstep(.46, .66, k) * .42 + rim * .2, 0., .9));
}`;

/** Spray, dust in the sun, fireflies under the trees and glowing specks under the arches. */
export const MOTE_VERT = /* glsl */ `
in vec3 position; in vec4 iSeed; in float iKind;
uniform vec4 uBox; // centre x, centre z, width, height
uniform float uPixel; uniform vec3 uRight, uUp; uniform vec2 uBridge[2];
out vec2 vUv; out float vFar; out vec4 vCol;
void main(){
  vec4 s = iSeed; vec3 w; float size; vec4 c; float a = s.x * 6.28318;
  if (iKind < .5) {
    // a drop thrown from the top of the fountain
    float up = 2.2 + 2.4 * s.y, life = (up + sqrt(up * up + 58.)) / 9.8, t = fract(uTime / life * .8 + s.z) * life, r = -log(1. - s.w * .97) * .28;
    w = vec3(cos(a) * r * t * 1.4 - .12 * t, 5.01 + up * t - 4.9 * t * t, sin(a) * r * t * 1.4);
    size = .008 + .012 * s.x; c = vec4(vec3(1.) * (uAmbient * 1.2 + uSunCol * .8), .8) * step(1.5, w.y);
  } else if (iKind < 1.5) {
    float r = s.y < .6 ? 2.12 : 1.18, t = fract(uTime * (1.4 + s.z) + s.w);
    w = vec3(cos(a) * (r + (s.w - .5) * .3), (r > 2. ? 1.5 : 3.1) + (.25 * s.z) * 4. * t * (1. - t), sin(a) * (r + (s.w - .5) * .3));
    size = .010; c = vec4(vec3(1.) * (uAmbient * 1.2 + uSunCol * .7), .7);
  } else if (iKind < 2.5) {
    vec2 wind = vec2(uTime * .16 + sin(uTime * .3 + s.x * 30.) * .5, cos(uTime * .24 + s.y * 30.) * .5);
    vec2 p = uBox.xy + (fract(s.xy + (wind - uBox.xy) / uBox.z) - .5) * uBox.z;
    w = vec3(p.x, .3 + fract(s.z + uTime * .006 * (s.w - .4)) * uBox.w, p.y);
    size = .007 + .008 * s.w; c = vec4(vec3(1., .80, .48) * (.4 + length(uSunCol)) * .8, .30 * (1. - uNight));
  } else if (iKind < 3.5) {
    float t = uTime * .22 + s.x * 40.; bool under = s.w < .4;
    vec2 at = under ? uBridge[int(step(.2, s.w))] : vec2(cos(a), sin(a)) * (9. + 26. * s.y) + vec2(2., 8.);
    vec2 d = vec2(sin(t * 1.3 + s.y * 9.) + sin(t * .7), cos(t * 1.1 + s.z * 9.) + sin(t * .9 + 2.)) * (under ? 1.1 : 1.7);
    w = vec3(at.x + d.x, (under ? -.7 : 1.1 + s.z * 1.6) + sin(t * 1.7) * .35, -at.y + d.y);
    float blink = smoothstep(-.1, .9, sin(uTime * (.9 + s.z) + s.x * 60.));
    size = .03; c = vec4(vec3(.62, 1., .30) * 7. * blink, blink * uNight);
  } else {
    vec2 at = uBridge[int(step(.5, s.w))] + vec2(cos(a), sin(a)) * 3.4 * sqrt(s.y);
    w = vec3(at.x, uMap.w + .02 + fract(s.z + uTime * .05) * .5, -at.y);
    size = .014; c = vec4(vec3(.10, .85, 1.) * 3.6, (.05 + uNight) * (1. - fract(s.z + uTime * .05)));
  }
  vec4 v = viewMatrix * vec4(w, 1.); vFar = -v.z;
  float least = uPixel * vFar * 1.1, big = max(size, least);
  c.a *= clamp(size * size / (big * big), iKind > 2.5 ? .5 : .10, 1.) * smoothstep(.5, 1.6, vFar) * step(11.5, uBuild);
  vUv = position.xy; vCol = c;
  float spread = iKind > 2.5 ? 2.2 : 1.;
  gl_Position = projectionMatrix * viewMatrix * vec4(w + (uRight * position.x + uUp * position.y) * big * spread, 1.);
}`;
export const MOTE_FRAG = /* glsl */ `
in vec2 vUv; in float vFar; in vec4 vCol; out vec4 outColor;
${DEPTH}
void main(){
  float gap = farAt(gl_FragCoord.xy * uLens.zw) - vFar;
  if (gap < 0. || vCol.a < .004) discard;
  outColor = vec4(vCol.rgb, vCol.a * (1. - smoothstep(.2, 1., length(vUv))));
}`;

export const SMOKE_VERT = /* glsl */ `
in vec3 position; in vec4 iStack; in float iPuff;
uniform vec3 uRight, uUp;
out vec2 vUv; out float vFar, vThick, vTurn; out vec3 vCol;
void main(){
  float t = fract(uTime * .055 + iPuff + iStack.w), s = iStack.w * 30. + iPuff * 17.;
  vec3 w = iStack.xyz + vec3(-t * t * 1.9 + sin(s + t * 5.) * .22 * t, t * 4.6, t * t * .9 + cos(s + t * 4.) * .22 * t);
  float size = .14 + t * .85;
  vec4 v = viewMatrix * vec4(w, 1.);
  vFar = -v.z; vUv = position.xy; vTurn = s;
  vThick = smoothstep(0., .1, t) * (1. - smoothstep(.3, 1., t)) * .30 * step(11.5, uBuild);
  vCol = vec3(.80, .78, .76) * (uAmbient * 1.1 + uSunCol * .42);
  gl_Position = projectionMatrix * viewMatrix * vec4(w + (uRight * position.x + uUp * position.y) * size, 1.);
}`;
export const SMOKE_FRAG = /* glsl */ `
in vec2 vUv; in float vFar, vThick, vTurn; in vec3 vCol; out vec4 outColor;
${DEPTH}
void main(){
  float gap = farAt(gl_FragCoord.xy * uLens.zw) - vFar;
  float a = vThick * smoothstep(1., 0., length(vUv) + (noise(vUv * .16 + vTurn).r - .5) * .8) * smoothstep(-.1, .5, gap);
  if (a < .004) discard;
  outColor = vec4(vCol, a);
}`;

/** VOLUMETRIC LIGHTING: walks from the eye into the scene and counts how much of the air is in the sun. */
export const SHAFT_FRAG = /* glsl */ `
in vec2 vUv; uniform mat4 uUnproject; out vec4 outColor;
${DEPTH}
void main(){
  vec4 a = uUnproject * vec4(vUv * 2. - 1., 1., 1.);
  vec3 ray = normalize(a.xyz / a.w - uEye);
  float z = texture(uDepth, vUv).r;
  vec4 b = uUnproject * vec4(vUv * 2. - 1., z * 2. - 1., 1.);
  float end = min(length(b.xyz / b.w - uEye), 70.), step_ = end / 14., d = step_ * grain(), sum = 0.;
  for (int i = 0; i < 14; i++) {
    vec3 p = uEye + ray * d;
    vec3 q = (uShadowMat * vec4(p, 1.)).xyz;
    sum += (all(greaterThan(q, vec3(0.))) && all(lessThan(q, vec3(1.))) ? textureLod(uShadow, q, 0.) : 0.) * exp(-max(p.y, 0.) * .09);
    d += step_;
  }
  float g = max(dot(ray, uSunDir), 0.);
  outColor = vec4(uSunCol * sum * step_ * .0006 * (.12 + 1.5 * pow(g, 5.)), 1.);
}`;
export const ADD_FRAG = /* glsl */ `
in vec2 vUv; uniform sampler2D uScene; uniform vec2 uStep; out vec4 outColor;
void main(){
  vec3 c = vec3(0.);
  for (int i = 0; i < 4; i++) c += textureLod(uScene, vUv + (vec2(i & 1, i >> 1) * 2. - 1.) * uStep, 0.).rgb;
  outColor = vec4(c * .25, 1.);
}`;

/** Draws the five patterns of stone once, when the page opens: cobbles, slabs, ashlar, brick, roof tiles. */
export const PATTERN_FRAG = /* glsl */ `
in vec2 vUv; uniform float uLayer, uSize; out vec4 outColor;
float h1(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float soft(vec2 p, float n){ // value noise that repeats after n
  vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  vec2 a = mod(i, n), b = mod(i + 1., n);
  return mix(mix(h1(a), h1(vec2(b.x, a.y)), f.x), mix(h1(vec2(a.x, b.y)), h1(b), f.x), f.y);
}
// height and which stone
vec2 at(vec2 uv){
  uv = fract(uv);
  vec2 many = uLayer < .5 ? vec2(12., 16.) : uLayer < 1.5 ? vec2(6., 8.) : uLayer < 2.5 ? vec2(6., 8.) : uLayer < 3.5 ? vec2(10., 24.) : vec2(12., 8.);
  vec2 size = uLayer < .5 ? vec2(.36, .26) : uLayer < 1.5 ? vec2(.82, .56) : uLayer < 2.5 ? vec2(.72, .36) : uLayer < 3.5 ? vec2(.26, .085) : vec2(.27, .40);
  float grit = soft(uv * 64., 64.) * .6 + soft(uv * 160., 160.) * .4;
  if (uLayer > 3.5) {
    // Spanish tiles: covers and channels, each row lying on the one below
    vec2 q = uv * many; float row = floor(q.y), col = floor(q.x), fx = fract(q.x), fy = fract(q.y);
    float who = h1(vec2(col, row) + 3.); fx += (h1(vec2(col, row)) - .5) * .06;
    float x = fx * 2. - 1., cover = sqrt(max(0., 1. - x * x * 1.9)), under = .30 * (abs(x) - .5) * (abs(x) - .5) * 4.;
    float top = abs(x) < .70;
    float h = (abs(x) < .66 ? .36 + .58 * cover : .04 + under * .8) * mix(1., .80, fy) + (who - .5) * .10;
    h *= smoothstep(0., .06, fy);
    return vec2(clamp(h + (grit - .5) * .06, 0., 1.), who);
  }
  float joint = uLayer < .5 ? .030 : uLayer < 1.5 ? .013 : uLayer < 2.5 ? .018 : .009;
  float row = floor(uv.y * many.y), shift = h1(vec2(row, uLayer + 3.7));
  float x = uv.x * many.x + shift, wob = (soft(vec2(x * 1., row * 5.17), many.x) - .5) * (uLayer < .5 ? .5 : .62);
  x += wob; float cell = mod(floor(x), many.x), fx = fract(x), fy = fract(uv.y * many.y);
  float who = h1(vec2(cell, row) + uLayer * 7. + .5), tilt = (h1(vec2(cell, row) + 21.) - .5), tilt2 = (h1(vec2(cell, row) + 37.) - .5);
  vec2 d = min(vec2(fx, fy), 1. - vec2(fx, fy)) * size;
  float round_ = uLayer < .5 ? .055 : .012;
  vec2 k = max(round_ - d, 0.); float e = round_ - length(k); // rounded corners
  e = min(min(d.x, d.y), e + (min(d.x, d.y) > round_ ? 1. : 0.)) + (grit - .5) * joint * .5;
  float h = smoothstep(joint * .3, joint * (uLayer < .5 ? 2.6 : 2.2), e);
  h *= .78 + (who - .5) * .22 + ((fx - .5) * tilt + (fy - .5) * tilt2) * .30 + (grit - .5) * .16;
  if (uLayer < .5) h *= 1. - .16 * dot(vec2(fx, fy) - .5, vec2(fx, fy) - .5) * 4.;
  return vec2(clamp(h, 0., 1.), who);
}
void main(){
  vec2 e = vec2(1. / uSize, 0.), c = at(vUv);
  float dx = at(vUv + e).x - at(vUv - e).x, dy = at(vUv + e.yx).x - at(vUv - e.yx).x;
  outColor = vec4(clamp(vec2(dx, dy) * uSize / 512. * 2.2, -1., 1.) * .5 + .5, c);
}`.replace("    float top = abs(x) < .70;\n", "");
