"""King 3: UV sets, maps baked on the figure's own mesh, the exported model and its manifest.

  blender -b out/work/king3/king3_form.blend --python pipeline/blender/gallery/kings/king3/finish_king3.py

Reads the form build_king3.py saved. No second mesh and no cage: the bake passes (place, normal, part,
occlusion) are taken on the figure's own mesh in its own `UVMap`, and albedo, normal and orm are computed
from them by code, texel by texel, in the figure's own space. So the diamond lattice has no seam at a UV
island's edge, and its scale and count are the sheet's (sheet_table.json).

Writes public/assets/gallery/kings/king3/king3.glb, maps/king3_{albedo,normal,orm}.png (2048), manifest.json,
and out/work/king3/king3_maps.blend (git-ignored) for the mapped still.
"""
import hashlib
import json
import math
import os
import sys

import bpy
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
GALLERY = os.path.abspath(os.path.join(HERE, "..", ".."))
REPO = os.path.abspath(os.path.join(GALLERY, "..", "..", ".."))
if GALLERY not in sys.path:
    sys.path.insert(0, GALLERY)
from common import export_glb, smart_uv_unwrap  # noqa: E402

WORK = os.path.join(REPO, "out", "work", "king3")
OUT = os.path.join(REPO, "public", "assets", "gallery", "kings", "king3")
MAPS = os.path.join(OUT, "maps")
os.makedirs(MAPS, exist_ok=True)
S = json.load(open(os.path.join(HERE, "sheet_table.json")))
H = 3.5
RES = 2048
BODY, ROBE, COLLAR, HEM, HELMET, CROWN, MACE, SPEAR, EYES = range(9)
GOLD_ROUGH = float(os.environ.get("KING3_GOLD_ROUGH", "0.375"))                    # round 21: satin (was 0.34)
GOLD_ROUGH_CONTRAST = float(os.environ.get("KING3_GOLD_ROUGH_CONTRAST", "0.78"))  # round 21
GOLD_CREASE_DULL = float(os.environ.get("KING3_GOLD_CREASE_DULL", "0.045"))       # round 21: the creases stay dull
CROWN_HAMMER = float(os.environ.get("KING3_CROWN_HAMMER", "0.35"))                # round 21

# Colours named from the sheet (measure_sheet.py reads them lit; these are the surfaces' own colours).
# Gold to King 1's measured values (the lead, Dec 3): albedo sRGB luminance about 0.80, metal about 0.88, roughness about 0.34.
# King 1's gold texels (metal > 0.8), MEASURED by code: sRGB mean (0.870, 0.795, 0.532), luminance 0.792, metal 0.880, roughness 0.344.
GOLD = np.array([0.871, 0.586, 0.187])       # linear; sRGB (0.94, 0.79, 0.47), luminance 0.80: warm, no green
GOLD_METAL = 0.885
GOLD_DEEP = np.array([0.62, 0.36, 0.10])     # gold in the creases
HAMMER_DEPTH = 0.00045   # metres: fine hammer marks
DENT_DEPTH = 0.0011      # metres: small dents
SCRATCH_DEPTH = 0.00025  # metres: scratches
TEAL = np.array([0.081, 0.257, 0.249])       # turquoise stone: the sheet's teal itself, sRGB 81,140,138 (measure_teal.py checks the baked map)
TEAL_DARK = np.array([0.022, 0.110, 0.115])  # its dark veins (sheet: sRGB 43,86,87)
TEAL_LIGHT = np.array([0.200, 0.430, 0.400])
RED = np.array([0.402, 0.021, 0.017])        # red stone studs (sheet, lit: sRGB 105,31,30)
DUST = np.array([0.55, 0.47, 0.36])          # pale dust
SCAR = np.array([0.17, 0.012, 0.02])         # the mark on the cheek (sheet: dark red)

ob = next(o for o in bpy.data.objects if o.type == "MESH" and o.name.startswith("king3"))
info = json.loads(ob["king3_info"])
sc = bpy.context.scene
bpy.context.view_layer.objects.active = ob
ob.select_set(True)
me = ob.data
import bmesh  # noqa: E402
_bm = bmesh.new()
_bm.from_mesh(me)
bmesh.ops.triangulate(_bm, faces=_bm.faces[:])     # triangles only, so that the exporter can write tangents
_bm.to_mesh(me)
_bm.free()
me.update()

# ----------------------------------------------------------------------------- UV sets
smart_uv_unwrap(ob, uv_name="UVMap", angle_limit=66.0, island_margin=0.0025)
if "UVLightmap" not in me.uv_layers:
    me.uv_layers.new(name="UVLightmap")       # the second set, for baked light: the same unique, non-overlapping layout
n_loops = len(me.loops)
uv = np.empty(n_loops * 2, dtype=np.float32)
me.uv_layers["UVMap"].data.foreach_get("uv", uv)
me.uv_layers["UVLightmap"].data.foreach_set("uv", uv)
me.uv_layers.active = me.uv_layers["UVMap"]
me.uv_layers["UVMap"].active_render = True

# ----------------------------------------------------------------------------- bake passes on the figure's own mesh
sc.render.engine = "CYCLES"
sc.cycles.device = "CPU"
sc.render.threads_mode = "FIXED"
sc.render.threads = 4
sc.render.bake.margin = 6
sc.render.bake.use_clear = True
sc.render.bake.use_selected_to_active = False

mat = bpy.data.materials.new("king3_bake")
mat.use_nodes = True
nt = mat.node_tree
nt.nodes.clear()
out = nt.nodes.new("ShaderNodeOutputMaterial")
emi = nt.nodes.new("ShaderNodeEmission")
nt.links.new(emi.outputs[0], out.inputs[0])
geo = nt.nodes.new("ShaderNodeNewGeometry")
att = nt.nodes.new("ShaderNodeAttribute")
att.attribute_name = "part"
div = nt.nodes.new("ShaderNodeMath")
div.operation = "DIVIDE"
div.inputs[1].default_value = 10.0
nt.links.new(att.outputs["Fac"], div.inputs[0])
img_node = nt.nodes.new("ShaderNodeTexImage")
me.materials.clear()
me.materials.append(mat)
for p in me.polygons:
    p.material_index = 0


def bake(name, kind, link_from=None, samples=1, res=RES):
    img = bpy.data.images.new(name, res, res, alpha=False, float_buffer=True)
    img.colorspace_settings.name = "Non-Color"
    img_node.image = img
    nt.nodes.active = img_node
    img_node.select = True
    for l in list(emi.inputs[0].links):
        nt.links.remove(l)
    if link_from is not None:
        nt.links.new(link_from, emi.inputs[0])
    sc.cycles.samples = samples
    bpy.ops.object.select_all(action="DESELECT")
    bpy.context.view_layer.objects.active = ob
    ob.select_set(True)
    bpy.ops.object.bake(type=kind)
    a = np.empty(res * res * 4, dtype=np.float32)
    img.pixels.foreach_get(a)
    bpy.data.images.remove(img)
    return a.reshape(res, res, 4)[:, :, :3].astype(np.float64)


