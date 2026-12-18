import * as THREE from "three";

/**
 * Image card material shared by the hero and the work scene.
 * - Rounded corners via an SDF mask.
 * - RGB split that grows with motion (premotio-style chromatic edges).
 * - Optional bend: the card curves like a page when uBend is non-zero.
 * - Halftone: at uDither = 1 the image becomes gold ink dots sized by brightness
 *   (christendijoux / andreysol style), so cards in flight read as print, not photo.
 */
export function createCardMaterial(texture: THREE.Texture) {
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uMap: { value: texture },
      uSplit: { value: 0 },
      uBend: { value: 0 },
      uOpacity: { value: 1 },
      uDim: { value: 0 },
      uDither: { value: 0 },
      uAspect: { value: 4 / 3 },
    },
    vertexShader: /* glsl */ `
      uniform float uBend;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec3 p = position;
        // Curve along x: edges pulled back in z, like a page bending.
        p.z -= uBend * (p.x * p.x);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uMap;
      uniform float uSplit;
      uniform float uOpacity;
      uniform float uDim;
      uniform float uDither;
      uniform float uAspect;
      varying vec2 vUv;

      // Gold ink and night paper, in linear space (output is converted to sRGB).
      const vec3 INK = vec3(0.815, 0.456, 0.073);
      const vec3 PAPER = vec3(0.0021, 0.0024, 0.0033);

      vec3 halftone(vec2 uv) {
        float cells = 46.0;
        vec2 g = vec2(uv.x * uAspect, uv.y) * cells;
        vec2 id = floor(g) + 0.5;
        vec2 suv = vec2(id.x / uAspect, id.y) / cells;
        float lum = dot(texture2D(uMap, suv).rgb, vec3(0.2126, 0.7152, 0.0722));
        float r = sqrt(clamp(lum * 1.6, 0.0, 1.0)) * 0.62;
        float d = length(g - id);
        float aa = fwidth(d);
        float dotMask = 1.0 - smoothstep(r - aa, r + aa, d);
        return mix(PAPER, INK, dotMask);
      }

      float roundedBox(vec2 p, vec2 b, float r) {
        vec2 q = abs(p) - b + r;
        return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
      }

      void main() {
        vec2 c = vUv - 0.5;
        // The split is stronger toward the edges and follows the horizontal axis.
        float edge = smoothstep(0.0, 0.5, length(c));
        vec2 off = vec2(uSplit * (0.004 + edge * 0.02), 0.0);
        float r = texture2D(uMap, vUv + off).r;
        float g = texture2D(uMap, vUv).g;
        float b = texture2D(uMap, vUv - off).b;
        vec3 col = vec3(r, g, b);
        if (uDither > 0.001) col = mix(col, halftone(vUv), uDither);
        col *= 1.0 - uDim * 0.65;

        vec2 p = c * vec2(uAspect, 1.0);
        float d = roundedBox(p, vec2(0.5 * uAspect, 0.5), 0.035);
        float mask = 1.0 - smoothstep(-0.003, 0.003, d);
        gl_FragColor = vec4(col, mask * uOpacity);
        #include <colorspace_fragment>
      }
    `,
  });
}
