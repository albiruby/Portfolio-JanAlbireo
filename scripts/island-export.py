"""Packs the Mini Tropical Island Blender scene into public/models/island.bin for the craft stage.

Usage: blender --background --factory-startup tropico_mini_island_v3.blend --python scripts/island-export.py -- public/models/island.bin

Layout after gunzip (little endian):
  u32 vertices, u32 triangles, u32 polygons, u32 colours, f32 scale
  colours   u8 x 3 each, sRGB
  positions i16 x 3 each, divide by 32767 and multiply by scale
  light     u8 per vertex, how open it is to the sky (ambient occlusion)
            padded to an even length
  corners   u16 x 3 per triangle
  faces     u8 colour per triangle, then u8 edge flags per triangle (bit 0: a-b, 1: b-c, 2: c-a is a real polygon edge)
"""
import bpy, gzip, math, struct, sys
from mathutils import Vector
from mathutils.bvhtree import BVHTree

out = sys.argv[sys.argv.index("--") + 1]
REACH = 12.5  # The scene's sea is 116 m wide; the diorama keeps the part around the island.
dg = bpy.context.evaluated_depsgraph_get()
verts, index, cols, colour_of = [], {}, [], {}
tris, faces, flags, polygons = [], [], [], 0


def srgb(c):
    c = max(0.0, min(1.0, c))
    return round(255 * (12.92 * c if c <= 0.0031308 else 1.055 * c ** (1 / 2.4) - 0.055))


def colour(mat):
    key = mat.name if mat else "none"
    if key not in colour_of:
        rgb = (0.6, 0.6, 0.6)
        if mat and mat.node_tree:
            node = next((n for n in mat.node_tree.nodes if n.type == "BSDF_PRINCIPLED"), None)
            if node:
                base = node.inputs["Base Color"]
                # The sea is painted by nodes; its viewport colour is the plain version.
                rgb = (mat.diffuse_color if base.is_linked else base.default_value)[:3]
        colour_of[key] = len(cols)
        cols.append(tuple(srgb(c) for c in rgb))
    return colour_of[key]


def vert(p):
    key = (round(p[0], 3), round(p[2], 3), round(-p[1], 3))  # Blender is Z up, the web scene is Y up.
    if key not in index:
        index[key] = len(verts)
        verts.append(key)
    return index[key]


sea = None
for inst in dg.object_instances:
    o = inst.object
    if o.type != "MESH" or (not inst.is_instance and not inst.show_self):
        continue
    col = o.original.users_collection[0].name if o.original.users_collection else ""
    if col == "15_REFERENCE":
        continue
    me, mw = o.data, inst.matrix_world.copy()
    if o.name == "WATER_Ocean":
        sea = (mw @ me.vertices[0].co).z, colour(o.material_slots[0].material)
        continue
    me.calc_loop_triangles()
    edges = {tuple(sorted(e.vertices)) for e in me.edges}
    pts = [mw @ v.co for v in me.vertices]
    kept = set()
    flip = mw.determinant() < 0
    for t in me.loop_triangles:
        a, b, c = t.vertices
        if flip:
            b, c = c, b
        if any(math.hypot(pts[i].x, pts[i].y) > REACH for i in (a, b, c)):
            continue
        ids = [vert(pts[i]) for i in (a, b, c)]
        if len(set(ids)) < 3:
            continue
        slot = o.material_slots[t.material_index].material if o.material_slots else None
        tris.append(ids)
        faces.append(colour(slot))
        flags.append(sum(1 << k for k, e in enumerate(((a, b), (b, c), (c, a))) if tuple(sorted(e)) in edges))
        kept.add(t.polygon_index)
    polygons += len(kept)

# The sea, cut to a round slab with a side wall.
z, sea_colour = sea
SIDES, DEPTH = 72, 1.1
ring = [(math.cos(2 * math.pi * i / SIDES) * REACH, math.sin(2 * math.pi * i / SIDES) * REACH) for i in range(SIDES)]
mid = vert((0, 0, z))
for i in range(SIDES):
    (x0, y0), (x1, y1) = ring[i], ring[(i + 1) % SIDES]
    a, b, c, d = vert((x0, y0, z)), vert((x1, y1, z)), vert((x1, y1, z - DEPTH)), vert((x0, y0, z - DEPTH))
    for ids, f in (((mid, a, b), 0b010), ((a, d, c), 0b011), ((a, c, b), 0b110)):
        tris.append(ids), faces.append(sea_colour), flags.append(f)
polygons += SIDES * 2

assert len(verts) < 65536, len(verts)

# Ambient occlusion: rays from every vertex over the hemisphere of its averaged normal.
tree = BVHTree.FromPolygons(verts, tris, all_triangles=True)
normals = [Vector() for _ in verts]
for a, b, c in tris:
    n = (Vector(verts[b]) - Vector(verts[a])).cross(Vector(verts[c]) - Vector(verts[a]))
    for i in (a, b, c):
        normals[i] += n
RAYS, NEAR = 40, 2.6
golden = math.pi * (3 - math.sqrt(5))
sphere = [Vector((math.cos(i * golden) * math.sqrt(1 - y * y), y, math.sin(i * golden) * math.sqrt(1 - y * y))) for i in range(RAYS) for y in [1 - 2 * (i + 0.5) / RAYS]]
light = bytearray()
for p, n in zip(verts, normals):
    n = n.normalized() if n.length > 1e-9 else Vector((0, 1, 0))
    start, seen, free = Vector(p) + n * 0.02, 0.0, 0.0
    for d in sphere:
        w = d.dot(n)
        if w <= 0.05:
            continue
        seen += w
        hit = tree.ray_cast(start, d, NEAR)[3]
        free += w * (1 if hit is None else (hit / NEAR) ** 1.5)
    light.append(round(255 * free / seen))
scale = max(abs(v) for p in verts for v in p)
data = struct.pack("<4If", len(verts), len(tris), polygons, len(cols), scale)
data += bytes(v for c in cols for v in c)
data += b"\0" * (-len(data) % 2)
data += b"".join(struct.pack("<3h", *(round(v / scale * 32767) for v in p)) for p in verts)
data += bytes(light) + b"\0" * (len(light) % 2)
data += b"".join(struct.pack("<3H", *t) for t in tris)
data += bytes(faces) + bytes(flags)
with open(out, "wb") as f:
    f.write(gzip.compress(data, 9, mtime=0))
ys = [p[1] for p in verts]
print("ISLAND", len(verts), "vertices", len(tris), "triangles", polygons, "polygons", len(cols), "colours", "height", min(ys), max(ys), "sea", z, "scale", scale, "raw", len(data))
