"""King 5: UV sets, procedural + baked PBR maps (albedo, normal, ORM), glTF export, and manifest.

Run after build_king5.py:
  .tools/blender-4.5.17-linux-x64/blender -b out/work/king5/king5_form.blend \
      --python pipeline/blender/king5/finish_king5.py
"""
import hashlib
import json
import math
import os
import sys

import bmesh
import bpy
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, "..", "..", ".."))
if HERE not in sys.path:
    sys.path.insert(0, HERE)
from common import export_glb, smart_uv_unwrap  # noqa: E402

WORK = os.path.join(REPO, "out", "work", "king5")
OUT = os.path.join(REPO, "public", "assets", "gallery", "kings", "king5")
MAPS = os.path.join(OUT, "maps")
os.makedirs(MAPS, exist_ok=True)
os.makedirs(WORK, exist_ok=True)

H = 3.5
RES = 2048
BODY, ROBE, COLLAR, CROWN, SCEPTER, JAR, EYES = range(7)

# Material colours (surfaces' own colours; never tinted to firelight — hall lighting handles that).
# Gold calibrated to Gallery kings' measured gold values: sRGB luminance ~0.80, metal ~0.885, roughness ~0.34.
GOLD = np.array([0.871, 0.586, 0.187])          # linear; warm hammered yellow gold
GOLD_DEEP = np.array([0.56, 0.32, 0.09])        # deeper gold in creases and chased grooves
GOLD_METAL = 0.885
# Semi-precious stone & enamel inlays (linear RGB): turquoise, carnelian red, lapis blue (T-E leftmost figure)
TURQUOISE = np.array([0.025, 0.440, 0.510])     # linear (~sRGB 0.17, 0.70, 0.74)
CARNELIAN = np.array([0.420, 0.030, 0.014])     # linear (~sRGB 0.68, 0.19, 0.12)
LAPIS = np.array([0.015, 0.052, 0.310])         # linear (~sRGB 0.13, 0.25, 0.59)
EYE_RIM_LIN = np.array([0.032, 0.016, 0.008])

HAMMER_DEPTH = 0.00045
DENT_DEPTH = 0.00100
SCRATCH_DEPTH = 0.00022

ob = next(o for o in bpy.data.objects if o.type == "MESH" and o.name.startswith("king5"))
_rep_path = os.path.join(WORK, "form_report.json")
if os.path.exists(_rep_path):
    with open(_rep_path, "r", encoding="utf-8") as _fh:
        info = json.load(_fh)
else:
    info = {"width_m": float(ob.dimensions.x), "depth_m": float(ob.dimensions.y)}
sc = bpy.context.scene
bpy.context.view_layer.objects.active = ob
ob.select_set(True)
me = ob.data

# Triangulate so glTF exports clean tangents
_bm = bmesh.new()
_bm.from_mesh(me)
bmesh.ops.triangulate(_bm, faces=_bm.faces[:])
_bm.to_mesh(me)
_bm.free()
me.update()

# ----------------------------------------------------------------------------- UV sets
smart_uv_unwrap(ob, uv_name="UVMap", angle_limit=66.0, island_margin=0.0025)
if "UVLightmap" not in me.uv_layers:
    me.uv_layers.new(name="UVLightmap")
n_loops = len(me.loops)
uv_arr = np.empty(n_loops * 2, dtype=np.float32)
me.uv_layers["UVMap"].data.foreach_get("uv", uv_arr)
me.uv_layers["UVLightmap"].data.foreach_set("uv", uv_arr)
me.uv_layers.active = me.uv_layers["UVMap"]
me.uv_layers["UVMap"].active_render = True

# ----------------------------------------------------------------------------- Cycles bake passes on own mesh
sc.render.engine = "CYCLES"
sc.cycles.device = "CPU"
sc.render.threads_mode = "FIXED"
sc.render.threads = 4
sc.render.bake.margin = 6
sc.render.bake.use_clear = True
sc.render.bake.use_selected_to_active = False