P = bake("k3_pos", "EMIT", geo.outputs["Position"])
N = bake("k3_nrm", "EMIT", geo.outputs["Normal"])
PART = np.rint(bake("k3_part", "EMIT", div.outputs[0])[:, :, 0] * 10.0).astype(np.int32)
AO_RES = 1024
ao_small = bake("k3_ao", "AO", None, samples=24, res=AO_RES)[:, :, 0]
AO = np.repeat(np.repeat(ao_small, RES // AO_RES, axis=0), RES // AO_RES, axis=1)
nl = np.linalg.norm(N, axis=2, keepdims=True)
N = N / np.maximum(nl, 1e-6)
covered = (nl[:, :, 0] > 0.5)
print("[king3] bake passes done; covered texels %.1f %%" % (100.0 * covered.mean()))

# ----------------------------------------------------------------------------- stray texels, mended
# Found Dec 3, 2026 (the pale speck in the fold of the right elbow): a sliver of a face, thinner than a texel and an island
# of its own in the sheet, holds no texel's middle. The bake leaves its texels to the margin, and the margin filled them
# from the island beside it, the robe's: turquoise stone on the arm. Mended here: every face whose own part differs from
# the part map at the face's middle writes its own part, position and normal into the texels it touches.
STRAY_FAR = 0.010      # m: a texel's place farther than this beyond its face's own reach is another island's


def _dist_to_poly(px_, py_, poly):
    inside = True
    sign = 0.0
    dmin = 1e9
    m = len(poly)
    for i_ in range(m):
        ax, ay = poly[i_]
        bx, by = poly[(i_ + 1) % m]
        ex, ey = bx - ax, by - ay
        cr = ex * (py_ - ay) - ey * (px_ - ax)
        if cr != 0.0:
            if sign == 0.0:
                sign = math.copysign(1.0, cr)
            elif math.copysign(1.0, cr) != sign:
                inside = False
        l2 = ex * ex + ey * ey
        t_ = 0.0 if l2 == 0.0 else min(1.0, max(0.0, ((px_ - ax) * ex + (py_ - ay) * ey) / l2))
        dmin = min(dmin, math.hypot(px_ - (ax + t_ * ex), py_ - (ay + t_ * ey)))
    return 0.0 if inside else dmin


_uv = np.empty(len(me.loops) * 2, dtype=np.float32)
me.uv_layers["UVMap"].data.foreach_get("uv", _uv)
_uv = _uv.reshape(-1, 2).astype(np.float64) * RES
_part_attr = me.attributes["part"].data
_mw = ob.matrix_world
_mw3 = _mw.to_3x3()
stray_faces = stray_texels = 0
for p in me.polygons:
    us = _uv[p.loop_start:p.loop_start + p.loop_total]
    cu = us.mean(axis=0)
    ix, iy = int(min(RES - 1, max(0, cu[0]))), int(min(RES - 1, max(0, cu[1])))
    part = _part_attr[p.index].value
    wc, wn = _mw @ p.center, (_mw3 @ p.normal).normalized()
    # the same holds between two islands of one part (found on the neck: its texels took the cheek's places from the margin
    # and the cheek's mark with them): a face is stray as well where the place map at its middle lies far from the face
    rad = max((_mw @ me.vertices[vi].co - wc).length for vi in p.vertices) + STRAY_FAR
    far = (P[iy, ix, 0] - wc.x) ** 2 + (P[iy, ix, 1] - wc.y) ** 2 + (P[iy, ix, 2] - wc.z) ** 2 > rad * rad
    stray = PART[iy, ix] != part or far
    y0, y1 = max(0, int(us[:, 1].min()) - 1), min(RES - 1, int(us[:, 1].max()) + 1) + 1
    x0, x1 = max(0, int(us[:, 0].min()) - 1), min(RES - 1, int(us[:, 0].max()) + 1) + 1
    # every face, stray or not, also takes back the texels it touches whose place lies far from it (the island's rim)
    cand = ((P[y0:y1, x0:x1, :3] - np.array((wc.x, wc.y, wc.z))) ** 2).sum(axis=2) > rad * rad
    if stray:
        cand |= PART[y0:y1, x0:x1] != part
    if not cand.any():
        continue
    poly = [(float(a), float(b)) for a, b in us]
    wrote = 0
    for dy_, dx_ in zip(*np.nonzero(cand)):
        yy, xx = y0 + int(dy_), x0 + int(dx_)
        if _dist_to_poly(xx + 0.5, yy + 0.5, poly) <= 0.71:
            PART[yy, xx] = part
            P[yy, xx, :3] = (wc.x, wc.y, wc.z)
            N[yy, xx, :3] = (wn.x, wn.y, wn.z)
            covered[yy, xx] = True
            wrote += 1
    stray_texels += wrote
    stray_faces += 1 if wrote else 0
print("[king3] stray texels mended: %d texels of %d faces" % (stray_texels, stray_faces))

# ----------------------------------------------------------------------------- small faces unwrapped alone, mended
# Round 14 (the lead's mail of Dec 3, 2026, 11:39 MST, point 4: the dark speck by the mouth). MEASURED by
# measure_neck_seen.py at the speck's pixel (1328, 385) of the world close still: face 22637 of the skin, at the mouth's
# corner, lies in the sheet as an island of its own of a few texels, far from the face's island (uv 0.957, 0.986 against
# 0.497, 0.727 of the face beside it). So small an island takes no light of its own in a bake: its occlusion stood at 0.0 and
# its four fire layers at 0.22 to 0.59 against 2.25 beside it. The mend: every small face that joins no neighbour in the sheet
# takes, in the occlusion here and in the fire layers (bake_king3_light.py reads tiny_islands.json), the value of the
# largest face beside it on the mesh, read at that face's middle.
# Second pass of the same round: the speck's own face was NOT among the 722 lone faces of the first pass. MEASURED: face 22637
# lies in an island of 26 faces, a strip 6 texels broad and 56 long (213 texels squared for 19 square cm of skin). So the rule
# now goes by the island: every face of an island smaller than TINY_AREA takes the value of the largest face beside it across
# a seam that lies in a large island; a face with no such seam takes its neighbour's source.
TINY_AREA = float(os.environ.get("KING3_TINY_AREA", "400"))       # texels (of RES) squared, the whole island
_edge_faces = {}
for p in me.polygons:
    for k in p.edge_keys:
        _edge_faces.setdefault(k, []).append(p.index)
_luv = lambda p, vi: next(_uv[li] for li in p.loop_indices if me.loops[li].vertex_index == vi)
_nf = len(me.polygons)
_par = list(range(_nf))
def _find(i):
    while _par[i] != i:
        _par[i] = _par[_par[i]]
        i = _par[i]
    return i
_farea = np.zeros(_nf)
for p in me.polygons:
    us = _uv[p.loop_start:p.loop_start + p.loop_total]
    n_ = len(us)
    _farea[p.index] = 0.5 * abs(sum(us[i][0] * us[(i + 1) % n_][1] - us[(i + 1) % n_][0] * us[i][1] for i in range(n_)))
_seam = [[] for _ in range(_nf)]
for (va, vb), fs in _edge_faces.items():
    for i_ in range(len(fs)):
        for j_ in range(i_ + 1, len(fs)):
            p, q = me.polygons[fs[i_]], me.polygons[fs[j_]]
            if np.abs(_luv(p, va) - _luv(q, va)).max() < 0.02 and np.abs(_luv(p, vb) - _luv(q, vb)).max() < 0.02:
                ra, rb = _find(p.index), _find(q.index)
                if ra != rb:
                    _par[ra] = rb
            else:
                _seam[p.index].append(q.index)
                _seam[q.index].append(p.index)
_root = [_find(i) for i in range(_nf)]
_iarea, _icount = {}, {}
for i in range(_nf):
    _iarea[_root[i]] = _iarea.get(_root[i], 0.0) + _farea[i]
    _icount[_root[i]] = _icount.get(_root[i], 0) + 1
_small = [_iarea[_root[i]] <= TINY_AREA for i in range(_nf)]
_src = {}
for i in range(_nf):
    if _small[i]:
        c_ = [q for q in _seam[i] if not _small[q]]
        if c_:
            _src[i] = max(c_, key=lambda q: me.polygons[q].area)
for _ in range(12):
    add_ = {}
    for i in range(_nf):
        if _small[i] and i not in _src:
            for k in me.polygons[i].edge_keys:
                got = [q for q in _edge_faces[k] if q in _src]
                if got:
                    add_[i] = _src[got[0]]
                    break
    if not add_:
        break
    _src.update(add_)
tiny_islands = []
for i in sorted(_src):
    p, best = me.polygons[i], me.polygons[_src[i]]
    us = _uv[p.loop_start:p.loop_start + p.loop_total]
    bu = _uv[best.loop_start:best.loop_start + best.loop_total].mean(axis=0)
    tiny_islands.append({"face": p.index, "texels2": round(float(_farea[i]), 1), "island_faces": _icount[_root[i]], "island_texels2": round(float(_iarea[_root[i]]), 1),
                         "bbox_uv": [float(us[:, 0].min()) / RES, float(us[:, 1].min()) / RES, float(us[:, 0].max()) / RES, float(us[:, 1].max()) / RES],
                         "from_face": best.index, "from_uv": [float(bu[0]) / RES, float(bu[1]) / RES],
                         "at_H": [round(float(c) / H, 4) for c in (_mw @ p.center)]})
print("[king3] small islands: %d islands, %d faces, %d of them with a source; face 22637 among them: %s" % (
    len({_root[i] for i in range(_nf) if _small[i]}), sum(_small), len(_src), 22637 in _src))
# Third pass: mending every face of every small island (7,738 faces) laid flat patches on the forearm in the world close still, where
# the small islands hold good light of their own. So only the faces whose own occlusion came out dark (below TINY_DARK) are mended:
# that is the speck's mark (0.0).
TINY_DARK = float(os.environ.get("KING3_TINY_DARK", "0.15"))
_all_small = len(tiny_islands)
for t_ in tiny_islands:
    x0, y0, x1, y1 = [int(math.floor(v * RES)) for v in t_["bbox_uv"]]
    t_["occlusion_before"] = round(float(AO[max(0, y0):y1 + 1, max(0, x0):x1 + 1].mean()), 3)
    t_["occlusion_source"] = round(float(AO[min(RES - 1, int(t_["from_uv"][1] * RES)), min(RES - 1, int(t_["from_uv"][0] * RES))]), 3)
# (an absolute mark alone, below TINY_DARK, missed the speck's face: its texels hold 0.35.) Dark is: below TINY_DARK, or below
# TINY_REL of the occlusion of the face it would take from.
TINY_REL = float(os.environ.get("KING3_TINY_REL", "0.6"))
print("[king3] face 22637:", [(t_["occlusion_before"], t_["occlusion_source"]) for t_ in tiny_islands if t_["face"] == 22637])
tiny_islands = [t_ for t_ in tiny_islands if t_["occlusion_before"] < TINY_DARK or t_["occlusion_before"] < TINY_REL * t_["occlusion_source"]]
print("[king3] faces of small islands: %d, of them dark and mended: %d; face 22637 among them: %s" % (_all_small, len(tiny_islands), any(t_["face"] == 22637 for t_ in tiny_islands)))
for t_ in tiny_islands:
    x0, y0, x1, y1 = [int(math.floor(v * RES)) for v in t_["bbox_uv"]]
    sx, sy = min(RES - 1, int(t_["from_uv"][0] * RES)), min(RES - 1, int(t_["from_uv"][1] * RES))
    t_["occlusion_after"] = round(float(AO[sy, sx]), 3)
    AO[max(0, y0 - 2):y1 + 3, max(0, x0 - 2):x1 + 3] = AO[sy, sx]
with open(os.path.join(HERE, "tiny_islands.json"), "w", encoding="utf-8") as fh:
    json.dump({"what": "faces of small islands of the sheet (finish_king3.py); uv with v upward, 0 to 1", "island_area_below_texels2": TINY_AREA, "islands": tiny_islands}, fh, separators=(",", ":"))
print("[king3] faces of small islands, mended: %d" % len(tiny_islands), [(t_["face"], t_["at_H"], t_["occlusion_before"], t_["occlusion_after"]) for t_ in tiny_islands[:8]])

# ----------------------------------------------------------------------------- noise in the figure's own space
def hash3(ix, iy, iz, seed=0):
    h = (ix.astype(np.int64) * 73856093) ^ (iy.astype(np.int64) * 19349663) ^ (iz.astype(np.int64) * 83492791) ^ (seed * 2654435761)
    h = (h ^ (h >> 13)) * 1274126177
    h = h ^ (h >> 16)
    return (h & 0xFFFFFF).astype(np.float64) / float(0xFFFFFF)


def vnoise(Pm, freq, seed=0):
    q = Pm * freq
    i = np.floor(q).astype(np.int64)
    f = q - i
    f = f * f * (3 - 2 * f)
    acc = 0.0
    for dx in (0, 1):
        for dy in (0, 1):
            for dz in (0, 1):
                w = (f[..., 0] if dx else 1 - f[..., 0]) * (f[..., 1] if dy else 1 - f[..., 1]) * (f[..., 2] if dz else 1 - f[..., 2])
                acc = acc + w * hash3(i[..., 0] + dx, i[..., 1] + dy, i[..., 2] + dz, seed)
    return acc


def fbm(Pm, freq, octaves=4, seed=0):
    acc, amp, tot = 0.0, 1.0, 0.0
    for o in range(octaves):
        acc = acc + amp * vnoise(Pm, freq * (2 ** o), seed + o * 17)
        tot += amp
        amp *= 0.5
    return acc / tot


def worley(Pm, cell, seed=0):
    """Distance to the nearest feature point (in cells) and that point's random value."""
    q = Pm / cell
    i = np.floor(q).astype(np.int64)
    best = np.full(q.shape[:-1], 9.0)
    val = np.zeros(q.shape[:-1])
    for dx in (-1, 0, 1):
        for dy in (-1, 0, 1):
            for dz in (-1, 0, 1):
                cx, cy, cz = i[..., 0] + dx, i[..., 1] + dy, i[..., 2] + dz
                fx = cx + hash3(cx, cy, cz, seed + 1)
                fy = cy + hash3(cx, cy, cz, seed + 2)
                fz = cz + hash3(cx, cy, cz, seed + 3)
                d = np.sqrt((q[..., 0] - fx) ** 2 + (q[..., 1] - fy) ** 2 + (q[..., 2] - fz) ** 2)
                m = d < best
                best = np.where(m, d, best)
                val = np.where(m, hash3(cx, cy, cz, seed + 4), val)
    return best, val


def srgb_to_lin(x):
    x = np.clip(np.asarray(x, dtype=np.float64), 0.0, 1.0)
    return np.where(x <= 0.04045, x / 12.92, np.power((x + 0.055) / 1.055, 2.4))


def lin_to_srgb(x):
    x = np.clip(x, 0.0, 1.0)
    return np.where(x <= 0.0031308, 12.92 * x, 1.055 * np.power(x, 1 / 2.4) - 0.055)


def sstep(a, b, x):
    t = np.clip((x - a) / (b - a), 0.0, 1.0)
    return t * t * (3 - 2 * t)


X, Y, Z = P[:, :, 0], P[:, :, 1], P[:, :, 2]
is_robe = PART == ROBE
is_gold_part = ~is_robe

# ----------------------------------------------------------------------------- the robe's diamond lattice, at the sheet's scale and count
# Sheet: diamonds 0.0314 H wide and 0.039 H tall, about 6.7 across the hips, about 15 rows from the neckline to the hem.
pitch_z = S["diamond_h(upright diagonal)"] * H
N_AROUND = 16                      # diamonds round the robe: its girth at the hips / 0.0314 H
th = np.arctan2(X, -(Y - info["robe_cy"]))
u = th / (2 * math.pi) * N_AROUND
v = (Z - S["teal_bottom_y"] * H) / pitch_z
a_, b_ = u + v, u - v
da, db = np.abs(a_ - np.rint(a_)), np.abs(b_ - np.rint(b_))
d_line = np.minimum(da, db)
# Measured on the sheet (measure_lattice.py, lattice_check.json): cord and stud together cover 0.309 of the pitch between
# parallel cords (0.0075 H), about half of the cord dark, red at the crossings only, as squares of about 0.0065 H.
LINE_HALF, GROOVE_HALF = 0.148, 0.055
line = (1.0 - sstep(LINE_HALF - 0.015, LINE_HALF + 0.015, d_line))            # the gold band of a double line
groove = (1.0 - sstep(GROOVE_HALF - 0.008, GROOVE_HALF + 0.012, d_line))      # the dark channel between its two lines
r_stud = np.maximum(da, db)                                                 # a square stone set along the cords (sheet)
stud = 1.0 - sstep(0.122, 0.142, r_stud)                                    # red stone at each crossing
bezel = (1.0 - sstep(0.165, 0.185, r_stud)) * (1.0 - stud)                  # its gold setting
gold_on_robe = np.clip(np.maximum(line * (1.0 - 0.0 * groove), bezel), 0, 1) * (1.0 - stud)
stone = (1.0 - gold_on_robe) * (1.0 - stud)

# ----------------------------------------------------------------------------- maps made from the generated surface sheets
# Round 14 (the lead's mail of Dec 3, 2026, 11:39 MST, point 5; generated/RECIPE.md; make_gen_maps.py). KING3_GEN_MAPS=0
# makes the maps as before, by script alone.
# The lattice robe: the generated sheet holds 4 diamonds across and 4 down, its cords' crossings on multiples of 256 px of
# 2048 (MEASURED: 34 studs, 2.9 px and 0.4 px off, sd 1.0 and 0.6), so it lies on this robe's own lattice (16 diamonds round:
# 4 sheets). Its cords are narrower than the sheet T-D's (teal run on a diamond's diagonal 421 of 512 px, 0.82; T-D 0.69), so
# the cords, studs and their widths stay the script's, measured on T-D, and each field takes the stone of its own diamond of
# the generated sheet, drawn in about its middle by GEN_FIELD_SCALE so that no cord of the picture comes into a field.
# The gold: the picture's facets and scratches go into the height and the roughness, three ways across the figure's own
# space (no seam), one tile to GEN_GOLD_TILE_M metres, mirrored at its edges. Its colour is not used.
GEN_DIR = os.path.join(HERE, "generated")
USE_GEN = os.environ.get("KING3_GEN_MAPS", "1") != "0" and os.path.exists(os.path.join(GEN_DIR, "king3_gold_wear_relief_512.png"))
# GEN_GOLD_DEPTH: at 0.0040 the gold read as crumpled foil in the maps still and broke up the face; 0.0012 gives facets of about 0.18 mm,
# as deep as the script's own hammer marks were (0.22 mm)
GEN_FIELD_SCALE, GEN_STONE_DEPTH, GEN_GOLD_DEPTH, GEN_GOLD_TILE_M = 1.12, 0.0035, float(os.environ.get("KING3_GEN_GOLD_DEPTH", "0.0012")), 0.22


def _load_png(name):
    im = bpy.data.images.load(os.path.join(GEN_DIR, name))
    im.colorspace_settings.name = "Non-Color"
    w_, h_ = im.size
    a = np.empty(w_ * h_ * 4, dtype=np.float32)
    im.pixels.foreach_get(a)
    return np.flipud(a.reshape(h_, w_, 4))[..., :3].astype(np.float64)


USE_GEN_CORDS = False
USE_GEN_GOLD2 = False
USE_GEN_GOLD3 = False
if USE_GEN:
    _ia, _ib = np.floor(a_), np.floor(b_)
    _ga = _ia + 0.5 + np.clip((a_ - _ia - 0.5) * GEN_FIELD_SCALE, -0.40, 0.40)
    _gb = _ib + 0.5 + np.clip((b_ - _ib - 0.5) * GEN_FIELD_SCALE, -0.40, 0.40)
    _gx = np.floor(64.0 * (_ga + _gb) + 0.75).astype(np.int64) % 512
    _gy = np.floor(-64.0 * (_ga - _gb)).astype(np.int64) % 512
    gen_field = srgb_to_lin(_load_png("king3_lattice_robe_field_512.png")).astype(np.float32)[_gy, _gx]
    gen_stone_rel = (_load_png("king3_lattice_robe_relief_512.png")[:, :, 0] - 0.5).astype(np.float32)[_gy, _gx]
    del _ia, _ib, _ga, _gb, _gx, _gy
    # Round 15 (the lead's mail of 12:34 MST, point 4: "the cords ... are by script still"): the cords' twist and the furrows
    # between them are taken from the generated sheet of take 3 (three twisted cords to a band, a stud in a collar at each
    # crossing; MEASURED by code: 32 studs on the 256 px lattice, 9.4 and 13.8 px off, on the odd places; teal run on a
    # diamond's diagonal 0.732, T-D 0.69). The band's place, its width, the studs and the settings stay the script's, measured
    # on T-D; the picture's band (half width GEN_BAND_HALF of the pitch) is drawn out across the cord to the script's band.
    # R of the map: the picture's luminance over its bands' median (0.5 = the median); G: 0.5 + luminance less its blur.
    USE_GEN_CORDS = os.environ.get("KING3_GEN_CORDS", "1") != "0" and os.path.exists(os.path.join(GEN_DIR, "king3_lattice_robe_bands_1024.png"))
    if USE_GEN_CORDS:
        GEN_BAND_HALF, GEN_CORD_DEPTH = 0.134, float(os.environ.get("KING3_GEN_CORD_DEPTH", "0.006"))
        _s = LINE_HALF / GEN_BAND_HALF
        _ra, _rb = np.rint(a_), np.rint(b_)
        _as = np.where(da < db, _ra + (a_ - _ra) / _s, a_)          # da < db: the cord runs along b, a lies across it
        _bs = np.where(da < db, b_, _rb + (b_ - _rb) / _s)
        _cx = np.floor(128.0 * (_as + _bs) + 128.0 + 4.7).astype(np.int64) % 1024
        _cy = np.floor(-128.0 * (_as - _bs) + 6.9).astype(np.int64) % 1024
        _bands = _load_png("king3_lattice_robe_bands_1024.png").astype(np.float32)
        gen_cord_shade = np.clip(_bands[:, :, 0][_cy, _cx] * 2.0, 0.45, 1.30) ** 2.2      # linear; 1.0 = the bands' median
        gen_cord_rel = _bands[:, :, 1][_cy, _cx] - 0.5
        del _ra, _rb, _as, _bs, _cx, _cy, _bands
        print("[king3] generated cords in use: shade %.3f to %.3f (median %.3f over the bands), relief sd %.4f" % (
            float(gen_cord_shade[line > 0.9].min()), float(gen_cord_shade[line > 0.9].max()), float(np.median(gen_cord_shade[line > 0.9])), float(gen_cord_rel[line > 0.9].std())))
    _tile = (_load_png("king3_gold_wear_relief_512.png")[:, :, :2] - 0.5).astype(np.float32)

    def _samp(A, B):
        ix = np.floor(A / GEN_GOLD_TILE_M * 512.0).astype(np.int64) % 1024
        iy = np.floor(B / GEN_GOLD_TILE_M * 512.0).astype(np.int64) % 1024
        return _tile[np.where(iy >= 512, 1023 - iy, iy), np.where(ix >= 512, 1023 - ix, ix)]
    _w = (np.abs(N[:, :, :3]) ** 4).astype(np.float32)
    _w = _w / np.maximum(_w.sum(axis=2, keepdims=True), 1e-9)
    gen_gold = _w[..., 0:1] * _samp(Y, Z)                 # [..., 0] facets, [..., 1] scratches (twice)
    gen_gold += _w[..., 1:2] * _samp(X, Z)
    gen_gold += _w[..., 2:3] * _samp(X, Y)
    # Round 16 (the lead's mail of 13:13 MST, point 6): the gold's sheet of take 2, broad beaten planes and rubbed dull
    # patches, one tile to GEN_GOLD2_TILE_M metres, laid three ways as take 1 is. R: the planes' relief; G: the wear.
    USE_GEN_GOLD2 = os.environ.get("KING3_GEN_GOLD2", "1") != "0" and os.path.exists(os.path.join(GEN_DIR, "king3_gold_wear2_512.png"))
    if USE_GEN_GOLD2:
        GEN_GOLD2_TILE_M = 0.60
        _tile1, _tile_m1 = _tile, GEN_GOLD_TILE_M
        _tile = _load_png("king3_gold_wear2_512.png")[:, :, :2].astype(np.float32)
        # Round 17 (the lead's mail of 13:56 MST, point 5; measure_gold_relief.py): the planes read 1.05 of the sheet's at the
        # planes' scale and 1.25 of it at the fine scale, by their sharp creases. The planes' relief is softened (a box of
        # 2 * GEN_GOLD2_SOFT + 1 texels of the tile, three times, mirrored at the rim) and stands less deep.
        GEN_GOLD2_SOFT = int(os.environ.get("KING3_GEN_GOLD2_SOFT", "4"))
        if GEN_GOLD2_SOFT > 0:
            _r = _tile[:, :, 0].copy()
            for _ in range(3):
                for _ax in (0, 1):
                    _pd = np.pad(_r, [(GEN_GOLD2_SOFT, GEN_GOLD2_SOFT) if _i == _ax else (0, 0) for _i in (0, 1)], mode="symmetric")
                    _c = np.cumsum(np.concatenate([np.zeros_like(np.take(_pd, [0], axis=_ax)), _pd], axis=_ax), axis=_ax, dtype=np.float64)
                    _n = 2 * GEN_GOLD2_SOFT + 1
                    _r = ((np.take(_c, np.arange(_n, _n + 512), axis=_ax) - np.take(_c, np.arange(0, 512), axis=_ax)) / _n).astype(np.float32)
            _tile[:, :, 0] = _r
            del _r, _pd, _c
        GEN_GOLD_TILE_M = GEN_GOLD2_TILE_M
        gen_gold2 = _w[..., 0:1] * _samp(Y, Z)
        gen_gold2 += _w[..., 1:2] * _samp(X, Z)
        gen_gold2 += _w[..., 2:3] * _samp(X, Y)
        gen_gold2[..., 0] -= 0.5
        GEN_GOLD_TILE_M = _tile_m1
        del _tile1
        print("[king3] generated gold wear of take 2 in use: planes sd %.4f, dull mean %.3f" % (float(gen_gold2[..., 0].std()), float(gen_gold2[..., 1].mean())))
    # Round 18 (the lead's mail of 14:43 MST, point 5: "satin, worn gold, dark in the hollows"): the gold's sheet of take 3,
    # one tile to 0.60 m, laid three ways. R: its fine satin grain; G: its hollows, where the tarnish has settled. Both go
    # into the roughness, the hollows into the occlusion as well; none into the albedo.
    USE_GEN_GOLD3 = os.environ.get("KING3_GEN_GOLD3", "0") != "0" and os.path.exists(os.path.join(GEN_DIR, "king3_gold_wear3_512.png"))
    if USE_GEN_GOLD3:
        _tile_m3 = GEN_GOLD_TILE_M
        _tile = _load_png("king3_gold_wear3_512.png")[:, :, :2].astype(np.float32)
        GEN_GOLD_TILE_M = 0.60
        gen_gold3 = _w[..., 0:1] * _samp(Y, Z)
        gen_gold3 += _w[..., 1:2] * _samp(X, Z)
        gen_gold3 += _w[..., 2:3] * _samp(X, Y)
        gen_gold3[..., 0] -= 0.5
        GEN_GOLD_TILE_M = _tile_m3
        print("[king3] generated gold wear of take 3 in use: grain sd %.4f, hollows mean %.3f" % (float(gen_gold3[..., 0].std()), float(gen_gold3[..., 1].mean())))
    del _w, _tile
    print("[king3] generated maps in use: field, stone relief, gold relief")

# ----------------------------------------------------------------------------- heights (metres) for the normal map
# The last pass, in the normal and roughness maps only (kit/04-LOOK.md, 2, line 1; the lead's ruling of Dec 3, 07:19 MST:
# the kit holds over the mail of 06:08): fine hammer marks, small dents, scratches. The albedo is not touched by them.
ham_d, ham_v = worley(P, 0.026, seed=5)                 # fine hammer marks: shallow facets, 2.6 cm apart on a 3.5 m figure
hammer = (sstep(0.0, 0.80, ham_d) - 0.5) * HAMMER_DEPTH * (0.45 + 0.55 * ham_v)
if USE_GEN:
    hammer = gen_gold[..., 0] * GEN_GOLD_DEPTH + gen_gold[..., 1] * 0.5 * GEN_GOLD_DEPTH      # the generated sheet's facets and scratches
    # Round 15 (the lead, seen beside the sheet: "his arms and shoulders read smooth and swollen beside the sheet's worn,
    # hammered gold"): from the neck down the generated facets stand BODY_HAMMER times as deep, and a coarser set of
    # facets, 9 cm apart, breaks the round arms and shoulders into beaten planes. The face and the crown stay as they were.
    BODY_HAMMER = float(os.environ.get("KING3_BODY_HAMMER", "1.8"))
    BODY_FACET = float(os.environ.get("KING3_BODY_FACET", "0.0020"))
    GEN_GOLD2_DEPTH = float(os.environ.get("KING3_GEN_GOLD2_DEPTH", "0.0095"))      # metres to 1.0 of the planes' relief (its range is about -0.08 to 0.08)
    if BODY_HAMMER != 1.0 or BODY_FACET > 0.0:
        body_m = 1.0 - sstep(0.725 * H, 0.745 * H, Z)
        bf_d, bf_v = worley(P, 0.09, seed=33)
        if USE_GEN_GOLD2:       # round 16: the broad planes come from the generated sheet of take 2, not from the script's cells
            hammer = hammer * (1.0 + (BODY_HAMMER - 1.0) * body_m) + body_m * gen_gold2[..., 0] * GEN_GOLD2_DEPTH
        else:
            hammer = hammer * (1.0 + (BODY_HAMMER - 1.0) * body_m) + body_m * (sstep(0.0, 0.80, bf_d) - 0.5) * BODY_FACET * (0.45 + 0.55 * bf_v)
        print("[king3] body hammer: x%.2f, coarse facets %.4f m, share of texels %.3f" % (BODY_HAMMER, BODY_FACET, float(body_m.mean())))
        del bf_d, bf_v, body_m
# Round 19 (the lead's mail of 15:31 MST, point 4: "The bands on the blade are taken out of the maps by script"): on the
# spear's blade, above its socket, the generated sheets are not laid: three-way laying drew them out into bands across its
# narrow faces. The blade keeps the script's dents, scratches and fine grain.
blade_m = (PART == SPEAR) & (Z > 0.675 * H)
if USE_GEN:
    hammer = np.where(blade_m, 0.0, hammer)
    hammer = np.where(PART == CROWN, CROWN_HAMMER * hammer, hammer)     # round 21: the rays' flat blades read whole
    print("[king3] spear's blade: generated relief and roughness taken out on %d texels" % int(blade_m.sum()))
dent_d, dent_v = worley(P, 0.16, seed=71)               # small dents: few, a centimetre or two across
dent = (1.0 - sstep(0.05, 0.16, dent_d)) * sstep(0.55, 0.80, dent_v)
sc_n = vnoise(P * np.array([1.0, 1.0, 0.045])[None, None, :], 300.0, seed=73)   # scratches: fine, long, running mostly up and down
sc_m = sstep(0.55, 0.75, fbm(P, 7.0, 3, seed=75))                              # in patches, not everywhere
scratch = sstep(0.80, 0.90, sc_n) * sc_m
hammer = hammer - dent * DENT_DEPTH - scratch * SCRATCH_DEPTH
fine = (fbm(P, 220.0, 2, seed=9) - 0.5) * 0.00004
h = np.zeros((RES, RES))
gold_w = np.where(is_robe, gold_on_robe, 1.0)
h += gold_w * (hammer + fine)
dome = np.sqrt(np.clip(1.0 - (r_stud / 0.140) ** 2, 0.0, 1.0))
robe_h = line * 0.0022 + ((line * gen_cord_rel * GEN_CORD_DEPTH) if USE_GEN_CORDS else (-groove * line * 0.0016)) + bezel * 0.0026 + stud * (0.0018 + 0.0030 * dome)
robe_h += stone * ((gen_stone_rel * GEN_STONE_DEPTH) if USE_GEN else (fbm(P, 60.0, 3, seed=21) - 0.5) * 0.0005)
h += np.where(is_robe, robe_h, 0.0)

# the mark on the cheek (king's right cheek, the viewer's left): a short slanting cut
eye_z = info["eye_z"] * H
sc_a = np.array([-0.0245 * H, eye_z - 0.0125 * H])      # upper end (x, z): beside the nose's wing (sheet)
sc_b = np.array([-0.0420 * H, eye_z - 0.0405 * H])      # lower end: out on the cheek, toward the jaw
ab = sc_b - sc_a
tt = np.clip(((X - sc_a[0]) * ab[0] + (Z - sc_a[1]) * ab[1]) / (ab @ ab), 0.0, 1.0)
d_sc = np.sqrt((X - (sc_a[0] + tt * ab[0])) ** 2 + (Z - (sc_a[1] + tt * ab[1])) ** 2)
face_front = (PART == BODY) & (Y < info["head_c_y"] - 0.02 * H) & (Z > eye_z - 0.07 * H) & (Z < eye_z + 0.01 * H)
scar = np.where(face_front, 1.0 - sstep(0.0016 * H * 0.5, 0.0016 * H * 1.6, d_sc), 0.0) * (0.55 + 0.45 * np.sin(tt * math.pi))
h -= scar * 0.0016

# the eyes (round 14): the lids' fine relief, the dark rims and the iris' line, at the opening's edges that build_king3.py
# found by rays (eye_lids.json). The rolls themselves are in the mesh.
eye_dark = np.zeros((RES, RES))
eye_open = np.zeros((RES, RES), dtype=bool)
_lp = os.path.join(HERE, "eye_lids.json")
EYE_LINE = float(os.environ.get("KING3_EYE_LINE", "0.85"))
if os.path.exists(_lp):
    for _e in json.load(open(_lp))["eyes"]:
        _cx, _cy, _cz = _e["c_blender_m"]
        _r = _e["r_m"]
        _xs, _up, _lo = np.array(_e["xs"]), np.array(_e["up"]), np.array(_e["lo"])
        _dx, _dz = X - _cx, Z - _cz
        _zu, _zl = np.interp(_dx, _xs, _up), np.interp(_dx, _xs, _lo)
        _beyond = np.maximum(0.0, np.maximum(_xs[0] - _dx, _dx - _xs[-1]))
        _tx = np.exp(-(_beyond / (0.15 * _r)) ** 2)
        _du, _dl = _dz - _zu, _zl - _dz
        _skin = (PART == BODY) & (Y < _cy - 0.45 * _r) & (Y > _cy - 2.2 * _r) & (np.abs(_dx) < 1.9 * _r) & (np.abs(_dz) < 1.5 * _r)
        _ball = (PART == EYES) & (Y < _cy - 0.3 * _r)
        eye_open |= _ball
        _band = lambda d, mid, a, b: 1.0 - sstep(a * _r, b * _r, np.abs(d - mid * _r))
        _eh = (0.0012 * _band(_du, 0.09, 0.04, 0.14) - 0.0014 * _band(_du, 0.38, 0.03, 0.10)
               + 0.0008 * _band(_dl, 0.07, 0.03, 0.11) - 0.0008 * _band(_dl, 0.27, 0.03, 0.09)) * _tx
        h += np.where(_skin, _eh, 0.0)
        _rim = np.where(_skin, np.maximum(_band(_du, 0.0, 0.035, 0.075), 0.7 * _band(_dl, 0.0, 0.025, 0.06)) * _tx, 0.0)
        # the first take (rims of 0.09 and 0.06 r on the ball, an iris ring 0.40 r out and 0.10 r broad at 0.8) left hardly any gold on
        # the ball's open front: both eyes read dark in the maps still. Now: a narrow rim under the upper lid, a faint one over the lower,
        # and a thin, faint ring.
        _brim = np.where(_ball, np.maximum(1.0 - sstep(0.0, 0.05 * _r, _zu - _dz), 0.35 * (1.0 - sstep(0.0, 0.03 * _r, _dz - _zl))), 0.0)
        _x0, _z0 = 0.5 * (_xs[0] + _xs[-1]), float(np.median(0.5 * (_up + _lo))) + 0.08 * _r
        _rr = np.sqrt((_dx - _x0) ** 2 + (_dz - _z0) ** 2)
        _iris = np.where(_ball, 0.45 * _band(_rr, 0.30, 0.015, 0.04), 0.0)
        h -= np.where(_ball, 0.0006 * _band(_rr, 0.30, 0.015, 0.04), 0.0)
        eye_dark = np.maximum(eye_dark, np.clip(np.maximum(np.maximum(_rim, _brim), _iris), 0.0, 1.0) * EYE_LINE)
    print("[king3] eyes: texels of the dark rims and the iris' line (over 0.5): %d; of the balls' open front: %d" % (int((eye_dark > 0.5).sum()), int(eye_open.sum())))

# the face's furrows, as the sheet has them, in the normal map: the folds from the nose's wings down past the mouth's corners
# (they set off the heavy cheeks), the two creases between the brows, and the brows' ridges with their fine grooves
def _seg_dist(ax, az, bx, bz, xs, zs):
    ex, ez = bx - ax, bz - az
    t_ = np.clip(((xs - ax) * ex + (zs - az) * ez) / (ex * ex + ez * ez), 0.0, 1.0)
    return np.sqrt((xs - (ax + t_ * ex)) ** 2 + (zs - (az + t_ * ez)) ** 2), t_


face_all = (PART == BODY) & (Y < info["head_c_y"] - 0.02 * H) & (Z > eye_z - 0.075 * H) & (Z < eye_z + 0.03 * H)
aX = np.abs(X)
z_nose, z_mouth = S["nose_bottom_y"] * H, S["mouth_y"] * H
d_nl, t_nl = _seg_dist(0.0145 * H, z_nose + 0.008 * H, 0.0250 * H, z_mouth - 0.002 * H, aX, Z)
fold = (1.0 - sstep(0.0, 0.0042 * H, d_nl)) * (0.45 + 0.55 * np.sin(np.clip(t_nl, 0.0, 1.0) * math.pi))
d_fr, t_fr = _seg_dist(0.0036 * H, eye_z + 0.008 * H, 0.0030 * H, eye_z + 0.019 * H, aX, Z)
frown = (1.0 - sstep(0.0, 0.0014 * H, d_fr)) * np.sin(np.clip(t_fr, 0.0, 1.0) * math.pi)
z_brow_line = eye_z + 0.0085 * H + 0.16 * (aX - 0.006 * H)         # the brows slant down to the nose's root (sheet)
tb = (Z - z_brow_line) / (0.0085 * H)                              # 0 at the brow's lower edge, 1 at its upper edge
brow_m = sstep(0.006 * H, 0.010 * H, aX) * (1.0 - sstep(0.036 * H, 0.042 * H, aX)) * sstep(0.0, 0.15, tb) * (1.0 - sstep(0.85, 1.0, tb))
brow_ridge = brow_m * (0.5 + 0.5 * np.cos(2 * math.pi * tb * 4.0))
FACE_FURROW = float(os.environ.get("KING3_FACE_FURROW", "0.20"))   # round 19: the sheet's face is smooth beside ours (was 1.0, then 0.45); round 20: 0.20
face_h = FACE_FURROW * (-fold * 0.0030 - frown * 0.0030 + brow_m * 0.0012 - brow_ridge * 0.0024)
h += np.where(face_all, face_h, 0.0)

# ----------------------------------------------------------------------------- dust: on upward faces and in creases only
crease = 1.0 - sstep(0.30, 0.70, AO)
dn = fbm(P, 9.0, 4, seed=31)
# falling dust settles on upward faces that lie open; a face shut under another part (the forearm's top in the elbow's fold) gets none
dust_up = sstep(0.45, 0.95, N[:, :, 2]) * sstep(0.30, 0.62, dn + 0.25 * N[:, :, 2]) * sstep(0.35, 0.65, AO)
dust = np.clip(0.55 * dust_up + 0.22 * crease * sstep(0.35, 0.7, fbm(P, 25.0, 3, seed=33)), 0.0, 0.60)

# ----------------------------------------------------------------------------- albedo, roughness, metal
mott = fbm(P, 14.0, 4, seed=41)
gold_col = GOLD[None, None, :] * (0.96 + 0.06 * mott[..., None])
gold_col = gold_col * (1.0 - 0.40 * crease[..., None]) + GOLD_DEEP[None, None, :] * (0.40 * crease[..., None])
vein = sstep(0.54, 0.64, fbm(P, 85.0, 4, seed=51)) * 0.40
speck = sstep(0.62, 0.78, vnoise(P, 520.0, seed=53))
teal_col = TEAL[None, None, :] * (0.80 + 0.45 * fbm(P, 22.0, 3, seed=55)[..., None])
teal_col = teal_col + (TEAL_LIGHT - TEAL)[None, None, :] * (0.45 * speck[..., None])
teal_col = teal_col * (1 - vein[..., None]) + TEAL_DARK[None, None, :] * vein[..., None]
if USE_GEN:
    teal_col = gen_field                                  # the stone as generated; its median is set to the sheet's below
    vein = np.clip(-gen_stone_rel * 4.0, 0.0, 1.0)        # its cracks and pits, for the roughness
red_col = RED[None, None, :] * (0.75 + 0.6 * dome[..., None])
robe_col = teal_col * stone[..., None] + gold_col * gold_on_robe[..., None] * ((1.0 + line * (gen_cord_shade - 1.0)) if USE_GEN_CORDS else (1.0 - 0.72 * (groove * line)))[..., None] + red_col * stud[..., None]
alb = np.where(is_robe[..., None], robe_col, gold_col)
metal = np.where(is_robe, gold_on_robe, 1.0) * GOLD_METAL
_gen_r = (-0.25 * gen_gold[..., 0] - 0.30 * gen_gold[..., 1]) if USE_GEN else 0.05 * (ham_v - 0.5)      # duller facets and scratches roughen
if USE_GEN_GOLD2:
    _gen_r = _gen_r + float(os.environ.get("KING3_GEN_GOLD2_ROUGH", "0.22")) * gen_gold2[..., 1]      # take 2's rubbed patches are duller
if USE_GEN_GOLD3:      # round 18: take 3's satin grain, and its hollows duller; the broad dull patches of take 2 stand back (they read as pale blotches)
    _gen_r = _gen_r - float(os.environ.get("KING3_GEN_GOLD3_GRAIN", "0.30")) * gen_gold3[..., 0] + float(os.environ.get("KING3_GEN_GOLD3_HOLLOW", "0.22")) * gen_gold3[..., 1]
_gen_r = np.where(blade_m, 0.0, _gen_r)                  # round 19: nothing of the generated sheets on the spear's blade
rough_gold = 0.305 + (0.03 if USE_GEN_GOLD3 else 0.06) * mott + (0.20 if USE_GEN_GOLD3 else 0.12) * crease + _gen_r + 0.10 * dent + 0.16 * scratch   # the marks roughen the gold a little
rough = np.where(is_robe, gold_on_robe * (rough_gold + 0.20) + stone * (0.34 + 0.25 * vein) + stud * 0.22, rough_gold)   # the sheet's cords are dull beside the polished gold
# gold set to King 1's measured values (the lead, Dec 3): the mean over the gold's clean texels is brought to
# sRGB luminance 0.80 and roughness 0.34 (metal is GOLD_METAL by construction)
LUM = np.array([0.2126, 0.7152, 0.0722])
gold_clean = covered & (metal > 0.8) & (crease < 0.5)
for _ in range(4):
    k_l = 0.80 / float((lin_to_srgb(alb[gold_clean]) @ LUM).mean())
    alb = np.where((metal > 0.5)[..., None], np.clip(alb * k_l ** 2.2, 0.0, 1.0), alb)
rough = np.where(metal > 0.5, rough + (0.34 - float(rough[gold_clean].mean())), rough)
# the mark
alb = alb * (1 - scar[..., None]) + SCAR[None, None, :] * scar[..., None]
metal = metal * (1 - 0.85 * scar)
rough = rough * (1 - scar) + 0.7 * scar
# dust: in the roughness only (the lead's ruling of Dec 3, 2026, 08:24 MST: marks stay in normal and roughness, nothing of
# dust in the albedo). The albedo and the metal keep the gold and the stone as they are below the dust.
rough = rough * (1 - dust) + 0.92 * dust
# last, on the maps as they will stand in the files: the gold texels (covered, metal > 0.8, as King 1's were measured)
# are brought to King 1's means: sRGB luminance 0.80, metal 0.88, roughness 0.34
for _ in range(4):
    gm_ = covered & (metal > 0.8)
    isg = metal > 0.5
    alb = np.where(isg[..., None], np.clip(alb * (0.80 / float((lin_to_srgb(alb[gm_]) @ LUM).mean())) ** 2.2, 0.0, 1.0), alb)
    rough = np.where(isg, rough + (0.34 - float(rough[gm_].mean())), rough)
    metal = np.where(isg, np.clip(metal * (0.88 / float(metal[gm_].mean())), 0.0, 1.0), metal)
# Round 21 (the lead's order of 21:36 MST: "soften the slightly chrome-bright specular toward T-D's warmer satin-hammered
# gold with patinated crevices"). MEASURED on the arms' patches (measure_gold_relief.py; the sheet 0.519 / 0.277): the
# reading follows the roughness, not the normal map (normal map off: 0.570 / 0.336 against 0.565 / 0.340; roughness times
# 0.78 plus 0.11: 0.516 / 0.279). So the gold's roughness is laid to satin: its contrast to GOLD_ROUGH_CONTRAST about a
# mean of GOLD_ROUGH (the 0.34 of the mail of 06:08 MST is left by this order), and the creases keep their full dullness.
isg = metal > 0.5
rough = np.where(isg, np.clip(GOLD_ROUGH + GOLD_ROUGH_CONTRAST * (rough - 0.34) + GOLD_CREASE_DULL * crease, 0.0, 1.0), rough)
print("[king3] gold roughness: mean %.4f over the gold's texels (contrast %.2f, creases +%.3f)" % (float(rough[covered & (metal > 0.8)].mean()), GOLD_ROUGH_CONTRAST, GOLD_CREASE_DULL))
# the eyes' dark rims and the iris' line (the sheet draws them as dark lines on the gold: they are no dust and no shadow)
EYE_RIM_LIN = np.array([0.034, 0.017, 0.008])
alb = alb * (1 - eye_dark[..., None]) + EYE_RIM_LIN[None, None, :] * eye_dark[..., None]
metal = metal * (1 - 0.8 * eye_dark)
rough = rough * (1 - eye_dark) + 0.6 * eye_dark
# the lattice's cords: on the sheet they are a darker, duller gold than the body's (MEASURED by measure_lattice.py and on the
# upper arm: cords' median sRGB (97, 71, 44) against the arm's (180, 132, 71), 0.54 to 0.62 of it; about half of the cords'
# pixels there are shadow at their edges, which the relief gives). Their albedo is toned down after the gold's means are set.
LATTICE_GOLD_TONE = 0.40      # linear; 0.66 in sRGB
k_cord = np.where(is_robe, np.clip(gold_on_robe, 0.0, 1.0), 0.0) * (1.0 - LATTICE_GOLD_TONE)
alb = alb * (1.0 - k_cord[..., None])
# the robe's colours are brought to the sheet's (the lead's mail of Dec 3, 2026, 10:18 MST, point 5): the median sRGB of the
# field, of the red stones and of the cords' lit face, MEASURED on the sheet by measure_robe_colours.py over three patches of
# the robe that nothing crosses. Each class of texels is scaled, channel by channel, until its median is the sheet's.
# Field and red: the median over all three patches. Cords: their lit face on the chest patch, where the sheet's cords stand in
# full light (a metal shows its own colour only where light reaches it; lower on the sheet the cords' face is 121, 89, 58).
_env3 = lambda name, dflt: tuple(int(v) for v in os.environ[name].split(",")) if os.environ.get(name) else dflt
ROBE_SHEET_SRGB = {"field": _env3("KING3_ROBE_FIELD", (55, 110, 110)), "red": _env3("KING3_ROBE_RED", (122, 39, 37)), "line": _env3("KING3_ROBE_LINE", (216, 172, 132))}
_cls = {"field": stone, "red": stud, "line": gold_on_robe}
robe_albedo = {"before": {}, "sheet": {k: list(v) for k, v in ROBE_SHEET_SRGB.items()}}
for _k, _w in _cls.items():
    _m = covered & is_robe & (_w > 0.95)
    _med = np.median(alb[_m], axis=0)
    robe_albedo["before"][_k] = [int(round(float(v) * 255)) for v in lin_to_srgb(_med)]
    _gain = srgb_to_lin(np.array(ROBE_SHEET_SRGB[_k]) / 255.0) / np.maximum(_med, 1e-6)
    alb = np.where(is_robe[..., None], alb * (1.0 + np.clip(_w, 0.0, 1.0)[..., None] * (_gain[None, None, :] - 1.0)), alb)
for _k, _w in _cls.items():
    _m = covered & is_robe & (_w > 0.95)
    robe_albedo[_k] = [int(round(float(v) * 255)) for v in lin_to_srgb(np.median(alb[_m], axis=0))]
json.dump(robe_albedo, open(os.path.join(HERE, "robe_albedo.json"), "w"), indent=1)
ao_out = np.clip(0.35 + 0.65 * AO, 0.0, 1.0)
if USE_GEN_GOLD3:      # round 18: the gold is darker in the hollows: the form's own (a steeper curve) and take 3's small ones
    ao_out = np.where(metal > 0.5, np.clip(0.22 + 0.78 * AO, 0.0, 1.0) * (1.0 - 0.35 * gen_gold3[..., 1]), ao_out)
# round 14: the balls' open fronts keep at least EYE_AO_FLOOR of the light (their own occlusion under the lids made each eye
# a dark hollow from the aisle; the sheet's eyes stand as light as the cheeks). This is a set value, not a baked one.
EYE_AO_FLOOR = float(os.environ.get("KING3_EYE_AO_FLOOR", "0.80"))
ao_out = np.where(eye_open, np.maximum(ao_out, EYE_AO_FLOOR), ao_out)

# ----------------------------------------------------------------------------- tangent-space normal from the heights
def central(a, axis):
    return 0.5 * (np.roll(a, -1, axis=axis) - np.roll(a, 1, axis=axis))


dPu = np.stack([central(P[:, :, c], 1) for c in range(3)], axis=2)
dPv = np.stack([central(P[:, :, c], 0) for c in range(3)], axis=2)
su = np.linalg.norm(dPu, axis=2)      # metres per texel along U
sv = np.linalg.norm(dPv, axis=2)
ok = (su > 2e-4) & (su < 0.02) & (sv > 2e-4) & (sv < 0.02)
med = float(np.median(su[ok & covered])) if (ok & covered).any() else 0.002
su = np.where(ok, su, med)
sv = np.where(ok, sv, med)
gx = np.clip(central(h, 1) / su, -2.5, 2.5)
gy = np.clip(central(h, 0) / sv, -2.5, 2.5)
gx = np.where(ok, gx, 0.0)
gy = np.where(ok, gy, 0.0)
nrm = np.stack([-gx, -gy, np.ones_like(gx)], axis=2)
nrm /= np.linalg.norm(nrm, axis=2, keepdims=True)
print("[king3] texel size (median): %.2f mm" % (med * 1000.0))


def save_png(name, rgb, srgb):
    """rgb: values as they are to stand in the file (0..1), rows bottom-up as Blender keeps them."""
    img = bpy.data.images.new(name, RES, RES, alpha=False)
    img.colorspace_settings.name = "sRGB" if srgb else "Non-Color"
    px = np.ones((RES, RES, 4), dtype=np.float32)
    # A byte image's buffer is written to the file as it stands: give sRGB values for an sRGB image.
    px[:, :, :3] = rgb
    img.pixels.foreach_set(px.ravel())
    path = os.path.join(MAPS, name + ".png")
    img.filepath_raw = path
    img.file_format = "PNG"
    img.save()
    return img, path


alb_img, alb_path = save_png("king3_albedo", lin_to_srgb(alb), True)   # the file holds sRGB values (MEASURED: a byte image's buffer goes to the file as it is)
nrm_img, nrm_path = save_png("king3_normal", nrm * 0.5 + 0.5, False)
orm_img, orm_path = save_png("king3_orm", np.stack([ao_out, np.clip(rough, 0.04, 1.0), np.clip(metal, 0, 1)], axis=2), False)

# check in the baked maps that gold is metal (what King 1 taught)
g = covered & is_gold_part & (dust < 0.05) & (scar < 0.05)
lr = covered & is_robe & (gold_on_robe > 0.95) & (dust < 0.05)
st = covered & is_robe & (stone > 0.95) & (dust < 0.05)
gm = covered & (np.clip(metal, 0, 1) > 0.8)
checks = {
    "gold_texels(covered, metal > 0.8)": {"share": round(float(gm.mean()), 3),
                                          "albedo_srgb_luminance": round(float((lin_to_srgb(alb[gm]) @ LUM).mean()), 3),
                                          "albedo_srgb_mean": [round(float(v), 3) for v in lin_to_srgb(alb[gm]).mean(0)],
                                          "metal": round(float(metal[gm].mean()), 3), "roughness": round(float(rough[gm].mean()), 3)},
    "metal_mean_on_gold_parts(no dust)": round(float(metal[g].mean()), 3),
    "metal_mean_on_lattice_lines(no dust)": round(float(metal[lr].mean()), 3) if lr.any() else None,
    "metal_mean_on_teal_stone": round(float(metal[st].mean()), 3) if st.any() else None,
    "robe_texels_share_gold_lines": round(float(gold_on_robe[covered & is_robe].mean()), 3),
    "robe_texels_share_red_studs": round(float(stud[covered & is_robe].mean()), 3),
    "dust_mean": round(float(dust[covered].mean()), 3),
    "texel_mm_median": round(med * 1000.0, 2),
    "lattice": {"diamonds_round_the_robe": N_AROUND, "row_pitch_H": round(pitch_z / H, 4),
                "rows_neckline_to_hem": round((S["collar_bottom_y(centre, first teal)"] - S["teal_bottom_y"]) * H / pitch_z, 1)},
}
print("[king3] map checks", json.dumps(checks))

# ----------------------------------------------------------------------------- the figure's own material (for the mapped still) and the export
m2 = bpy.data.materials.new("king3")
m2.use_nodes = True
t2 = m2.node_tree
bsdf = t2.nodes["Principled BSDF"]


def tex(path, cs):
    n = t2.nodes.new("ShaderNodeTexImage")
    n.image = bpy.data.images.load(path)
    n.image.colorspace_settings.name = cs
    return n


ta, tn, to = tex(alb_path, "sRGB"), tex(nrm_path, "Non-Color"), tex(orm_path, "Non-Color")
t2.links.new(ta.outputs["Color"], bsdf.inputs["Base Color"])
sep = t2.nodes.new("ShaderNodeSeparateColor")
t2.links.new(to.outputs["Color"], sep.inputs[0])
t2.links.new(sep.outputs[1], bsdf.inputs["Roughness"])
t2.links.new(sep.outputs[2], bsdf.inputs["Metallic"])
nm = t2.nodes.new("ShaderNodeNormalMap")
nm.uv_map = "UVMap"
t2.links.new(tn.outputs["Color"], nm.inputs["Color"])
t2.links.new(nm.outputs["Normal"], bsdf.inputs["Normal"])
me.materials.clear()
me.materials.append(m2)

glb = os.path.join(OUT, "king3.glb")
tris = export_glb(ob, glb)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(WORK, os.environ.get("KING3_MAPS_BLEND", "king3_maps.blend")))   # the env: working trials only


def entry(path, kind, extra=None):
    b = open(path, "rb").read()
    e = {"path": os.path.relpath(path, REPO).replace(os.sep, "/"), "partId": "gallery.gold-kings-eight-designs",
         "kind": kind, "bytes": len(b), "sha256": hashlib.sha256(b).hexdigest()}
    if extra:
        e.update(extra)
    return e


manifest = {
    "id": "king3", "label": "Gold king, left 3: King 3 (T-D, third figure from the left)", "status": "in work",
    "heightM": H, "origin": "soles", "faces": "+Z in the glTF file (-Y in Blender)",
    "uvSets": ["UVMap", "UVLightmap"],
    "files": [entry(glb, "model", {"triangles": tris}), entry(alb_path, "albedo", {"size": RES}), entry(nrm_path, "normal", {"size": RES}),
              entry(orm_path, "orm", {"size": RES, "channels": "R occlusion, G roughness, B metal"})],
    "checks": checks,
}
json.dump(manifest, open(os.path.join(OUT, "manifest.json"), "w"), indent=1)
print("[king3] exported", glb, "triangles", tris)
