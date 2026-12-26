"""
Packs the Golden Hour Canal Town Blender scene for the /canal-town page. It never saves the .blend file.

    blender -b <golden_hour_canal_town.blend> -P scripts/canal-export.py -- <the project's scripts folder> <out file>

Writes canal.bin (gzip): uint32 header length, JSON header, padding to 4 bytes, then the arrays the header
points at. Lighter meshes, every instance, maps of the ground and of the water, and a map of where one can walk.
Plain blocks (quoins, sills, steps, frames) are found and stored as instances of one unit cube.
Blender's x, y, z (z up) becomes x, z, -y (y up).
"""
import bpy, gzip, json, math, struct, sys, time
import numpy as np
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree

ARGS = sys.argv[sys.argv.index("--") + 1:]
SCRIPTS, OUT = ARGS[0], ARGS[1]
sys.dont_write_bytecode = True
sys.path.insert(0, SCRIPTS)
import gt_ground as GR

T0 = time.time()
log = lambda *a: print(f"[export {time.time() - T0:5.1f}s]", *a, flush=True)
D, OB = bpy.data.meshes, bpy.data.objects

# ------------------------------------------------------------------ parts: the numbers are repeated in src/components/three/canal/shaders.ts
PARTS = ["PLASTER", "STONE", "DARKSTONE", "HOUSESTONE", "BRIDGE", "QUAY", "FOUNTAIN", "ROOF", "WOOD", "PAINT", "IRON", "BRASS", "TINT", "CLOTH",
         "SKIN", "AWNING", "BARK", "CARD", "LEAF", "PANE", "GLASS", "BULB", "STRING", "DECAL", "BED", "FALLING", "SOIL", "GLAZE", "HILL", "TERRACOTTA", "MARBLE", "DARK"]
P = {n: i for i, n in enumerate(PARTS)}
LOOK = {  # material: part, colour
    "Plaster": ("PLASTER", None), "Stone": ("STONE", "#c4b69a"), "Stone_Dark": ("DARKSTONE", "#9f927e"), "House_Stone": ("HOUSESTONE", "#b8a582"), "Bridge_Stone": ("BRIDGE", "#b6a68b"),
    "Canal_Wall": ("QUAY", "#a3977f"), "Fountain_Stone": ("FOUNTAIN", "#c7b89d"), "Roof_Base": ("ROOF", "#b96d42"), "Timber": ("WOOD", "#6d472a"), "Timber_Dark": ("WOOD", "#48301c"),
    "Crate": ("WOOD", "#ab8456"), "Boat_Wood": ("WOOD", "#8d5a32"), "Wicker": ("WOOD", "#a67a48"), "Painted_Wood": ("PAINT", "#ffffff"), "Painted_Front": ("PAINT", None),
    "Iron": ("IRON", "#24262a"), "Brass": ("BRASS", "#d6a452"), "Steel": ("BRASS", "#a5a5a8"), "Rubber": ("DARK", "#1c1c1e"), "Dark": ("DARK", "#262320"),
    "Tint": ("TINT", "#ffffff"), "Fruit": ("TINT", "#ffffff"), "Pigeon": ("TINT", "#ffffff"), "Tint_Face": ("TINT", None), "Fur": ("TINT", None), "Cloth": ("CLOTH", None), "Skin": ("SKIN", None),
    "Awning_Linen": ("AWNING", None), "Bark": ("BARK", "#6b5843"), "Foliage_Card": ("CARD", "#ffffff"), "Interior_Pane": ("PANE", "#ffffff"), "Lantern_Glass": ("GLASS", "#ffd9a0"),
    "Bulb_Lamp": ("BULB", "#ffb45c"), "Bulb_String": ("STRING", "#ffb45c"), "Canal_Bed": ("BED", "#a49a78"), "Falling_Water": ("FALLING", "#eef4f8"), "Soil": ("SOIL", "#3a2a1c"),
    "Glazed_Ceramic": ("GLAZE", "#ffffff"), "Hill_Meadow": ("HILL", "#83943f"), "Terracotta": ("TERRACOTTA", "#b0663c"), "Roof_Tile": ("TERRACOTTA", "#ffffff"), "Marble": ("MARBLE", "#ddd5c6"), "White_Enamel": ("MARBLE", "#e9e2d2"),
    "Rope": ("WOOD", "#a98f62"), "Leaf_A": ("LEAF", "#547028"), "Leaf_B": ("LEAF", "#677a2c"), "Leaf_Far": ("LEAF", "#54702d"), "Leaf_Cypress": ("LEAF", "#2e461f"),
}
hexs = lambda h: np.array([int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)])
srgb = lambda a: np.clip(np.where(a < .0031308, a * 12.92, 1.055 * np.maximum(a, 1e-9) ** (1 / 2.4) - .055), 0, 1)
short = lambda m: m.name.split(".")[0].replace("GT_", "")
KEYS = ("pos", "nrm", "uv", "col", "part", "ao", "ext")


# ------------------------------------------------------------------ mesh -> one row per triangle corner
def simplify(me, ratio):
    o = OB.new("tmp", me.copy())
    bpy.context.scene.collection.objects.link(o)
    m = o.modifiers.new("d", "DECIMATE")
    m.ratio = ratio
    bpy.context.view_layer.update()
    out = D.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    bpy.data.objects.remove(o)
    return out


def components(me):
    """A number for every vertex, the same for all vertices of one connected piece."""
    ed = np.empty(len(me.edges) * 2, np.int32)
    me.edges.foreach_get("vertices", ed)
    a, b = ed.reshape(-1, 2).T
    lab = np.arange(len(me.vertices))
    while True:
        old = lab.copy()
        np.minimum.at(lab, a, lab[b]); np.minimum.at(lab, b, lab[a])
        lab = lab[lab]
        if (old == lab).all():
            return lab


