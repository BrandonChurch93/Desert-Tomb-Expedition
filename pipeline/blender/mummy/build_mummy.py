"""Burial chamber (area 8): the wrapped body and the two offering mounds, in work.

Run:  blender --background --python pipeline/blender/mummy/build_mummy.py -- [mummy|piles|all]

Source: MPFB v2.0.18 (CC0 base mesh and game_engine rig).  Nothing from Blender Studio's Human Base Meshes.
The body: the MPFB human, shaped like the mask's head, is posed by its rig (arms crossed on the chest, legs
together) and then wrapped: a linen shell is drawn tight over the posed body, ring by ring (the hull of each
cross-section, eased half-way into the hollows).  Only the shell and a low bier are exported.
The mounds: lathed vessels, chests, coins, made by this script alone.
Maps are painted by code in texel space; their occlusion is a real Cycles bake.

Writes public/assets/burial/mummy/{mummy.glb, treasure_piles.glb, manifest.json, *_albedo.png, *_normal.png, *_orm.png}.
This folder stays on the branch agent/mummy-burial-props (bpy); it is not for main.
"""
import hashlib
import json
import math
import os
import struct
import sys
import zlib

import bmesh
import bpy
import numpy as np
from mathutils import Quaternion, Vector
from mathutils.bvhtree import BVHTree
from mathutils.kdtree import KDTree

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, "..", "..", ".."))
OUT = os.path.join(ROOT, "public", "assets", "burial", "mummy")
MASK_GLB = os.environ.get("MASK_GLB", os.path.join(ROOT, "out", "work", "mummy", "mask.glb"))
FIT_JSON = os.path.join(HERE, "mask_fit.json")
RES = 2048
BODY_HEIGHT_M = 1.75
WRAP = 0.006

# world/layout.json, area 8 (src/world/burial/spec.ts)
SARC_CENTRE, SARC_SIZE, SARC_WALL, SARC_BOTTOM = (0.0, -2.625, -110.25), (1.5, 0.75, 2.75), 0.16, 0.14
MASK_CENTRE = (0.0, -2.475, -111.188)
MUMMY_ORIGIN = (0.0, SARC_CENTRE[1] - 0.5 * SARC_SIZE[1] + SARC_BOTTOM, SARC_CENTRE[2])   # centre of the cavity's floor
FLOOR_Y = -3.5
DAIS_CENTRE, DAIS_SIZE = (0.0, -3.25, -109.875), (3.75, 0.5, 3.75)
HEAPS = ((-2.406, -110.25), (2.406, -110.25))
PILES_ORIGIN = (0.0, FLOOR_Y, DAIS_CENTRE[2])

GOLD = np.array([0.945, 0.745, 0.375])
PATINA = np.array([0.34, 0.235, 0.13])
LAPIS = np.array([0.125, 0.180, 0.560])
TURQ = np.array([0.200, 0.640, 0.640])
CARN = np.array([0.690, 0.150, 0.095])
LINEN = np.array([0.70, 0.60, 0.44])
RESIN = np.array([0.27, 0.17, 0.09])
EBONY = np.array([0.085, 0.06, 0.045])


def sstep(a, b, x):
    t = np.clip((x - a) / (b - a), 0.0, 1.0)
    return t * t * (3 - 2 * t)


def hashf(ix, iy, seed=0):
    n = (np.asarray(ix).astype(np.int64) * 374761393 + np.asarray(iy).astype(np.int64) * 668265263 + seed * 1442695041) & 0xFFFFFFFF
    n = ((n ^ (n >> 13)) * 1274126177) & 0xFFFFFFFF
    return ((n ^ (n >> 16)) & 0xFFFF).astype(np.float32) / 65535.0


def worley(X, Y, cell, seed):
    gx, gy = np.floor(X / cell), np.floor(Y / cell)
    best = np.full(X.shape, 9.0, dtype=np.float32)
    idx = np.zeros(X.shape, dtype=np.float32)
    for dy in (-1, 0, 1):
        for dx in (-1, 0, 1):
            cx, cy = gx + dx, gy + dy
            px = (cx + 0.2 + 0.6 * hashf(cx, cy, seed)) * cell
            py = (cy + 0.2 + 0.6 * hashf(cx, cy, seed + 7)) * cell
            d = np.hypot(X - px, Y - py) / cell
            m = d < best
            best = np.where(m, d, best)
            idx = np.where(m, hashf(cx, cy, seed + 13), idx)
    return best, idx


def vnoise(X, Y, cell, seed):
    gx, gy = np.floor(X / cell), np.floor(Y / cell)
    fx, fy = X / cell - gx, Y / cell - gy
    fx, fy = fx * fx * (3 - 2 * fx), fy * fy * (3 - 2 * fy)
    a, b = hashf(gx, gy, seed), hashf(gx + 1, gy, seed)
    c, d = hashf(gx, gy + 1, seed), hashf(gx + 1, gy + 1, seed)
    return (a + (b - a) * fx) * (1 - fy) + (c + (d - c) * fx) * fy


def box(a, r):
    k = 2 * r + 1
    p = np.pad(a, ((r + 1, r), (0, 0)), mode="edge")
    c = np.cumsum(p, axis=0, dtype=np.float64)
    a = (c[k:] - c[:-k]) / k
    p = np.pad(a, ((0, 0), (r + 1, r)), mode="edge")
    c = np.cumsum(p, axis=1, dtype=np.float64)
    return ((c[:, k:] - c[:, :-k]) / k).astype(np.float32)


