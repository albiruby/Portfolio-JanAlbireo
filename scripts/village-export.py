"""
Packs the Four Seasons Village Blender scene for the /village page. It never saves the .blend file.

    blender -b <four_seasons_village.blend> -P scripts/village-export.py -- <build_four_seasons_village.py> <out folder> [--only model|ground]

Writes village.bin (gzip) with lighter meshes, every instance, the height map and a walking map, and
ground-<season>.png: the terrain colour as if the whole village had one season. scripts/village-ground.mjs
turns those into the WebP files the site loads.

village.bin: uint32 header length, JSON header, padding to 4 bytes, then the arrays the header points at.
Blender's x, y, z (z up) becomes x, z, -y (y up).
"""
import bpy, gzip, importlib.util, inspect, json, math, os, random, struct, sys, time
import numpy as np
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree

ARGS = sys.argv[sys.argv.index("--") + 1:]
BUILDER, OUT = ARGS[0], ARGS[1]
ONLY = ARGS[ARGS.index("--only") + 1] if "--only" in ARGS else ""
T0 = time.time()


def log(*a):
    print(f"[export {time.time() - T0:5.1f}s]", *a, flush=True)


sys.dont_write_bytecode = True       # leave no cache files next to the Blender project
spec = importlib.util.spec_from_file_location("village", BUILDER)
V = importlib.util.module_from_spec(spec)
spec.loader.exec_module(V)

# ------------------------------------------------------------------ parts and colours
# What the shader does with a face. The numbers are repeated in src/components/three/village/shaders.ts.
STATIC, LEAF, CORE, THATCH, SNOWROOF, PILE, ICICLE, GLASS, LAMP, IVY, CROP, PETAL, LITTER, BLOSSOM, PINE, SAIL, STONE, WOOD, PLASTER, BARK, HAY, WATER, SPRAY, PAVING, PUMPKIN, GREENS, SPROUT = range(27)
STONE_C = ["#6f6a60", "#8d877a", "#a59e8f", "#bdb6a5"]
LOOK = {  # material: part, colours from dark to light
    "M_Stone_Block": (STONE, STONE_C), "M_Stone_Snow": (STONE, STONE_C), "M_Stone_Cobble": (STONE, ["#6f6a60", "#a59e8f"]),
    "M_Field_Rock": (STONE, ["#4f4b43", "#6a655a", "#837d70", "#9b9484"]),
    "M_Plaza_Paving": (PAVING, ["#857a66", "#a39780", "#b9ad94", "#cdc2a9"]), "M_Plaster": (PLASTER, ["#d6c4a0", "#e6d8b8"]),
    "M_Timber_Dark": (WOOD, ["#2f2015", "#4b3423", "#6a4c33"]), "M_Plank_Weathered": (WOOD, ["#55402c", "#7a5f43", "#9d8260"]),
    "M_Door": (WOOD, ["#4a2d18", "#6d4526", "#8a5c34"]), "M_Shutter_Green": (WOOD, ["#3c5a35", "#517545", "#6b8f5a"]),
    "M_Boat_Hull": (WOOD, ["#5b3a20", "#80552f", "#a47443"]), "M_Iron": (STATIC, ["#24211f", "#4a433c"]), "M_Rope": (STATIC, ["#a58a5e", "#a58a5e"]),
    "M_Roof_Summer": (THATCH, ["#b8924a", "#b8924a"]), "M_Roof_Winter": (SNOWROOF, ["#d9e1e9", "#e9edf1"]), "M_Bush_Snow": (PILE, ["#d5dee6", "#ebeef1"]),
    "M_Fountain_Water": (WATER, ["#63b9c4", "#63b9c4"]), "M_Water_Spray": (SPRAY, ["#e8f8ff", "#e8f8ff"]),
    "M_Window_Day_Interior": (GLASS, ["#a8743f", "#a8743f"]), "M_Window_Lit_Interior": (GLASS, ["#a8743f", "#a8743f"]),
    "M_Lantern_Glow": (LAMP, ["#ffcf87", "#ffcf87"]), "M_Sail": (SAIL, ["#d2c4a6", "#f3ead6"]), "M_Hay": (HAY, ["#a8843c", "#d8b562"]),
    "M_Pumpkin": (PUMPKIN, ["#c9580f", "#ec8a24"]), "M_Stem_Green": (GREENS, ["#4a6b22", "#7d9a3c"]), "M_Leaf_Ivy": (IVY, ["#2f5a1f", "#4c7d2c", "#7fa745"]),
    "M_Leaf_Cherry": (BLOSSOM, ["#efb0bf", "#fbf6ea"]), "M_Leaf_Maple": (LITTER, ["#7d1d14", "#cf5a1c", "#e5b338"]), "M_Leaf_Orchard": (SPROUT, ["#64782f", "#a2ae52"]),
    "M_Crop": (CROP, ["#b4b4b4", "#ffffff"]), "M_Bark_Snow": (BARK, ["#3b2f27", "#6d5b4d"]), "M_Pine_Snow": (PINE, ["#25473f", "#3a665b", "#5a877b"]),
    "X_Sprout": (SPROUT, ["#3f6a26", "#7fa745"]), "X_Bark": (BARK, ["#3a2a1c", "#75593e"]), "X_Bark_Cherry": (BARK, ["#33221c", "#6b4a3c"]), "X_Leaf": (LEAF, ["#888888", "#ffffff"]), "X_Core": (CORE, ["#777777", "#ffffff"]),
}
SCALED = {LEAF, CORE, PILE, ICICLE, IVY, LITTER, BLOSSOM}       # these faces grow and shrink around their own middle
MASKED = [LEAF, IVY, LITTER, BLOSSOM, PINE, SPROUT]             # these are cut out of cards, so they are drawn apart