def unpack(me, matrix=None, colour=None, skip=()):
    me.calc_loop_triangles()
    nl, nt, npo = len(me.loops), len(me.loop_triangles), len(me.polygons)
    co, vi = np.empty(len(me.vertices) * 3, np.float32), np.empty(nl, np.int32)
    me.vertices.foreach_get("co", co); me.loops.foreach_get("vertex_index", vi)
    co = co.reshape(-1, 3).astype(float)
    nrm = np.empty(nl * 3, np.float32)
    me.corner_normals.foreach_get("vector", nrm)
    nrm = nrm.reshape(-1, 3).astype(float)
    uv = np.zeros(nl * 2, np.float32)
    if me.uv_layers:
        me.uv_layers[0].uv.foreach_get("vector", uv)
    tint = np.ones((npo, 4), np.float32)
    if "tint" in me.attributes and me.attributes["tint"].domain == "FACE":
        buf = np.empty(npo * 4, np.float32); me.attributes["tint"].data.foreach_get("color", buf); tint = buf.reshape(-1, 4)
    lt, lp, mi = np.empty(nt * 3, np.int32), np.empty(nt, np.int32), np.empty(npo, np.int32)
    me.loop_triangles.foreach_get("loops", lt); me.loop_triangles.foreach_get("polygon_index", lp); me.polygons.foreach_get("material_index", mi)
    names = [short(m) for m in me.materials]
    face = np.repeat(lp, 3)
    if matrix is not None:
        M = np.array(matrix)
        co = co @ M[:3, :3].T + M[:3, 3]
        nrm = nrm @ np.linalg.inv(M[:3, :3])
    col, part, ok = np.zeros((len(face), 3)), np.zeros(len(face), int), np.ones(len(face), bool)
    for k, n in enumerate(names):
        m = mi[face] == k
        if n in skip:
            ok[m] = False
            continue
        p, c = LOOK[n]
        part[m] = P[p]
        col[m] = srgb(tint[face[m], :3]) if c is None and colour is None else (colour if c is None else hexs(c))
    v = vi[lt]
    d = dict(pos=co[v], nrm=nrm[lt], uv=uv.reshape(-1, 2)[lt].astype(float), col=col, part=part, ao=np.ones(len(face)), ext=np.zeros(len(face)), vert=v, poly=face)
    return {k: a[ok] for k, a in d.items()}


join = lambda ds: {k: np.concatenate([d[k] for d in ds]) for k in KEYS}
pick = lambda d, ok: {k: a[ok] for k, a in d.items()}
RAYS = [Vector((math.cos(a) * math.sqrt(u), math.sin(a) * math.sqrt(u), math.sqrt(1 - u))) for a, u in ((i * 2.39996, (i + .5) / 20) for i in range(20))]


def openness(tree, p, n, reach, lift=.03):
    n = n.normalized() if n.length > .01 else Vector((0, 0, 1))
    t = n.orthogonal().normalized(); b = n.cross(t); o = p + n * lift; s = 0.0
    for r in RAYS:
        h = tree.ray_cast(o, t * r.x + b * r.y + n * r.z, reach)[3]
        s += 1 if h is None else min(1, h / reach) ** .7
    return s / len(RAYS)


def shade(d, tree, reach=1.6):
    """Ambient occlusion per corner, from a point pulled a little towards the middle of its triangle."""
    mid = np.repeat(d["pos"].reshape(-1, 3, 3).mean(1), 3, 0)
    q, seen = d["pos"] * .82 + mid * .18, {}
    for i in range(len(q)):
        k = (*np.round(q[i], 1), *np.round(d["nrm"][i]))
        if k not in seen:
            seen[k] = openness(tree, Vector(q[i]), Vector(d["nrm"][i]), reach)
        d["ao"][i] = seen[k]
    return d


# ------------------------------------------------------------------ stores
MESH, INST = [], {}
yup = lambda a: np.stack([a[:, 0], a[:, 2], -a[:, 1]], 1)


def put(name, d, fine=1):
    """Welds equal corners, puts vertices in drawing order and stores the mesh. Bigger ones are cut into several."""
    scale, uvs = float(np.abs(d["pos"]).max()) * 1.0001, float(max(np.abs(d["uv"]).max(), 1e-3)) * 1.0001
    q = lambda a, s: np.round(a / s * 32767 / fine).astype(np.int32) * fine
    n = d["nrm"] / np.maximum(np.linalg.norm(d["nrm"], axis=1), 1e-6)[:, None]
    A = np.concatenate([q(yup(d["pos"]), scale), q(d["uv"], uvs), np.round(yup(n) * 31).astype(np.int32) * 4, np.round(np.clip(d["ao"], 0, 1) * 31).astype(np.int32)[:, None] * 4,
                        np.clip(np.round(d["col"] * 63.75), 0, 63).astype(np.int32) * 4, d["part"].astype(np.int32)[:, None], np.round(np.clip(d["ext"], 0, 1) * 127).astype(np.int32)[:, None]], 1)
    u, inv = np.unique(A, axis=0, return_inverse=True)
    tri = inv.reshape(-1, 3)
    p = u[tri][:, :, :3].astype(float)
    tri = tri[np.linalg.norm(np.cross(p[:, 1] - p[:, 0], p[:, 2] - p[:, 0]), axis=1) > 0]
    first = np.unique(tri.ravel(), return_index=True)
    seq = first[0][np.argsort(first[1])]
    order = np.full(len(u), -1); order[seq] = np.arange(len(seq))
    u, tri = u[seq], order[tri]
    assert len(u) < 65536, (name, len(u))
    MESH.append(dict(name=name, scale=scale, uv=uvs, verts=len(u), tris=len(tri), data=u, index=tri.astype(np.uint16)))
    log(f"{name:16s} {len(u):6d} vertices {len(tri):6d} triangles")


