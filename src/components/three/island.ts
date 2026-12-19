import * as THREE from "three";

export type Island = { geometry: THREE.BufferGeometry; polygons: number; low: number; high: number };

let pending: Promise<Island> | null = null;

/** The packed Blender scene. See scripts/island-export.py for the file layout. */
export function loadIsland(): Promise<Island> {
  pending ??= fetchIsland().catch((e) => {
    pending = null;
    throw e;
  });
  return pending;
}

async function fetchIsland(): Promise<Island> {
  const res = await fetch("/models/island.bin");
  if (!res.ok || !res.body) throw new Error(`island.bin: ${res.status}`);
  const raw = await new Response(res.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
  return unpack(raw);
}

function unpack(raw: ArrayBuffer): Island {
  const head = new DataView(raw);
  const [verts, tris, polygons, colours] = [0, 4, 8, 12].map((o) => head.getUint32(o, true));
  const scale = head.getFloat32(16, true);
  const even = (n: number) => n + (n % 2);
  let at = 20;
  const palette = new Uint8Array(raw, at, colours * 3);
  at = even(at + colours * 3);
  const points = new Int16Array(raw, at, verts * 3);
  at += verts * 6;
  const light = new Uint8Array(raw, at, verts);
  at = even(at + verts);
  const corners = new Uint16Array(raw, at, tris * 3);
  at += tris * 6;
  const faces = new Uint8Array(raw, at, tris);
  const flags = new Uint8Array(raw, at + tris, tris);

  // Three own corners per triangle: flat shading and the mesh lines both need them.
  const position = new Float32Array(tris * 9);
  const normal = new Int8Array(tris * 12);
  const paint = new Uint8Array(tris * 12);
  const edge = new Uint8Array(tris * 12);
  const unit = scale / 32767;
  let low = Infinity;
  let high = -Infinity;
  const p = [0, 0, 0, 0, 0, 0, 0, 0, 0];
  for (let t = 0; t < tris; t++) {
    for (let k = 0; k < 3; k++) {
      const v = corners[t * 3 + k] * 3;
      for (let a = 0; a < 3; a++) position[t * 9 + k * 3 + a] = p[k * 3 + a] = points[v + a] * unit;
      low = Math.min(low, p[k * 3 + 1]);
      high = Math.max(high, p[k * 3 + 1]);
    }
    const ux = p[3] - p[0];
    const uy = p[4] - p[1];
    const uz = p[5] - p[2];
    const vx = p[6] - p[0];
    const vy = p[7] - p[1];
    const vz = p[8] - p[2];
    const nx = uy * vz - uz * vy;
    const ny = uz * vx - ux * vz;
    const nz = ux * vy - uy * vx;
    const len = Math.hypot(nx, ny, nz) || 1;
    const c = faces[t] * 3;
    const f = flags[t];
    for (let k = 0; k < 3; k++) {
      const i = t * 12 + k * 4;
      normal[i] = (nx / len) * 127;
      normal[i + 1] = (ny / len) * 127;
      normal[i + 2] = (nz / len) * 127;
      paint[i] = palette[c];
      paint[i + 1] = palette[c + 1];
      paint[i + 2] = palette[c + 2];
      paint[i + 3] = light[corners[t * 3 + k]];
      // Distance to each side. A side Blender does not have (a quad's diagonal) is never near.
      edge[i] = k === 0 || !(f & 2) ? 255 : 0;
      edge[i + 1] = k === 1 || !(f & 4) ? 255 : 0;
      edge[i + 2] = k === 2 || !(f & 1) ? 255 : 0;
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(position, 3));
  geometry.setAttribute("normal", new THREE.BufferAttribute(normal, 4, true));
  geometry.setAttribute("paint", new THREE.BufferAttribute(paint, 4, true));
  geometry.setAttribute("edge", new THREE.BufferAttribute(edge, 4, true));
  return { geometry, polygons, low, high };
}
