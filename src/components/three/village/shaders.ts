/*
 * The village's materials, rewritten from its Blender node trees for the browser. Part numbers match
 * scripts/village-export.py. Lengths are metres, +x is east, +z is south, y is up.
 */

const PARTS = [
  "STATIC", "LEAF", "CORE", "THATCH", "SNOWROOF", "PILE", "ICICLE", "GLASS", "LAMP", "IVY", "CROP", "PETAL", "LITTER", "BLOSSOM",
  "PINE", "SAIL", "STONE", "WOOD", "PLASTER", "BARK", "HAY", "WATER", "SPRAY", "PAVING", "PUMPKIN", "GREENS", "SPROUT",
];

/** Maps, seasons and noise. Used by both stages of nearly every program. */
export const COMMON = /* glsl */ `
${PARTS.map((p, i) => `#define ${p} ${i}`).join("\n")}
#define SIZE 108.
uniform sampler2D uWarp, uSoft, uHeight, uNoise;
uniform vec2 uHeightFit; // the height map keeps its samples at the corners, a texture at its middles
uniform vec4 uFrom, uTo;
uniform float uFront, uTime;
uniform vec3 uSunDir, uSunCol, uSkyCol, uBounce, uHorizon, uZenith, uEye;
uniform vec4 uAir; // thickness, where it starts, how much closer the lens brings things
uniform float uNight, uClay;

vec2 mapUv(vec2 p){ return p / SIZE + .5; }
float groundAt(vec2 p){ return texture(uHeight, mapUv(p) * uHeightFit.x + uHeightFit.y).r; }

// Weights of spring, summer, autumn and winter. The quadrants are the ones the Blender script paints.
vec4 wheelAt(vec2 p, vec2 n, float r, float turn){
  vec2 q = vec2(p.x - .6 + 5.5 * n.x, -p.y - 5.5 * n.y);
  float c = cos(turn), s = sin(turn);
  q = vec2(c * q.x - s * q.y, s * q.x + c * q.y);
  float b = 5. + .19 * r;
  float e = smoothstep(-b, b, q.x), h = smoothstep(-b, b, q.y);
  vec4 w = vec4((1. - e) * h, e * h, e * (1. - h), (1. - e) * (1. - h));
  float k = smoothstep(9., 17., r);
  float rest = w.w * (1. - k) + w.z * (1. - k) * .6;
  return vec4(w.x + rest * .5, w.y + rest * .5, w.z * (1. - (1. - k) * .6), w.w * k);
}
vec4 yearAt(float t){
  vec4 d = abs(mod(t - vec4(0., 1., 2., 3.) + 2., 4.) - 2.);
  return 1. - smoothstep(.25, .75, d);
}
// set: x 0 for the wheel or 1 for one season everywhere, y the turn or the time of year, z delay per metre
vec4 setAt(vec4 set, vec2 p, vec2 n, float r, float own){
  return set.x < .5 ? wheelAt(p, n, r, set.y) : yearAt(set.y - r * set.z + (n.x + own) * .1);
}
vec4 seasonAt(vec2 p, float own){
  vec2 n = texture(uWarp, mapUv(p)).rg * 2. - 1.;
  float r = length(p);
  vec4 to = setAt(uTo, p, n, r, own);
  float k = smoothstep(-5., 5., uFront - r + n.y * 7. + own * 5.);
  return k > .999 ? to : mix(setAt(uFrom, p, n, r, own), to, k);
}
vec4 noise(vec2 p){ return texture(uNoise, p); }
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
vec3 lin(vec3 c){ return pow(c, vec3(2.2)); }
`;

/** Sun or moon with soft shadows, sky, lamp light and air. For fragment programs. */
export const LIGHT = /* glsl */ `
uniform float uTaps;
uniform sampler2D uGlow;
uniform highp sampler2DShadow uShadow;
uniform mat4 uShadowMat;
uniform vec3 uShadowPx;

float grain(){ return fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))); }
float shadowAt(vec3 p, vec3 n){
  vec3 q = (uShadowMat * vec4(p + n * uShadowPx.y * 1.6 + uSunDir * uShadowPx.y, 1.)).xyz;
  if (any(lessThan(q, vec3(0.))) || any(greaterThan(q, vec3(1.)))) return 1.;
  float a = grain() * 6.2832, s = 0.;
  for (float i = 0.; i < uTaps; i++) {
    float r = sqrt((i + .5) / uTaps) * uShadowPx.z, t = i * 2.39996 + a;
    s += texture(uShadow, vec3(q.xy + vec2(cos(t), sin(t)) * r * uShadowPx.x, q.z));
  }
  return s / uTaps;
}
vec3 skyAt(vec3 v){
  float up = max(v.y, 0.);
  vec3 c = mix(uHorizon, uZenith, 1. - pow(1. - up, 3.2));
  float s = max(dot(v, uSunDir), 0.);
  c += uSunCol * (pow(s, 6.) * .10 + pow(s, 48.) * .16);
  return c;
}
vec3 airAt(vec3 c, vec3 p){
  vec3 v = p - uEye;
  float d = length(v);
  float f = 1. - exp(-max(0., d - uAir.y) * uAir.x * exp(-max(p.y, 0.) * .035));
  return mix(c, skyAt(normalize(vec3(v.x, max(v.y, 0.) * .4, v.z))), clamp(f, 0., 1.));
}
vec3 lampAt(vec3 p, vec3 n){
  vec4 g = texture(uGlow, mapUv(p.xz));
  vec3 l = normalize(vec3(g.g, g.r * .55 + 1e-4, g.b));
  float y = max(0., p.y - groundAt(p.xz) - 2.2);
  return vec3(1., .56, .22) * g.r * (.5 + .5 * dot(n, l)) * exp(-y * .5) * (.12 + 1.5 * uNight);
}
// thin: how much light passes through, for leaves, petals and sails
vec3 lightAt(vec3 p, vec3 n, float ao, float thin){
  float d = dot(n, uSunDir);
  float front = mix(max(d, 0.), .30 + .55 * max(d, 0.) + .35 * max(-d, 0.), thin);
  float s = front > .001 ? shadowAt(p, n) : 0.;
  vec3 sky = mix(uBounce, uSkyCol, n.y * .5 + .5);
  return uSunCol * front * s * mix(.55, 1., ao) + (sky + lampAt(p, n)) * ao;
}
`;

/** Every instanced thing: houses, trees, crops, bridges. DEPTH builds the version used for shadows, MASKED the cut-out cards. */
export const OBJECT_VERT = /* glsl */ `
in vec4 aShape, aAnchor, aPaint, aNormal, iWhere, iTurn, iTone;
uniform float uScale, uUv, uCard, uSpin, uBob, uBuild, uHouse, uPixel;
uniform vec4 uGrow, uFull, uTiles;
uniform vec2 uWind;
#ifndef DEPTH
out vec3 vPos, vN, vCol, vLocal;
out float vAo;
#endif
out vec4 vSeason;
out vec2 vUv;
flat out float vOwn, vTile;
flat out int vPart;

vec3 spin(vec4 q, vec3 v){ return v + 2. * cross(q.xyz, cross(q.xyz, v) + q.w * v); }