def morton(x, y):
    n = lambda a: ((a - a.min()) / max(np.ptp(a), 1e-6) * 1023).astype(np.int64)
    a, b, k = n(x), n(y), np.zeros(len(x), np.int64)
    for i in range(10):
        k |= ((a >> i) & 1) << (2 * i) | ((b >> i) & 1) << (2 * i + 1)
    return k


def rows(name, pos, quat, scl, tone, extra=None):
    """Instances: place, turn (x y z w), size, colour (0..1) and a byte the shader may use."""
    pos, quat, scl, tone = (np.asarray(a, float) for a in (pos, quat, scl, tone))
    extra = np.zeros(len(pos)) if extra is None else np.asarray(extra, float)
    # turn the axes to y up: size and place swap y and z, the turn keeps its angle about the turned axis
    pos, scl = yup(pos), scl[:, [0, 2, 1]]
    quat = np.stack([quat[:, 0], quat[:, 2], -quat[:, 1], quat[:, 3]], 1)
    quat *= np.where(quat[:, 3:] < 0, -1, 1)
    o = np.lexsort((morton(pos[:, 0], pos[:, 2]),))
    reach, size = float(np.abs(pos).max()) * 1.0001, float(np.abs(scl).max()) * 1.0001
    data = np.concatenate([np.round(pos[o] / reach * 32767), np.round(scl[o] / size * 32767)], 1).astype(np.int32)
    INST[name] = dict(count=len(pos), reach=reach, size=size, data=data, turn=np.round(quat[o] * 127).astype(np.int8), tone=np.clip(np.round(tone[o] * 255), 0, 255).astype(np.uint8), extra=np.clip(np.round(extra[o]), 0, 255).astype(np.uint8))
    log(f"{name:16s} {len(pos):6d} times")


def quats(R):
    """Matrices (n,3,3), columns = axes, to quaternions x y z w."""
    return np.array([[q.x, q.y, q.z, q.w] for q in (Matrix(r.tolist()).to_quaternion() for r in R)])


def eulers(E):
    from mathutils import Euler
    return np.array([[q.x, q.y, q.z, q.w] for q in (Euler(e.tolist()).to_quaternion() for e in E)])


BLOCKS = []


def split_blocks(me, d, ext):
    """Takes the plain boxes out of a mesh: 8 corners, 12 triangles, right angles, no taper."""
    lab = components(me)
    comp = lab[d["vert"]]
    ids, inv, cnt = np.unique(comp, return_inverse=True, return_counts=True)
    vc = np.bincount(np.searchsorted(ids, lab), minlength=len(ids)) if np.isin(lab, ids).all() else np.array([(lab == i).sum() for i in ids])
    keep = np.ones(len(comp), bool)
    order = np.argsort(inv, kind="stable"); start = np.concatenate([[0], np.cumsum(cnt)])
    for k in np.flatnonzero((cnt == 36) & (vc == 8)):
        i = np.sort(order[start[k]:start[k + 1]])
        p = np.unique(np.round(d["pos"][i], 5), axis=0)
        if len(p) != 8:
            continue
        c = p.mean(0); e = []
        far = p[0]; dist = np.argsort(np.linalg.norm(p - far, axis=1))
        for j in dist[1:]:
            x = p[j] - far
            if all(abs(x @ y) < 2e-3 * np.linalg.norm(x) * np.linalg.norm(y) + 1e-7 for y in e):
                e.append(x)
            if len(e) == 3:
                break
        if len(e) < 3 or np.abs(far + sum(e) / 2 - c).max() > 2e-3:
            continue
        L = [np.linalg.norm(x) for x in e]
        # the most upright axis becomes the box's own z
        z = int(np.argmax([abs(x[2]) / l for x, l in zip(e, L)])); a, b = [q for q in range(3) if q != z]
        if L[a] < L[b]:
            a, b = b, a
        R = np.stack([e[a] / L[a], e[b] / L[b], e[z] / L[z]], 1)
        if R[2, 2] < 0:
            R[:, 2] *= -1
        if np.linalg.det(R) < 0:
            R[:, 1] *= -1
        BLOCKS.append((c, R, (L[a], L[b], L[z]), d["part"][i[0]], d["col"][i[0]], ext))
        keep[i] = False
    return pick(d, keep)


# ------------------------------------------------------------------ the still parts of the town
def mesh_objects(name):
    return [o for o in bpy.data.collections[name].objects if o.type == "MESH"]


delay = lambda p: min(1.0, math.hypot(p[0], p[1] - 6) / 110)
def solid_tree(obs):
    v, f, n = [], [], 0
    for o in obs:
        me = o.data; me.calc_loop_triangles()
        co, t = np.empty(len(me.vertices) * 3, np.float32), np.empty(len(me.loop_triangles) * 3, np.int32)
        me.vertices.foreach_get("co", co); me.loop_triangles.foreach_get("vertices", t)
        co = co.reshape(-1, 3) @ np.array(o.matrix_world)[:3, :3].T + np.array(o.matrix_world)[:3, 3]
        v.append(co); f.append(t.reshape(-1, 3) + n); n += len(co)
    v.append(np.array([(-300, -300, .02), (300, -300, .02), (300, 300, .02), (-300, 300, .02)])); f.append(np.array([(n, n + 1, n + 2), (n, n + 2, n + 3)]))
    return BVHTree.FromPolygons(np.concatenate(v).tolist(), np.concatenate(f).tolist())


