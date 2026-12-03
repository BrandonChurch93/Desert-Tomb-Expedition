"""Builds the test hall of the bake timing test from world/layout.json.

Run:  blender -b --factory-startup --python build_hall.py
Writes out/work/bake/hall.blend and out/work/bake/hall.json (both git-ignored).
"""
import json
import math
import os
import sys
import time

import bmesh
import bpy
from mathutils import Matrix, Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import common as C  # noqa: E402

t_start = time.perf_counter()
os.makedirs(C.OUT, exist_ok=True)
layout = C.load_layout()
cfg = C.load_config()
area = C.gallery_area(layout)
bmin = Vector(C.to_blender(area["bounds"]["min"]))
bmax = Vector(C.to_blender(area["bounds"]["max"]))
lo = Vector((min(bmin.x, bmax.x), min(bmin.y, bmax.y), min(bmin.z, bmax.z)))
hi = Vector((max(bmin.x, bmax.x), max(bmin.y, bmax.y), max(bmin.z, bmax.z)))

# layout -> Blender basis change (a proper rotation)
BASIS = Matrix(((1, 0, 0), (0, 0, -1), (0, 1, 0)))


def rotation_of(solid):
    """three.js order YXZ: turn_y, then tilt_x, then tilt_z, in layout axes."""
    ry = Matrix.Rotation(math.radians(solid.get("turn_y_deg", 0) or 0), 3, "Y")
    rx = Matrix.Rotation(math.radians(solid.get("tilt_x_deg", 0) or 0), 3, "X")
    rz = Matrix.Rotation(math.radians(solid.get("tilt_z_deg", 0) or 0), 3, "Z")
    m_layout = ry @ rx @ rz
    return (BASIS @ m_layout @ BASIS.inverted()).to_4x4()


main = bmesh.new()     # the whole hall
bm = bmesh.new()       # the piece being built; emptied into main by tag_new
_scratch = bpy.data.meshes.new("scratch")


def tag_new(n0, kind):
    """Give the piece just built its kind, then move it into the hall.

    A piece is built in its own bmesh because bmesh reuses freed slots, so
    'the faces after number n0' is not a safe way to find what was just made.
    """
    global bm
    mi = C.KINDS.index(kind)
    for f in bm.faces:
        f.material_index = mi
    made = len(bm.faces)
    bm.to_mesh(_scratch)
    main.from_mesh(_scratch)
    bm.free()
    bm = bmesh.new()
    return made


def add_box(centre_b, size_b, rot4, kind):
    n0 = len(bm.faces)
    m = Matrix.Translation(centre_b) @ rot4 @ Matrix.Diagonal((*size_b, 1.0))
    bmesh.ops.create_cube(bm, size=1.0, matrix=m)
    tag_new(n0, kind)


def add_cylinder(centre_b, size_b, rot4, kind, segments=48):
    n0 = len(bm.faces)
    m = Matrix.Translation(centre_b) @ rot4 @ Matrix.Diagonal((*size_b, 1.0))
    bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=segments,
                          radius1=0.5, radius2=0.5, depth=1.0, matrix=m)
    tag_new(n0, kind)