def rgb(h):
    return np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], float)


def ramp(stops, t):
    c = np.array([rgb(s) for s in stops])
    x = np.clip(t, 0, 1) * (len(c) - 1)
    i = np.minimum(x.astype(int), len(c) - 2)
    return c[i] * (1 - (x - i))[:, None] + c[i + 1] * (x - i)[:, None]


# ------------------------------------------------------------------ mesh -> arrays
def simplify(me, ratio):
    o = bpy.data.objects.new("tmp", me.copy())
    bpy.context.scene.collection.objects.link(o)
    m = o.modifiers.new("d", "DECIMATE")
    m.ratio = ratio
    bpy.context.view_layer.update()
    out = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    bpy.data.objects.remove(o)
    return out


def unpack(me, keep=None, swap=None):
    """One row per triangle corner. `keep` picks materials, `swap` renames them."""
    me.calc_loop_triangles()
    nl, nt, np_ = len(me.loops), len(me.loop_triangles), len(me.polygons)
    co, vi = np.empty(len(me.vertices) * 3, np.float32), np.empty(nl, np.int32)
    me.vertices.foreach_get("co", co)
    me.loops.foreach_get("vertex_index", vi)
    co = co.reshape(-1, 3)
    nrm = np.array([n.vector for n in me.corner_normals], np.float32)
    uv = np.zeros(nl * 2, np.float32)
    if me.uv_layers:
        me.uv_layers[0].uv.foreach_get("vector", uv)
    tint = np.full(np_, .5, np.float32)
    if "tint" in me.attributes and me.attributes["tint"].domain == "FACE":
        me.attributes["tint"].data.foreach_get("value", tint)
    lt, lp = np.empty(nt * 3, np.int32), np.empty(nt, np.int32)
    me.loop_triangles.foreach_get("loops", lt)
    me.loop_triangles.foreach_get("polygon_index", lp)
    mi = np.empty(np_, np.int32)
    me.polygons.foreach_get("material_index", mi)
    names = [(swap or {}).get(m.name.split(".")[0], m.name.split(".")[0]) for m in me.materials]
    look = [LOOK[n] if n in LOOK else (STATIC, ["#ff00ff", "#ff00ff"]) for n in names]
    # connected pieces, for the parts that scale around their own middle
    root = np.arange(len(me.vertices))

    def find(a):
        while root[a] != a:
            root[a] = root[root[a]]
            a = root[a]
        return a
    if any(p in SCALED for p, _ in look):
        for p in me.polygons:
            if look[p.material_index][0] in SCALED:
                a = find(p.vertices[0])
                for b in p.vertices[1:]:
                    root[find(b)] = a
        root = np.array([find(i) for i in range(len(root))])
    n = np.bincount(root, minlength=len(co)).astype(float)
    mid = np.stack([np.bincount(root, co[:, k], len(co)) for k in range(3)], 1) / np.maximum(n, 1)[:, None]
    face = np.repeat(lp, 3)
    part = np.array([p for p, _ in look])[mi[face]]
    if keep:
        ok = np.isin(np.array(names)[mi[face]], keep)
    else:
        ok = np.ones(len(face), bool)
    v = vi[lt]
    col = np.zeros((len(face), 3))
    for k, (_, stops) in enumerate(look):
        m = mi[face] == k
        col[m] = ramp(stops, .1 + .8 * tint[face[m]])
    anchor = np.where(np.isin(part, list(SCALED))[:, None], mid[root[v]], 0)
    # an icicle hangs from its top
    d = dict(pos=co[v], nrm=nrm[lt], uv=uv.reshape(-1, 2)[lt], col=col, tint=tint[face], part=part, anchor=anchor, ao=np.ones(len(face)))
    return {k: a[ok] for k, a in d.items()}


def join(*ds):
    return {k: np.concatenate([d[k] for d in ds]) for k in ds[0]}


RAYS = [Vector((math.cos(a) * math.sqrt(u), math.sin(a) * math.sqrt(u), math.sqrt(1 - u))) for a, u in
        ((i * 2.39996, (i + .5) / 28) for i in range(28))]