mat = bpy.data.materials.new("king5_bake")
mat.use_nodes = True
nt = mat.node_tree
nt.nodes.clear()
out_node = nt.nodes.new("ShaderNodeOutputMaterial")
emi = nt.nodes.new("ShaderNodeEmission")
nt.links.new(emi.outputs[0], out_node.inputs[0])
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
    for lk in list(emi.inputs[0].links):
        nt.links.remove(lk)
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


P = bake("k4_pos", "EMIT", geo.outputs["Position"])
N = bake("k4_nrm", "EMIT", geo.outputs["Normal"])
PART = np.rint(bake("k4_part", "EMIT", div.outputs[0])[:, :, 0] * 10.0).astype(np.int32)
AO_RES = 1024
ao_small = bake("k4_ao", "AO", None, samples=24, res=AO_RES)[:, :, 0]
AO = np.repeat(np.repeat(ao_small, RES // AO_RES, axis=0), RES // AO_RES, axis=1)
nl = np.linalg.norm(N, axis=2, keepdims=True)
N = N / np.maximum(nl, 1e-6)
covered = nl[:, :, 0] > 0.5
print("[king4] bake passes done; covered texels %.1f %%" % (100.0 * covered.mean()))

# ----------------------------------------------------------------------------- Mend stray sliver texels
STRAY_FAR = 0.010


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


_uv = uv_arr.reshape(-1, 2).astype(np.float64) * RES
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
    rad = max((_mw @ me.vertices[vi].co - wc).length for vi in p.vertices) + STRAY_FAR
    far = (P[iy, ix, 0] - wc.x) ** 2 + (P[iy, ix, 1] - wc.y) ** 2 + (P[iy, ix, 2] - wc.z) ** 2 > rad * rad
    stray = PART[iy, ix] != part or far
    y0, y1 = max(0, int(us[:, 1].min()) - 1), min(RES - 1, int(us[:, 1].max()) + 1) + 1
    x0, x1 = max(0, int(us[:, 0].min()) - 1), min(RES - 1, int(us[:, 0].max()) + 1) + 1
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
print("[king4] stray texels mended: %d texels of %d faces" % (stray_texels, stray_faces))

# ----------------------------------------------------------------------------- Mend dark tiny UV islands
TINY_AREA = 400.0
TINY_DARK = 0.15
TINY_REL = 0.60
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
_iarea = {}
for i in range(_nf):
    _iarea[_root[i]] = _iarea.get(_root[i], 0.0) + _farea[i]
_small = [_iarea[_root[i]] <= TINY_AREA for i in range(_nf)]
_src = {}
for i in range(_nf):
    if _small[i]:
        c_ = [q for q in _seam[i] if not _small[q]]
        if c_:
            _src[i] = max(c_, key=lambda q: me.polygons[q].area)
for _ in range(10):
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
    x0, y0 = max(0, int(math.floor(us[:, 0].min()))), max(0, int(math.floor(us[:, 1].min())))
    x1, y1 = min(RES - 1, int(math.floor(us[:, 0].max()))), min(RES - 1, int(math.floor(us[:, 1].max())))
    sx, sy = min(RES - 1, max(0, int(bu[0]))), min(RES - 1, max(0, int(bu[1])))
    ao_before = float(AO[y0:y1 + 1, x0:x1 + 1].mean())
    ao_src = float(AO[sy, sx])
    if ao_before < TINY_DARK or ao_before < TINY_REL * ao_src:
        AO[max(0, y0 - 2):min(RES, y1 + 3), max(0, x0 - 2):min(RES, x1 + 3)] = ao_src
        tiny_islands.append({
            "face": p.index,
            "bbox_uv": [float(us[:, 0].min()) / RES, float(us[:, 1].min()) / RES,
                        float(us[:, 0].max()) / RES, float(us[:, 1].max()) / RES],
            "from_uv": [float(bu[0]) / RES, float(bu[1]) / RES],
        })
with open(os.path.join(WORK, "tiny_islands.json"), "w", encoding="utf-8") as fh:
    json.dump({"islands": tiny_islands}, fh, separators=(",", ":"))
print("[king4] dark small-island faces mended: %d" % len(tiny_islands))


# ----------------------------------------------------------------------------- 3D procedural noise helpers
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


def lin_to_srgb(x):
    x = np.clip(x, 0.0, 1.0)
    return np.where(x <= 0.0031308, 12.92 * x, 1.055 * np.power(x, 1 / 2.4) - 0.055)


def sstep(a, b, x):
    t = np.clip((x - a) / (b - a), 0.0, 1.0)
    return t * t * (3 - 2 * t)


X, Y, Z = P[:, :, 0], P[:, :, 1], P[:, :, 2]
fZ = Z / H

is_body = PART == BODY
is_robe = PART == ROBE
is_collar = PART == COLLAR
is_crown = PART == CROWN
is_scepter = PART == SCEPTER
is_jar = PART == JAR
is_eyes = PART == EYES

# ----------------------------------------------------------------------------- Hammered gold micro-surface
ham_d, ham_v = worley(P, 0.022, seed=11)
hammer = (1.0 - sstep(0.15, 0.72, ham_d)) * (-HAMMER_DEPTH) * (0.65 + 0.70 * ham_v)
dent_d, dent_v = worley(P, 0.16, seed=71)
dent = (1.0 - sstep(0.05, 0.16, dent_d)) * sstep(0.55, 0.80, dent_v)
sc_n = vnoise(P * np.array([1.0, 1.0, 0.045])[None, None, :], 300.0, seed=73)
sc_m = sstep(0.55, 0.75, fbm(P, 7.0, 3, seed=75))
scratch = sstep(0.80, 0.90, sc_n) * sc_m
fine = (fbm(P, 220.0, 2, seed=9) - 0.5) * 0.00004
hammer_total = hammer - dent * DENT_DEPTH - scratch * SCRATCH_DEPTH + fine

# ----------------------------------------------------------------------------- King 5 decorative patterns (T-E leftmost figure)
# Separate inlay weights for turquoise, carnelian red, and lapis blue
turq_w = np.zeros((RES, RES), dtype=np.float64)
carn_w = np.zeros((RES, RES), dtype=np.float64)
lapis_w = np.zeros((RES, RES), dtype=np.float64)
pattern_h = np.zeros((RES, RES), dtype=np.float64)  # surface relief in metres

# 1) Hammered-gold mummiform lower robe: neat rows of circular floral rosette medallions (T-E)
#    Gold 8-petal rosettes inside circular beaded gold frames with alternating turquoise/carnelian/lapis centers
if (covered & is_robe).any():
    robe_cy = float(np.median(Y[covered & is_robe]))
    th_robe = np.arctan2(X, -(Y - robe_cy))
    u_robe = th_robe / (2.0 * math.pi) + 0.5  # 0..1 around circumference

    z_ros_lo, z_ros_hi = 0.105, 0.538
    n_rows = 11
    n_cols = 14
    on_ros_zone = is_robe & (fZ >= z_ros_lo) & (fZ <= z_ros_hi)

    row_f = (fZ - z_ros_lo) / (z_ros_hi - z_ros_lo) * n_rows
    col_f = u_robe * n_cols
    row_i = np.floor(row_f).astype(np.int32)
    col_i = np.floor(col_f).astype(np.int32)

    # Local cell coordinates centered at 0 in [-0.5, 0.5]
    dv = (row_f - np.floor(row_f)) - 0.5
    du = (col_f - np.floor(col_f)) - 0.5
    # Aspect correction so rosettes stay genuinely circular on the tapering robe
    rad_est = np.sqrt(X * X + (Y - robe_cy) ** 2)
    cell_w = np.maximum(2.0 * math.pi * rad_est / n_cols, 0.06)
    cell_h = (z_ros_hi - z_ros_lo) * H / n_rows
    aspect = np.clip(cell_w / max(cell_h, 0.06), 0.72, 1.35)
    rx = du * aspect
    ry = dv
    r = np.sqrt(rx * rx + ry * ry)
    phi = np.arctan2(ry, rx)

    # Outer circular gold beaded frame (r in [0.35, 0.43]) + recessed dark-gold moat outside ring
    outer_ring = np.where(on_ros_zone, 1.0 - sstep(0.022, 0.048, np.abs(r - 0.395)), 0.0)
    outer_beads = 0.68 + 0.32 * np.cos(phi * 16.0)
    outer_ring *= outer_beads
    moat = np.where(on_ros_zone, sstep(0.415, 0.455, r), 0.0)

    # Recessed dark-gold inner ring around bezel & crisp raised inner bezel
    inner_bezel = np.where(on_ros_zone, 1.0 - sstep(0.018, 0.036, np.abs(r - 0.165)), 0.0)

    # 8-petal sculpted gold floral rosette (r in [0.17, 0.36]) — deepened embossing for close-up richness
    in_petals = np.where(on_ros_zone, sstep(0.155, 0.185, r) * (1.0 - sstep(0.345, 0.375, r)), 0.0)
    petal_wave = 0.5 + 0.5 * np.cos(phi * 8.0)
    petal_arch = np.sin(np.clip((r - 0.165) / 0.195, 0.0, 1.0) * math.pi)
    petals = in_petals * (petal_wave ** 0.72) * (0.42 + 0.58 * petal_arch)
    petal_groove = in_petals * (1.0 - petal_wave)

    # Circular inlaid jewel center (r < 0.155) with tiny raised gold center dot (r < 0.048)
    jewel_disk = np.where(on_ros_zone, (1.0 - sstep(0.135, 0.160, r)) * sstep(0.038, 0.056, r), 0.0)
    center_dot = np.where(on_ros_zone, 1.0 - sstep(0.036, 0.052, r), 0.0)

    # Alternate jewel center colors neatly by (row + col) % 3: turquoise, carnelian, lapis
    c_mod = (row_i + col_i) % 3
    turq_w = np.maximum(turq_w, np.where(c_mod == 0, jewel_disk, 0.0))
    carn_w = np.maximum(carn_w, np.where(c_mod == 1, jewel_disk, 0.0))
    lapis_w = np.maximum(lapis_w, np.where(c_mod == 2, jewel_disk, 0.0))

    # Crisp horizontal gold border rails framing the top & bottom of the rosette zone
    top_rail = np.where(is_robe, 1.0 - sstep(0.0025, 0.0068, np.abs(fZ - z_ros_hi)), 0.0)
    bot_rail = np.where(is_robe, 1.0 - sstep(0.0025, 0.0068, np.abs(fZ - z_ros_lo)), 0.0)

    # Subtle chased horizontal molding & hammered band on the mummiform base just below the rosette zone
    base_molding = np.where(is_robe & (fZ < z_ros_lo) & (fZ > 0.045), np.sin((fZ - 0.045) * 90.0 * math.pi) * 0.00045 * (1.0 - sstep(0.070, 0.102, fZ)), 0.0)

    pattern_h += np.where(
        is_robe,
        outer_ring * 0.0034
        + petals * 0.0040
        - petal_groove * 0.0024
        - moat * 0.0014
        + inner_bezel * 0.0028
        + center_dot * 0.0022
        - jewel_disk * 0.0018
        + (top_rail + bot_rail) * 0.0032
        + base_molding,
        0.0,
    )
    # Track antique-gold recess patina & gentle roughness lift in rosette grooves/moats and mummiform base
    robe_patina = np.where(
        is_robe,
        np.clip(petal_groove * 0.52 + moat * 0.38 + (1.0 - sstep(0.015, 0.098, fZ)) * 0.42, 0.0, 0.68),
        0.0,
    )
else:
    robe_patina = np.zeros((RES, RES), dtype=np.float64)

# 2) Broad semicircular multi-row inlaid Usekh Collar (turquoise, carnelian red, gold beads) (T-E)
if (covered & is_collar).any():
    col_cx = 0.0
    col_cy = float(np.median(Y[covered & is_collar]))
    col_r = np.sqrt((X - col_cx) ** 2 + ((Y - col_cy) * 1.15) ** 2)
    r_min = float(np.percentile(col_r[covered & is_collar], 3))
    r_max = float(np.percentile(col_r[covered & is_collar], 98))
    rt = np.clip((col_r - r_min) / max(r_max - r_min, 0.05), 0.0, 1.0)
    th_col = np.arctan2(X - col_cx, -(Y - col_cy))
    u_col = th_col / (2.0 * math.pi) + 0.5

    col_gold = np.zeros((RES, RES), dtype=np.float64)
    col_turq = np.zeros((RES, RES), dtype=np.float64)
    col_carn = np.zeros((RES, RES), dtype=np.float64)

    # 5 concentric rows: turquoise, carnelian, gold beads, turquoise, carnelian teardrops
    COLLAR_ROWS = [
        (0.08, 0.21, 34, "turq"),
        (0.26, 0.39, 40, "carn"),
        (0.44, 0.56, 46, "gold"),
        (0.61, 0.74, 52, "turq"),
        (0.79, 0.93, 58, "carn"),
    ]
    for r0, r1, n_seg, kind in COLLAR_ROWS:
        in_r = sstep(r0 - 0.015, r0 + 0.015, rt) * (1.0 - sstep(r1 - 0.015, r1 + 0.015, rt))
        seg_phase = np.abs(((u_col * n_seg) % 1.0) * 2.0 - 1.0)
        divider = 1.0 - sstep(0.14, 0.24, seg_phase)
        bead = in_r * (1.0 - divider)
        col_gold = np.maximum(col_gold, in_r * divider)
        if kind == "turq":
            col_turq = np.maximum(col_turq, bead)
        elif kind == "carn":
            col_carn = np.maximum(col_carn, bead)
        else:
            col_gold = np.maximum(col_gold, bead * (0.65 + 0.35 * np.sin(seg_phase * math.pi)))

    # Raised gold concentric cords between rows
    for r_cord in (0.04, 0.235, 0.415, 0.585, 0.765, 0.96):
        cord = 1.0 - sstep(0.016, 0.036, np.abs(rt - r_cord))
        col_gold = np.maximum(col_gold, cord)

    turq_w = np.maximum(turq_w, np.where(is_collar, col_turq, 0.0))
    carn_w = np.maximum(carn_w, np.where(is_collar, col_carn, 0.0))
    pattern_h += np.where(is_collar, col_gold * 0.0022 - (col_turq + col_carn) * 0.0012, 0.0)

# 3) Tall flaring cylindrical crown: crisp inlaid turquoise-and-gold band at its base (T-E)
if (covered & is_crown).any():
    cr_cy = float(np.median(Y[covered & is_crown]))
    th_cr = np.arctan2(X, -(Y - cr_cy))
    u_cr = th_cr / (2.0 * math.pi) + 0.5

    # Inlaid turquoise band sits between fZ = 0.844 and fZ = 0.863 (right between lower & upper rolled gold rims)
    b0, b1 = 0.844, 0.863
    bt = (fZ - b0) / (b1 - b0)
    on_band = is_crown & (bt >= -0.15) & (bt <= 1.15)

    # Crisp rectangular turquoise tiles separated by thin raised vertical gold dividers (28 around crown)
    n_tiles = 28
    tile_phase = np.abs(((u_cr * n_tiles) % 1.0) * 2.0 - 1.0)
    v_div = 1.0 - sstep(0.10, 0.18, tile_phase)
    in_band_v = sstep(0.04, 0.10, bt) * (1.0 - sstep(0.90, 0.96, bt))
    cr_turq = np.where(on_band, in_band_v * (1.0 - v_div), 0.0)

    # Raised gold rails framing top & bottom of turquoise band + vertical gold dividers
    cr_rail_lo = np.where(on_band, 1.0 - sstep(0.03, 0.09, np.abs(bt - 0.0)), 0.0)
    cr_rail_hi = np.where(on_band, 1.0 - sstep(0.03, 0.09, np.abs(bt - 1.0)), 0.0)
    cr_gold = np.maximum(np.maximum(cr_rail_lo, cr_rail_hi), np.where(on_band, in_band_v * v_div, 0.0))

    turq_w = np.maximum(turq_w, cr_turq)
    pattern_h += np.where(on_band, cr_gold * 0.0024 - cr_turq * 0.0014, 0.0)

# 4) Ceremonial Jar: crisp turned-gold lathe bands at neck & belly
if (covered & is_jar).any():
    j_z0 = float(np.percentile(Z[covered & is_jar], 5))
    j_z1 = float(np.percentile(Z[covered & is_jar], 95))
    jt = np.clip((Z - j_z0) / max(j_z1 - j_z0, 0.05), 0.0, 1.0)
    jar_rings = np.sin(jt * 10.0 * math.pi) * 0.00045
    pattern_h += np.where(is_jar, jar_rings, 0.0)

# 5) Eyes: subtle dark upper-lid shadow rim & faint iris ring on golden eyeball
eye_dark = np.zeros((RES, RES), dtype=np.float64)
if (covered & is_eyes).any():
    for sgn in (-1.0, 1.0):
        em = is_eyes & (X * sgn > 0.0)
        if not em.any():
            continue
        ecx = float(np.median(X[covered & em]))
        ecy = float(np.median(Y[covered & em]))
        ecz = float(np.median(Z[covered & em]))
        rr = np.sqrt((X - ecx) ** 2 + (Z - ecz) ** 2)
        front_e = em & (Y < ecy)
        iris_ring = np.where(front_e, 0.40 * (1.0 - sstep(0.002, 0.005, np.abs(rr - 0.0075))), 0.0)
        upper_rim = np.where(front_e, 0.62 * sstep(ecz + 0.005, ecz + 0.011, Z), 0.0)
        eye_dark = np.maximum(eye_dark, np.clip(np.maximum(iris_ring, upper_rim), 0.0, 1.0))
        pattern_h -= np.where(front_e, iris_ring * 0.0006, 0.0)

# Normalize inlay weights so total inlay <= 1.0
inlay_sum = turq_w + carn_w + lapis_w
scale_in = np.where(inlay_sum > 1.0, 1.0 / np.maximum(inlay_sum, 1e-6), 1.0)
turq_w *= scale_in
carn_w *= scale_in
lapis_w *= scale_in
inlay_w = np.clip(turq_w + carn_w + lapis_w, 0.0, 1.0)

# Combine height map
gold_w = 1.0 - inlay_w
h = gold_w * hammer_total + pattern_h + inlay_w * ((fbm(P, 65.0, 3, seed=21) - 0.5) * 0.00030)

# ----------------------------------------------------------------------------- Dust (roughness only, per lead ruling)
crease = 1.0 - sstep(0.30, 0.70, AO)
dn = fbm(P, 9.0, 4, seed=31)
dust_up = sstep(0.45, 0.95, N[:, :, 2]) * sstep(0.30, 0.62, dn + 0.25 * N[:, :, 2]) * sstep(0.35, 0.65, AO)
dust = np.clip(0.55 * dust_up + 0.22 * crease * sstep(0.35, 0.70, fbm(P, 25.0, 3, seed=33)), 0.0, 0.60)

# ----------------------------------------------------------------------------- Albedo, roughness, metallic
mott = fbm(P, 14.0, 4, seed=41)
gold_col = GOLD[None, None, :] * (0.96 + 0.06 * mott[..., None])
patina_mix = np.clip(0.36 * crease + 0.34 * robe_patina, 0.0, 0.65)
gold_col = gold_col * (1.0 - patina_mix[..., None]) + GOLD_DEEP[None, None, :] * (patina_mix[..., None])

stone_var = 0.88 + 0.24 * fbm(P, 36.0, 3, seed=55)[..., None]
turq_col = TURQUOISE[None, None, :] * stone_var
carn_col = CARNELIAN[None, None, :] * stone_var
lapis_col = LAPIS[None, None, :] * stone_var

alb = (
    gold_col * gold_w[..., None]
    + turq_col * turq_w[..., None]
    + carn_col * carn_w[..., None]
    + lapis_col * lapis_w[..., None]
)
metal = gold_w * GOLD_METAL + inlay_w * 0.04

rough_gold = 0.295 + 0.055 * mott + 0.14 * crease + 0.16 * robe_patina + 0.05 * (ham_v - 0.5) + 0.10 * dent + 0.15 * scratch
rough_inlay = 0.26 + 0.12 * fbm(P, 40.0, 3, seed=59)
rough = rough_gold * gold_w + rough_inlay * inlay_w

# Dust in roughness only
rough = rough * (1.0 - dust) + 0.92 * dust

# Calibrate clean gold texels to King 1 / King 3's exact measured gold means:
# sRGB luminance = 0.80, metallic = 0.885, roughness = 0.34
LUM = np.array([0.2126, 0.7152, 0.0722])
for _ in range(4):
    gm_ = covered & (metal > 0.8)
    isg = metal > 0.5
    cur_lum = float((lin_to_srgb(alb[gm_]) @ LUM).mean())
    alb = np.where(isg[..., None], np.clip(alb * (0.80 / max(cur_lum, 1e-4)) ** 2.2, 0.0, 1.0), alb)
    rough = np.where(isg, rough + (0.34 - float(rough[gm_].mean())), rough)
    metal = np.where(isg, np.clip(metal * (0.885 / max(float(metal[gm_].mean()), 1e-4)), 0.0, 1.0), metal)

# Apply subtle eye rim & iris lines after gold calibration
alb = alb * (1.0 - eye_dark[..., None]) + EYE_RIM_LIN[None, None, :] * eye_dark[..., None]
metal = metal * (1.0 - 0.75 * eye_dark)
rough = rough * (1.0 - eye_dark) + 0.58 * eye_dark

# Ambient occlusion with eye floor so eyeballs never turn black in the aisle
ao_out = np.clip(0.32 + 0.68 * AO, 0.0, 1.0)
ao_out = np.where(is_eyes, np.maximum(ao_out, 0.80), ao_out)


# ----------------------------------------------------------------------------- Tangent-space normal (+Y, glTF)
def central(a, axis):
    return 0.5 * (np.roll(a, -1, axis=axis) - np.roll(a, 1, axis=axis))


dPu = np.stack([central(P[:, :, c], 1) for c in range(3)], axis=2)
dPv = np.stack([central(P[:, :, c], 0) for c in range(3)], axis=2)
su = np.linalg.norm(dPu, axis=2)
sv = np.linalg.norm(dPv, axis=2)
ok = (su > 2e-4) & (su < 0.02) & (sv > 2e-4) & (sv < 0.02)
med = float(np.median(su[ok & covered])) if (ok & covered).any() else 0.002
su = np.where(ok, su, med)
sv = np.where(ok, sv, med)
gx = np.where(ok, np.clip(central(h, 1) / su, -2.5, 2.5), 0.0)
gy = np.where(ok, np.clip(central(h, 0) / sv, -2.5, 2.5), 0.0)
nrm = np.stack([-gx, -gy, np.ones_like(gx)], axis=2)
nrm /= np.linalg.norm(nrm, axis=2, keepdims=True)
print("[king5] texel size (median): %.2f mm" % (med * 1000.0))


def save_png(name, rgb, srgb):
    img = bpy.data.images.new(name, RES, RES, alpha=False)
    img.colorspace_settings.name = "sRGB" if srgb else "Non-Color"
    px = np.ones((RES, RES, 4), dtype=np.float32)
    px[:, :, :3] = np.clip(rgb, 0.0, 1.0)
    img.pixels.foreach_set(px.ravel())
    path = os.path.join(MAPS, name + ".png")
    img.filepath_raw = path
    img.file_format = "PNG"
    img.save()
    return img, path


alb_img, alb_path = save_png("king5_albedo", lin_to_srgb(alb), True)
nrm_img, nrm_path = save_png("king5_normal", nrm * 0.5 + 0.5, False)
orm_img, orm_path = save_png("king5_orm", np.stack([ao_out, np.clip(rough, 0.04, 1.0), np.clip(metal, 0.0, 1.0)], axis=2), False)

gm = covered & (np.clip(metal, 0.0, 1.0) > 0.8)
inm = covered & (inlay_w > 0.6)
checks = {
    "gold_texels(covered, metal > 0.8)": {
        "share": round(float(gm.mean()), 3),
        "albedo_srgb_luminance": round(float((lin_to_srgb(alb[gm]) @ LUM).mean()), 3),
        "albedo_srgb_mean": [round(float(v), 3) for v in lin_to_srgb(alb[gm]).mean(0)],
        "metal": round(float(metal[gm].mean()), 3),
        "roughness": round(float(rough[gm].mean()), 3),
    },
    "inlay_texels": {
        "share": round(float(inm.mean()), 3),
        "metal": round(float(metal[inm].mean()), 3) if inm.any() else None,
        "roughness": round(float(rough[inm].mean()), 3) if inm.any() else None,
    },
    "dust_mean": round(float(dust[covered].mean()), 3),
    "texel_mm_median": round(med * 1000.0, 2),
}
print("[king5] map checks:", json.dumps(checks))

# ----------------------------------------------------------------------------- Bind material & export glTF
m2 = bpy.data.materials.new("king5")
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

glb = os.path.join(OUT, "king5.glb")
tris = export_glb(ob, glb)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(WORK, "king5_maps.blend"))


def entry(path, kind, extra=None):
    b = open(path, "rb").read()
    e = {
        "path": os.path.relpath(path, REPO).replace(os.sep, "/"),
        "partId": "gallery.gold-kings-eight-designs",
        "kind": kind,
        "bytes": len(b),
        "sha256": hashlib.sha256(b).hexdigest(),
    }
    if extra:
        e.update(extra)
    return e


manifest = {
    "id": "king5",
    "label": "Gold king, right 4: King 5 (T-E, first/leftmost figure)",
    "status": "in work",
    "heightM": H,
    "widthM": round(float(info["width_m"]), 4),
    "depthM": round(float(info["depth_m"]), 4),
    "origin": "soles",
    "faces": "+Z in the glTF file (-Y in Blender)",
    "uvSets": ["UVMap", "UVLightmap"],
    "files": [
        entry(glb, "model", {"triangles": tris}),
        entry(alb_path, "albedo", {"size": RES}),
        entry(nrm_path, "normal", {"size": RES}),
        entry(orm_path, "orm", {"size": RES, "channels": "R occlusion, G roughness, B metal"}),
    ],
    "checks": checks,
}
with open(os.path.join(OUT, "manifest.json"), "w", encoding="utf-8") as fh:
    json.dump(manifest, fh, indent=2)
    fh.write("\n")
print("[king5] exported", glb, "triangles", tris)