def add_king(centre_b, rot4, faces_aisle_sign):
    """A standing figure about 0.8 deep, 1.0 wide, 3.5 high: a few thousand faces."""
    n0 = len(bm.faces)
    base = Matrix.Translation(centre_b) @ rot4

    def sphere(u, v, scale, at):
        m = base @ Matrix.Translation(at) @ Matrix.Diagonal((*scale, 1.0))
        bmesh.ops.create_uvsphere(bm, u_segments=u, v_segments=v, radius=1.0, matrix=m)

    def cone(r1, r2, depth, at, sx=1.0):
        m = base @ Matrix.Translation(at) @ Matrix.Diagonal((sx, 1.0, 1.0, 1.0))
        bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=32,
                              radius1=r1, radius2=r2, depth=depth, matrix=m)

    s = faces_aisle_sign  # the figure leans its front toward the aisle
    m = base @ Matrix.Translation((0, 0, -1.65)) @ Matrix.Diagonal((0.8, 1.0, 0.2, 1.0))
    bmesh.ops.create_cube(bm, size=1.0, matrix=m)                 # foot block
    sphere(24, 12, (0.16, 0.16, 0.75), (0.05 * s, 0.2, -0.85))    # legs
    sphere(24, 12, (0.16, 0.16, 0.75), (0.05 * s, -0.2, -0.85))
    sphere(32, 16, (0.30, 0.42, 0.40), (0, 0, -0.10))             # hips and kilt
    sphere(32, 24, (0.30, 0.45, 0.60), (0, 0, 0.55))              # chest
    sphere(24, 12, (0.10, 0.10, 0.65), (0.05 * s, 0.40, 0.35))    # arms
    sphere(24, 12, (0.10, 0.10, 0.65), (0.05 * s, -0.40, 0.35))
    sphere(32, 16, (0.20, 0.20, 0.25), (0.03 * s, 0, 1.30))       # head
    cone(0.42, 0.22, 0.60, (0, 0, 1.22), sx=0.6)                  # headcloth
    cone(0.15, 0.20, 0.35, (0, 0, 1.575))                         # crown
    return tag_new(n0, "statue")


counts = {}
king_faces = []
skipped = []
for s in area["solids"]:
    kind = s["kind"]
    centre = Vector(C.to_blender(s["centre"]))
    sx, sy, sz = s["size"]
    size_b = (sx, sz, sy)
    rot = rotation_of(s)
    if kind == "statue":
        sign = 1.0 if s["centre"][0] < 0 else -1.0
        king_faces.append(add_king(centre, rot, sign))
    elif s.get("moves"):
        skipped.append(s["name"])      # the scorpion: not a fixed surface
        continue
    elif s["shape"] == "box":
        add_box(centre, size_b, rot, kind)
    elif s["shape"] == "cylinder":
        add_cylinder(centre, size_b, rot, kind)
    else:
        raise SystemExit("unknown shape " + s["shape"])
    counts[kind] = counts.get(kind, 0) + 1

# TEST PIECE: the near end wall, with the door of the layout's first opening cut in it.
# The gallery area lists no wall at its near end; a hall that is open there would leak light.
added = []
for op in area["openings"]:
    oz = op["centre"][2]
    near_end = abs(oz - area["bounds"]["max"][2]) < 1e-6
    if not near_end:
        continue
    w, h = op["width"], op["height"]
    ox, oy = op["centre"][0], op["centre"][1]
    y0, y1 = area["bounds"]["min"][1], area["bounds"]["max"][1]
    x0, x1 = area["bounds"]["min"][0], area["bounds"]["max"][0]
    zc = oz + 0.25
    parts = [
        ((x0 + ox - w / 2) / 2, (y0 + y1) / 2, (ox - w / 2) - x0, y1 - y0),
        ((x1 + ox + w / 2) / 2, (y0 + y1) / 2, x1 - (ox + w / 2), y1 - y0),
        (ox, (oy + h / 2 + y1) / 2, w, y1 - (oy + h / 2)),
    ]
    for cx, cy, sw, sh in parts:
        add_box(Vector(C.to_blender((cx, cy, zc))), (sw, 0.5, sh), Matrix.Identity(4), "wall")
    added.append("near end wall in three parts round '%s'" % op["name"])

bm.free()
bm = main
bm.normal_update()
if os.environ.get("DTE_DEBUG"):
    dbg = {}
    for f in bm.faces:
        k = C.KINDS[f.material_index]
        d = dbg.setdefault(k, [0, 0.0]); d[0] += 1; d[1] += f.calc_area()
    print("DEBUG before cull", dbg)
raw_area = sum(f.calc_area() for f in bm.faces)
raw_faces = len(bm.faces)