void main(){
  vec3 p = aShape.xyz * uScale, a = aAnchor.xyz * uScale, n = aNormal.xyz;
  vec2 uv = vec2(aShape.w, aAnchor.w) * uUv;
  int part = int(aPaint.a * 255. + .5);
  float own = iTone.a;
  vec4 S = seasonAt(iWhere.xz, own - .5);
  float r = length(iWhere.xz), id = hash(a.xz + a.y);
  if (uHouse > 0. && r < 17.) {
    // Around the plaza the ground stays green, but the houses already belong to a season.
    vec4 W = seasonAt(iWhere.xz * 17. / r, own - .5);
    float k = (1. - smoothstep(12., 17., r)) * (1. - uTo.x) * smoothstep(-5., 5., uFront - r);
    S = mix(W, vec4(W.xyz + vec3(0., 0., W.w), 0.), k);
  }
  float tile = 0.;

  // What each part does as the year turns
  if (part == LEAF || part == CORE) {
    float full = dot(S, uFull), late = part == LEAF ? id * .72 : .22;
    float k = smoothstep(late, late + .28, full);
    p = a + (p - a) * k * (part == LEAF ? uCard : 1.);
    float pick = hash(a.zy + 3.1);
    tile = pick < S.x ? uTiles.x : pick < S.x + S.y ? uTiles.y : uTiles.z;
    p.xz += uWind * (.020 + .012 * sin(uTime * 1.7 + a.x * 2. + iWhere.x)) * sin(uTime * .9 + iWhere.x * .21 + iWhere.z * .17 + a.y) * a.y;
    p.y += .015 * sin(uTime * 3.1 + id * 40.) * uWind.x;
  } else if (part == SNOWROOF) {
    p.y -= (1. - smoothstep(.25, .75, S.w)) * .42;
  } else if (part == PILE) {
    p = a + (p - a) * smoothstep(.2, .7, S.w); p.y -= .3 * (1. - smoothstep(.2, .7, S.w));
  } else if (part == ICICLE) {
    p = a + (p - a) * smoothstep(.45, .85, S.w);
  } else if (part == IVY) {
    p = a + (p - a) * smoothstep(id * .6, id * .6 + .3, 1. - S.w); tile = 3.;
  } else if (part == LITTER) {
    p = a + (p - a) * smoothstep(id * .6, id * .6 + .3, S.z); tile = 2.;
  } else if (part == BLOSSOM) {
    p = a + (p - a) * smoothstep(id * .6, id * .6 + .3, S.x); tile = 1.;
  } else if (part == CROP) {
    p.y *= dot(S, vec4(.42, 1., 1., .5)); p.xz *= .8 + .2 * S.y + .2 * S.z;
    p.xz += uWind * .06 * sin(uTime * 1.4 + iWhere.x * .5 + iWhere.z * .35) * p.y;
  } else if (part == SAIL) {
    p += n * .05 * sin(uTime * 1.3 + p.y * 1.5) * uWind.x;
  }
  p *= dot(S, uGrow);

  // The mill wheel turns until the river around it freezes
  float cs = cos(uSpin), sn = sin(uSpin);
  p.yz = mat2(cs, sn, -sn, cs) * p.yz; n.yz = mat2(cs, sn, -sn, cs) * n.yz;
  if (uBob > 0.) {
    float free = uBob * (1. - smoothstep(.4, .7, S.w)), t = uTime * .8 + own * 20.;
    float tip = .035 * free * sin(t);
    p.y += .05 * free * sin(t * .7) + p.x * tip; p.z += p.y * .05 * free * sin(t * .6 + 1.);
  }

  // Building the village: every layer of a house drops into place, from the fountain outwards
  float at = clamp((uBuild - r) * .10 - p.y * .13 - own * .15, 0., 1.);
  float set = 1. - pow(1. - at, 3.);
  p *= smoothstep(0., .25, at);
  p.y += (1. - set) * 5.;

  vec3 w = iWhere.xyz + spin(iTurn, p) * iWhere.w;
#ifndef DEPTH
  // Bare twigs never get thinner than a pixel, or they would fall apart into dots
  if (part == BARK) w += spin(iTurn, n) * distance(w, uEye) * uPixel * .7 * (1. - min(dot(S, uFull), 1.));
#endif
  vSeason = S; vUv = uv; vOwn = own; vPart = part; vTile = tile;
#ifndef DEPTH
  vPos = w; vN = spin(iTurn, n); vLocal = p; vAo = aNormal.w * 1.02;
  vCol = aPaint.rgb * (part == CROP || part == PETAL ? iTone.rgb : vec3(1.));
#endif
  gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.);
}`;

const CUTOUT = /* glsl */ `
uniform sampler2D uLeaves;
// Leaf shapes are kept as distances, so an edge stays sharp up close. r distance, g which leaf, b vein shade
vec4 leafAt(vec2 uv, float tile){
  vec2 t = vec2(mod(tile, 2.), floor(tile * .5));
  return texture(uLeaves, (clamp(uv, .01, .99) + t) * .5);
}
float cutAt(float d, vec2 uv){
  float w = fwidth(uv.x) + fwidth(uv.y);
  return smoothstep(.5 - .02 - w * 2., .5 + .02 + w * 2., d + min(w * 1.1, .16));
}
float pineAt(vec2 uv){
  float e = abs(uv.y - .5) * 2.;
  float t = abs(fract((uv.x * 9. + e * 1.2) - .5) - .5);
  float w = fwidth(uv.x) * 9. + fwidth(e), shape = 1. - t * .95 - e;
  return mix(smoothstep(-w, w, shape), step(e, .82), smoothstep(.5, 1.6, w)) * step(e, 1.);
}
`;

export const OBJECT_DEPTH_FRAG = /* glsl */ `
in vec4 vSeason; in vec2 vUv; flat in float vOwn, vTile; flat in int vPart;
out vec4 outColor;
${CUTOUT}
void main(){
#ifdef MASKED
  if (vPart == PINE) { if (pineAt(vUv) < .5) discard; }
  else if (leafAt(vUv, vTile).r < .47) discard;
#endif
  outColor = vec4(1.);
}`;

export const OBJECT_FRAG = /* glsl */ `
in vec3 vPos, vN, vCol, vLocal; in vec4 vSeason; in vec2 vUv; in float vAo;
flat in float vOwn, vTile; flat in int vPart;
uniform vec3 uLeaf[12];
uniform vec3 uCore[4];
uniform vec4 uFull;
uniform float uCut; // where a cut-out card ends: low when the edge is smoothed by multisampling
out vec4 outColor;
${CUTOUT}

const vec3 SNOW = vec3(.80, .845, .885);

vec3 three(vec3 a, vec3 b, vec3 c, float k){ return k < .5 ? mix(a, b, k * 2.) : mix(b, c, k * 2. - 1.); }

// Straw in courses, with moss and blossom in spring and stuck leaves in autumn
vec3 thatch(vec2 uv, vec4 S, out float bump){
  float straw = noise(uv * vec2(1.6, .11)).b, patchy = noise(vLocal.xz * .11 + vOwn).r;
  float row = fract(uv.y * 2.3 + (noise(uv * .16).r - .5) * .55);
  float k = clamp((straw * .6 + patchy * .3 + (vOwn - .5) * .16 - .22) * 2.4, 0., 1.);
  vec3 c = three(lin(vec3(.353, .29, .165)), lin(vec3(.525, .439, .247)), lin(vec3(.647, .553, .333)), k) * S.x
         + three(lin(vec3(.50, .376, .173)), lin(vec3(.722, .573, .29)), lin(vec3(.863, .733, .439)), k) * S.y
         + three(lin(vec3(.29, .188, .125)), lin(vec3(.467, .314, .184)), lin(vec3(.608, .439, .267)), k) * S.z
         + three(lin(vec3(.302, .239, .169)), lin(vec3(.435, .353, .251)), lin(vec3(.553, .459, .329)), k) * S.w;
  c = mix(c, lin(vec3(.227, .165, .094)), (1. - smoothstep(0., .22, row)) * .55);
  float moss = smoothstep(.50, .60, patchy + noise(vLocal.xz * .42).r * .3 - .12) * S.x;
  c = mix(c, mix(lin(vec3(.31, .388, .157)), lin(vec3(.529, .6, .29)), noise(vLocal.xz * .7).r), moss * .9);
  float dots = smoothstep(.60, .68, noise(vLocal.xz * .62 + vOwn).b);
  bump = straw * .7 + row * .6;
  c = mix(c, lin(vec3(.812, .416, .125)) * (.6 + .8 * straw), dots * smoothstep(.45, .6, noise(vLocal.zx * .2).g) * S.z);
  return c;
}