def occlude(d, reach=1.1, floor=None):
    """Ambient occlusion per corner. Leaf cards are left out: they get theirs from the crown's shape."""
    solid = ~np.isin(d["part"], [LEAF, CORE, IVY, LITTER, BLOSSOM, SNOWROOF, PILE, ICICLE, SPRAY, WATER, PETAL, CROP, SPROUT])
    P = d["pos"][solid].reshape(-1, 3)
    pts = [tuple(p) for p in P]
    tris = [(i, i + 1, i + 2) for i in range(0, len(pts), 3)]
    if floor is not None:
        pts += [(-20, -20, floor), (20, -20, floor), (20, 20, floor), (-20, 20, floor)]
        n = len(P)
        tris += [(n, n + 1, n + 2), (n, n + 2, n + 3)]
    if not tris:
        return d
    tree = BVHTree.FromPolygons(pts, tris)

    def open_sky(p, nn):
        nn = nn.normalized() if nn.length > .01 else Vector((0, 0, 1))
        t = nn.orthogonal().normalized()
        b = nn.cross(t)
        o, s = p + nn * .025, 0.0
        for r in RAYS:
            h = tree.ray_cast(o, t * r.x + b * r.y + nn * r.z, reach)[3]
            s += 1 if h is None else min(1, h / reach) ** .7
        return s / len(RAYS)
    # Blender draws walls from both sides. Here a wall that faces indoors is turned round, or it would be baked as dark as the room.
    for i in range(0, len(d["pos"]), 3):
        if not solid[i]:
            continue
        mid, face = Vector(d["pos"][i:i + 3].mean(0)), Vector(d["nrm"][i:i + 3].mean(0))
        if face.length > .3 and open_sky(mid, -face) > open_sky(mid, face) + .15:
            for k in d:
                d[k][i:i + 3] = d[k][i:i + 3][::-1].copy()
            d["nrm"][i:i + 3] *= -1
    # The corners of a plaster wall are buried in timber posts, so a wall takes its light from points inside its triangles.
    walls = {}
    for i in np.flatnonzero(d["part"][::3] == PLASTER) * 3:
        c, nn = d["pos"][i:i + 3], Vector(d["nrm"][i])
        mid = c.mean(0)
        size = np.linalg.norm(np.cross(c[1] - c[0], c[2] - c[0]))
        key = (*(round(v, 1) for v in nn), round(float(np.dot(mid, d["nrm"][i])), 1))
        s = sum(open_sky(Vector(p * .4 + mid * .6), nn) for p in c) / 3
        w = walls.setdefault(key, [0, 0, []])
        w[0] += s * size; w[1] += size; w[2].append(i)
    for s, size, faces in walls.values():
        for i in faces:
            d["ao"][i:i + 3] = s / max(size, 1e-9)
    seen = {}
    for i in range(len(d["pos"])):
        if d["part"][i] in (LEAF, CORE, PLASTER):
            continue
        p, nn = Vector(d["pos"][i]), Vector(d["nrm"][i])
        key = (round(p.x, 2), round(p.y, 2), round(p.z, 2), round(nn.x, 1), round(nn.y, 1), round(nn.z, 1))
        if key not in seen:
            seen[key] = open_sky(p, nn)
        d["ao"][i] = seen[key]
    return d


MESH = []