# Cull faces a walker can never see: outside the area's bounds, or lying on a
# bounds plane and facing out of the hall.
EPS = 1e-4
doomed = []
for f in bm.faces:
    c = f.calc_center_median()
    n = f.normal
    out = False
    for ax in range(3):
        if c[ax] < lo[ax] - EPS or c[ax] > hi[ax] + EPS:
            out = True
        elif abs(c[ax] - lo[ax]) <= EPS and n[ax] < -0.5:
            out = True
        elif abs(c[ax] - hi[ax]) <= EPS and n[ax] > 0.5:
            out = True
    if out:
        doomed.append(f)
bmesh.ops.delete(bm, geom=doomed, context="FACES")
bm.normal_update()

area_by_kind = {k: 0.0 for k in C.KINDS}
faces_by_kind = {k: 0 for k in C.KINDS}
for f in bm.faces:
    k = C.KINDS[f.material_index]
    area_by_kind[k] += f.calc_area()
    faces_by_kind[k] += 1
total_area = sum(area_by_kind.values())

# ---- scene -----------------------------------------------------------------
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
me = bpy.data.meshes.new("HallFixed")
bm.to_mesh(me)
bm.free()
ob = bpy.data.objects.new("HallFixed", me)
scene.collection.objects.link(ob)
for k in C.KINDS:
    mat = bpy.data.materials.new("bake_" + k)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    dif = nt.nodes.new("ShaderNodeBsdfDiffuse")
    dif.inputs["Color"].default_value = (*C.ALBEDO[k], 1.0)
    nt.links.new(dif.outputs["BSDF"], out.inputs["Surface"])
    tex = nt.nodes.new("ShaderNodeTexImage")
    tex.name = "BakeTarget"
    nt.nodes.active = tex
    tex.select = True
    me.materials.append(mat)

me.uv_layers.new(name="UVMap")
lm = me.uv_layers.new(name="Lightmap")
me.uv_layers.active = lm
lm.active_render = True

bpy.context.view_layer.objects.active = ob
ob.select_set(True)
t_uv = time.perf_counter()
bpy.ops.object.mode_set(mode="EDIT")
bpy.ops.mesh.select_all(action="SELECT")
try:
    bpy.ops.uv.smart_project(angle_limit=math.radians(C.SMART_UV_ANGLE_DEG),
                             margin_method="FRACTION", island_margin=C.UV_ISLAND_MARGIN,
                             area_weight=0.0, correct_aspect=True, scale_to_bounds=False)
    margin_method = "FRACTION"
except TypeError:
    bpy.ops.uv.smart_project(angle_limit=math.radians(C.SMART_UV_ANGLE_DEG),
                             island_margin=C.UV_ISLAND_MARGIN,
                             area_weight=0.0, correct_aspect=True, scale_to_bounds=False)
    margin_method = "default"
bpy.ops.object.mode_set(mode="OBJECT")
uv_seconds = time.perf_counter() - t_uv

# ---- lightmap statistics, by code ---------------------------------------------
bm2 = bmesh.new()
bm2.from_mesh(me)
uvl = bm2.loops.layers.uv["Lightmap"]
uv_area_total = 0.0
ratios = []
umin = vmin = 1e9
umax = vmax = -1e9
for f in bm2.faces:
    pts = [l[uvl].uv for l in f.loops]
    a = 0.0
    for i in range(len(pts)):
        p, q = pts[i], pts[(i + 1) % len(pts)]
        a += p.x * q.y - q.x * p.y
        umin, umax = min(umin, p.x), max(umax, p.x)
        vmin, vmax = min(vmin, p.y), max(vmax, p.y)
    a = abs(a) * 0.5
    wa = f.calc_area()
    uv_area_total += a
    if wa > 1e-10:
        ratios.append((math.sqrt(a / wa), wa))
bm2.free()
ratios.sort()
acc = 0.0
tot = sum(w for _, w in ratios)
pct = {}
targets = [0.01, 0.05, 0.5, 0.95, 0.99]
ti = 0
for r, w in ratios:
    acc += w
    while ti < len(targets) and acc >= targets[ti] * tot:
        pct[str(targets[ti])] = r
        ti += 1