// INTERIOR MAPPING: the view ray is followed into a room that is not modelled
vec3 room(vec2 uv, vec3 n, vec3 v){
  vec3 t = normalize(cross(vec3(0., 1., 0.), n));
  vec3 d = vec3(dot(v, t) / .6, v.y / .7, max(-dot(v, n) / .9, 1e-3));
  vec2 hit = (step(0., d.xy) - uv) / (sign(d.xy + 1e-6) * max(abs(d.xy), 1e-3));
  float z = 1. / d.z, far = min(min(hit.x, hit.y), z);
  vec3 h = vec3(uv, 0.) + d * far;
  bool back = z <= min(hit.x, hit.y), flat_ = hit.y < min(hit.x, z);
  vec3 c = back ? lin(vec3(.85, .66, .384)) : lin(vec3(.659, .455, .247));
  if (flat_) c = h.y > .5 ? lin(vec3(.25, .165, .094)) : lin(vec3(.42, .267, .137));
  if (back && abs(h.y - .62) < .05 && abs(h.x - .4) < .32) c = lin(vec3(.227, .141, .075));
  if (back && h.y < .42 && abs(h.x - .3 - vOwn * .3) < .14) c = lin(vec3(.35, .19, .12));
  float lamp = 1. - smoothstep(.05, .9, distance(h, vec3(.62, .55, .8)));
  return c * mix(vec3(.16, .08, .035), vec3(1.6, 1.3, .8), lamp);
}