def hidden(d, tree):
    """Triangles with their face pressed against something, such as the back of a quoin."""
    p, n = d["pos"].reshape(-1, 3, 3), d["nrm"].reshape(-1, 3, 3).mean(1)
    ok = np.ones(len(p), bool)
    for i in range(len(p)):
        nn = Vector(n[i])
        ok[i] = any(openness(tree, Vector(q), nn, .12, .012) > .12 for q in (p[i].mean(0), p[i][0] * .8 + p[i].mean(0) * .2, p[i][1] * .8 + p[i].mean(0) * .2))
    return pick(d, np.repeat(ok, 3))


houses = mesh_objects("BUILDINGS")
tree = solid_tree(houses + mesh_objects("BRIDGES") + mesh_objects("SHOPFRONTS") + mesh_objects("MARKET") + [o for o in mesh_objects("CANAL") if "Wall" in o.name] + [o for o in mesh_objects("FOUNTAIN") if "Water" not in o.name])
log("tree for the light")
walls, roofs = [], []
for o in houses:
    M = np.array(o.matrix_world)
    d = unpack(o.data, M, srgb(np.array(o.color[:3])))
    c = d["pos"].mean(0); ext = delay(c)
    d = split_blocks(o.data, d, ext)
    d["ext"][:] = ext
    r = d["part"] == P["ROOF"]
    if r.any():
        q = pick(d, r)
        n = q["nrm"]; e = np.stack([-n[:, 1], n[:, 0], np.zeros(len(n))], 1); e /= np.maximum(np.linalg.norm(e, axis=1), 1e-6)[:, None]
        s = np.cross(n, e)
        q["uv"] = np.stack([(q["pos"] * e).sum(1), (q["pos"] * s).sum(1)], 1)
        q["pos"] = q["pos"] + n * .07
        # tiles take one of ten starting colours from their house
        q["col"][:] = hexs(["#b96d42", "#c47f50", "#a5593a", "#c9915b"][int(abs(c[0] * 7 + c[1] * 3)) % 4])
        roofs.append(q)
    walls.append(pick(d, ~r))