mean_ratio = math.sqrt(uv_area_total / total_area)

# ---- the fires: one small warm emitter at each fire of the layout -------------
fires = []
for i, fdef in enumerate(area["fires"]):
    ld = bpy.data.lights.new("Fire_%02d" % i, "POINT")
    ld.energy = C.FIRE_POWER_W
    ld.color = C.FIRE_COLOUR
    ld.shadow_soft_size = C.FIRE_RADIUS_M
    lo_ = bpy.data.objects.new("Fire_%02d" % i, ld)
    lo_.location = C.to_blender(fdef["p"])
    lo_.hide_render = True
    scene.collection.objects.link(lo_)
    fires.append({"index": i, "name": fdef["name"], "p": fdef["p"],
                  "on_planned_path": fdef.get("on_planned_path")})

world = bpy.data.worlds.new("Black")
world.use_nodes = True
world.node_tree.nodes["Background"].inputs["Strength"].default_value = 0.0
scene.world = world
scene.render.engine = "CYCLES"
bpy.ops.wm.save_as_mainfile(filepath=C.HALL_BLEND, compress=True)

sizes = {}
for n in (1024, 2048, 4096):
    sizes[str(n)] = {
        "points_per_metre_mean": n * mean_ratio,
        "points_per_metre_p05": n * pct.get("0.05", 0),
        "points_per_metre_median": n * pct.get("0.5", 0),
        "points_per_metre_p95": n * pct.get("0.95", 0),
        "millimetres_per_point_mean": 1000.0 / (n * mean_ratio),
        "points_on_surfaces": int(round(uv_area_total * n * n)),
    }
report = {
    "label": "MEASURED by code in build_hall.py",
    "area_id": area["id"], "area_name": area["name"],
    "bounds": area["bounds"],
    "hall_size_m": {"width": hi.x - lo.x, "length": hi.y - lo.y, "height": hi.z - lo.z},
    "solids_in_layout": len(area["solids"]),
    "solids_used_by_kind": counts,
    "solids_skipped_because_they_move": skipped,
    "test_pieces_added": added + ["16 king figures in place of the layout's statue boxes"],
    "king_faces_each": sorted(set(king_faces)),
    "fires": fires,
    "openings": area["openings"],
    "faces_before_cull": raw_faces, "surface_m2_before_cull": raw_area,
    "faces": len(me.polygons), "surface_m2": total_area,
    "surface_m2_by_kind": area_by_kind, "faces_by_kind": faces_by_kind,
    "surface_m2_without_kings": total_area - area_by_kind["statue"],
    "lightmap": {
        "uv_set": "Lightmap (second UV set)", "method": "smart UV project, one sheet",
        "angle_limit_deg": C.SMART_UV_ANGLE_DEG, "island_margin": C.UV_ISLAND_MARGIN,
        "margin_method": margin_method, "unwrap_seconds": uv_seconds,
        "sheet_fraction_used": uv_area_total,
        "uv_bounds": [umin, vmin, umax, vmax],
        "sheet_units_per_metre_mean": mean_ratio,
        "sheet_units_per_metre_percentiles_area_weighted": pct,
        "sizes": sizes,
    },
    "placeholders": {"FIRE_RADIUS_M": C.FIRE_RADIUS_M, "FIRE_POWER_W": C.FIRE_POWER_W,
                     "FIRE_COLOUR": C.FIRE_COLOUR, "ALBEDO": C.ALBEDO},
    "seed": cfg["seed"],
    "build_seconds": time.perf_counter() - t_start,
    "blender": bpy.app.version_string, "python": sys.version.split()[0],
}
with open(C.HALL_JSON, "w") as f:
    json.dump(report, f, indent=1)
print("HALL", json.dumps({k: report[k] for k in ("hall_size_m", "faces", "surface_m2",
      "surface_m2_by_kind", "king_faces_each", "build_seconds")}))
print("LIGHTMAP", json.dumps(report["lightmap"]))