void main(){
  vec3 n = normalize(gl_FrontFacing ? vN : -vN), face = n;
  vec4 S = vSeason, L = S * vec4(1., 1., 1., uFull.w > 0. ? 1. : .08);
  L /= L.x + L.y + L.z + L.w;
  vec3 c = lin(vCol), glow = vec3(0.);
  float ao = vAo, thin = 0., alpha = 1., snowy = 1., shine = 0.;
  float near = 1. - smoothstep(18., 60., distance(vPos, uEye) * uAir.z);
  vec4 nz = noise(vLocal.xz * .23 + vLocal.y * .17 + vOwn);
  float fine = noise((vLocal.xy + vLocal.zy) * .9).b;

#ifdef MASKED
  if (vPart == PINE) {
    alpha = pineAt(vUv);
    float e = abs(vUv.y - .5) * 2.;
    float k = (1. - smoothstep(.26, .44, e + (nz.r - .5) * 1.5)) * smoothstep(.05, .4, vN.y);
    c *= .8 + .5 * nz.g; c = mix(c * vec3(.86, 1.05, .72), c, S.w);
    c = mix(c, SNOW * vec3(.95, .98, 1.), k * smoothstep(.2, .8, S.w));
    snowy = 0.; thin = .25;
  } else {
    vec4 leaf = leafAt(vUv, vTile);
    alpha = cutAt(leaf.r, vUv);
    float tint = (vCol.r - .533) / .467;
    snowy = 0.; thin = .55;
    if (vPart == LEAF) {
      float k = clamp(tint * .42 + leaf.g * .18 + vOwn * .40, 0., 1.);
      vec3 l = three(uLeaf[0], uLeaf[1], uLeaf[2], k) * L.x + three(uLeaf[3], uLeaf[4], uLeaf[5], k) * L.y
             + three(uLeaf[6], uLeaf[7], uLeaf[8], k) * L.z + three(uLeaf[9], uLeaf[10], uLeaf[11], k) * L.w;
      c = l * (.72 + .4 * leaf.b);
    } else c *= .75 + .5 * leaf.g;
    if (vPart == IVY) c = mix(c, lin(vec3(.62, .20, .10)) * (.6 + leaf.g), S.z);
    if (vPart == SPROUT) c = mix(c, c * vec3(1.5, 1.05, .5), S.z);
    n = normalize(vN); face = n;
  }
#else
  if (vPart == CORE) {
    float k = clamp(nz.r * .35 + (vCol.r - .467) / .533 * .2 + vOwn * .4, 0., 1.);
    // the inside of a crown: flecks as big as leaves hide that it is a simple shape
    float fleck = noise((vLocal.xy + vLocal.zz) * .55).b * .6 + noise((vLocal.zy - vLocal.xx) * .9).b * .4;
    c = (uCore[0] * L.x + uCore[1] * L.y + uCore[2] * L.z + uCore[3] * L.w) * (.62 + .5 * k) * (.35 + 1.25 * fleck);
    n = normalize(n + (vec3(fleck, nz.r, fine) - .5) * 1.4);
    snowy = 0.; thin = .15;
  } else if (vPart == THATCH) {
    float b; c = thatch(vUv, S, b); ao *= .72 + .34 * b;
    n = normalize(n + vec3(nz.g - .5, 0., nz.r - .5) * .35 * near);
  } else if (vPart == SNOWROOF) {
    // thatch peeks out at the eaves
    if (vUv.y + nz.r * .25 > 2.75 && vUv.y < 8.) { float b; c = thatch(vUv, vec4(0., 0., 0., 1.), b); }
    else c = SNOW * mix(vec3(.90, .95, 1.), vec3(1.04), nz.r);
    if (S.w < .27) discard;
    snowy = 0.; thin = .12;
  } else if (vPart == PILE || vPart == ICICLE) {
    c = vPart == PILE ? SNOW * (.94 + .1 * nz.r) : vec3(.62, .78, .86); snowy = 0.; thin = .3; shine = vPart == ICICLE ? .6 : 0.;
  } else if (vPart == GLASS) {
    vec3 v = normalize(vPos - uEye);
    vec3 inside = room(vUv, n, v);
    float lit = mix(.30, 1.5, clamp(S.z + S.w, 0., 1.)) + uNight * 2.4;
    float f = .04 + .96 * pow(1. - max(dot(-v, n), 0.), 5.);
    vec3 mirror = skyAt(reflect(v, n));
    glow = mix(inside * vec3(1., .62, .32) * lit, mirror, f * .8); c = vec3(.01); snowy = 0.;
  } else if (vPart == LAMP) {
    glow = vec3(1., .52, .16) * (1.6 + 7. * uNight) * (.92 + .08 * sin(uTime * 9. + vOwn * 60.)); c = vec3(.4); snowy = 0.;
  } else if (vPart == WATER) {
    float r = length(vLocal.xz);
    float ring = sin(r * 22. - uTime * 5.) * .5 + .5;
    float net = 1. - smoothstep(.0, .14, noise(vLocal.xz * .30 + uTime * .013).a);
    c = mix(lin(vec3(.30, .62, .68)), lin(vec3(.89, .98, 1.)), net * .55 + ring * .10);
    n = normalize(n + vec3(vLocal.x, 0., vLocal.z) / max(r, .1) * (ring - .5) * .3);
    c = mix(c, vec3(.55, .72, .8), smoothstep(.5, .9, S.w)); shine = .8; snowy = .3;
  } else if (vPart == SPRAY) {
    c = vec3(.75, .88, .92); glow = c * .10 * uSkyCol; thin = .6; snowy = 0.;
  } else if (vPart == STONE) {
    c *= .82 + .4 * nz.r; c *= mix(1., .82 + .36 * fine, near);
    float moss = smoothstep(.54, .66, noise(vPos.xz * .06).r) * (.25 + .8 * max(face.y, 0.));
    c = mix(c, lin(vec3(.4, .478, .2)), moss * .5 * (1. - S.w));
  } else if (vPart == PAVING) {
    vec2 q = vPos.xz; float r = length(q) / 7.4, a = atan(q.y, q.x);
    float star = pow(1. - abs(sin(a * 4.)), 3.);
    float mark = max((1. - smoothstep(star * .36 + .44, star * .36 + .47, r)) * smoothstep(.43, .44, r), smoothstep(.955, .965, r) * (1. - smoothstep(.985, .995, r)));
    c *= .85 + .35 * nz.r;
    c = mix(c, sin(a * 4.) > 0. ? lin(vec3(.553, .357, .227)) : lin(vec3(.42, .29, .204)), mark * .5 * smoothstep(.3, .46, noise(q * .17).r));
    // from afar the snow closes the joints
    float filled = S.w * (1. - near); c = mix(c, SNOW, filled); ao = mix(ao, 1., filled); n = normalize(mix(n, vec3(0., 1., 0.), filled));
  } else if (vPart == WOOD) {
    c *= .72 + .55 * noise(vUv * vec2(.12, 1.1)).r; c *= mix(1., .8 + .4 * noise(vUv * vec2(.5, 5.)).b, near);
  } else if (vPart == PLASTER) {
    c *= .84 + .3 * nz.r; c = mix(c, lin(vec3(.49, .416, .298)), .5 * (1. - smoothstep(.2, .9, vLocal.y)));
  } else if (vPart == BARK) {
    c *= .65 + .8 * noise(vec2(vUv.y * 3., vUv.x * .3)).b;
    c = mix(c, SNOW, S.w * .34 * (1. - near)); // snow on twigs too thin to show it
  } else if (vPart == HAY) {
    c *= .6 + .8 * noise(vec2(vLocal.x + vLocal.z, vLocal.y * 5.) * .35).b;
  } else if (vPart == CROP) {
    vec3 stubble = lin(vec3(.847, .784, .627)) * (vCol.g * .5 + .6);
    c = c * (S.y + S.z) + mix(c, lin(vec3(.50, .66, .22)), .78) * S.x + stubble * S.w; thin = .5; snowy = .5;
    ao = clamp(ao + .1, 0., 1.);
  } else if (vPart == PETAL) {
    c *= 1.05; thin = .5; snowy = 0.;
  } else if (vPart == SAIL) {
    c *= 1. - .35 * (1. - smoothstep(.0, .05, abs(fract(vUv.x * 3.) - .5))); thin = .6; snowy = .15;
  } else if (vPart == PUMPKIN) {
    c = mix(c, lin(vec3(.36, .48, .16)), S.y) * (.8 + .4 * nz.r); shine = .15;
  }
  // SNOW settles on whatever faces up
  float lie = snowy * S.w * smoothstep(.45, .8, face.y + (nz.r - .5) * .7 + (vPart == BARK ? .22 : 0.));
  c = mix(c, SNOW, smoothstep(.15, .55, lie) * min(1., snowy + .3));
#endif

  if (uClay > .5) { c = vec3(.50, .47, .43); glow *= .3; }
  vec3 l = lightAt(vPos, n, ao, thin);
  c = c * l + glow;
  if (shine > 0.) {
    vec3 v = normalize(uEye - vPos), h = normalize(v + uSunDir);
    c += shine * uSunCol * pow(max(dot(n, h), 0.), 90.) * 2.;
  }
#ifdef MASKED
  if (alpha < uCut) discard;
#endif
  outColor = vec4(airAt(c, vPos), alpha);
}`;

/** Season colours on the ground: four painted pictures, mixed where the seasons meet. */
const GROUND = /* glsl */ `
uniform sampler2D uSpring, uSummer, uAutumn, uWinter;
float splat(float w, float nz, float amp, float soft){
  return smoothstep(.5 - soft, .5 + soft, w + (nz - .5) * w * (1. - w) * 4. * amp);
}
vec3 groundColor(vec2 p, vec4 S, out float snow){
  vec2 uv = mapUv(p);
  float big = noise(p * .009).r, mid = noise(p * .043 + .3).g, nz = big * .5 + mid * .5;
  float su = splat(S.y, nz, 3.2, .12), au = splat(min(S.z + S.w, 1.), nz, 3.2, .12);
  snow = splat(S.w, nz, 3.6, .10);
  vec3 c = texture(uSpring, uv).rgb;
  if (su > 0.) c = mix(c, texture(uSummer, uv).rgb, su);
  if (au > 0.) c = mix(c, texture(uAutumn, uv).rgb, au);
  float thaw = smoothstep(.06, .32, S.w) * smoothstep(.42, .54, noise(p * .025 + .7).r);
  c = lin(c);
  c = mix(c, lin(vec3(.376, .29, .208)) * (.5 + mid), thaw * .6 * (1. - snow) * step(.05, groundAt(p)));
  if (snow > 0.) c = mix(c, lin(texture(uWinter, uv).rgb), snow);
  return c;
}
`;

/** The terrain, its cut sides, and a faint grid of light where the village is still being built. */
export const TERRAIN_VERT = /* glsl */ `
in vec3 aPlace; in vec3 aFacing;
uniform float uBuild;
out vec3 vPos, vN; out vec4 vSeason; out float vTop;
void main(){
  vec3 p = aPlace;
  vTop = groundAt(p.xz);
  vSeason = seasonAt(p.xz, 0.);
  if (aFacing.y > .02 && p.y > .1) p.y += vSeason.w * .10 * noise(p.xz * .06).r;
  float up = smoothstep(0., 14., uBuild - length(p.xz));
  if (p.y > -6.9) p.y = mix(aFacing.y > .02 ? .4 : p.y, p.y, up);
  vPos = p; vN = aFacing;
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
}`;

export const TERRAIN_FRAG = /* glsl */ `
in vec3 vPos, vN; in vec4 vSeason; in float vTop;
uniform float uBuild;
out vec4 outColor;
${GROUND}
void main(){
  vec3 n = normalize(vN), c;
  vec2 p = vPos.xz;
  float snow = 0., ao = 1.;
  if (abs(n.y) < .02) {
    // The cut through the soil: turf, earth, clay and stones
    float d = vTop - vPos.y, along = p.x + p.y;
    float nz = noise(vec2(along, vPos.y) * .05).r, k = (d + (nz - .5) * 3.2) * .13;
    c = mix(lin(vec3(.35, .255, .17)), lin(vec3(.42, .30, .204)), smoothstep(0., .16, k));
    c = mix(c, lin(vec3(.61, .47, .335)), smoothstep(.17, .24, k)); c = mix(c, lin(vec3(.45, .328, .23)), smoothstep(.45, .52, k)); c = mix(c, lin(vec3(.36, .266, .19)), smoothstep(.72, .8, k));
    c = mix(c, lin(vec3(.60, .555, .49)), (1. - smoothstep(.03, .05, noise(vec2(along, vPos.y * 1.7) * .06).a)) * .8 * step(.6, noise(vec2(along, vPos.y) * .021).g));
    c *= .75 + .5 * noise(vec2(along, vPos.y) * .4).b;
    c = mix(c, mix(lin(vec3(.337, .42, .165)), vec3(.80, .85, .9), vSeason.w), 1. - smoothstep(.12, .34, d));
    if (vTop < 0. && vPos.y > vTop) c = vec3(.05, .22, .26);
  } else {
    c = groundColor(p, vSeason, snow);
    float near = 1. - smoothstep(4., 26., distance(vPos, uEye) * uAir.z);
    if (near > 0.) {
      float a = noise(p * .37).b, b = noise(p * 1.13 + .5).b;
      c *= 1. + (a * .6 + b * .5 - .55) * .75 * near * mix(1., .35, snow);
      n = normalize(n + vec3(noise(p * .31).r - .5, 0., noise(p * .31 + .4).r - .5) * .5 * near);
    }
    // CAUSTICS on the bed: two nets of light that drift over each other
    float deep = -vPos.y;
    if (deep > .02) {
      vec2 q = p + (noise(p * .05).rg - .5) * 1.4;
      float e = noise(q * .060 + uTime * vec2(.0016, .0011)).a, f = noise(q * .083 + .37 - uTime * vec2(.0013, .0019)).a;
      float net = pow(1. - smoothstep(0., .22, e), 3.) + .6 * pow(1. - smoothstep(0., .22, f), 3.);
      c += vec3(.62, .95, .80) * net * smoothstep(.06, .4, deep) * (1. - smoothstep(1.2, 2.4, deep)) * (1. - vSeason.w) * .5 * (1. - uNight);
    }
  }
  if (uClay > .5) c = vec3(.50, .47, .43);
  vec3 l = lightAt(vPos, n, ao, snow * .10);
  c *= l;
  float edge = uBuild - length(p) + (noise(p * .03).r - .5) * 6.;
  if (edge < 14.) {
    vec2 g = abs(fract(p * .5) - .5) / fwidth(p * .5);
    vec3 plan = mix(vec3(.016, .03, .026), vec3(.10, .26, .20), 1. - min(min(g.x, g.y), 1.));
    c = mix(plan, c, smoothstep(4., 12., edge));
    c += vec3(1.5, .85, .30) * exp(-abs(edge - 7.) * 1.1);
  }
  outColor = vec4(airAt(c, vPos), 1.);
}`;

/** Grass that follows a walking visitor: one patch of blades, wrapped around them. */
export const GRASS_VERT = /* glsl */ `
in vec3 aBlade; in vec4 iSeed;
uniform float uSpan;
uniform vec2 uWind;
out vec3 vPos, vCol; out float vUp;
${GROUND}
void main(){
  vec2 c = uEye.xz;
  vec2 p = c + (fract(iSeed.xy - c / uSpan) - .5) * uSpan;
  float away = length(p - c) / (uSpan * .5);
  vec4 S = seasonAt(p, 0.);
  float grow = texture(uSoft, mapUv(p)).a * (1. - smoothstep(.65, 1., away)) * smoothstep(0., .1, away);
  grow *= dot(S, vec4(.75, 1., .8, .45)) * (.55 + .8 * iSeed.z) * step(max(abs(p.x), abs(p.y)), 53.);
  grow *= smoothstep(.25, .45, noise(p * .05).r + .2 * S.y);
  float a = iSeed.w * 6.2832, k = cos(a), s = sin(a);
  vec3 b = aBlade * vec3(1., .30, 1.) * grow;
  float sway = uTime * 1.5 + p.x * .35 + p.y * .25;
  b.xz += uWind * (.05 * sin(sway) + .03 * sin(sway * 2.7 + iSeed.z * 9.)) * aBlade.y * aBlade.y;
  vec3 w = vec3(p.x, groundAt(p), p.y) + vec3(k * b.x - s * b.z, b.y, s * b.x + k * b.z);
  float snow;
  vec3 g = groundColor(p, vec4(S.xyz + vec3(0., 0., S.w), 0.), snow);
  vCol = g * mix(.55, 1.5, aBlade.y) * (.8 + .4 * iSeed.z);
  // some tufts carry a flower in spring, and frost in winter
  if (iSeed.z > .86 && aBlade.y > .9) vCol = mix(vCol, iSeed.w > .6 ? vec3(.86, .84, .72) : iSeed.w > .3 ? vec3(.82, .36, .52) : vec3(.86, .62, .10), S.x);
  vCol = mix(vCol, vec3(.72, .78, .84), S.w * smoothstep(.4, 1., aBlade.y) * .8);
  vPos = w; vUp = aBlade.y;
  gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.);
}`;

export const GRASS_FRAG = /* glsl */ `
in vec3 vPos, vCol; in float vUp;
out vec4 outColor;
void main(){
  vec3 c = uClay > .5 ? vec3(.5, .47, .43) : vCol;
  c *= lightAt(vPos, vec3(0., 1., 0.), mix(.5, 1., vUp), .45);
  outColor = vec4(airAt(c, vPos), 1.);
}`;

/** Two flocks that circle the village. */
export const BIRD_VERT = /* glsl */ `
in vec3 aWing; in vec4 iSeed;
out vec3 vPos; out float vShade;
void main(){
  float flock = step(.5, iSeed.w), t = uTime * .10 + flock * 3.;
  float a = t + iSeed.x * .5;
  float r = 26. + flock * 12. + iSeed.y * 6.;
  vec3 c = vec3(cos(a) * r + (flock - .5) * 12., 15. + flock * 5. + iSeed.z * 3. + sin(t * 1.7 + iSeed.x * 4.), sin(a * 1. + .4 * sin(a)) * r);
  vec3 f = normalize(vec3(-sin(a), 0., cos(a))), s = vec3(f.z, 0., -f.x);
  float flap = sin(uTime * 7. + iSeed.x * 40.) * (.35 + .65 * smoothstep(-.2, .5, sin(uTime * .6 + iSeed.y * 20.)));
  vec3 p = c + (s * aWing.x + f * aWing.z + vec3(0., abs(aWing.x) * flap * .8, 0.)) * .55;
  vPos = p; vShade = .5 + .5 * abs(aWing.x);
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
}`;

export const BIRD_FRAG = /* glsl */ `
in vec3 vPos; in float vShade;
out vec4 outColor;
void main(){ outColor = vec4(airAt(vec3(.75, .76, .78) * vShade * (uSkyCol + uSunCol * .5), vPos), 1.); }`;

/** Behind everything: sky, clouds, stars and northern lights over the winter side. */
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
uniform float uFrozen;
out vec4 outColor;
void main(){
  vec3 v = normalize(vRay);
  vec3 c = skyAt(v);
  c += uSunCol * smoothstep(.99925, .9996, dot(v, uSunDir)) * mix(9., 3., uNight);
  if (v.y > .005) {
    vec2 q = v.xz / (v.y + .12);
    float a = noise(q * .055 + uTime * .0006).r, b = noise(q * .16 - uTime * .0004).g;
    float cloud = smoothstep(.50, .74, a * .72 + b * .34) * smoothstep(.0, .22, v.y);
    c = mix(c, uHorizon * 1.05 + uSunCol * .32, cloud * mix(.75, .10, uNight));
    if (uNight > .01) {
      vec2 g = q * 34.; vec2 i = floor(g);
      float h = hash(i), d = length(fract(g) - .5 - (vec2(hash(i + 7.), hash(i + 13.)) - .5) * .7);
      c += vec3(.9, .95, 1.) * step(.93, h) * (1. - smoothstep(.02, .09, d)) * (h - .9) * 14. * uNight * (.7 + .3 * sin(uTime * 2. + h * 90.)) * smoothstep(.02, .3, v.y);
      float band = 0.;
      for (float k = 0.; k < 3.; k++) {
        float line = v.z * .9 + .55 + k * .17 + .22 * sin(v.x * 3.2 + k * 1.7 + uTime * .09) + .06 * sin(v.x * 11. + uTime * .23);
        band += exp(-abs(line) * 26.) * (.6 + .5 * noise(vec2(v.x * .6 + uTime * .004, k * .3)).b);
      }
      c += band * mix(vec3(.10, .95, .50), vec3(.45, .22, .85), smoothstep(.30, .85, v.y)) * smoothstep(.06, .3, v.y) * uNight * uFrozen * .55;
    }
  } else {
    // Below the horizon: a sea of mist
    float m = noise(vRay.xz / max(-vRay.y, 1.) * .12 + uTime * .0012).r;
    c = mix(c, uHorizon * mix(.86, 1.06, m), smoothstep(0., -.25, v.y));
  }
  outColor = vec4(c, 1.);
}`;