def write_png(path, rgb, step=1):
    a = np.clip(np.round(rgb * 255.0), 0, 255).astype(np.uint8)
    if step > 1:
        a = (np.clip(np.round(a.astype(np.float32) / step) * step, 0, 255)).astype(np.uint8)
    h, w, _ = a.shape
    best = None
    for ftype in (1, 2):
        d = a.copy()
        if ftype == 1:
            d[:, 1:, :] = a[:, 1:, :] - a[:, :-1, :]
        else:
            d[1:, :, :] = a[1:, :, :] - a[:-1, :, :]
        raw = np.concatenate([np.full((h, 1), ftype, dtype=np.uint8), d.reshape(h, w * 3)], axis=1).tobytes()
        comp = zlib.compress(raw, 9)
        if best is None or len(comp) < len(best):
            best = comp

    def chunk(tag, data):
        return struct.pack(">I", len(data)) + tag + data + struct.pack(">I", zlib.crc32(tag + data) & 0xFFFFFFFF)

    with open(path, "wb") as fh:
        fh.write(b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", w, h, 8, 2, 0, 0, 0)) + chunk(b"IDAT", best) + chunk(b"IEND", b""))
    return os.path.getsize(path)


def bake_ao(ob, res=1024, samples=24, dist=0.08):
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    sc.cycles.device = "CPU"
    sc.cycles.samples = samples
    if sc.world is None:
        sc.world = bpy.data.worlds.new("bake_world")
    sc.world.light_settings.distance = dist
    mat = ob.data.materials[0]
    mat.use_nodes = True
    nt = mat.node_tree
    img = bpy.data.images.new("ao_bake", res, res, alpha=False, float_buffer=True)
    img.pixels.foreach_set(np.ones(res * res * 4, dtype=np.float32))
    node = nt.nodes.new("ShaderNodeTexImage")
    node.image = img
    nt.nodes.active = node
    node.select = True
    sc.render.bake.margin = 6
    sc.render.bake.use_selected_to_active = False
    sc.render.bake.use_clear = False
    bpy.ops.object.select_all(action="DESELECT")
    bpy.context.view_layer.objects.active = ob
    ob.select_set(True)
    for other in sc.objects:                             # the source figure and all else cast no occlusion on the part
        if other != ob:
            other.hide_render = True
    bpy.ops.object.bake(type="AO")
    a = np.empty(res * res * 4, dtype=np.float32)
    img.pixels.foreach_get(a)
    a = a.reshape(res, res, 4)[::-1, :, 0]
    nt.nodes.remove(node)
    bpy.data.images.remove(img)
    f = RES // res
    out = box(np.repeat(np.repeat(a, f, axis=0), f, axis=1), 1)
    print("[mummy] Cycles AO bake %s %d px, %d samples: mean %.3f min %.3f" % (ob.name, res, samples, float(out.mean()), float(out.min())))
    return out


def sha256(path):
    with open(path, "rb") as fh:
        return hashlib.sha256(fh.read()).hexdigest()


def normal_from(H, ku, kv):
    hx_ = (np.roll(H, -1, axis=1) - np.roll(H, 1, axis=1)) * 0.5
    hy_ = (np.roll(H, -1, axis=0) - np.roll(H, 1, axis=0)) * 0.5
    nx, ny = -ku * hx_, kv * hy_
    ln = np.sqrt(nx * nx + ny * ny + 1.0)
    return np.stack([nx / ln, ny / ln, 1.0 / ln], axis=2) * 0.5 + 0.5


def make_object(name, verts, faces, uvs, smooth):
    """verts in the model's own y-up frame (x, y up, z); stored for the exporter's y-up turn."""
    me = bpy.data.meshes.new(name)
    bm = bmesh.new()
    bv = [bm.verts.new((v[0], -v[2], v[1])) for v in verts]
    uvl = bm.loops.layers.uv.new("UVMap")
    for f, fu, sm in zip(faces, uvs, smooth):
        try:
            face = bm.faces.new([bv[i] for i in f])
        except ValueError:
            continue
        face.smooth = sm
        for lp, q in zip(face.loops, fu):
            lp[uvl].uv = q
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bmesh.ops.triangulate(bm, faces=bm.faces)
    tris = len(bm.faces)
    bm.to_mesh(me)
    bm.free()
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    me.materials.append(bpy.data.materials.new(name + "_mat"))
    return ob, tris


def export(ob, name):
    glb = os.path.join(OUT, name)
    bpy.ops.object.select_all(action="DESELECT")
    bpy.context.view_layer.objects.active = ob
    ob.select_set(True)
    bpy.ops.export_scene.gltf(filepath=glb, export_format="GLB", use_selection=True, export_yup=True, export_apply=True,
                              export_texcoords=True, export_normals=True, export_tangents=True, export_materials="PLACEHOLDER",
                              export_cameras=False, export_lights=False, export_animations=False)


# =====================================================================================================
# 1. The body
# =====================================================================================================
def make_human():
    from bl_ext.user_default.mpfb.entities.objectproperties import HumanObjectProperties as HOP
    from bl_ext.user_default.mpfb.services.humanservice import HumanService
    from bl_ext.user_default.mpfb.services.locationservice import LocationService
    from bl_ext.user_default.mpfb.services.targetservice import TargetService

    bm = HumanService.create_human(mask_helpers=True, detailed_helpers=False, extra_vertex_groups=True, feet_on_ground=False, scale=0.1)
    # the same man as the mask's face (pipeline/blender/mask/build_mask.py on agent/mask-blender), so the mask fits him
    for k, v in (("gender", 0.85), ("age", 0.60), ("muscle", 0.5), ("weight", 0.42), ("proportions", 0.6), ("height", 0.5),
                 ("african", 0.34), ("caucasian", 0.33), ("asian", 0.33)):
        HOP.set_value(k, v, entity_reference=bm)
    TargetService.reapply_macro_details(bm)
    td = LocationService.get_mpfb_data("targets")
    targets = [
        ("head/head-oval.target.gz", 0.6),
        ("cheek/l-cheek-bones-incr.target.gz", 0.70), ("cheek/r-cheek-bones-incr.target.gz", 0.70),
        ("cheek/l-cheek-inner-decr.target.gz", 0.40), ("cheek/r-cheek-inner-decr.target.gz", 0.40),
        ("mouth/mouth-laugh-lines-in.target.gz", 0.55), ("mouth/mouth-angles-down.target.gz", 0.12),
        ("eyes/l-eye-bag-incr.target.gz", 0.30), ("eyes/r-eye-bag-incr.target.gz", 0.30),
        ("eyebrows/eyebrows-trans-down.target.gz", 0.25), ("head/head-age-incr.target.gz", 0.30),
        ("chin/chin-bones-incr.target.gz", 0.3), ("chin/chin-prominent-incr.target.gz", 0.2),
        ("eyes/l-eye-scale-incr.target.gz", 0.45), ("eyes/r-eye-scale-incr.target.gz", 0.45),
        ("eyes/l-eye-height2-incr.target.gz", 0.25), ("eyes/r-eye-height2-incr.target.gz", 0.25),
        ("nose/nose-scale-horiz-incr.target.gz", 0.25), ("nose/nose-width2-incr.target.gz", 0.3),
        ("mouth/mouth-lowerlip-volume-incr.target.gz", 0.5), ("mouth/mouth-upperlip-volume-incr.target.gz", 0.35),
        ("mouth/mouth-scale-horiz-incr.target.gz", 0.15),
        ("neck/neck-scale-horiz-incr.target.gz", 0.2), ("neck/neck-scale-depth-incr.target.gz", 0.2),
    ]
    n = 0
    for rel, w in targets:
        p = os.path.join(td, rel)
        if os.path.exists(p):
            TargetService.load_target(bm, p, weight=w)
            n += 1
    print(f"[mummy] applied {n}/{len(targets)} targets")
    return bm


def read_mesh(ob):
    bpy.context.view_layer.update()
    dg = bpy.context.evaluated_depsgraph_get()
    ev = ob.evaluated_get(dg)
    me = ev.to_mesh()
    mw = ob.matrix_world.copy()
    V = np.array([np.array(mw @ v.co) for v in me.vertices])
    E = np.array([tuple(e.vertices) for e in me.edges], dtype=np.int64)
    F = [tuple(p.vertices) for p in me.polygons]
    ev.to_mesh_clear()
    return V, E, F


def rot_bone(rig, name, q_world):
    bpy.context.view_layer.update()
    pb = rig.pose.bones[name]
    pb.rotation_mode = "QUATERNION"
    bq = (rig.matrix_world @ pb.matrix).to_3x3().normalized().to_quaternion()
    pb.rotation_quaternion = (pb.rotation_quaternion @ (bq.inverted() @ q_world @ bq)).normalized()
    bpy.context.view_layer.update()


def aim_bone(rig, name, target):
    bpy.context.view_layer.update()
    pb = rig.pose.bones[name]
    h, t = rig.matrix_world @ pb.head, rig.matrix_world @ pb.tail
    rot_bone(rig, name, (t - h).normalized().rotation_difference((Vector(target) - h).normalized()))


def pose(rig):
    """Arms crossed on the chest, hands toward the far shoulders; legs brought together."""
    def P(n, end="head"):
        bpy.context.view_layer.update()
        pb = rig.pose.bones[n]
        return rig.matrix_world @ (pb.head if end == "head" else pb.tail)
    sl, sr = P("upperarm_l"), P("upperarm_r")
    sw = abs(sl.x - sr.x)
    ch = 0.5 * (sl + sr)
    for side, sg in (("l", 1.0), ("r", -1.0)):
        s = sl if side == "l" else sr
        ua = (P(f"lowerarm_{side}") - s).length
        # elbow: down along the ribs, a little out and forward
        aim_bone(rig, f"upperarm_{side}", (s.x + sg * 0.012, s.y - 0.035, s.z - ua))
        e = P(f"lowerarm_{side}")
        lift = 0.035 if side == "l" else 0.012          # the left wrist lies over the right
        aim_bone(rig, f"lowerarm_{side}", (ch.x - sg * 0.30 * sw, ch.y - 0.150 - lift, ch.z - 0.055 + (0.02 if side == "l" else 0.0)))
        d = (P(f"lowerarm_{side}", "tail") - e).normalized()
        hh = P(f"hand_{side}")
        aim_bone(rig, f"hand_{side}", hh + d * 0.08 + Vector((0, 0.02, 0)))
        knee, ank = P(f"calf_{side}"), P(f"foot_{side}")
        aim_bone(rig, f"thigh_{side}", (sg * 0.062, knee.y, knee.z))
        aim_bone(rig, f"calf_{side}", (sg * 0.050, ank.y, ank.z - 0.2))
    bpy.context.view_layer.update()


def hull2(P):
    P = sorted(set(map(tuple, np.round(P, 5))))
    if len(P) < 3:
        return np.array(P)
    def half(pts):
        h = []
        for p in pts:
            while len(h) >= 2 and (h[-1][0] - h[-2][0]) * (p[1] - h[-2][1]) - (h[-1][1] - h[-2][1]) * (p[0] - h[-2][0]) <= 0:
                h.pop()
            h.append(p)
        return h
    lo, up = half(P), half(P[::-1])
    return np.array(lo[:-1] + up[:-1])


def build_mummy():
    from bl_ext.user_default.mpfb.services.humanservice import HumanService
    from bl_ext.user_default.mpfb.services.rigservice import RigService
    bpy.ops.wm.read_factory_settings(use_empty=True)
    human = make_human()
    V0, _, _ = read_mesh(human)
    z0 = float(V0[:, 2].min())
    k = BODY_HEIGHT_M / (float(V0[:, 2].max()) - z0)
    rig = HumanService.add_builtin_rig(human, "game_engine", import_weights=True)
    RigService.refit_existing_armature(rig, human)
    pose(rig)
    V, E, F = read_mesh(human)
    V = (V - np.array([0, 0, z0])) * k
    V0 = (V0 - np.array([0, 0, z0])) * k
    z_top = float(V[:, 2].max())
    print(f"[mummy] scale {k:.4f}; posed body verts {len(V)} faces {len(F)}; height {z_top - V[:, 2].min():.3f}; "
          f"width {np.ptp(V[:, 0]):.3f} depth {np.ptp(V[:, 1]):.3f}")

    # ---- where the mask lies on him: fit its face to his face (it is the same MPFB face) ----
    head = V[V[:, 2] > z_top - 0.26]
    midl = head[(np.abs(head[:, 0]) < 0.008) & (head[:, 2] < z_top - 0.09)]
    nose = midl[np.argmin(midl[:, 1])]
    fit = None
    mask_bvh = None
    if os.path.exists(MASK_GLB):
        bpy.ops.import_scene.gltf(filepath=MASK_GLB)
        mo = [o for o in bpy.context.selected_objects if o.type == "MESH"][0]
        mw = mo.matrix_world
        Mb = np.array([np.array(mw @ v.co) for v in mo.data.vertices])
        Mk = np.stack([Mb[:, 0], -Mb[:, 2], Mb[:, 1]], axis=1)          # upright, minus the mask's centre
        mtris = [tuple(p.vertices) for p in mo.data.polygons]
        cen = Mk[(np.abs(Mk[:, 0]) < 0.008) & (np.abs(Mk[:, 2]) < 0.09)]
        ctr = nose - cen[np.argmin(cen[:, 1])]
        kd = KDTree(len(Mk))
        for i, p in enumerate(Mk):
            kd.insert(Vector(p), i)
        kd.balance()
        S = V[(np.linalg.norm(V - nose, axis=1) < 0.06) & (V[:, 1] < nose[1] + 0.05)]
        for _ in range(12):
            D = np.array([np.array(kd.find(Vector(p - ctr))[0]) - (p - ctr) for p in S])
            ctr = ctr - np.median(D, axis=0)
        res = float(np.median(np.linalg.norm(D, axis=1)))
        fit = {"ctr": [float(c) for c in ctr], "residual_m": res, "points": int(len(S))}
        with open(FIT_JSON, "w") as fh:
            json.dump(fit, fh, indent=2)
            fh.write("\n")
        mask_bvh = BVHTree.FromPolygons([Vector(p + ctr) for p in Mk], mtris)
        mask_low_y = float((Mk[:, 1] + ctr[1]).max())                   # the mask's back, upright (+y is the back)
        bpy.data.objects.remove(mo, do_unlink=True)
    else:
        with open(FIT_JSON) as fh:
            fit = json.load(fh)
        ctr = np.array(fit["ctr"])
        mask_low_y = None
    print(f"[mummy] mask fit: centre {np.round(ctr, 4).tolist()} residual {fit['residual_m'] * 1000:.2f} mm over {fit['points']} points")

    # ---- the wrap: rings along the body ----
    NT = 80
    z_lo, z_hi = float(V[:, 2].min()) + 0.004, z_top - 0.004
    zs = list(np.arange(z_lo, z_lo + 0.12, 0.015)) + list(np.linspace(z_lo + 0.12, z_hi - 0.12, 49)[:-1]) + list(np.arange(z_hi - 0.12, z_hi + 1e-6, 0.015))
    zs = np.array(sorted(set(np.round(zs, 5))))
    NR = len(zs)
    th = (np.arange(NT) + 0.5) / NT * 2 * math.pi          # 0 at the back (+y), pi at the front
    dirs = np.stack([np.sin(th), np.cos(th)], axis=1)
    z_ear_lo, hx_lim = z_top - 0.20, 0.084
    secs, cen = [], []
    for zc in zs:
        za, zb = V[E[:, 0], 2] - zc, V[E[:, 1], 2] - zc
        m = (za * zb <= 0) & (za != zb)
        t = za[m] / (za[m] - zb[m])
        P = (V[E[m, 0]] + t[:, None] * (V[E[m, 1]] - V[E[m, 0]]))[:, :2]
        if zc > z_ear_lo:
            P[:, 0] = np.clip(P[:, 0], -hx_lim, hx_lim)      # the ears lie flat under the wrap
        secs.append(P)
        cen.append(0.5 * (P.min(axis=0) + P.max(axis=0)))
    cen = np.array(cen)
    for _ in range(2):
        cen[1:-1] = 0.25 * cen[:-2] + 0.5 * cen[1:-1] + 0.25 * cen[2:]
    cen[:, 0] = 0.0
    R = np.zeros((NR, NT))
    for j, P in enumerate(secs):
        c = cen[j]
        H = hull2(P)
        a, b = H - c, np.roll(H, -1, axis=0) - c
        e = b - a
        den = dirs[:, None, 0] * e[None, :, 1] - dirs[:, None, 1] * e[None, :, 0]
        num = a[None, :, 0] * e[None, :, 1] - a[None, :, 1] * e[None, :, 0]
        sn = a[None, :, 0] * dirs[:, None, 1] - a[None, :, 1] * dirs[:, None, 0]
        with np.errstate(divide="ignore", invalid="ignore"):
            r = num / den
            s = sn / den
        ok = (r > 0) & (s >= -1e-6) & (s <= 1 + 1e-6) & (np.abs(den) > 1e-12)
        rh = np.where(ok, r, 1e9).min(axis=1)
        rh = np.where(rh > 1e8, np.linalg.norm(a, axis=1).max(), rh)
        q = P - c
        ang, rad = np.arctan2(q[:, 0], q[:, 1]) % (2 * math.pi), np.linalg.norm(q, axis=1)
        da = np.abs((ang[None, :] - th[:, None] + math.pi) % (2 * math.pi) - math.pi)
        rp = np.where(da < math.radians(5.0), rad[None, :], 0.0).max(axis=1)
        rp = np.where(rp <= 0, rh, np.maximum(rp, 0.6 * rh))
        R[j] = rh - 0.5 * (rh - rp)
    for _ in range(2):
        R = 0.25 * np.roll(R, 1, axis=1) + 0.5 * R + 0.25 * np.roll(R, -1, axis=1)
    for _ in range(3):                                   # padded, as a wrapped body is: ease the dips along its length
        R[9:-9] = 0.25 * R[8:-10] + 0.5 * R[9:-9] + 0.25 * R[10:-8]
    R[1:-1] = 0.2 * R[:-2] + 0.6 * R[1:-1] + 0.2 * R[2:]
    R += WRAP
    ring = np.zeros((NR, NT, 3))
    ring[:, :, 0] = cen[:, None, 0] + R * dirs[None, :, 0]
    ring[:, :, 1] = cen[:, None, 1] + R * dirs[None, :, 1]
    ring[:, :, 2] = zs[:, None]

    # ---- keep the wrap under the mask ----
    pushed, hits, margin = 0, 0, 9.0
    if mask_bvh is not None:
        y_front = float(V[:, 1].min()) - 1.0
        for j in range(NR):
            for i in range(NT):
                p = ring[j, i]
                hit = mask_bvh.ray_cast(Vector((p[0], y_front, p[2])), Vector((0, 1, 0)))
                if hit[0] is None:
                    continue
                hits += 1
                if p[1] < hit[0].y + 0.004:
                    ring[j, i, 1] = hit[0].y + 0.004
                    pushed += 1
                margin = min(margin, ring[j, i, 1] - hit[0].y)
        print(f"[mummy] under the mask: {hits} wrap vertices lie under it, {pushed} pushed back; least clearance {margin * 1000:.1f} mm")

    # ---- upright -> the model's frame: lies face-up (+y), head toward -z; origin at the cavity floor's centre ----
    dY, dZ = MASK_CENTRE[1] - MUMMY_ORIGIN[1], MASK_CENTRE[2] - MUMMY_ORIGIN[2]

    def lay(p):
        return (p[0] - ctr[0], -(p[1] - ctr[1]) + dY, -(p[2] - ctr[2]) + dZ)

    U0, U1, VB0, VB1 = 0.01, 0.99, 0.245, 0.995
    z_a, z_b = zs[-1] + 0.012, zs[0] - 0.012            # the two end points (crown, soles)
    L_tot = z_a - z_b
    verts, faces, uvs, smooth = [], [], [], []

    def uv(z, i):
        return (U0 + (U1 - U0) * (z_a - z) / L_tot, VB0 + (VB1 - VB0) * i / NT)

    for j in range(NR):
        for i in range(NT):
            verts.append(lay(ring[j, i]))
    for j in range(NR - 1):
        for i in range(NT):
            i2 = (i + 1) % NT
            faces.append((j * NT + i, j * NT + i2, (j + 1) * NT + i2, (j + 1) * NT + i))
            uvs.append([uv(zs[j], i), uv(zs[j], i + 1), uv(zs[j + 1], i + 1), uv(zs[j + 1], i)])
            smooth.append(True)
    for j, zc, sgn in ((NR - 1, z_a, 1), (0, z_b, -1)):
        c = ring[j].mean(axis=0)
        verts.append(lay((c[0], c[1], zc)))
        ci = len(verts) - 1
        for i in range(NT):
            i2 = (i + 1) % NT
            faces.append((j * NT + i, j * NT + i2, ci))
            uvs.append([uv(zs[j], i), uv(zs[j], i + 1), uv(zc, i + 0.5)])
            smooth.append(True)
    body = np.array(verts)
    # ---- the bier he lies on (the cavity's floor is lower than the mask's back) ----
    low = float(body[:, 1].min())
    if mask_low_y is not None:
        low = min(low, -(mask_low_y - ctr[1]) + dY)
    fit["bier_top_y"] = bier_top = low - 0.003
    bx, bz0, bz1 = 0.31, float(body[:, 2].min()) - 0.05, float(body[:, 2].max()) + 0.05
    b = len(verts)
    for y in (0.0, bier_top):
        verts += [(-bx, y, bz0), (bx, y, bz0), (bx, y, bz1), (-bx, y, bz1)]
    for quad, rect in (((4, 5, 6, 7), (0.01, 0.01, 0.60, 0.22)), ((0, 1, 5, 4), (0.62, 0.01, 0.80, 0.10)), ((2, 3, 7, 6), (0.81, 0.01, 0.99, 0.10)),
                       ((1, 2, 6, 5), (0.62, 0.12, 0.99, 0.17)), ((3, 0, 4, 7), (0.62, 0.18, 0.99, 0.23))):
        faces.append(tuple(b + q for q in quad))
        u0, v0, u1, v1 = rect
        uvs.append([(u0, v0), (u1, v0), (u1, v1), (u0, v1)])
        smooth.append(False)
    ob, tris = make_object("burial_mummy", verts, faces, uvs, smooth)
    allv = np.array(verts)
    size = allv.max(axis=0) - allv.min(axis=0)
    print(f"[mummy] tris {tris}; size x {size[0]:.3f} y {size[1]:.3f} z {size[2]:.3f}; bier top y {bier_top:.3f}; "
          f"head end z {allv[:, 2].min():.3f} foot end z {allv[:, 2].max():.3f}")
    # measures the painter needs: where the chest, arms and legs lie along the length
    sh = z_top - 0.185 * BODY_HEIGHT_M                   # the shoulders' height on the standing figure
    info = dict(L_tot=L_tot, s_sh=z_a - sh, U0=U0, U1=U1, VB0=VB0, VB1=VB1, r_nom=float(R[NR // 2:].mean()),
                r_chest=float(R[(zs > sh - 0.25) & (zs < sh)].mean()))
    return ob, tris, size, fit, info, dict(min=allv.min(axis=0).tolist(), max=allv.max(axis=0).tolist())


def paint_mummy(info, ao):
    yy, xx = np.mgrid[0:RES, 0:RES].astype(np.float32)
    U, Vv = (xx + 0.5) / RES, 1.0 - (yy + 0.5) / RES
    bodym = Vv > info["VB0"] - 0.004
    s = (U - info["U0"]) / (info["U1"] - info["U0"]) * info["L_tot"]                 # metres from the crown
    a = (Vv - info["VB0"]) / (info["VB1"] - info["VB0"]) * 2 * math.pi               # 0 back, pi front
    s_sh = info["s_sh"]
    leg = sstep(s_sh + 0.45, s_sh + 0.75, s)
    rr = info["r_chest"] * (1 - leg) + info["r_nom"] * 0.75 * leg
    t = (a - math.pi) * rr                                                            # metres round from the front line
    pxm_u = (info["U1"] - info["U0"]) * RES / info["L_tot"]
    pxm_v = (info["VB1"] - info["VB0"]) * RES / (2 * math.pi * rr)
    wob = (vnoise(xx, yy, 90.0, 3) - 0.5) * 0.012
    # under layer: turns round the body, each lapping the last
    w1 = 0.040
    q1 = (s + 0.07 * t + wob) / w1
    b1, f1 = np.floor(q1), q1 - np.floor(q1)
    # over layer: two families of slanting bands, woven, from the shoulders to the ankles
    w2 = 0.046
    qa, qb = (s + 0.85 * t + wob) / w2, (s - 0.85 * t - wob) / w2
    ia, ib = np.floor(qa), np.floor(qb)
    top_a = ((ia + ib) % 2) == 0
    f2 = np.where(top_a, qa - ia, qb - ib)
    id2 = np.where(top_a, ia * 2, ib * 2 + 1)
    loz = sstep(s_sh - 0.03, s_sh + 0.01, s) * (1 - sstep(info["L_tot"] - 0.17, info["L_tot"] - 0.13, s))
    use2 = loz > 0.5
    f = np.where(use2, f2, f1)
    bid = np.where(use2, id2 + 1000, b1)
    tone = 0.84 + 0.30 * hashf(bid, bid * 0 + 5, 11)
    shingle = np.where(f < 0.10, f / 0.10, 1.0 - 0.55 * (f - 0.10) / 0.90)             # sharp lap, then falls away
    H = 0.0016 * shingle + np.where(use2, 0.0012, 0.0)
    edge = np.clip(1.0 - f / 0.07, 0, 1)
    fray = vnoise(xx, yy, 5.0, 21)
    # threads: fine weave across each band
    wv = 0.5 + 0.5 * np.sin((s * pxm_u * 1.9) + 3.0 * np.sin(t * 310.0)) * np.sin(t * pxm_v * 1.7)
    H = H + 0.00018 * wv
    stain = np.clip((vnoise(xx, yy, 230.0, 31) * 0.6 + vnoise(xx, yy, 70.0, 32) * 0.4 - 0.50) * 2.2, 0, 1) * 0.55
    dust = vnoise(xx, yy, 18.0, 33)
    alb = LINEN[None, None, :] * (tone * (0.93 + 0.10 * wv) * (0.92 + 0.12 * dust))[:, :, None]
    alb = alb * (1 - 0.55 * stain[:, :, None]) + RESIN[None, None, :] * (0.55 * stain[:, :, None])
    alb = alb * (1.0 - 0.45 * edge * (0.6 + 0.4 * fray))[:, :, None]
    rough = 0.90 - 0.10 * stain + 0.04 * (dust - 0.5)
    metal = np.zeros_like(s)

    # ---- gilded bands and the pectoral, laid over the linen ----
    front = np.abs(t)
    s_p = s_sh + 0.335                                   # top edge of the pectoral, below the crossed arms
    d_long = np.where((s > s_p + 0.10) & (s < info["L_tot"] - 0.21), 0.021 - front, -1.0)
    d_cross = np.full_like(s, -1.0)
    crosses = [s_p + 0.20 + 0.215 * n for n in range(5)]
    for sc in crosses:
        d_cross = np.maximum(d_cross, np.where(front < 0.30 * (rr / info["r_chest"]) + 0.02, 0.018 - np.abs(s - sc), -1.0))
    ps, pt = (s - s_p) / 0.125, t / 0.125
    d_pec = np.where(ps > 0, (1.0 - np.sqrt(ps * ps + pt * pt)) * 0.125, -1.0)
    d_pec = np.minimum(d_pec, (s - s_p))
    d_gold = np.maximum(np.maximum(d_long, d_cross), d_pec)
    gw = sstep(-0.0008, 0.0008, d_gold)
    hammer = vnoise(xx, yy, 7.0, 41) * 0.6 + vnoise(xx, yy, 19.0, 42) * 0.4
    galb = GOLD[None, None, :] * (0.94 + 0.10 * hammer)[:, :, None]
    # inlay cells along the bands; rings of stone in the pectoral
    along = np.where(d_long >= d_cross, s, t)
    cell = np.floor(along / 0.024)
    cf = along / 0.024 - cell
    inl = (np.maximum(d_long, d_cross) > 0.0065) & (cf > 0.14) & (cf < 0.86) & (d_pec < 0)
    which = (cell % 4).astype(np.int32)
    pr = np.sqrt(ps * ps + pt * pt)
    ring_i = np.floor(pr / 0.2)
    pang = np.floor((np.arctan2(pt, ps) + math.pi) / (math.pi / 14))
    pinl = (d_pec > 0.006) & ((pr / 0.2 - ring_i) > 0.16) & (ring_i >= 1) & (ring_i <= 4) & (((np.arctan2(pt, ps) + math.pi) / (math.pi / 14) - pang) > 0.12)
    pwhich = ((ring_i + pang) % 3).astype(np.int32)
    stone = np.zeros(s.shape + (3,), dtype=np.float32)
    sm = np.zeros_like(s)
    for n, col in enumerate((LAPIS, TURQ, CARN, LAPIS)):
        m_ = inl & (which == n)
        stone[m_] = col
        sm[m_] = 1.0
    for n, col in enumerate((LAPIS, CARN, TURQ)):
        m_ = pinl & (pwhich == n)
        stone[m_] = col
        sm[m_] = 1.0
    stone *= (0.86 + 0.22 * vnoise(xx, yy, 9.0, 51))[:, :, None]
    galb = galb * (1 - sm[:, :, None]) + stone * sm[:, :, None]
    gw3 = gw[:, :, None]
    alb = alb * (1 - gw3) + galb * gw3
    H = H * (1 - gw) + gw * (0.0042 + 0.0009 * sstep(0.0, 0.004, d_gold) + 0.00025 * hammer - 0.0010 * sm)
    rough = rough * (1 - gw) + gw * np.where(sm > 0, 0.30, 0.26 + 0.16 * hammer)
    metal = gw * (1 - sm)
    # linen darkens just beside the gold (shade and grime)
    near = np.clip(1.0 - np.abs(d_gold) / 0.006, 0, 1) * (1 - gw)
    alb *= (1 - 0.35 * near)[:, :, None]

    # ---- the bier: gilded wood, lapis bars ----
    bm_ = ~bodym
    bars = (np.floor(xx / 26.0) % 3 == 0) & (np.abs((yy % 128.0) - 64.0) < 46.0) & (U > 0.61)   # the sides only; the top is plain
    balb = np.where(bars[:, :, None], (LAPIS * 0.8)[None, None, :], GOLD[None, None, :] * (0.80 + 0.12 * hammer)[:, :, None])
    alb = np.where(bm_[:, :, None], balb, alb)
    H = np.where(bm_, np.where(bars, 0.0, 0.0012) + 0.0002 * hammer, H)
    rough = np.where(bm_, np.where(bars, 0.34, 0.30 + 0.12 * hammer), rough)
    metal = np.where(bm_, np.where(bars, 0.0, 1.0), metal)

    nrm = normal_from(H, float(pxm_u), float(np.mean(pxm_v)))
    cav = np.clip(1.0 - 0.30 * edge * (1 - gw), 0, 1)
    occ = np.clip(ao, 0, 1)
    grime = np.clip((0.82 - occ) * 1.4, 0, 1) * (0.6 + 0.4 * dust)
    alb = alb * (1 - 0.45 * grime[:, :, None]) + PATINA[None, None, :] * (0.45 * grime[:, :, None])
    orm = np.stack([np.clip(occ * cav, 0, 1), np.clip(rough, 0.2, 1.0), np.clip(metal, 0, 1)], axis=2)
    return np.clip(alb, 0, 1), nrm, orm


# =====================================================================================================
# 2. The two offering mounds
# =====================================================================================================
PROFILES = {
    "amphora": [(0.26, 0.0), (0.50, 0.06), (0.92, 0.27), (1.0, 0.43), (0.88, 0.60), (0.48, 0.76), (0.30, 0.84), (0.33, 0.93), (0.52, 1.0), (0.40, 1.0), (0.02, 0.90)],
    "vase": [(0.42, 0.0), (0.78, 0.18), (1.0, 0.46), (0.74, 0.72), (0.48, 0.88), (0.76, 1.0), (0.62, 1.0), (0.02, 0.86)],
    "chalice": [(0.72, 0.0), (0.66, 0.04), (0.16, 0.10), (0.12, 0.42), (0.24, 0.47), (0.12, 0.52), (0.58, 0.68), (0.94, 0.88), (1.0, 1.0), (0.90, 1.0), (0.02, 0.70)],
    "bowl": [(0.34, 0.0), (0.40, 0.06), (0.80, 0.52), (1.0, 1.0), (0.92, 1.0), (0.30, 0.26), (0.02, 0.20)],
    "stand": [(0.95, 0.0), (0.85, 0.03), (0.22, 0.08), (0.16, 0.50), (0.28, 0.54), (0.16, 0.58), (0.20, 0.90), (1.0, 0.97), (1.0, 1.0), (0.02, 0.96)],
}
R_MOUND = ((0.005, 0.695, 0.295, 0.995), (0.305, 0.695, 0.595, 0.995))
R_COIN = (0.615, 0.895, 0.715, 0.995)
R_CHEST = [(0.725 + 0.14 * (n % 2), 0.705 + 0.15 * (n // 2), 0.725 + 0.14 * (n % 2) + 0.13, 0.705 + 0.15 * (n // 2) + 0.14) for n in range(4)]
LATHE_COLS, LATHE_V = 12, ((0.35, 0.69), (0.005, 0.345))


def build_piles():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    rng = np.random.default_rng(88)
    verts, faces, uvs, smooth = [], [], [], []
    cells = []                                   # what the painter needs: (kind, rect, variant)
    SEG = 14

    def lathe(kind, pos, hgt, rad, tilt, yaw, rect):
        prof = PROFILES[kind]
        ax = Quaternion((math.cos(yaw), 0, math.sin(yaw)), tilt)
        base = len(verts)
        for r_, h_ in prof:
            for i in range(SEG):
                a_ = 2 * math.pi * i / SEG
                p = ax @ Vector((rad * r_ * math.cos(a_), hgt * h_, rad * r_ * math.sin(a_)))
                verts.append((pos[0] + p.x, pos[1] + p.y, pos[2] + p.z))
        u0, v0, u1, v1 = rect
        for j in range(len(prof) - 1):
            for i in range(SEG):
                i2 = (i + 1) % SEG
                faces.append((base + j * SEG + i, base + j * SEG + i2, base + (j + 1) * SEG + i2, base + (j + 1) * SEG + i))
                fu = lambda ii, jj: (u0 + (u1 - u0) * ii / SEG, v0 + (v1 - v0) * jj / (len(prof) - 1))
                uvs.append([fu(i, j), fu(i + 1, j), fu(i + 1, j + 1), fu(i, j + 1)])
                smooth.append(True)
        cells.append((kind, rect, len(cells)))

    def chest(pos, size, yaw, rect):
        w, h, d = size
        c, s_ = math.cos(yaw), math.sin(yaw)

        def P(x, y, z):
            return (pos[0] + c * x + s_ * z, pos[1] + y, pos[2] - s_ * x + c * z)
        u0, v0, u1, v1 = rect
        du, dv = (u1 - u0) / 3, (v1 - v0) / 2
        sub = lambda n: (u0 + du * (n % 3) + 0.002, v0 + dv * (n // 3) + 0.002, u0 + du * (n % 3 + 1) - 0.002, v0 + dv * (n // 3 + 1) - 0.002)

        def quad(pts, r):
            b = len(verts)
            verts.extend(pts)
            faces.append((b, b + 1, b + 2, b + 3))
            uvs.append([(r[0], r[1]), (r[2], r[1]), (r[2], r[3]), (r[0], r[3])])
            smooth.append(False)
        hx_, hz_ = w / 2, d / 2
        quad([P(-hx_, 0, hz_), P(hx_, 0, hz_), P(hx_, h, hz_), P(-hx_, h, hz_)], sub(0))
        quad([P(hx_, 0, -hz_), P(-hx_, 0, -hz_), P(-hx_, h, -hz_), P(hx_, h, -hz_)], sub(1))
        quad([P(hx_, 0, hz_), P(hx_, 0, -hz_), P(hx_, h, -hz_), P(hx_, h, hz_)], sub(2))
        quad([P(-hx_, 0, -hz_), P(-hx_, 0, hz_), P(-hx_, h, hz_), P(-hx_, h, -hz_)], sub(3))
        # arched lid along x
        n = 6
        r4, r5 = sub(4), sub(5)
        arc = [(hz_ * math.cos(math.pi * i / n), h + 0.42 * hz_ * math.sin(math.pi * i / n)) for i in range(n + 1)]
        for i in range(n):
            (za, ya), (zb, yb) = arc[i], arc[i + 1]
            b = len(verts)
            verts.extend([P(-hx_, ya, za), P(hx_, ya, za), P(hx_, yb, zb), P(-hx_, yb, zb)])
            faces.append((b, b + 1, b + 2, b + 3))
            fa, fb = i / n, (i + 1) / n
            uvs.append([(r4[0], r4[1] + (r4[3] - r4[1]) * fa), (r4[2], r4[1] + (r4[3] - r4[1]) * fa),
                        (r4[2], r4[1] + (r4[3] - r4[1]) * fb), (r4[0], r4[1] + (r4[3] - r4[1]) * fb)])
            smooth.append(True)
        for sx in (-hx_, hx_):
            b = len(verts)
            verts.extend([P(sx, y_, z_) for z_, y_ in arc])
            faces.append(tuple(range(b, b + n + 1)))
            uvs.append([(r5[0] + (r5[2] - r5[0]) * (0.5 + 0.5 * z_ / hz_), r5[1] + (r5[3] - r5[1]) * (y_ - h) / (0.42 * hz_ + 1e-6)) for z_, y_ in arc])
            smooth.append(False)

    lathe_n = 0
    for mi, (hx0, hz0) in enumerate(HEAPS):
        sgn = 1.0 if hx0 > 0 else -1.0
        mx, mz = sgn * 2.44 - PILES_ORIGIN[0], hz0 - PILES_ORIGIN[2]       # the mound's centre, in the model's frame
        ax_, az_, mh = 0.50, 0.66, 0.30                                     # half-widths across and along, and height

        def mound_h(x, z):
            rho = math.hypot((x - mx) / ax_, (z - mz) / az_)
            return mh * max(0.0, 1.0 - rho * rho) ** 0.75
        NRr, NS = 9, 36
        base = len(verts)
        u0, v0, u1, v1 = R_MOUND[mi]
        muv = lambda x, z: (u0 + (u1 - u0) * (0.5 + 0.5 * (x - mx) / (ax_ * 1.05)), v0 + (v1 - v0) * (0.5 + 0.5 * (z - mz) / (az_ * 1.05)))
        ph = rng.uniform(0, 6.28, 4)
        for j in range(NRr + 1):
            rho = 1.0 - (1.0 - j / NRr) ** 1.3
            for i in range(NS):
                a_ = 2 * math.pi * i / NS
                bump = 1.0 + 0.10 * math.sin(3 * a_ + ph[0]) + 0.06 * math.sin(7 * a_ + ph[1])
                x, z = mx + ax_ * rho * bump * math.cos(a_), mz + az_ * rho * bump * math.sin(a_)
                y = mh * max(0.0, 1.0 - rho * rho) ** 0.75 * (1.0 + 0.16 * math.sin(5 * a_ + 9 * rho + ph[2]) * rho) if j < NRr else 0.0
                verts.append((x, y, z))
        for j in range(NRr):
            for i in range(NS):
                i2 = (i + 1) % NS
                q = (base + j * NS + i, base + j * NS + i2, base + (j + 1) * NS + i2, base + (j + 1) * NS + i)
                faces.append(q)
                uvs.append([muv(verts[k_][0], verts[k_][2]) for k_ in q])
                smooth.append(True)

        def cell_rect():
            nonlocal lathe_n
            row, col = lathe_n // LATHE_COLS, lathe_n % LATHE_COLS
            lathe_n += 1
            v0_, v1_ = LATHE_V[row]
            return (col / LATHE_COLS + 0.003, v0_, (col + 1) / LATHE_COLS - 0.003, v1_)
        # tall vessels stand toward the wall, lower things toward the dais (as in SR2 10)
        plan = [("amphora", 0.30, -0.36, 0.62, 0.17), ("amphora", 0.26, 0.20, 0.70, 0.19), ("amphora", 0.10, 0.48, 0.52, 0.15),
                ("vase", 0.02, -0.14, 0.44, 0.14), ("vase", -0.22, 0.30, 0.38, 0.12), ("vase", 0.34, -0.02, 0.40, 0.13),
                ("chalice", -0.16, -0.40, 0.26, 0.075), ("chalice", -0.30, 0.02, 0.24, 0.07),
                ("bowl", -0.36, -0.22, 0.10, 0.17), ("bowl", -0.08, 0.14, 0.09, 0.15), ("bowl", -0.38, 0.40, 0.10, 0.16),
                ("stand", 0.40, 0.42, 0.86, 0.10)]
        for kind, ox, oz, hgt, rad in plan:
            x, z = mx + sgn * ox + rng.uniform(-0.02, 0.02), mz + oz + rng.uniform(-0.02, 0.02)
            tilt = rng.uniform(-0.16, 0.16) if kind != "stand" else rng.uniform(-0.03, 0.03)
            if kind == "chalice" and rng.uniform() < 0.5:
                tilt = 1.35                                              # one lies on its side
            y = mound_h(x, z) - 0.035 + (rad * 0.5 if abs(tilt) > 1 else 0.0)
            lathe(kind, (x, y, z), hgt * rng.uniform(0.94, 1.06), rad, tilt, rng.uniform(0, 6.28), cell_rect())
        chest((mx + sgn * 0.12, mound_h(mx + sgn * 0.12, mz - 0.60) * 0.3, mz - 0.60), (0.52, 0.30, 0.36), sgn * 0.20, R_CHEST[mi * 2])
        chest((mx - sgn * 0.02, mound_h(mx, mz + 0.16) - 0.03, mz + 0.30), (0.34, 0.19, 0.24), -sgn * 0.5, R_CHEST[mi * 2 + 1])
        cells.append(("chest", R_CHEST[mi * 2], 0))
        cells.append(("chest", R_CHEST[mi * 2 + 1], 1))
        # coins spilled round the foot of the mound and on its slopes
        for _ in range(42):
            a_ = rng.uniform(0, 6.28)
            rho = rng.uniform(0.55, 1.22)
            x, z = mx + ax_ * rho * math.cos(a_), mz + az_ * rho * math.sin(a_)
            if abs(x + PILES_ORIGIN[0]) < 0.5 * DAIS_SIZE[0] + 0.03:
                continue
            y = mound_h(x, z) + 0.004
            rc = rng.uniform(0.016, 0.022)
            tq = Quaternion((math.cos(a_), 0, math.sin(a_)), rng.uniform(-0.3, 0.3) + (0.45 if rho < 1 else 0.0))
            b = len(verts)
            cu = []
            for i in range(8):
                an = 2 * math.pi * i / 8
                p = tq @ Vector((rc * math.cos(an), 0, rc * math.sin(an)))
                verts.append((x + p.x, y + p.y + 0.004, z + p.z))
                cu.append((0.5 * (R_COIN[0] + R_COIN[2]) + 0.46 * (R_COIN[2] - R_COIN[0]) * math.cos(an),
                           0.5 * (R_COIN[1] + R_COIN[3]) + 0.46 * (R_COIN[3] - R_COIN[1]) * math.sin(an)))
            faces.append(tuple(range(b, b + 8)))
            uvs.append(cu)
            smooth.append(False)
    ob, tris = make_object("burial_treasure_piles", verts, faces, uvs, smooth)
    # coins must face up
    allv = np.array(verts)
    lo, hi = allv.min(axis=0), allv.max(axis=0)
    per = []
    for sgn in (-1, 1):
        m = allv[allv[:, 0] * sgn > 0]
        per.append(dict(min=m.min(axis=0).round(4).tolist(), max=m.max(axis=0).round(4).tolist()))
    print(f"[mummy] piles tris {tris}; bounds {lo.round(3).tolist()} .. {hi.round(3).tolist()}")
    return ob, tris, hi - lo, cells, per


def paint_piles(cells, ao):
    yy, xx = np.mgrid[0:RES, 0:RES].astype(np.float32)
    U, Vv = (xx + 0.5) / RES, 1.0 - (yy + 0.5) / RES
    hammer = vnoise(xx, yy, 6.0, 61) * 0.55 + vnoise(xx, yy, 15.0, 62) * 0.45
    lowf = vnoise(xx, yy, 120.0, 63)
    alb = GOLD[None, None, :] * (0.92 + 0.12 * hammer + 0.05 * (lowf - 0.5))[:, :, None]
    H = 0.0004 * hammer
    rough = 0.24 + 0.18 * hammer
    metal = np.ones_like(U)
    cav = np.ones_like(U)

    def put(m, col, r_, me_):
        nonlocal alb, rough, metal
        alb = np.where(m[:, :, None], np.asarray(col, dtype=np.float32)[None, None, :] * (0.88 + 0.2 * hammer)[:, :, None], alb)
        rough = np.where(m, r_, rough)
        metal = np.where(m, me_, metal)

    # mounds: coins lying every way, a few stones among them
    for rect in R_MOUND:
        m = (U >= rect[0]) & (U <= rect[2]) & (Vv >= rect[1]) & (Vv <= rect[3])
        d, idx = worley(xx, yy, 15.0, 71)
        disc = d < 0.46
        rim = disc & (d > 0.36)
        H = np.where(m, np.where(disc, 0.0022 + 0.0018 * idx + np.where(rim, 0.0006, 0.0), 0.0), H)
        gap = np.clip((d - 0.44) / 0.2, 0, 1)
        alb = np.where(m[:, :, None], alb * (1.0 - 0.72 * gap)[:, :, None] * (0.84 + 0.30 * idx)[:, :, None], alb)
        cav = np.where(m, 1.0 - 0.6 * gap, cav)
        rough = np.where(m, rough + 0.25 * gap, rough)
        for n, col in enumerate((LAPIS, CARN, TURQ)):
            put(m & disc & (d < 0.34) & (idx > 0.955 + 0.015 * n) & (idx <= 0.97 + 0.015 * n), col, 0.28, 0.0)
    # loose coin
    cu, cv = (U - 0.5 * (R_COIN[0] + R_COIN[2])) / (R_COIN[2] - R_COIN[0]), (Vv - 0.5 * (R_COIN[1] + R_COIN[3])) / (R_COIN[3] - R_COIN[1])
    cr = np.hypot(cu, cv)
    cm = cr < 0.5
    H = np.where(cm, 0.0006 * ((cr > 0.36) | (cr < 0.16)), H)
    # lathed vessels: engraved rings, a band of stones, fluting
    for kind, rect, n in cells:
        m = (U >= rect[0]) & (U <= rect[2]) & (Vv >= rect[1]) & (Vv <= rect[3])
        lu, lv = (U - rect[0]) / (rect[2] - rect[0]), (Vv - rect[1]) / (rect[3] - rect[1])
        if kind == "chest":
            su, sv = (lu * 3) % 1.0, (lv * 2) % 1.0
            edge = np.minimum(np.minimum(su, 1 - su), np.minimum(sv, 1 - sv))
            panel = edge > 0.13
            put(m & panel, EBONY if n == 0 else LAPIS * 0.75, 0.55, 0.0)
            studs = (np.hypot((su * 6) % 1.0 - 0.5, (sv * 4) % 1.0 - 0.5) < 0.20) & panel & (edge > 0.18)
            put(m & studs, GOLD, 0.28, 1.0)
            jw = np.hypot((su - 0.5) * 1.5, sv - 0.5)
            put(m & (jw < 0.15), CARN if n == 0 else TURQ, 0.25, 0.0)
            put(m & (jw >= 0.15) & (jw < 0.19), GOLD, 0.26, 1.0)
            H = np.where(m, np.where(panel, 0.0, 0.003) + np.where(studs, 0.002, 0.0) + np.where(jw < 0.19, 0.003 * np.sqrt(np.clip(1 - (jw / 0.19) ** 2, 0, 1)), 0.0), H)
            cav = np.where(m, 1.0 - 0.35 * np.clip(1 - np.abs(edge - 0.13) / 0.03, 0, 1), cav)
            continue
        var = n % 3
        rings = np.zeros_like(U, dtype=bool)
        for rv in (0.08, 0.30, 0.52, 0.62, 0.90):
            rings |= np.abs(lv - rv) < 0.006
        band = (lv > 0.535) & (lv < 0.605) if kind in ("amphora", "vase") else (lv > 0.86) & (lv < 0.90)
        seg = (lu * 14) % 1.0
        stones = band & (seg > 0.16) & (seg < 0.84)
        wi = (np.floor(lu * 14) % 3).astype(np.int32)
        for k_, col in enumerate((LAPIS, TURQ, CARN)):
            put(m & stones & (wi == (k_ + n) % 3), col, 0.28, 0.0)
        flute = (0.5 + 0.5 * np.cos(lu * 2 * math.pi * 14)) * ((lv > 0.10) & (lv < 0.29)) if var != 1 else 0.0
        H = np.where(m, H + 0.0012 * flute - np.where(rings, 0.0012, 0.0) - np.where(stones, 0.0008, 0.0), H)
        cav = np.where(m & rings, 0.55, cav)
        tint = (1.0, 0.93, 0.80) if var == 2 else (1.0, 1.0, 1.0)      # some are redder gold
        alb = np.where((m & (metal > 0.5))[:, :, None], alb * np.array(tint, dtype=np.float32)[None, None, :], alb)
    nrm = normal_from(H, 900.0, 900.0)
    occ = np.clip(ao, 0, 1)
    grime = np.clip((0.80 - occ) * 1.5 + (1 - cav) * 0.7, 0, 1) * 0.6
    alb = alb * (1 - grime[:, :, None]) + PATINA[None, None, :] * grime[:, :, None]
    orm = np.stack([np.clip(occ * (0.55 + 0.45 * cav), 0, 1), np.clip(rough, 0.22, 0.9), np.clip(metal, 0, 1)], axis=2)
    return np.clip(alb, 0, 1), nrm, orm


# =====================================================================================================
def main():
    what = sys.argv[sys.argv.index("--") + 1] if "--" in sys.argv and len(sys.argv) > sys.argv.index("--") + 1 else "all"
    os.makedirs(OUT, exist_ok=True)
    mpath = os.path.join(OUT, "manifest.json")
    manifest = json.load(open(mpath)) if os.path.exists(mpath) else {}
    manifest.update({"id": "burial_mummy_props", "state": "in work", "mapSize": RES, "emissive": False,
                     "source": "MPFB v2.0.18 CC0 base mesh and rig (the body under the wrap); all else made by pipeline/blender/mummy/build_mummy.py"})
    assets = manifest.setdefault("assets", {})
    if what in ("mummy", "all"):
        ob, tris, size, fit, info, bounds = build_mummy()
        alb, nrm, orm = paint_mummy(info, bake_ao(ob))
        for name, arr, step in (("mummy_albedo.png", alb, 1), ("mummy_normal.png", nrm, 1), ("mummy_orm.png", orm, 2)):
            write_png(os.path.join(OUT, name), arr, step)
        export(ob, "mummy.glb")
        assets["mummy"] = {"model": "mummy.glb", "maps": ["mummy_albedo.png", "mummy_normal.png", "mummy_orm.png"], "triangles": tris,
                           "drawCalls": 1, "materials": 1, "originWorld": list(MUMMY_ORIGIN),
                           "orientation": "lies face-up (+y), head toward -z, feet toward +z (the door); origin at the centre of the sarcophagus cavity's floor",
                           "bounds": {k: [round(float(c), 4) for c in v] for k, v in bounds.items()},
                           "maskFit": {"centreUpright": [round(c, 5) for c in fit["ctr"]], "residualM": round(fit["residual_m"], 6),
                                       "bierTopY": round(fit["bier_top_y"], 4)}}
    if what in ("piles", "all"):
        ob, tris, size, cells, per = build_piles()
        alb, nrm, orm = paint_piles(cells, bake_ao(ob))
        for name, arr, step in (("treasure_piles_albedo.png", alb, 1), ("treasure_piles_normal.png", nrm, 1), ("treasure_piles_orm.png", orm, 2)):
            write_png(os.path.join(OUT, name), arr, step)
        export(ob, "treasure_piles.glb")
        assets["treasure_piles"] = {"model": "treasure_piles.glb", "maps": ["treasure_piles_albedo.png", "treasure_piles_normal.png", "treasure_piles_orm.png"],
                                    "triangles": tris, "drawCalls": 1, "materials": 1, "originWorld": list(PILES_ORIGIN),
                                    "orientation": "world axes; origin on the chamber floor under the dais platform's centre",
                                    "mounds": per}
    files, total = {}, 0
    for a_ in assets.values():
        for name in [a_["model"]] + a_["maps"]:
            p = os.path.join(OUT, name)
            files[name] = {"bytes": os.path.getsize(p), "sha256": sha256(p)}
            total += files[name]["bytes"]
    manifest["files"], manifest["totalBytes"] = files, total
    with open(mpath, "w") as fh:
        json.dump(manifest, fh, indent=2)
        fh.write("\n")
    print("[mummy] MANIFEST " + json.dumps(manifest))


if __name__ == "__main__":
    main()