def put(name, d):
    """Welds equal corners, sorts leaves to the end in random order (so a phone can draw fewer) and stores the mesh."""
    scale = float(max(np.abs(d["pos"]).max(), np.abs(d["anchor"]).max(), 1e-3)) * 1.0001
    uvs = float(max(np.abs(d["uv"]).max(), 1e-3)) * 1.0001
    q = lambda a, s: np.round(a / s * 32767).astype(np.int16)
    yup = lambda a: np.stack([a[:, 0], a[:, 2], -a[:, 1]], 1)
    n = d["nrm"] / np.maximum(np.linalg.norm(d["nrm"], axis=1), 1e-6)[:, None]
    A = np.concatenate([q(yup(d["pos"]), scale), q(yup(d["anchor"]), scale), q(d["uv"], uvs),
                        np.round(yup(n) * 31).astype(np.int16) * 4, np.round(np.clip(d["ao"], 0, 1) * 31).astype(np.int16)[:, None] * 8,
                        np.clip(np.round(d["col"] / 4), 0, 63).astype(np.int16) * 4, d["part"].astype(np.int16)[:, None], np.round(d["tint"] * 63).astype(np.int16)[:, None] * 4], 1)
    u, inv = np.unique(A, axis=0, return_inverse=True)
    tri = inv.reshape(-1, 3)
    p = u[tri][:, :, :3].astype(float)
    tri = tri[np.linalg.norm(np.cross(p[:, 1] - p[:, 0], p[:, 2] - p[:, 0]), axis=1) > 0]
    masked = np.isin(u[tri[:, 0], 15], MASKED)
    solid, cards = tri[~masked], tri[masked]
    if len(cards) and (u[cards[:, 0], 15] == LEAF).all():        # cards stay in pairs of triangles
        cards = cards.reshape(-1, 2, 3)[np.random.default_rng(3).permutation(len(cards) // 2)].reshape(-1, 3)
        # crown first, then wood from the trunk to the thinnest twig: seen from afar only the first part is drawn
        e = u[solid][:, :, :3]
        area = np.linalg.norm(np.cross(e[:, 1] - e[:, 0], e[:, 2] - e[:, 0]), axis=1)
        solid = solid[np.lexsort((-area, u[solid[:, 0], 15] != CORE))]
    tri = np.concatenate([solid, cards])
    # vertices in drawing order: better for the GPU's cache and for gzip
    order = np.full(len(u), -1)
    first = np.unique(tri.ravel(), return_index=True)
    seq = first[0][np.argsort(first[1])]
    order[seq] = np.arange(len(seq))
    u, tri = u[seq], order[tri]
    assert len(u) < 65536, (name, len(u))
    MESH.append(dict(name=name, scale=scale, uv=uvs, verts=len(u), solid=len(solid), tris=len(tri), data=u, index=tri.astype(np.uint16)))
    log(f"{name:12s} {len(u):6d} vertices {len(tri):6d} triangles")


# ------------------------------------------------------------------ lighter plants, grown by the same functions
def plain(name):
    return bpy.data.materials.get(name) or bpy.data.materials.new(name)


def tree(kind, seed):
    mb, tips = V.MB(1000 + seed * 13 + sum(map(ord, kind))), []
    R, bark = mb.rng, plain("X_Bark_Cherry" if kind == "cherry" else "X_Bark")
    L, r, spread, shrink, up = {"cherry": (.95, .17, .62, .78, .10), "oak": (.85, .20, .55, .77, .13), "maple": (.95, .16, .52, .76, .16), "orchard": (.62, .13, .60, .72, .12)}[kind]

    def grow(p, d, L, r, lvl):
        seg = 2 if lvl < 2 else 1
        pts, q = [p], p
        for _ in range(seg):
            d = (d + Vector((R.uniform(-.13, .13), R.uniform(-.13, .13), up * .35))).normalized()
            q = q + d * (L / seg)
            pts.append(q)
        mb.tube(pts, [r * (1 - .32 * i / seg) for i in range(seg + 1)], (6, 5, 4, 3, 3)[lvl], bark, cap=False)
        if lvl == 4:
            tips.append(q)
            return
        u = d.orthogonal().normalized()
        v, ph, k = d.cross(u), R.random() * 6.283, 3 + (lvl == 0)
        for j in range(k):
            az, an = ph + 6.283 * j / k + R.uniform(-.3, .3), spread * R.uniform(.72, 1.22)
            nd = d * math.cos(an) + (u * math.cos(az) + v * math.sin(az)) * math.sin(an)
            nd.z += up
            grow(q, nd.normalized(), L * shrink * R.uniform(.85, 1.12), r * .62, lvl + 1)
    grow(Vector((0, 0, -.25)), Vector((R.uniform(-.12, .12), R.uniform(-.12, .12), 1)), L + .25, r, 0)
    for i in range(4):
        a = 6.28 * i / 4 + R.random()
        mb.tube([(0, 0, .22), (math.cos(a) * .42, math.sin(a) * .42, -.12)], [r * .55, .03], 4, bark, cap=False)
    cards, rad, size, core = {"cherry": (6, .36, .46, .30), "oak": (6, .40, .52, .44), "maple": (6, .38, .50, .40), "orchard": (5, .32, .42, .36)}[kind]
    return crown(mb, tips, cards, rad, size, core, 3, f"tree_{kind}_{seed}")


def crown(mb, tips, cards, rad, size, core_r, every, name):
    R, c0 = mb.rng, sum(tips, Vector()) / len(tips)
    lo, hi = min(t.z for t in tips) - rad, max(t.z for t in tips) + rad
    for t in tips[::every]:
        V.ICO.setdefault(0, ([Vector(v) for v in ICO0[0]], ICO0[1]))
        mb.blob(t + (c0 - t) * .16, core_r * R.uniform(.85, 1.2), plain("X_Core"), 0, .16, .85, tint=(t.z - lo) / (hi - lo))
    far = max((t - c0).length for t in tips) + rad
    for t in tips:
        for _ in range(cards):
            d = Vector((R.gauss(0, 1), R.gauss(0, 1), R.gauss(.25, 1))).normalized()
            p = t + d * rad * R.uniform(.55, 1.08)
            nn = (d + Vector((R.uniform(-.6, .6), R.uniform(-.6, .6), R.uniform(-.2, .8)))).normalized()
            mb.card(p, nn, size * R.uniform(.75, 1.3), plain("X_Leaf"), .55 * (p.z - lo) / (hi - lo) + .45 * R.random(), d * .55 + (p - c0).normalized() * .6 + Vector((0, 0, .15)))
    a = unpack(mb.mesh(name))
    out = np.linalg.norm(a["pos"] - np.array(c0), axis=1) / far
    k = np.isin(a["part"], [LEAF, CORE])
    a["ao"] = np.where(k, np.clip(.30 + .75 * out ** 1.4, 0, 1) * np.where(a["part"] == CORE, .75, 1), np.where(a["pos"][:, 2] > lo, .6, .95))
    return a


_t = (1 + 5 ** .5) / 2
_v = [(-1, _t, 0), (1, _t, 0), (-1, -_t, 0), (1, -_t, 0), (0, -1, _t), (0, 1, _t), (0, -1, -_t), (0, 1, -_t), (_t, 0, -1), (_t, 0, 1), (-_t, 0, -1), (-_t, 0, 1)]
ICO0 = ([tuple(c / math.hypot(1, _t) for c in v) for v in _v],
        [(0, 11, 5), (0, 5, 1), (0, 1, 7), (0, 7, 10), (0, 10, 11), (1, 5, 9), (5, 11, 4), (11, 10, 2), (10, 7, 6), (7, 1, 8), (3, 9, 4), (3, 4, 2), (3, 2, 6), (3, 6, 8), (3, 8, 9),
         (4, 9, 5), (2, 4, 11), (6, 2, 10), (8, 6, 7), (9, 8, 1)])


def bush(seed):
    mb = V.MB(500 + seed)
    R = mb.rng
    tips = [Vector((R.gauss(0, .24), R.gauss(0, .24), R.uniform(.12, .34))) for _ in range(6)]
    for i in range(7):
        a = R.random() * 6.28
        mb.tube([(0, 0, 0), (math.cos(a) * .3, math.sin(a) * .3, R.uniform(.35, .65))], [.02, .006], 3, plain("X_Bark"), cap=False)
    return crown(mb, tips, 8, .24, .27, .24, 1, f"bush_{seed}")


def crop(seed):
    mb = V.MB(700 + seed)
    R, m = mb.rng, plain("M_Crop")
    for i in range(11):
        a, lean, h = R.random() * 6.28, R.uniform(.12, .7), R.uniform(.38, .60)
        b = Vector((R.uniform(-.13, .13), R.uniform(-.13, .13), 0))
        t = b + Vector((math.cos(a) * math.sin(lean), math.sin(a) * math.sin(lean), math.cos(lean))) * h
        s = Vector((-math.sin(a), math.cos(a), 0)) * .02
        o = mb.add([b - s, b + s, t + s * 3.4, t - s * 3.4], [(0, 1, 2, 3)], m, [[(0, 0), (1, 0), (1, 1), (0, 1)]], R.random(), False)
        for q in range(o, o + 4):
            mb.nrm[q] = Vector((R.uniform(-.35, .35), R.uniform(-.35, .35), 1))
    a = unpack(mb.mesh(f"crop_{seed}"))
    a["ao"] = np.clip(.45 + a["pos"][:, 2] * 1.3, 0, 1)
    return a


def model():
    D = bpy.data.meshes
    np.random.seed(5)
    for k in ("cherry", "oak", "maple"):
        for s in (0, 1):
            put(f"{k}{s}", tree(k, s))
    put("orchard0", tree("orchard", 0))
    # the same pine with two joints in a branch instead of five, for trees far away
    short = dict(vars(V))
    exec(inspect.getsource(V.tree_mesh).replace("V, F, UV, n = [], [], [], 5", "V, F, UV, n = [], [], [], 2", 1), short)
    for s in (0, 1):
        put(f"bush{s}", bush(s))
        put(f"crop{s}", crop(s))
        for name, me in ((f"pine{s}", D[f"Tree_Pine_{s}"]), (f"far_pine{s}", short["tree_mesh"]("pine", s))):
            p = unpack(me)
            r = np.hypot(p["pos"][:, 0], p["pos"][:, 1])
            p["ao"] = np.clip(.35 + .55 * r / (1.45 * np.clip(1 - p["pos"][:, 2] / 4.6, .12, 1)), 0, 1)
            put(name, p)
        f = unpack(D[f"Flower_{s}"])
        f["part"] = np.where(f["part"] == CROP, PETAL, f["part"])
        f["ao"] = np.clip(.5 + f["pos"][:, 2] * 2.4, 0, 1)
        put(f"flower{s}", f)
        put(f"pumpkin{s}", occlude(unpack(simplify(D[f"Pumpkin_{s}"], .42), keep=["M_Pumpkin", "M_Stem_Green"]), .5, 0))
    put("veg0", unpack(D["Veg_0"], swap={"M_Leaf_Ivy": "X_Sprout"}))
    for s in range(3):
        put(f"rock{s}", occlude(unpack(simplify(D[f"Rock_{s}"], .5)), .3, 0))
        put(f"hay{s}", occlude(unpack(D[f"Hay_{s}"]), .7, 0))
        put(f"crate{s}", occlude(unpack(D[f"Crate_{s}"]), .5, 0))
    put("lantern0", occlude(unpack(D["Lantern_0"]), .5, 0))
    # a cottage that can wear every season: summer's house, winter's snow, autumn's litter, spring's blossom
    for f in "AB":
        base = unpack(D[f"Cottage_Summer_{f}"])
        roof = unpack(D[f"Cottage_Winter_{f}"], keep=["M_Roof_Winter"])
        snow = unpack(simplify(D[f"Cottage_Winter_{f}"], .5), keep=["M_Bush_Snow"])
        ice = unpack(D[f"Cottage_Winter_{f}"], keep=["M_Fountain_Water"])
        ice["part"][:] = ICICLE
        litter = unpack(D[f"Cottage_Autumn_{f}"], keep=["M_Leaf_Maple"])
        low = np.repeat(litter["anchor"][::3, 2] < .1, 3)
        litter = {k: a[low] for k, a in litter.items()}
        bloom = unpack(D[f"Cottage_Spring_{f}"], keep=["M_Leaf_Cherry"])
        put(f"cottage{f}", occlude(join(base, roof, snow, ice, litter, bloom), 1.1, .0))
        ivy = {k: a[base["part"] == IVY] for k, a in base.items()}
        base = unpack(simplify(D[f"Cottage_Summer_{f}"], .42))
        base = {k: a[base["part"] != IVY] for k, a in base.items()}
        roof = unpack(simplify(D[f"Cottage_Winter_{f}"], .36), keep=["M_Roof_Winter"])
        snow = unpack(simplify(D[f"Cottage_Winter_{f}"], .2), keep=["M_Bush_Snow"])
        put(f"far_cottage{f}", occlude(join(base, ivy, roof, snow, litter, bloom), 1.1, .0))
    put("mill", occlude(unpack(D["Watermill"]), 1.2, -.3))
    put("wheel", occlude(unpack(D["Mill_Wheel"]), .5))
    put("fountain", occlude(unpack(D["Fountain_Stone"]), .9, 0))
    put("spout", unpack(D["Fountain_Water"]))
    put("bridge", occlude(unpack(D["Stone_Bridge"]), .7, -.4))
    put("dock", occlude(unpack(D["Dock"]), .5))
    put("sailboat", occlude(unpack(D["Sailboat"]), .7))
    put("rowboat", occlude(unpack(D["Rowboat"]), .6))
    plaza = unpack(D["Plaza_Paving"])
    top = np.repeat((plaza["pos"][:, 2].reshape(-1, 3) > -.1).sum(1) >= 1, 3)
    plaza["pos"][:, 2] = np.maximum(plaza["pos"][:, 2], -.03)
    plaza["ao"] = np.where(plaza["pos"][:, 2] > .0, 1, .35)
    put("plaza", {k: a[top] for k, a in plaza.items()})

    # -------------------------------------------------------------- where everything stands
    inst = {m["name"]: [] for m in MESH}

    def place(mesh, M, tone=(255, 255, 255)):
        p, q, s = M.decompose()
        inst[mesh].append((p.x, p.z, -p.y, (s.x + s.y + s.z) / 3, q.x, q.z, -q.y, q.w, *tone))
    twin = {"oak": 2, "cherry": 2, "maple": 2, "orchard": 1, "pine": 2, "crop": 2, "flower": 2, "pumpkin": 2, "veg": 1, "rock": 3, "hay": 3, "crate": 3, "lantern": 1}
    dg = bpy.context.evaluated_depsgraph_get()
    count = 0
    hues = {}
    for i in dg.object_instances:
        if not (i.is_instance and i.parent) or not i.object.name.startswith("SRC_"):
            continue
        parent, (kind, num) = i.parent.name, i.object.name[4:].replace("rock_snow", "rock").split(".")[0].rsplit("_", 1) if "_" in i.object.name[4:] else ("", "0")
        num = int(num)
        if kind.startswith("bush"):
            mesh = f"bush{num % 2}"
        elif kind == "bare":
            mesh = f"cherry{num % 2}"
        elif kind in twin:
            mesh = f"{kind}{num % twin[kind]}"
        else:
            continue                                            # particles: the page has its own
        M = i.matrix_world.copy()
        tone = (255, 255, 255)
        if parent.startswith("CROP_"):
            if parent not in hues:
                me = bpy.data.objects[parent].data
                P, H = np.empty(len(me.vertices) * 3, np.float32), np.empty(len(me.vertices) * 4, np.float32)
                me.vertices.foreach_get("co", P)
                me.attributes["hue"].data.foreach_get("color", H)
                hues[parent] = P.reshape(-1, 3), H.reshape(-1, 4)
            P, H = hues[parent]
            c = H[((P - np.array(M.translation)) ** 2).sum(1).argmin()][:3]
            c = np.where(c <= .0031308, c * 12.92, 1.055 * np.maximum(c, 1e-6) ** (1 / 2.4) - .055)
            tone = tuple(int(round(float(np.clip(x, 0, 1)) * 255)) for x in c)
        if parent.endswith("_stubble"):                         # stubble is half-height wheat: exported full so it can grow back
            M, tone = M @ Matrix.Scale(2, 4), (236, 200, 120)
        place(mesh, M, tone)
        count += 1
    unique = {"Watermill": "mill", "Mill_Wheel": "wheel", "Fountain_Stone": "fountain", "Fountain_Water": "spout", "Plaza_Paving": "plaza", "Stone_Bridge": "bridge",
              "Stone_Bridge_Snow": "bridge", "Dock": "dock", "Dock_Snow": "dock", "Sailboat": "sailboat", "Rowboat": "rowboat"}
    houses = []
    for o in bpy.data.scenes["Village"].objects:
        if o.type != "MESH":
            continue
        n = o.data.name.split(".")[0]
        if n.startswith("Cottage_"):
            place(f"cottage{n[-1]}", o.matrix_world)
            houses.append(o)
        elif n in unique:
            place(unique[n], o.matrix_world)
    log("instances", count, {k: len(v) for k, v in inst.items()})

    # -------------------------------------------------------------- ground
    w = V.World()
    w.finish_masks()
    G, n = V.GRID, 433
    co = np.empty(G * G * 3, np.float32)
    bpy.data.objects["TER_Ground"].data.vertices.foreach_get("co", co)
    log("terrain rebuild differs by at most", float(np.abs(co.reshape(-1, 3)[:, 2] - w.Z).max()), "m")
    ax = np.linspace(-V.HALF, V.HALF, n)
    X, Y = np.meshgrid(ax, -ax)                                 # rows run from north to south, like +z
    S = lambda F: w.sample(F, X.ravel(), Y.ravel())
    height = np.round(S(w.Z) * 1000).astype(np.int16).reshape(n, n)
    for hx in ("Field",):                                        # the ploughed patches lie a little above the terrain
        f = 1 - V.smooth(-.1, .1, S(w.d_field))
        height += np.round(f.reshape(n, n) * 60).astype(np.int16)
    # walking map: 0 free, -32768 blocked, anything else is the height of a deck in millimetres
    walk = np.zeros((n, n), np.int16)
    pts, tris = [], []
    for o in bpy.data.scenes["Village"].objects:
        if o.type == "MESH" and o.name.startswith(("ARC_Stone_Bridge", "ARC_Dock", "ARC_Plaza")):
            b = len(pts)
            pts += [o.matrix_world @ v.co for v in o.data.vertices]
            tris += [tuple(b + i for i in p.vertices) for p in o.data.polygons]
    deck = BVHTree.FromPolygons(pts, tris)
    wall = np.zeros((n, n), bool)
    for o in houses:
        k = o.matrix_world.inverted()
        lx, ly = k[0][0] * X + k[0][1] * Y + k[0][3], k[1][0] * X + k[1][1] * Y + k[1][3]
        wall |= (np.abs(lx) < 2.55) & (np.abs(ly) < 1.85)
        if o.data.name.split(".")[0].endswith("_B"):
            wall |= (np.abs(lx - 1.2) < 1.4) & (ly < 0) & (ly > -2.85)
    k = bpy.data.objects["ARC_Watermill"].matrix_world.inverted()
    lx, ly = k[0][0] * X + k[0][1] * Y + k[0][3], k[1][0] * X + k[1][1] * Y + k[1][3]
    wall |= (np.abs(lx) < 2.5) & (np.abs(ly) < 2.2)
    wall |= np.hypot(X, Y) < 2.95
    for j in range(n):
        for i in range(n):
            if wall[j, i]:
                walk[j, i] = -32768
                continue
            h = deck.ray_cast(Vector((X[j, i], Y[j, i], 9)), Vector((0, 0, -1)))[0]
            if h is not None and h.z * 1000 > height[j, i] + 15 and h.z < 2.2:
                walk[j, i] = int(h.z * 1000)
    # soft maps: lake, flow, and the wobble that keeps the season borders from being straight
    m = 256
    ax = (np.arange(m) + .5) / m * V.SIZE - V.HALF
    X, Y = np.meshgrid(ax, -ax)
    S = lambda F: w.sample(F, X.ravel(), Y.ravel())
    lakes = np.minimum(w.d_ls, w.d_lw)
    lake = np.maximum(1 - V.smooth(-2.5, 1.0, lakes), .35 * (1 - V.smooth(-.6, .6, w.d_pond)))
    k = 1 - V.smooth(-1.0, .5, -lakes)
    u8 = lambda a: np.round(np.clip(a, 0, 1) * 255).astype(np.uint8)
    s = V.smooth
    grass = s(.05, .5, w.d_road) * s(.2, .8, w.dw) * s(.1, .5, w.d_field) * s(.0, .3, w.d_house) * s(7.0, 8.0, w.r) * (1 - np.clip(w.splat[:, 3], 0, 1))
    soft = np.stack([u8(S(lake)), u8(S(w.flow[:, 0] * k) * .5 + .5), u8(S(-w.flow[:, 1] * k) * .5 + .5), u8(S(grass))], 1)
    fx, fy = V.fbm(X.ravel(), Y.ravel(), 15, 4, 21), V.fbm(X.ravel(), Y.ravel(), 15, 4, 31)
    warp = np.stack([u8(fx * .5 + .5), u8(-fy * .5 + .5)], 1)
    log("ground maps")

    # -------------------------------------------------------------- pack
    head, blobs, at = {"meshes": [], "size": V.SIZE, "grid": n, "soft": m}, [], 0

    def add(a):
        nonlocal at
        b = a.tobytes()
        b += b"\0" * (-len(b) % 4)
        o, at = at, at + len(b)
        blobs.append(b)
        return o
    delta = lambda a: np.diff(a.astype(np.int32), axis=0, prepend=0).astype(np.int16)      # neighbours are alike, so differences pack better
    for e in MESH:
        d = e["data"]
        rows = np.array(inst[e["name"]], float).reshape(-1, 11)
        head["meshes"].append(dict(name=e["name"], scale=e["scale"], uv=e["uv"], verts=e["verts"], solid=e["solid"], tris=e["tris"], count=len(rows),
                                   short=add(delta(d[:, :8]).T.copy()), byte=add(d[:, 8:].astype(np.uint8).T.copy()), index=add(delta(e["index"].astype(np.int32).ravel())),
                                   where=add(rows[:, :8].astype(np.float32).T.copy()), tone=add(rows[:, 8:].astype(np.uint8))))
    head["height"] = add(delta(height.T).T.copy())
    head["walk"] = add(walk)
    head["softAt"], head["warpAt"] = add(soft), add(warp)
    js = json.dumps(head, separators=(",", ":")).encode()
    js += b" " * (-(len(js) + 4) % 4)
    raw = struct.pack("<I", len(js)) + js + b"".join(blobs)
    os.makedirs(OUT, exist_ok=True)
    with open(os.path.join(OUT, "village.bin"), "wb") as f:
        f.write(gzip.compress(raw, 9))
    log("village.bin", round(os.path.getsize(os.path.join(OUT, "village.bin")) / 1024), "kB, unpacked", round(len(raw) / 1024), "kB, triangles on screen",
        sum(e["tris"] * len(inst[e["name"]]) for e in MESH))


# ------------------------------------------------------------------ terrain colour, one picture per season
def ground(size=2048):
    sc = bpy.data.scenes["Village"]
    bpy.context.window.scene = sc
    V.setup_render(sc, "CYCLES", 40)
    sc.cycles.use_denoising = False
    sc.render.use_compositing = False
    sc.view_settings.view_transform, sc.view_settings.look, sc.view_settings.exposure = "Standard", "None", 0
    sc.render.resolution_x = sc.render.resolution_y = size
    sc.render.resolution_percentage = 100
    sc.render.image_settings.color_mode = "RGB"
    cam = bpy.data.objects.new("CAM_Ground", bpy.data.cameras.new("CAM_Ground"))
    cam.data.type, cam.data.ortho_scale, cam.data.clip_end = "ORTHO", V.SIZE, 400
    cam.location = (0, 0, 150)
    sc.collection.objects.link(cam)
    sc.camera = cam
    for o in sc.objects:
        if o.name.startswith(("TER_Ground", "TER_Field")):
            continue
        if o.name.startswith(("ARC_", "PRP_StoneWalls")) and "Plaza" not in o.name:
            o.visible_camera = False                            # not in the picture, but still darkens the ground beside it
        else:
            o.hide_render = True
    for name in ("M_Terrain_Splat", "M_Field_Soil"):
        t = bpy.data.materials[name].node_tree
        p = next(n for n in t.nodes if n.bl_idname == "ShaderNodeBsdfPrincipled")
        e = t.nodes.new("ShaderNodeEmission")
        t.links.new(p.inputs["Base Color"].links[0].from_socket, e.inputs[0])
        out = next(n for n in t.nodes if n.bl_idname == "ShaderNodeOutputMaterial")
        t.links.new(e.outputs[0], out.inputs["Surface"])
        if name == "M_Terrain_Splat":                           # the light net on the lake bed moves on the page, so it is not painted in
            add = next(n for n in t.nodes if n.bl_idname == "ShaderNodeMix" and n.blend_type == "ADD")
            for l in list(add.inputs[0].links):
                t.links.remove(l)
            add.inputs[0].default_value = 0
    me = bpy.data.objects["TER_Ground"].data
    n = len(me.vertices)
    splat = np.empty(n * 4, np.float32)
    me.attributes["splat_mask"].data.foreach_get("color", splat)
    splat = splat.reshape(-1, 4)
    for k, season in enumerate(("spring", "summer", "autumn", "winter")):
        m = np.zeros((n, 4), np.float32)
        m[:, k] = 1
        me.attributes["season_mask"].data.foreach_set("color", m.ravel())
        s = splat.copy()
        s[:, 3] *= .3 if k == 3 else 1
        me.attributes["splat_mask"].data.foreach_set("color", s.ravel())
        for o in sc.objects:
            if o.name.startswith("TER_Field"):
                o.data.attributes["snow"].data.foreach_set("value", np.full(len(o.data.vertices), float(k == 3), np.float32))
                o.data.update()
        me.update()
        sc.render.filepath = os.path.join(OUT, f"ground-{season}.png")
        bpy.ops.render.render(write_still=True, scene=sc.name)
        log("ground", season)


if ONLY != "ground":
    model()
if ONLY != "model":
    ground()