export const SCREEN_VERT = /* glsl */ `
in vec3 position;
out vec2 vUv;
void main(){ vUv = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }`;

export const COPY_FRAG = /* glsl */ `
in vec2 vUv; uniform sampler2D uScene; out vec4 outColor;
void main(){ outColor = vec4(texture(uScene, vUv).rgb, 1.); }`;

const DEPTH = /* glsl */ `
uniform sampler2D uScene, uDepth;
uniform vec4 uLens; // near, far, 1 / width, 1 / height
uniform mat4 uView, uProject, uUnproject;
float farAt(vec2 uv){
  float z = texture(uDepth, uv).r * 2. - 1.;
  return 2. * uLens.x * uLens.y / (uLens.y + uLens.x - z * (uLens.y - uLens.x));
}
`;

/** One sheet at height zero. The scene behind it is already drawn, so it can be bent and mirrored. */
export const WATER_VERT = /* glsl */ `
in vec3 position;
out vec3 vPos; out float vFar;
void main(){
  vPos = vec3(position.x * SIZE * .5, 0., position.y * SIZE * .5);
  vec4 v = viewMatrix * vec4(vPos, 1.);
  vFar = -v.z;
  gl_Position = projectionMatrix * v;
}`;

export const WATER_FRAG = /* glsl */ `
in vec3 vPos; in float vFar;
uniform float uSteps, uBuild;
out vec4 outColor;
${DEPTH}
vec3 three(vec3 a, vec3 b, vec3 c, float k){ return k < .5 ? mix(a, b, k * 2.) : mix(b, c, k * 2. - 1.); }
vec3 mirror(vec3 p, vec3 d){
  vec3 sky = skyAt(d);
  if (uSteps < 1.) return sky;
  vec3 a = (uView * vec4(p, 1.)).xyz, b = (uView * vec4(d, 0.)).xyz;
  float len = .35;
  vec3 q = a + b * grain() * .25;
  for (float i = 0.; i < uSteps; i++) {
    q += b * len; len *= 1.16;
    vec4 s = uProject * vec4(q, 1.);
    vec2 uv = s.xy / s.w * .5 + .5;
    if (s.w < 0. || any(lessThan(uv, vec2(0.))) || any(greaterThan(uv, vec2(1.)))) break;
    float gap = -q.z - farAt(uv);
    if (gap > 0. && gap < len * 1.6 + .25) {
      float edge = smoothstep(0., .08, uv.x) * smoothstep(1., .92, uv.x) * smoothstep(1., .90, uv.y);
      return mix(sky, texture(uScene, uv).rgb, edge);
    }
  }
  return sky;
}
void main(){
  vec2 uv = gl_FragCoord.xy * uLens.zw, p = vPos.xz;
  float depth = -groundAt(p);
  if (depth < -.03 || farAt(uv) < vFar - .02) discard;
  if (uBuild - length(p) < 12.) discard;
  vec4 m = texture(uSoft, mapUv(p)), S = seasonAt(p, 0.);
  float lake = m.r;
  vec2 flow = (m.gb * 2. - 1.) * 1.1; if (length(flow) < .06) flow = vec2(0.);

  // FLOW MAP: two copies of the ripples slide downstream and take turns
  float t = uTime * .22, a = fract(t), b = fract(t + .5), blend = abs(a * 2. - 1.);
  vec2 drift = uTime * vec2(.010, .006);
  vec2 qa = p - flow * a * 1.8 + drift * lake * 6., qb = p - flow * b * 1.8 + 7.3 + drift * lake * 6.;
  vec2 ra = noise(qa * .11).rg + noise(qa * .37).gr * .5, rb = noise(qb * .11).rg + noise(qb * .37).gr * .5;
  vec2 rip = mix(ra, rb, blend) - .75;
  vec3 v = normalize(vPos - uEye);
  vec3 n = normalize(vec3(rip.x * .42, 1., rip.y * .42));

  float ice = smoothstep(.42, .58, S.w * smoothstep(.08, .3, lake) + (noise(p * .045).r - .5) * .9 * S.w * (1. - S.w) * 4.);
  ice = max(ice, smoothstep(.55, .95, S.w) * (1. - smoothstep(.10, .45, depth + noise(p * .1).r * .3)));

  vec3 c = vec3(0.);
  float shade = shadowAt(vPos, vec3(0., 1., 0.));
  vec3 l = uSunCol * max(uSunDir.y, 0.) * mix(.35, 1., shade) + uSkyCol + lampAt(vPos, vec3(0., 1., 0.));
  float f = .02 + .98 * pow(1. - max(dot(-v, n), 0.), 5.);
  if (ice < .999) {
    vec2 bent = uv + n.xz * clamp(depth, 0., 1.) * .9 / vFar;
    if (farAt(bent) < vFar) bent = uv;
    vec3 under = texture(uScene, bent).rgb;
    float d = depth * .4;
    vec3 deep = mix(mix(lin(vec3(.706, .839, .729)), lin(vec3(.42, .722, .635)), smoothstep(0., .10, d)), lin(vec3(.208, .58, .557)), smoothstep(.08, .32, d));
    deep = mix(mix(deep, lin(vec3(.125, .431, .463)), smoothstep(.3, .62, d)), lin(vec3(.09, .318, .376)), smoothstep(.6, 1., d));
    vec3 run = mix(mix(lin(vec3(.545, .584, .514)), lin(vec3(.373, .478, .482)), smoothstep(0., .18, depth)), lin(vec3(.216, .329, .373)), smoothstep(.2, 1., depth));
    vec3 body = mix(run, deep, lake) * l * 1.05;
    vec2 q = p + (noise(p * .04).rg - .5) * 2.;
    q += (noise(p * .13 + uTime * .002).rg - .5) * 1.6;
    float net = pow(1. - smoothstep(0., .26, noise(q * .055 + uTime * vec2(.0014, .0009)).a), 2.5) * (.35 + noise(p * .05 - uTime * .001).g);
    body += lin(vec3(.725, .953, .902)) * net * lake * .26 * l * (1. - smoothstep(.3, 2.6, depth) * .75);
    c = mix(under * mix(vec3(1.), vec3(.55, .86, .84), smoothstep(0., .9, depth)), body, mix(.32, .92, smoothstep(0., 1.5, depth)));
    vec3 h = normalize(uSunDir - v);
    vec3 gleam = uSunCol * (pow(max(dot(normalize(n * vec3(2.4, 1., 2.4)), h), 0.), 420.) * 3.) * shade;
    c = mix(c, mirror(vPos, normalize(reflect(v, normalize(vec3(n.x * .35, 1., n.z * .35))))), f) + gleam;
    // foam lace along the shore, streaks in the current
    float lace = noise(p * .19 - flow * uTime * .02).r;
    float foam = (1. - smoothstep(.02, .06 + lake * .16, depth)) * smoothstep(.40, .58, lace) * (.22 + .55 * lake);
    float run2 = length(flow);
    vec2 dir = run2 > 0. ? flow / run2 : vec2(1., 0.);
    float streak = noise(vec2(dot(p, dir) * .030 - uTime * .035, dot(p, vec2(-dir.y, dir.x)) * .22)).r;
    foam = max(foam, smoothstep(.60, .80, streak) * .16 * min(run2, 1.) * smoothstep(.15, .5, depth));
    c = mix(c, vec3(.86, .93, .92) * l, foam);
    // BIOLUMINESCENCE: plankton that shows once the sun is gone
    vec4 cell = noise(p * .105 + .2);
    float speck = smoothstep(.62, .80, noise(p * .74 + rip * .02).b) * smoothstep(.5, .66, noise(p * .032 + uTime * .0012).r);
    float shallow = smoothstep(.02, .3, depth) * (1. - smoothstep(.6, 2.4, depth));
    c += vec3(.05, .85, 1.) * speck * shallow * (.05 + 1.9 * uNight) * (.6 + .6 * cell.g) * (1. - S.w);
  }
  if (ice > 0.) {
    vec2 q = p + (noise(p * .035).rg - .5) * 3.;
    float big = noise(q * .020).a, small = noise(q * .049 + .3).a;
    float w = fwidth(big) * 1.5;
    float crack = max(1. - smoothstep(.0, .014 + w, big), (1. - smoothstep(0., .011 + w, small)) * .5);
    vec3 s = three(lin(vec3(.271, .40, .447)), lin(vec3(.404, .525, .561)), lin(vec3(.592, .675, .69)), smoothstep(.3, .7, noise(p * .012).r));
    s = mix(s, lin(vec3(.875, .918, .941)), 1. - smoothstep(0., .5, depth));
    float driftSnow = smoothstep(.56, .70, noise(p * .018 + .4).g) * .75;
    s = mix(s, vec3(.84, .90, .94), max(crack * .9, driftSnow));
    vec3 k = normalize(vec3(rip.x * .03, 1., rip.y * .03));
    s = s * l; s = mix(s, mirror(vPos, reflect(v, k)), (.03 + .97 * pow(1. - max(dot(-v, k), 0.), 5.)) * (1. - driftSnow));
    vec3 h = normalize(uSunDir - v);
    s += uSunCol * pow(max(dot(k, h), 0.), 300.) * 3. * shade;
    c = mix(c, s, ice);
  }
  if (uClay > .5) c = vec3(.40, .43, .46) * l;
  outColor = vec4(airAt(c, vPos), 1.);
}`;