walls = shade(hidden(join(walls), tree), tree)
roofs = shade(join(roofs), tree, 2.5)
log("walls", len(walls["pos"]) // 3, "roofs", len(roofs["pos"]) // 3, "blocks", len(BLOCKS))
# far quarters of the town are separate meshes, so what is out of view is not drawn
quarter = np.repeat((walls["pos"].reshape(-1, 3, 3).mean(1)[:, 0] > 6).astype(int) + 2 * (walls["pos"].reshape(-1, 3, 3).mean(1)[:, 1] > 30), 3)
for k in range(4):
    put(f"walls{k}", pick(walls, quarter == k))
put("roofs", roofs)


def still(name, obs, ratio=1.0, reach=1.6, skip=(), blocks=True, ext=None, each=None):
    out = []
    for o in obs:
        k = (each or {}).get(o.name, ratio)
        me = simplify(o.data, k) if k < 1 else o.data
        d = unpack(me, np.array(o.matrix_world), None, skip)
        if not len(d["pos"]):
            continue
        if blocks:
            # every loose piece appears by its own distance
            d = split_blocks(me, d, delay(d["pos"].mean(0)) if ext is None else ext)
            lab = components(me)
            mid = {}
            if len(d["pos"]):
                comp = lab[d["vert"]]
                ids, inv = np.unique(comp, return_inverse=True)
                n = np.bincount(inv)
                mx, my = np.bincount(inv, d["pos"][:, 0]) / n, np.bincount(inv, d["pos"][:, 1]) / n
                d["ext"] = np.array([delay(p) for p in np.stack([mx, my], 1)])[inv]
        else:
            d["ext"][:] = delay(d["pos"].mean(0))
        if ext is not None:
            d["ext"][:] = ext
        out.append(d)
    d = join(out)
    put(name, shade(d, tree, reach) if reach else d)


CANAL = {o.name: o for o in mesh_objects("CANAL")}
still("quay", [o for n, o in CANAL.items() if n not in ("Canal_Water", "Canal_Bed")])
still("bed", [CANAL["Canal_Bed"]], .22, 0, blocks=False)
still("bridges", mesh_objects("BRIDGES"), 1, 1.6)
still("fountain", [o for o in mesh_objects("FOUNTAIN") if "Water" not in o.name], each={"Fountain_Basin": .17, "Fountain_Pedestal": .22}, reach=.6)
still("falls", [OB["Fountain_Falling_Water"]], .45, 0)
still("shops", [OB["Shopfront_Joinery"], OB["Awnings"]], each={"Awnings": .45})
still("market", mesh_objects("MARKET"))
still("cables", [OB["String_Light_Cables"]], 1, 0)
people = []
for o in mesh_objects("PEOPLE") + mesh_objects("ANIMALS"):
    n = len(o.data.loop_triangles) or (o.data.calc_loop_triangles() or len(o.data.loop_triangles))
    me = simplify(o.data, min(1, (620 if o.name in {q.name for q in mesh_objects("PEOPLE")} else 420) / n))
    d = unpack(me, np.array(o.matrix_world))
    d["ext"][:] = delay(d["pos"].mean(0)); d["uv"][:] = 0
    # clothes fold, so the dark comes from the figure itself: under arms, chins and hats
    own = BVHTree.FromPolygons(d["pos"].tolist(), np.arange(len(d["pos"])).reshape(-1, 3).tolist())
    people.append(shade(d, own, .35))
log("people", len(people))
half = len(people) // 2
people.sort(key=lambda d: d["pos"][0, 1])
put("people0", join(people[:half]), 3); put("people1", join(people[half:]), 3)
PEOPLE_AT = [(float(d["pos"][:, 0].mean()), float(d["pos"][:, 1].mean())) for d in people]
hills = OB["Rolling_Hills"]
d = unpack(simplify(hills.data, .055), np.array(hills.matrix_world)); put("hills", d)

# blocks of all still meshes, one kind per material
if BLOCKS:
    parts = np.array([b[3] for b in BLOCKS]); near = [b[0] for b in BLOCKS]
    for p in np.unique(parts):
        B = [b for b in BLOCKS if b[3] == p]
        ao = []
        for c, R, L, *_ in B:
            s = sorted((openness(tree, Vector(c + R[:, k] * sg * (L[k] / 2 + .004)), Vector(R[:, k] * sg), 1.0, .01) for k in range(3) for sg in (-1, 1)), reverse=True)
            ao.append(sum(s[:3]) / 3)
        rows(f"block_{PARTS[p]}", [b[0] for b in B], quats(np.array([b[1] for b in B])), [b[2] for b in B], [b[4] for b in B], np.array(ao) * 255)


# ------------------------------------------------------------------ assets
def floor_tree(d, floor=None):
    v = d["pos"].tolist(); f = np.arange(len(v)).reshape(-1, 3).tolist()
    if floor is not None:
        n = len(v); v += [(-9, -9, floor), (9, -9, floor), (9, 9, floor), (-9, 9, floor)]; f += [(n, n + 1, n + 2), (n, n + 2, n + 3)]
    return BVHTree.FromPolygons(v, f)


def asset(name, ratio=1.0, floor=True, reach=.8, as_=None, skip=()):
    me = OB[name].data
    d = unpack(simplify(me, ratio) if ratio < 1 else me, None, None, skip)
    if reach:
        d = shade(d, floor_tree(d, -.005 if floor else None), reach)
    put(as_ or name, d)


for n, k, fl in (("CASEMENT", 1, 0), ("SHUTTER", 1, 0), ("CHIMPOT", .35, 1), ("BALCONY", .5, 0), ("DOOR", .5, 0), ("GRILLE", .5, 0), ("LAMP", .4, 1), ("WALL_LAMP", .5, 0), ("RAIL", .5, 1), ("BOLLARD", .4, 1), ("BENCH", 1, 1),
                 ("BOARD_a", 1, 1), ("BOARD_b", 1, 1), ("TABLE", .42, 1), ("CHAIR", .42, 1), ("PARASOL", .7, 1), ("CRATE", 1, 1), ("BUCKET", .4, 1), ("FRUIT", .2, 0), ("LONGFRUIT", .3, 0), ("BOAT", .32, 0), ("BIKE", .4, 1),
                 ("PIGEON0", .055, 1), ("PIGEON1", .05, 1), ("PIGEONFLY", .09, 0), ("BULB", .3, 0), ("RIDGE", .45, 0)):
    if n in ("BOARD_a", "BOARD_b"):
        LOOK["Decal_chalk_a"] = LOOK["Decal_chalk_b"] = ("DECAL", "#ffffff")
    asset(n, k, bool(fl))
put("RAILfar", unpack(simplify(OB["RAIL"].data, .12)))


def box(size, part, col="#ffffff", at=(0, 0, 0)):
    from gt_core import MB
    mb = MB(); mb.box(at, size)
    d = unpack(mb.build("tmp_box", [bpy.data.materials["GT_Tint"]], bpy.context.scene.collection).data)
    d["part"][:] = P[part]; d["col"][:] = hexs(col)
    return d


put("BLOCK", box((1, 1, 1), "STONE"))
sh = box((.5, .04, 1), "PAINT", at=(.25, 0, .5))
lo = np.array([v.co for v in OB["SHUTTER"].data.vertices]).min(0)
sh["pos"][:, 0] += lo[0]
put("SHUTTERfar", sh)
put("PANE", unpack(OB["PANE"].data))
for n in ("FLOWERBOX0", "FLOWERBOX1", "FLOWERBOX2", "POT0", "POT1", "POT2", "POT3", "TOPIARY", "BOUQUET0", "BOUQUET1", "BOUQUET2", "BOUQUET3", "LETTUCE", "IVY_PATCH"):
    me = OB[n].data; d = unpack(me)
    c = d["pos"][d["part"] == P["CARD"]]; mid, far = c.mean(0), np.abs(c - c.mean(0)).max(0) + 1e-3
    d["ao"] = np.where(d["part"] == P["CARD"], np.clip(.45 + .6 * np.linalg.norm((d["pos"] - mid) / far, axis=1), 0, 1), .8)
    put(n, d)
d = unpack(OB["GRASS"].data); g = np.repeat(np.arange(len(d["pos"]) // 3) % 13 < 4, 3); d = pick(d, g); d["ao"] = np.clip(.4 + d["pos"][:, 2] * 5, 0, 1); put("GRASS", d)


def crown(name, as_, cards, size, wood, tall=1.0, seed=1):
    """The real branches and the real shape of a crown, with bunches of leaves in place of twelve thousand single ones."""
    R = np.random.default_rng(seed)
    a = unpack(OB[name].data)
    leaf = a["part"] == P["LEAF"]
    mid = a["pos"][leaf].reshape(-1, 3, 3).mean(1)
    c0, far = mid.mean(0), np.percentile(np.linalg.norm(mid - mid.mean(0), axis=1), 98)
    zlo, zhi = mid[:, 2].min(), mid[:, 2].max()
    out = []
    if wood == "trunk":
        r = .05 * (zhi - zlo) / 2
        w = box((r, r, zlo + 1.2), "BARK", "#6b5843", (0, 0, zlo / 2 + .6)); w["ao"][:] = .7; w["ext"][:] = 0; out.append(w)
    elif wood:
        me = OB[name].data; w = unpack(me, None, None, ("Leaf_A", "Leaf_B", "Leaf_Far", "Leaf_Cypress"))
        # only the thickest branches: the leaves hide the rest
        t = w["pos"].reshape(-1, 3, 3); area = np.linalg.norm(np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]), axis=1)
        ids, inv = np.unique(components(me)[w["vert"]].reshape(-1, 3)[:, 0], return_inverse=True)
        big = np.argsort(-np.bincount(inv, area))[:wood]
        w = pick(w, np.repeat(np.isin(inv, big), 3))
        w["ao"] = np.where(w["pos"][:, 2] > zlo, .5, .9); out.append(w)
    at = mid[R.choice(len(mid), cards, replace=False)]
    for p in at:
        o = (p - c0) / far
        n = o * .9 + R.normal(0, .55, 3) + (0, 0, .25); n /= np.linalg.norm(n)
        t = np.cross(n, R.normal(0, 1, 3)); t /= np.linalg.norm(t); b = np.cross(n, t)
        if tall > 1:
            b = np.array([0, 0, 1.0]); t = np.cross(b, n); t /= np.linalg.norm(t) + 1e-6
        s = size * R.uniform(.75, 1.25) / 2
        q = np.array([p - t * s - b * s * tall, p + t * s - b * s * tall, p + t * s + b * s * tall, p - t * s + b * s * tall])
        tile = R.integers(0, 4); u0, v0 = tile % 2 * .5, tile // 2 * .5
        uv = np.array([(u0, v0), (u0 + .5, v0), (u0 + .5, v0 + .5), (u0, v0 + .5)])
        i = [0, 1, 2, 0, 2, 3]
        nn = q[i] - c0; nn = nn / np.maximum(np.linalg.norm(nn, axis=1), 1e-6)[:, None] * .8 + n * .35 + (0, 0, .15)
        deep = np.clip(np.linalg.norm((q[i] - c0) / ((far, far, (zhi - zlo) / 2 + .4)), axis=1), 0, 1.1)
        out.append(dict(pos=q[i], nrm=nn, uv=uv[i], col=np.tile(a["col"][leaf][0], (6, 1)), part=np.full(6, P["LEAF"]), ao=np.clip(.22 + .8 * deep ** 1.7, 0, 1), ext=np.full(6, R.random())))
    put(as_, join(out))


for i in range(3):
    crown(f"TREE{i}", f"TREE{i}", 1150, .62, 26, seed=i)
    crown(f"TREE{i}", f"TREE{i}far", 190, 1.45, "trunk", seed=i)
    crown(f"TREEFAR{i}", f"TREEFAR{i}", 34, 3.1, "trunk", seed=i + 5)
crown("CYPRESS", "CYPRESS", 420, .62, 0, 1.5, 9)
crown("CYPRESS", "CYPRESSfar", 26, 1.9, 0, 1.5, 9)

# ------------------------------------------------------------------ instances
SKIP = {"TILE", "TILE9", "DROPLET", "DUST", "FIREFLY", "BIOSPECK"}
POINTS = {}
for o in bpy.data.collections["INSTANCES"].objects:
    n = o.name[5:]
    if n in SKIP:
        continue
    me = o.data; c = len(me.vertices)
    def attr(k, w, what="vector"):
        b = np.empty(c * w, np.float32); me.attributes[k].data.foreach_get(what, b); return b.reshape(-1, w)
    pos = np.empty(c * 3, np.float32); me.vertices.foreach_get("co", pos); pos = pos.reshape(-1, 3)
    rot, scl, tint, par = attr("rot", 3), attr("scl", 3), attr("tint", 4, "color")[:, :3], attr("par", 3)
    POINTS[n] = pos
    extra = np.arange(c) * 157 % 256
    if n == "PANE":
        most = float(tint.max()); extra = par[:, 1] * 64 + np.arange(c) * 37 % 64
        assert np.abs(scl[:, 0] - par[:, 0]).max() < .02 and np.abs(scl[:, 2] - par[:, 2]).max() < .02, "a pane is as wide and high as its room says"
        tone = srgb(tint / most); PANE_MAX = most
    else:
        tone = srgb(np.clip(tint, 0, 1))
    rows(n, pos, eulers(rot), scl, tone, extra)

# ------------------------------------------------------------------ signs: flat pictures on the walls
SIGNS = []
d0 = OB["Projected_Decals"]; me = d0.data; me.calc_loop_triangles()
names = [short(m) for m in me.materials]
LOOK.update({n: ("DECAL", "#ffffff") for n in names})
d = unpack(me, np.array(d0.matrix_world))
mi = np.array([me.polygons[p].material_index for p in d["poly"]])
SLOT = {"Decal_forno": 0, "Decal_libri": 1, "Decal_caffe": 2, "Decal_osteria": 3, "Decal_vino": 4, "Decal_grime_a": 5, "Decal_grime_b": 6}
d["ext"] = np.array([SLOT[names[k]] for k in mi]) / 127
d["pos"] = d["pos"] + d["nrm"] * .004
put("signs", d)

# ------------------------------------------------------------------ maps
# ground: how far into a pavement, how close to water or a wall, how open to the sky, height
MAP = dict(x=-96.0, y=-72.0, size=192.0, n=768)
n = MAP["n"]; cell = MAP["size"] / n
gx = MAP["x"] + (np.arange(n) + .5) * cell; gy = MAP["y"] + (np.arange(n) + .5) * cell
X, Y = np.meshgrid(gx, gy); Q = np.stack([X.ravel(), Y.ravel()], 1)
sw = np.full(len(Q), -50.0)
for poly in GR.SIDEWALKS:
    sw = np.maximum(sw, GR.poly_sd(Q, GR.smooth_poly(poly))[0])
across, along = GR.across(Q)
bank = np.where(across > GR.W_CANAL / 2, across - GR.W_CANAL, -across)          # metres from the water, negative in the canal
bank = np.maximum(bank, 0)
roof_tree = solid_tree(houses)
k = 4
low = np.zeros((n // k, n // k)); up = Vector((0, 0, 1))
for j in range(n // k):
    for i in range(n // k):
        p = Vector((gx[i * k + k // 2] - cell / 2, gy[j * k + k // 2] - cell / 2, .16))
        low[j, i] = openness(tree, p, up, 5.0, .02)
u = (np.arange(n) + .5) / k - .5; i0 = np.clip(np.floor(u).astype(int), 0, n // k - 2); f = np.clip(u - i0, 0, 1)
ao = (low[np.ix_(i0, i0)] * np.outer(1 - f, 1 - f) + low[np.ix_(i0 + 1, i0)] * np.outer(f, 1 - f) + low[np.ix_(i0, i0 + 1)] * np.outer(1 - f, f) + low[np.ix_(i0 + 1, i0 + 1)] * np.outer(f, f)).ravel()
b8 = lambda a: np.clip(np.round(a * 63), 0, 63).astype(np.uint8) * 4
ground = np.stack([np.clip(np.round((sw / 4 + .5) * 255), 0, 255).astype(np.uint8), b8(np.exp(-bank / 1.2)), b8(ao)], 0).reshape(3, n, n)
log("ground map")

# water: a strip along the canal. columns: along (y of the left bank), rows: across (metres from it, the landing is below zero)
w = CANAL["Canal_Water"].data; wc = len(w.vertices)
def wat(k, s="value", m=1):
    b = np.empty(wc * m, np.float32); w.attributes[k].data.foreach_get(s, b); return b.reshape(-1, m) if m > 1 else b
ys = np.arange(-78, 114, .22); big = len(ys) * 44
flow, od, dep = wat("flow", "vector", 3), wat("od"), wat("depth")
take = lambda a: np.concatenate([np.zeros((16, len(ys))), a[:big].reshape(len(ys), 44).T])          # 16 rows of .168 m before the bank
F = [take(flow[:, 0]), take(flow[:, 1]), take(od), take(dep)]
yn = np.linspace(*GR.STEPS, 26); tn = np.linspace(3.2, 0, 14)
for q, a in zip(F, (flow[:, 0], flow[:, 1], od, dep)):
    g = a[big:].reshape(26, 14)
    for r in range(16):
        t = (16 - r) * (GR.W_CANAL + .04) / 43 - .02
        c = np.interp(t, tn[::-1], np.arange(14)[::-1]); c0 = int(min(c, 12)); row = g[:, c0] * (1 - c + c0) + g[:, c0 + 1] * (c - c0)
        q[r] = np.interp(ys, yn, row)
F[2][:16] = 9; F = [q[:, ::2] for q in F]
water = np.stack([np.clip(np.round((F[0] / 1.6 * .5 + .5) * 127), 0, 127), np.clip(np.round((F[1] / 1.6 * .5 + .5) * 127), 0, 127), np.clip(np.round(np.sqrt(np.clip(F[2] / 6, 0, 1)) * 127), 0, 127), np.clip(np.round(F[3] / 1.8 * 127), 0, 127)], 0).astype(np.uint8) * 2
WATER = dict(y0=-78.0, step=.44, cols=water.shape[2], rows=water.shape[1], t0=-16 * (GR.W_CANAL + .04) / 43 - .02, dt=(GR.W_CANAL + .04) / 43)
bank_x = [round(float(v), 3) for v in GR.left_x(np.arange(-80, 117, 1.0))]

# where one can walk: 0 blocked, else height in centimetres + 100
WALK = dict(x=-60.0, y=-56.0, w=440, h=560, cell=.25)
wx, wy = WALK["x"] + (np.arange(WALK["w"]) + .5) * .25, WALK["y"] + (np.arange(WALK["h"]) + .5) * .25
WX, WY = np.meshgrid(wx, wy); W2 = np.stack([WX.ravel(), WY.ravel()], 1)
s2 = GR.in_sidewalk(W2); ac, al = GR.across(W2)
z = np.where(s2 > .02, .135, .035)
free = np.ones(len(W2), bool)
free &= ~((ac > -.42) & (ac < GR.W_CANAL + .42))
high = solid_tree(mesh_objects("BRIDGES") + [OB["Landing_Steps"], OB["Fountain_Steps"], OB["Fountain_Basin"], OB["Fountain_Pedestal"]])
near = ((ac > -4.5) & (ac < GR.W_CANAL + 4.5)) | (np.hypot(*W2.T) < 6.6)
for i in np.flatnonzero(near):
    h = high.ray_cast(Vector((*W2[i], 3.2)), Vector((0, 0, -1)))
    if h[0] is None:
        continue
    t = h[0].z
    if t > z[i] - .02 or (al[i] > GR.STEPS[0] and al[i] < GR.STEPS[1] and -3.3 < ac[i] < .3 and t > -1.42):
        if t > .1 or ac[i] > -3.4 or np.hypot(*W2[i]) < 6.6:
            z[i] = t; free[i] = t < 1.62                                     # parapets, the basin
for i in range(len(W2)):
    if not free[i] or abs(W2[i, 0]) > 58:
        continue
    h = roof_tree.ray_cast(Vector((*W2[i], .4)), up, 14)
    if h[0] is not None:
        # under a roof: blocked, unless only the eaves are above and the wall is a step away
        inside = sum(roof_tree.ray_cast(Vector((*W2[i], 1.2)), Vector((math.cos(a), math.sin(a), 0)), .34)[0] is not None for a in (0, 1.57, 3.14, 4.71))
        g = roof_tree.ray_cast(Vector((*W2[i], 1.2)), Vector((1, .013, 0)), 60); m = 0; p = Vector((*W2[i], 1.2))
        while g[0] is not None and m < 24:
            m += 1; p = g[0] + Vector((.01, 0, 0)); g = roof_tree.ray_cast(p, Vector((1, .013, 0)), 60)
        if inside or m % 2:
            free[i] = False
def block(points, r):
    for q in points:
        i0, i1 = [int((q[0] + s * r - WALK["x"]) / .25) for s in (-1, 1)]; j0, j1 = [int((q[1] + s * r - WALK["y"]) / .25) for s in (-1, 1)]
        for j in range(max(j0, 0), min(j1 + 1, WALK["h"])):
            for i in range(max(i0, 0), min(i1 + 1, WALK["w"])):
                if math.hypot(wx[i] - q[0], wy[j] - q[1]) < r:
                    free[j * WALK["w"] + i] = False
for k_, r in (("LAMP", .32), ("RAIL", .45), ("TABLE", .5), ("CHAIR", .3), ("PARASOL", .25), ("BENCH", .55), ("BOLLARD", .25), ("BOARD_a", .4), ("BOARD_b", .4), ("BIKE", .5), ("POT0", .4), ("POT1", .45), ("POT2", .6), ("POT3", .35), ("TOPIARY", .45), ("CRATE", .35), ("BUCKET", .25), ("TREE0", .35), ("TREE1", .35), ("TREE2", .35)):
    if k_ in POINTS:
        block([p for p in POINTS[k_] if p[2] < 1.2], r)
block(PEOPLE_AT, .32)
for o in mesh_objects("MARKET"):
    b = np.array([o.matrix_world @ Vector(c) for c in o.bound_box]); block([b.mean(0)], 1.7)
walk = np.where(free, np.clip(np.round(z * 100) + 200, 1, 32000), 0).astype(np.int16).reshape(WALK["h"], WALK["w"])
log("walking map", round(float(free.mean()), 3))

# ------------------------------------------------------------------ file
blob, at = [], 0


def add(a):
    global at
    b = a.tobytes(); b += b"\0" * (-len(b) % 4)
    blob.append(b); here = at; at += len(b)
    return here


diff = lambda a: np.diff(np.asarray(a, np.int64), prepend=0).astype(np.int16)
head = dict(paneMax=PANE_MAX, meshes=[], kinds=[], map=MAP, water=WATER, walk=WALK, bank=bank_x, shore=[float(v) for v in GR.SHORE], width=GR.W_CANAL, waterZ=GR.WATER_Z, steps=list(GR.STEPS),
            bridges=[GR.BR1_Y, GR.BR2_Y], glow=[[round(v, 2) for v in OB[f"Glow_{i}"].location] for i in range(8)],
            smoke=[[round(float(v), 2) for v in (sum((OB[f"Chimney_Smoke_{i}"].matrix_world @ Vector(c) for c in OB[f"Chimney_Smoke_{i}"].bound_box), Vector()) / 8)[:]] for i in range(4)],
            decals=[[round(v, 3) for v in (*OB[n].location[:2], OB[n].rotation_euler.z, OB[n].scale.x)] for n in ("DECAL_Bike", "DECAL_Bike2", "DECAL_Arrow")],
            pavements=[[[round(float(v), 2) for v in p] for p in GR.smooth_poly(q)[::2]] for q in GR.SIDEWALKS])
sizes = {}
for m in MESH:
    a0 = at; u = m["data"]
    s = add(np.concatenate([diff(u[:, k]) for k in range(5)]))
    b = add(np.concatenate([np.diff(u[:, k], prepend=0).astype(np.int8).view(np.uint8) for k in range(5, 14)]))
    i = add(diff(m["index"].ravel()))
    head["meshes"].append(dict(name=m["name"], scale=m["scale"], uv=m["uv"], verts=m["verts"], tris=m["tris"], short=s, byte=b, index=i))
    sizes[m["name"]] = len(gzip.compress(b"".join(blob)[a0:], 6)) if m["verts"] > 3000 else 0
for n_, m in INST.items():
    a0 = at
    s = add(np.concatenate([diff(m["data"][:, k]) for k in range(6)]))
    b = add(np.concatenate([*[m["turn"][:, k].view(np.uint8) for k in range(4)], *[m["tone"][:, k] for k in range(3)], m["extra"]]))
    head["kinds"].append(dict(name=n_, count=m["count"], reach=m["reach"], size=m["size"], short=s, byte=b))
    if m["count"] > 900: sizes["i:" + n_] = len(gzip.compress(b"".join(blob)[a0:], 6))
a0 = at
head["groundAt"] = add(np.diff(ground.astype(np.int16), axis=2, prepend=0).astype(np.uint8)); sizes["ground"] = len(gzip.compress(b"".join(blob)[a0:], 6)); a0 = at
head["waterAt"] = add(np.diff(water.astype(np.int16), axis=2, prepend=0).astype(np.uint8)); sizes["water"] = len(gzip.compress(b"".join(blob)[a0:], 6)); a0 = at
head["walkAt"] = add(np.diff(walk.astype(np.int64), axis=1, prepend=0).astype(np.int16)); sizes["walk"] = len(gzip.compress(b"".join(blob)[a0:], 6))
h = json.dumps(head, separators=(",", ":")).encode(); h += b" " * (-(4 + len(h)) % 4)
raw = struct.pack("<I", len(h)) + h + b"".join(blob)
with open(OUT, "wb") as f:
    f.write(gzip.compress(raw, 9, mtime=0))
log("sizes", sorted(sizes.items(), key=lambda kv: -kv[1])[:24])
log(f"{OUT}: {len(raw) / 1e6:.2f} MB, packed {len(gzip.compress(raw, 9)) / 1e6:.2f} MB")