/** Snow, petals, leaves, dust and fireflies: whichever season a mote is in decides what it is. */
export const MOTE_VERT = /* glsl */ `
in vec3 position; in vec4 iSeed;
uniform vec4 uBox; // centre x, centre z, width, height
uniform float uMote, uBuild, uPixel;
uniform vec3 uRight, uUp;
out vec2 vUv; out float vFar; out vec4 vCol; flat out float vKind;
void main(){
  float pick = iSeed.w, speed = .6 + .8 * iSeed.z;
  vec2 wind = vec2(sin(uTime * .3 + iSeed.x * 30.), cos(uTime * .24 + iSeed.y * 30.)) * .7 + vec2(uTime * .25, uTime * .1);
  vec2 p = uBox.xy + (fract(iSeed.xy + (wind - uBox.xy) / uBox.z) - .5) * uBox.z;
  vec4 S = seasonAt(p, 0.);
  float kind = pick < S.x ? 0. : pick < S.x + S.y ? 1. : pick < S.x + S.y + S.z ? 2. : 3.;
  float fall = kind == 1. ? .02 : kind == 3. ? .55 : .38;
  float y = fract(iSeed.z * 7.3 + iSeed.x - uTime * fall * speed / uBox.w) * uBox.w;
  float a = uTime * (.8 + iSeed.z * 2.) + iSeed.x * 40., size = uMote * (.6 + .8 * fract(iSeed.y * 9.));
  float show = step(max(abs(p.x), abs(p.y)), 54.) * smoothstep(0., .4, y) * (1. - smoothstep(.8, 1., y / uBox.w));
  vec4 c;
  if (kind == 0.) c = vec4(mix(vec3(.93, .60, .70), vec3(1., .88, .90), iSeed.z), 1.);
  else if (kind == 2.) c = vec4(mix(vec3(.72, .20, .05), vec3(.92, .55, .10), fract(iSeed.z * 5.)), 1.);
  else if (kind == 3.) { c = vec4(vec3(.93, .96, 1.), 1.); size *= .75; }
  else {
    y *= .30;
    float blink = smoothstep(.1, 1., sin(uTime * (.8 + iSeed.z) + iSeed.x * 60.));
    c = vec4(mix(vec3(.9, .85, .6), vec3(.62, 1., .16) * 6. * blink, uNight), mix(.22, blink, uNight)); size *= mix(.45, 1.3, uNight);
    show *= step(fract(iSeed.y * 23.), mix(.5, .34, uNight));
  }
  show *= step(length(p), uBuild - 10.);
  vec3 w = vec3(p.x, max(groundAt(p), 0.) + y, p.y);
  vec4 v = viewMatrix * vec4(w, 1.);
  vFar = -v.z;
  show *= smoothstep(1.4, 4.5, vFar);
  // never thinner than a pixel, only fainter
  float least = uPixel * vFar * .9, big = max(size, least);
  c.a *= clamp(size * size / (big * big), .25, 1.);
  float turn = kind == 1. || kind == 3. ? 1. : cos(a);
  vec2 q = position.xy * vec2(turn, 1.);
  q = mat2(cos(a * .5), sin(a * .5), -sin(a * .5), cos(a * .5)) * q;
  vUv = position.xy; vKind = kind; vCol = c;
  if (kind != 1.) vCol.rgb *= uSkyCol * 1.3 + uSunCol * .55;
  w += (uRight * q.x + uUp * q.y) * big * show;
  gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.);
}`;

export const MOTE_FRAG = /* glsl */ `
in vec2 vUv; in float vFar; in vec4 vCol; flat in float vKind;
out vec4 outColor;
${DEPTH}
void main(){
  float gap = farAt(gl_FragCoord.xy * uLens.zw) - vFar;
  if (gap < 0.) discard;
  float r = length(vUv), a = vKind == 1. || vKind == 3. ? 1. - smoothstep(.35, 1., r) : 1. - smoothstep(.85, 1., length(vUv * vec2(1., 1.7 + .8 * vUv.x)));
  outColor = vec4(vCol.rgb, vCol.a * a);
}`;

/** Chimney smoke: slow puffs that lean with the wind. */
export const SMOKE_VERT = /* glsl */ `
in vec3 position; in vec4 iStack; in float iPuff;
uniform vec3 uRight, uUp;
uniform float uBuild;
out vec2 vUv; out float vFar, vThick; out vec3 vCol;
void main(){
  vec4 S = seasonAt(iStack.xz, 0.);
  float t = fract(uTime * .07 + iPuff + iStack.w), seed = iStack.w * 30. + iPuff * 17.;
  float warm = clamp(S.w + S.z * .8 + uNight * .8, 0., 1.);
  vec3 w = iStack.xyz + vec3(t * t * 2.4 + sin(seed + t * 5.) * .22 * t, t * 3.4, t * t * 1.1 + cos(seed + t * 4.) * .22 * t);
  float size = .16 + t * .75;
  vec4 v = viewMatrix * vec4(w, 1.);
  vFar = -v.z; vUv = position.xy;
  vThick = smoothstep(0., .1, t) * (1. - smoothstep(.35, 1., t)) * .34 * warm * smoothstep(24., 34., uBuild - length(iStack.xz));
  vCol = vec3(.78, .79, .81) * (uSkyCol * 1.5 + uSunCol * .5) + vec3(.35, .16, .05) * uNight * (1. - t) * .5;
  w += (uRight * position.x + uUp * position.y) * size;
  gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.);
}`;

export const SMOKE_FRAG = /* glsl */ `
in vec2 vUv; in float vFar, vThick; in vec3 vCol;
out vec4 outColor;
${DEPTH}
void main(){
  float gap = farAt(gl_FragCoord.xy * uLens.zw) - vFar;
  float a = vThick * smoothstep(1., 0., length(vUv)) * smoothstep(-.1, .5, gap);
  if (a < .004) discard;
  outColor = vec4(vCol, a);
}`;

export const DOWN_FRAG = /* glsl */ `
in vec2 vUv; uniform sampler2D uScene; uniform vec2 uStep; uniform float uKnee; out vec4 outColor;
void main(){
  vec3 c = vec3(0.);
  // four reads on texel corners cover sixteen texels
  for (int i = 0; i < 4; i++) {
    vec3 s = min(texture(uScene, vUv + (vec2(i & 1, i >> 1) * 2. - 1.) * uStep).rgb, vec3(24.));
    if (uKnee > 0.) { float l = max(s.r, max(s.g, s.b)); s *= smoothstep(uKnee, uKnee * 2.2, l) / (1. + l * .08); }
    c += s;
  }
  outColor = vec4(c * .25, 1.);
}`;

export const UP_FRAG = /* glsl */ `
in vec2 vUv; uniform sampler2D uScene; uniform vec2 uStep; out vec4 outColor;
void main(){
  vec3 c = texture(uScene, vUv).rgb * 4.;
  c += (texture(uScene, vUv + uStep * vec2(1., 0.)).rgb + texture(uScene, vUv - uStep * vec2(1., 0.)).rgb + texture(uScene, vUv + uStep * vec2(0., 1.)).rgb + texture(uScene, vUv - uStep * vec2(0., 1.)).rgb) * 2.;
  c += texture(uScene, vUv + uStep).rgb + texture(uScene, vUv - uStep).rgb + texture(uScene, vUv + uStep * vec2(1., -1.)).rgb + texture(uScene, vUv - uStep * vec2(1., -1.)).rgb;
  outColor = vec4(c / 16., 1.);
}`;

/** Film: bloom, AgX (Blender's own view transform), then the print the visitor picked. */
export const FINAL_FRAG = /* glsl */ `
in vec2 vUv;
uniform sampler2D uScene, uBloom, uGlyphs;
uniform vec4 uPage; // width, height, print style, size of a printed cell in pixels
uniform float uExposure, uTime, uSmooth;
out vec4 outColor;

float edge(vec2 uv){ float l = dot(texture(uScene, uv).rgb, vec3(.3, .59, .11)); return l / (.4 + l); }
// Without multisampling, jagged edges are blended along their own direction (FXAA)
vec3 sceneAt(vec2 uv){
  vec3 c = texture(uScene, uv).rgb;
  if (uSmooth < .5) return c;
  vec2 p = 1. / uPage.xy, k = vec2(1., -1.);
  float m = edge(uv), a = edge(uv + k.yy * p), b = edge(uv + k.xy * p), d = edge(uv + k.yx * p), e = edge(uv + k.xx * p);
  float lo = min(m, min(min(a, b), min(d, e))), hi = max(m, max(max(a, b), max(d, e)));
  if (hi - lo < .03) return c;
  vec2 dir = vec2(d + e - a - b, a + d - b - e);
  dir = clamp(dir / (min(abs(dir.x), abs(dir.y)) + max((a + b + d + e) * .03125, .0078)), -6., 6.) * p;
  vec3 near = .5 * (texture(uScene, uv - dir * .1667).rgb + texture(uScene, uv + dir * .1667).rgb);
  vec3 wide = near * .5 + .25 * (texture(uScene, uv - dir * .5).rgb + texture(uScene, uv + dir * .5).rgb);
  float l = dot(wide, vec3(.3, .59, .11)); l /= .4 + l;
  return l < lo || l > hi ? near : wide;
}

vec3 agx(vec3 c){
  const mat3 to = mat3(.6274, .0691, .0164, .3293, .9195, .0880, .0433, .0113, .8956);
  const mat3 back = mat3(1.6605, -.1246, -.0182, -.5876, 1.1329, -.1006, -.0728, -.0083, 1.1187);
  const mat3 inset = mat3(.856627153315983, .137318972929847, .11189821299995, .0951212405381588, .761241990602591, .0767994186031903, .0482516061458583, .101439036467562, .811302368396859);
  const mat3 outset = mat3(1.1271005818144368, -.1413297634984383, -.14132976349843826, -.11060664309660323, 1.157823702216272, -.11060664309660294, -.016493938717834573, -.016493938717834257, 1.2519364065950405);
  c = inset * (to * (c * uExposure));
  c = clamp((log2(max(c, 1e-10)) + 12.47393) / 16.5, 0., 1.);
  vec3 x2 = c * c, x4 = x2 * x2;
  c = 15.5 * x4 * x2 - 40.14 * x4 * c + 31.96 * x4 - 6.868 * x2 * c + .4298 * x2 + .1191 * c - .00232;
  // "Medium High Contrast", the look the Blender file is rendered with
  c = pow(max(c, 0.), vec3(1.22));
  float l = dot(c, vec3(.2126, .7152, .0722));
  c = l + (c - l) * 1.16;
  c = back * pow(max(outset * c, 0.), vec3(2.2));
  return clamp(c, 0., 1.);
}
vec3 filmAt(vec2 uv){
  vec3 c = sceneAt(uv) + texture(uBloom, uv).rgb * .10;
  return pow(agx(c), vec3(1. / 2.2));
}
float luma(vec3 c){ return dot(c, vec3(.299, .587, .114)); }
float bayer(vec2 p){
  ivec2 i = ivec2(p) & 3;
  return float(int[16](0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5)[i.y * 4 + i.x]) / 16. + .03;
}
void main(){
  vec2 px = vUv * uPage.xy; float cell = uPage.w; vec3 c;
  if (uPage.z < .5) {
    c = filmAt(vUv);
    vec2 e = vUv - .5;
    c *= 1. - dot(e, e) * .22;
  } else if (uPage.z < 1.5) {
    // halftone: one dot per cell, turned 30 degrees, on near-black paper
    mat2 m = mat2(.866, .5, -.5, .866);
    vec2 g = m * px / cell, id = floor(g) + .5;
    vec3 s = filmAt(clamp((transpose(m) * id * cell) / uPage.xy, 0., 1.));
    float r = sqrt(luma(s)) * .74, d = length(g - id);
    c = mix(vec3(.045, .06, .05), min(s * 1.25 + .04, 1.), smoothstep(r + .7 / cell, r - .7 / cell, d));
  } else if (uPage.z < 2.5) {
    vec2 size = vec2(cell, cell * 1.7), id = floor(px / size);
    vec2 at = (id + .5) * size / uPage.xy, by = size * .25 / uPage.xy, un = by * vec2(1., -1.);
    vec3 s = (texture(uScene, at - by).rgb + texture(uScene, at + by).rgb + texture(uScene, at - un).rgb + texture(uScene, at + un).rgb) * .25;
    s = pow(agx(s + texture(uBloom, at).rgb * .10), vec3(1. / 2.2));
    float k = floor(clamp(pow(luma(s), .72) * 1.12, 0., .999) * 12.);
    vec2 q = fract(px / size); q.y = 1. - q.y;
    float ink = texture(uGlyphs, vec2((k + q.x) / 12., q.y)).r;
    c = mix(s * .46 + vec3(.01, .018, .016), min(s * 1.6 + .16, 1.), ink);
  } else {
    vec2 id = floor(px / cell);
    vec3 s = filmAt((id + .5) * cell / uPage.xy);
    c = floor(s * 7. + bayer(id)) / 7.;
  }
  c += (fract(sin(dot(px, vec2(12.9898, 78.233))) * 43758.5453) - .5) / 255.;
  outColor = vec4(c, 1.);
}`;
