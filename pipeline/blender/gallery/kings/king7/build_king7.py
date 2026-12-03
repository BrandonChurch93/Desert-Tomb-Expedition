"""King 7 (gallery, right 1) from MPFB v2.0.18's bundled CC0 base, shaped and posed by script.

Sheet: key T-E in config/showcase.json, the third figure from the left
("skull cap with a horned ring, two crossed blades, robe of dark red drops").
All target numbers come from sheet_measure.json (made by measure_sheet.py) and world/layout.json.

Run (from the repo root):
  .tools/blender-4.5.17-linux-x64/blender -b --python pipeline/blender/gallery/kings/king7/build_king7.py
Writes (git-ignored): out/work/king7/king7.blend, out/work/king7/geom.npz, out/work/king7/built_landmarks.json

King-local frame while building: the figure faces -Y, +X is its left, +Z is up, z = 0 at the soles.
At the end the figure is turned to face -X (the aisle) and moved to its place on the plinth.
"""
import json
import math
import os
import sys

import bmesh
import bpy
import numpy as np
from mathutils import Matrix, Quaternion, Vector
from mathutils.bvhtree import BVHTree

HERE = os.path.dirname(os.path.abspath(__file__))
GALLERY_DIR = os.path.abspath(os.path.join(HERE, "..", ".."))
if GALLERY_DIR not in sys.path:
    sys.path.insert(0, GALLERY_DIR)
from common import REPO_ROOT, clear_scene, ensure_collection, find_solid, load_gallery_layout, make_object_from_bmesh, three_to_blender  # noqa: E402

OUT = os.path.join(REPO_ROOT, "out", "work", "king7")
os.makedirs(OUT, exist_ok=True)
SHEET = json.load(open(os.path.join(HERE, "sheet_measure.json")))
TH = SHEET["heights_frac_H"]
TW = SHEET["widths_frac_H"]
OUTLINE = SHEET["outline_frac_H"]

MAT_GOLD, MAT_ROBE, MAT_RED, MAT_BLACK = 0, 1, 2, 3
MAT_NAMES = ("king7_gold", "king7_robe", "king7_red", "king7_black")

# ---- numbers set by hand against the table (each is printed back, sheet against built) ----
SB = 2.02            # body scale: MPFB units to metres (shoulder width)
SH_TOP = 0.948       # skull top as a fraction of H (the cap's dome lies over it)
HEAD_X = 1.06        # extra width of the head (temples)
BLADE_TILT = math.radians(15.0)
SHOULDER_TOP_OVER_JOINT = 0.025


def outline_half(f, win=0.03):
    """Half width of the sheet's outline at height f (fraction of H): mean of both sides, smoothed over +-win."""
    rows = [r for r in OUTLINE if abs(r[0] - f) <= win] or [min(OUTLINE, key=lambda r: abs(r[0] - f))]
    return sum(0.5 * (abs(r[1]) + abs(r[2])) for r in rows) / len(rows)


# ------------------------------------------------------------------ small mesh helpers
def loft(bm, rings, mat=0, cap_bottom=False, cap_top=False, closed=True):
    vr = [[bm.verts.new(Vector(p)) for p in ring] for ring in rings]
    n = len(vr[0])
    faces = []
    for a, b in zip(vr, vr[1:]):
        rng = range(n) if closed else range(n - 1)
        for i in rng:
            j = (i + 1) % n
            f = bm.faces.new((a[i], a[j], b[j], b[i]))
            f.material_index = mat
            faces.append(f)
    if cap_bottom:
        f = bm.faces.new(list(reversed(vr[0])))
        f.material_index = mat
    if cap_top:
        f = bm.faces.new(vr[-1])
        f.material_index = mat
    return vr, faces


def ellipsoid(bm, c, r, u=12, v=8, mat=0):
    rings = []
    for iv in range(1, v):
        phi = math.pi * iv / v - 0.5 * math.pi
        cp, sp = math.cos(phi), math.sin(phi)
        rings.append([Vector((c[0] + r[0] * cp * math.cos(2 * math.pi * iu / u), c[1] + r[1] * cp * math.sin(2 * math.pi * iu / u), c[2] + r[2] * sp)) for iu in range(u)])
    loft(bm, rings, mat=mat, cap_bottom=True, cap_top=True)


def tube(bm, pts, radii, segs=8, mat=0):
    """A closed tube along a list of points (round sections, capped)."""
    rings = []
    for i, p in enumerate(pts):
        p = Vector(p)
        d = (Vector(pts[min(i + 1, len(pts) - 1)]) - Vector(pts[max(i - 1, 0)])).normalized()
        ref = Vector((0, 1, 0)) if abs(d.y) < 0.9 else Vector((1, 0, 0))
        xa = d.cross(ref).normalized()
        ya = d.cross(xa).normalized()
        rings.append([p + (xa * math.cos(2 * math.pi * k / segs) + ya * math.sin(2 * math.pi * k / segs)) * radii[i] for k in range(segs)])
    loft(bm, rings, mat=mat, cap_bottom=True, cap_top=True)


def rot_bone_world(rig, name, q):
    bpy.context.view_layer.update()
    pb = rig.pose.bones[name]
    pb.rotation_mode = "QUATERNION"
    bq = (rig.matrix_world @ pb.matrix).to_3x3().normalized().to_quaternion()
    pb.rotation_quaternion = (pb.rotation_quaternion @ (bq.inverted() @ q @ bq)).normalized()
    bpy.context.view_layer.update()


def bone_pts(rig, name):
    pb = rig.pose.bones[name]
    return rig.matrix_world @ pb.head, rig.matrix_world @ pb.tail


def aim_and_reach(rig, name, target):
    """Turn a bone at its head toward target and scale it so that its tail lands on target."""
    h, t = bone_pts(rig, name)
    q = (t - h).normalized().rotation_difference((Vector(target) - h).normalized())
    rot_bone_world(rig, name, q)
    h, t = bone_pts(rig, name)
    s = (Vector(target) - h).length / max(1e-6, (t - h).length)
    pb = rig.pose.bones[name]
    pb.scale = pb.scale * s
    bpy.context.view_layer.update()
    return s


# ------------------------------------------------------------------ the human base
def shape_human(basemesh):
    from bl_ext.user_default.mpfb.entities.objectproperties import HumanObjectProperties
    from bl_ext.user_default.mpfb.services.locationservice import LocationService
    from bl_ext.user_default.mpfb.services.targetservice import TargetService

    for k, v in (("gender", 1.0), ("age", 0.78), ("muscle", 0.62), ("weight", 0.30), ("proportions", 0.5), ("height", 0.5),
                 ("african", 0.34), ("caucasian", 0.33), ("asian", 0.33)):
        HumanObjectProperties.set_value(k, v, entity_reference=basemesh)
    TargetService.reapply_macro_details(basemesh)
    tdir = LocationService.get_mpfb_data("targets")
    # A gaunt, long, older face as the sheet has it (generic, likeness of no real person).
    sym = [
        ("cheek/%s-cheek-volume-decr", 0.75), ("cheek/%s-cheek-bones-incr", 0.70), ("cheek/%s-cheek-inner-decr", 0.40),
        ("ears/%s-ear-scale-incr", 0.55), ("ears/%s-ear-wing-incr", 0.60), ("ears/%s-ear-scale-vert-incr", 0.35),
        ("eyes/%s-eye-height2-decr", 0.80), ("eyes/%s-eye-height1-decr", 0.40), ("eyes/%s-eye-height3-decr", 0.50),
        ("eyes/%s-eye-push1-in", 0.35), ("eyes/%s-eye-eyefold-down", 0.45), ("eyes/%s-eye-bag-incr", 0.45),
        ("eyes/%s-eye-scale-incr", 0.25),
    ]
    one = [
        ("head/head-rectangular", 0.55), ("head/head-age-incr", 0.60), ("head/head-fat-decr", 0.45), ("head/head-scale-vert-incr", 0.25),
        ("forehead/forehead-temple-decr", 0.30), ("eyebrows/eyebrows-trans-forward", 0.55), ("eyebrows/eyebrows-trans-down", 0.40),
        ("nose/nose-scale-vert-incr", 0.30), ("nose/nose-width2-incr", 0.25), ("nose/nose-bridge-height-incr", 0.30), ("nose/nose-hump-incr", 0.15),
        ("mouth/mouth-scale-horiz-incr", 0.45), ("mouth/mouth-scale-vert-decr", 0.35), ("mouth/mouth-angles-down", 0.55),
        ("mouth/mouth-lowerlip-volume-decr", 0.30), ("mouth/mouth-upperlip-volume-decr", 0.40), ("mouth/mouth-philtrum-volume-incr", 0.3),
        ("chin/chin-width-incr", 0.45), ("chin/chin-height-incr", 0.30), ("chin/chin-bones-incr", 0.40), ("chin/chin-prominent-incr", 0.20),
        ("neck/neck-scale-vert-incr", 0.50), ("neck/neck-double-decr", 0.50),
        ("torso/torso-scale-horiz-incr", 0.25), ("torso/torso-vshape-incr", 0.3),
    ]
    todo = [(p % s, w) for p, w in sym for s in ("l", "r")] + one
    n = 0
    for rel, w in todo:
        fp = os.path.join(tdir, rel + ".target.gz")
        if os.path.exists(fp):
            TargetService.load_target(basemesh, fp, weight=w)
            n += 1
    print(f"[king7] targets applied {n}/{len(todo)}")


def pose(rig, P):
    """Arms crossed at the wrists in front of the chest; each fist closed round a handle.

    P holds target points in MPFB units (see build()). The figure's right arm lies in front.
    """
    info = {}
    for side, sx in (("r", -1.0), ("l", 1.0)):
        aim_and_reach(rig, f"upperarm_{side}", P[f"elbow_{side}"])
        s = aim_and_reach(rig, f"lowerarm_{side}", P[f"wrist_{side}"])
        info[f"lowerarm_scale_{side}"] = s
        # hand: wrist bent so the handle stands BLADE_TILT from upright, leaning outward on the far side
        d = Vector((-sx * math.sin(BLADE_TILT), 0.0, math.cos(BLADE_TILT)))  # the blade's direction (the fist lies on the far side)
        fa_h, fa_t = bone_pts(rig, f"lowerarm_{side}")
        fa = (fa_t - fa_h).normalized()
        h_t = (fa - d * fa.dot(d))
        h_t.y *= 0.35  # the fist turns flat to the chest
        h_t = (h_t - d * h_t.dot(d)).normalized()
        wr, _ = bone_pts(rig, f"hand_{side}")
        kn, _ = bone_pts(rig, f"middle_01_{side}")
        rot_bone_world(rig, f"hand_{side}", (kn - wr).normalized().rotation_difference(h_t))
        # roll about the hand's axis until the knuckle line (little finger to forefinger) lies along the blade
        for _ in range(2):
            wr, _ = bone_pts(rig, f"hand_{side}")
            kn, _ = bone_pts(rig, f"middle_01_{side}")
            ax = (kn - wr).normalized()
            i0, _ = bone_pts(rig, f"index_01_{side}")
            p0, _ = bone_pts(rig, f"pinky_01_{side}")
            ac = (i0 - p0)
            ac = (ac - ax * ac.dot(ax)).normalized()
            dd = (d - ax * d.dot(ax)).normalized()
            ang = math.atan2(ac.cross(dd).dot(ax), ac.dot(dd))
            rot_bone_world(rig, f"hand_{side}", Quaternion(ax, ang))
        # close the fingers round the handle: turn each joint about the knuckle line, toward the palm
        i0, _ = bone_pts(rig, f"index_01_{side}")
        p0, _ = bone_pts(rig, f"pinky_01_{side}")
        across = (p0 - i0).normalized()
        wr, _ = bone_pts(rig, f"hand_{side}")
        kn, _ = bone_pts(rig, f"middle_01_{side}")
        palm = wr + (kn - wr) * 0.55 + Vector((0.0, 0.035, 0.0))  # the palm faces the chest (+Y)

        def curl(bname, deg, axis):
            pb = rig.pose.bones[bname]
            pb.rotation_mode = "QUATERNION"
            q0 = pb.rotation_quaternion.copy()
            best = None
            for sg in (1.0, -1.0):
                pb.rotation_quaternion = q0.copy()
                rot_bone_world(rig, bname, Quaternion(axis, math.radians(sg * deg)))
                dist = (bone_pts(rig, bname)[1] - palm).length
                if best is None or dist < best[0]:
                    best = (dist, pb.rotation_quaternion.copy())
            pb.rotation_quaternion = best[1]
            bpy.context.view_layer.update()

        for finger in ("index", "middle", "ring", "pinky"):
            for seg, deg in ((1, 72.0), (2, 92.0), (3, 62.0)):
                curl(f"{finger}_0{seg}_{side}", deg, across)
        for seg, deg in ((1, 38.0), (2, 46.0), (3, 40.0)):
            bname = f"thumb_0{seg}_{side}"
            th, tt = bone_pts(rig, bname)
            ax = (tt - th).normalized().cross((palm - th).normalized())
            curl(bname, deg, ax.normalized() if ax.length > 1e-4 else across)
    bpy.context.view_layer.update()
    return info


# ------------------------------------------------------------------ build
def build():
    from bl_ext.user_default.mpfb.services.humanservice import HumanService
    from bl_ext.user_default.mpfb.services.rigservice import RigService

    clear_scene()
    col = ensure_collection("king7")
    area = load_gallery_layout()
    solid = find_solid(area, "Gold king, right 1: King 7")
    plinth = find_solid(area, "Plinth, right 1")
    H = float(solid["size"][1])
    cx, cy, cz = solid["centre"]
    plinth_top = plinth["centre"][1] + plinth["size"][1] * 0.5
    assert abs((cy - H * 0.5) - plinth_top) < 1e-6, "the king's solid must stand on the plinth's top"
    base_bl = three_to_blender(cx, plinth_top, cz)
    print(f"[king7] H={H} base(three)={[cx, plinth_top, cz]} base(blender)={tuple(base_bl)}")

    basemesh = HumanService.create_human(mask_helpers=True, detailed_helpers=True, extra_vertex_groups=True, feet_on_ground=False, scale=0.1)
    shape_human(basemesh)
    rig = HumanService.add_builtin_rig(basemesh, "game_engine", import_weights=True)
    RigService.refit_existing_armature(rig, basemesh)
    bpy.context.view_layer.update()

    # rest measures in MPFB units
    co = np.array([v.co[:] for v in basemesh.data.vertices])
    vg = {g.name: g.index for g in basemesh.vertex_groups}
    body_idx = [v.index for v in basemesh.data.vertices if any(g.group == vg["body"] for g in v.groups)]
    cb = co[body_idx]
    sj = bone_pts(rig, "upperarm_l")[0]
    z_shn = sj.z + SHOULDER_TOP_OVER_JOINT  # top of the arm over the shoulder joint, MPFB units (checked on the built outline)
    eye_n = []
    for n in ("helper-l-eye", "helper-r-eye"):
        pts = np.array([v.co[:] for v in basemesh.data.vertices if any(g.group == vg[n] for g in v.groups)])
        eye_n.append((Vector(pts.mean(0)), float(0.5 * (pts[:, 0].max() - pts[:, 0].min()))))
    z_hj = bone_pts(rig, "head")[0].z
    z_top_n = float(cb[:, 2].max())
    # chin: the lowest point of the jaw on the mid line, under the lips and in front of the neck
    lips = np.array([v.co[:] for v in basemesh.data.vertices if any(g.group == vg["lips"] for g in v.groups)])
    z_lips, y_lips = float(lips[:, 2].mean()), float(lips[:, 1].min())
    midl = cb[(np.abs(cb[:, 0]) < 0.012) & (cb[:, 2] < z_lips) & (cb[:, 2] > z_lips - 0.09) & (cb[:, 1] < y_lips + 0.030)]
    z_chin_n = float(midl[:, 2].min())
    z_nb = z_shn + 0.012       # the neck's stretch starts just over the shoulders
    z_piv = z_chin_n - 0.006   # and ends just under the chin: the head above it is scaled whole
    print(f"[king7] rest: z_shn={z_shn:.3f} z_nb={z_nb:.3f} z_piv={z_piv:.3f} z_chin={z_chin_n:.3f} z_hj={z_hj:.3f} z_top={z_top_n:.3f}")

    # --- the map from MPFB units to king-local metres ---
    Z_SH = TH["shoulders (top of the arm)"] * H
    Z_CHIN = TH["chin"] * H
    SH = (SH_TOP * H - Z_CHIN) / (z_top_n - z_chin_n)  # head scale: chin to skull top
    Z_NB = Z_SH + (z_nb - z_shn) * SB
    Z_PIV = Z_CHIN - (z_chin_n - z_piv) * SH
    head_piv = Vector((0.0, bone_pts(rig, "head")[0].y))
    print(f"[king7] SB={SB} SH={SH:.3f} neck base at {Z_NB / H:.3f} H, pivot at {Z_PIV / H:.3f} H")

    def to_local(p):
        if p.z <= z_nb:
            return Vector((p.x * SB, p.y * SB, Z_SH + (p.z - z_shn) * SB))
        if p.z <= z_piv:
            t = (p.z - z_nb) / (z_piv - z_nb)
            ts = t * t * (3 - 2 * t)
            sxy = SB * (1 - ts) + SH * ts
            return Vector((p.x * (SB * (1 - ts) + SH * HEAD_X * ts), head_piv.y * SB + (p.y - head_piv.y) * sxy, Z_NB + t * (Z_PIV - Z_NB)))
        return Vector((p.x * SH * HEAD_X, head_piv.y * SB + (p.y - head_piv.y) * SH, Z_PIV + (p.z - z_piv) * SH))

    def to_native(x_m, y_m, z_m):  # below the neck only
        return Vector((x_m / SB, y_m / SB, z_shn + (z_m - Z_SH) / SB))

    # --- robe sections (king-local metres), from the sheet's outline ---
    hem_f = TH["hem"]
    el_f = TH["elbows (outline steps in)"]
    robe_top_f = 0.752
    CY = -0.02

    def robe_ab(f):
        if f <= el_f - 0.015:
            a = outline_half(max(f, hem_f + 0.005)) * H
            b = max(0.066 * H, 0.70 * a)
        else:
            a0 = outline_half(el_f - 0.02) * H
            t = (f - (el_f - 0.015)) / (robe_top_f - (el_f - 0.015))
            # chest between the arms: the sheet shows 0.18 H of robe between the upper arms; closes under the collar
            a = a0 + (0.090 * H - a0) * min(1.0, t / 0.35) if t < 0.72 else 0.090 * H + (0.062 * H - 0.090 * H) * (t - 0.72) / 0.28
            b = max(0.066 * H, 0.70 * a0) * (1.0 - 0.22 * t * t)
        return a, b

    chest_front = CY - robe_ab(0.63)[1]
    arm_r = 0.070  # forearm radius near the wrist, metres
    y_back_arm = chest_front - arm_r - 0.02           # the figure's left arm, behind
    y_front_arm = y_back_arm - 1.6 * arm_r           # the figure's right arm, in front
    wz = TH["wrists (crossing, mid)"] * H
    P = {
        "elbow_r": to_native(-0.119 * H, -0.17, 0.566 * H), "elbow_l": to_native(0.119 * H, -0.12, 0.566 * H),
        # each wrist lies just past the mid line, on the far side
        "wrist_r": to_native(+0.012 * H, y_front_arm, wz - 0.012 * H), "wrist_l": to_native(-0.012 * H, y_back_arm, wz - 0.012 * H),
    }
    info = pose(rig, P)
    print(f"[king7] pose: {info}")

    # --- take the posed mesh ---
    dg = bpy.context.evaluated_depsgraph_get()
    ev = basemesh.evaluated_get(dg)
    me = ev.to_mesh()
    bm_h = bmesh.new()
    bm_h.from_mesh(me)
    ev.to_mesh_clear()
    dl = bm_h.verts.layers.deform.verify()
    bmesh.ops.delete(bm_h, geom=[v for v in bm_h.verts if v[dl].get(vg["body"], 0.0) <= 0.0], context="VERTS")  # the base's body only: no helper, no joint cube
    lm = {}
    for b in rig.pose.bones:
        h, t = bone_pts(rig, b.name)
        lm[b.name + "_head"] = to_local(h)
        lm[b.name + "_tail"] = to_local(t)

    def w(v, names):
        return sum(v[dl].get(vg[n], 0.0) for n in names if n in vg)

    arm_groups = [g for g in vg if any(g.startswith(p) for p in ("upperarm", "lowerarm", "hand", "index", "middle", "ring", "pinky", "thumb"))]
    low_groups = [g for g in vg if any(g.startswith(p) for p in ("pelvis", "spine_01", "spine_02", "thigh", "calf", "foot", "ball"))]
    arm_w = {v.index: w(v, arm_groups) for v in bm_h.verts}
    low_w = {v.index: w(v, low_groups) for v in bm_h.verts}
    ear_w = {v.index: v[dl].get(vg["ears"], 0.0) for v in bm_h.verts}
    for v in bm_h.verts:
        v.co = to_local(v.co)
    # drop what the robe hides: belly, hips, legs, feet
    kill = [f for f in bm_h.faces if all(low_w[v.index] > 0.5 and arm_w[v.index] < 0.2 for v in f.verts) or all(v.co.z < 0.45 * H and arm_w[v.index] < 0.2 for v in f.verts)]
    bmesh.ops.delete(bm_h, geom=kill, context="FACES")
    for f in bm_h.faces:
        f.material_index = MAT_GOLD
    bm_h.normal_update()
    bm_h.verts.ensure_lookup_table()
    print(f"[king7] human kept: {len(bm_h.faces)} faces")

    # --- head measures (king-local) ---
    head_v = [v for v in bm_h.verts if v.co.z > Z_CHIN]
    skull_top = max(v.co.z for v in head_v)
    ring_b, ring_t = TH["crown base (ring bottom)"] * H, TH["ring top"] * H
    if os.environ.get("K7_DEBUG"):
        import numpy as _np
        zz = _np.array([v.co.z for v in head_v]) / H
        print("[king7] DEBUG head z hist", _np.histogram(zz, bins=[0.8, 0.84, 0.88, 0.92, 0.94, 0.96, 0.98, 1.0, 1.02])[0].tolist())
        for v in sorted(head_v, key=lambda v: -v.co.z)[:5]:
            print("[king7] DEBUG top vert", [round(c, 3) for c in v.co], {g: round(v[dl].get(i, 0), 2) for g, i in vg.items() if v[dl].get(i, 0) > 0})
        print("[king7] DEBUG eyes", eye_n, [to_local(c) for c, r in eye_n])
    eyes = [to_local(c) for c, r in eye_n]

    bm = bm_h.copy()
    bvh_body = BVHTree.FromBMesh(bm_h)

    # --- eyes: lidded balls set in the openings (gold, carved, no pupil: the sheet's eyes are nearly shut) ---
    for c, (cn, rn) in zip(eyes, eye_n):
        r = rn * SH * 1.03
        ellipsoid(bm, (c.x, c.y, c.z), (r * HEAD_X, r, r), u=16, v=10, mat=MAT_GOLD)

    # --- robe: one closed column from the hem to under the collar, with the pattern's own UV (arc, height) ---
    robe_fs = [hem_f + (robe_top_f - hem_f) * i / 56 for i in range(57)]
    NS = 72
    rings = []
    for f in robe_fs:
        a, b = robe_ab(f)
        ring = []
        for i in range(NS):
            th = 2 * math.pi * i / NS + math.pi / 2  # i = 0 at the back (+Y), so the UV seam lies at the back
            ct, st = math.cos(th), math.sin(th)
            n_exp = 2.6
            ring.append(Vector((a * math.copysign(abs(ct) ** (2 / n_exp), ct), CY + b * math.copysign(abs(st) ** (2 / n_exp), st), f * H)))
        rings.append(ring)
    vr, _ = loft(bm, rings, mat=MAT_ROBE, cap_top=True)
    uvp = bm.loops.layers.uv.new("UVPattern")
    # arc length from the front mid line (i = NS/2), signed, in metres; v = height in metres
    for ir, ring in enumerate(vr):
        arc = [0.0] * NS
        half = NS // 2
        for i in range(half + 1, NS):
            arc[i] = arc[i - 1] + (ring[i].co - ring[i - 1].co).length
        for i in range(half - 1, -1, -1):
            arc[i] = arc[i + 1] - (ring[i].co - ring[i + 1].co).length
        for i, v in enumerate(ring):
            v.tag = False
            v["_"] if False else None
            ring[i] = (v, arc[i])
    arc_of = {v.index: a for ring in vr for v, a in ring} if False else {}
    bm.verts.index_update()
    for ring in vr:
        for v, a in ring:
            arc_of[v.index] = a
    back_seam = {ring[0][0].index: (ring[0][1], ring[-1][1] + (ring[0][0].co - ring[-1][0].co).length) for ring in vr}
    for f in bm.faces:
        if f.material_index != MAT_ROBE:
            continue
        idxs = [l.vert.index for l in f.loops]
        if not all(i in arc_of for i in idxs):
            continue
        arcs = [arc_of[i] for i in idxs]
        if max(arcs) - min(arcs) > 1.0:  # the face that closes the ring at the back
            arcs = [back_seam[i][1] if i in back_seam else arc_of[i] for i in idxs]
        for l, a in zip(f.loops, arcs):
            l[uvp].uv = (a, l.vert.co.z)
    # feet block: gold, one closed shape under the hem
    fr = []
    for i in range(9):
        f = hem_f * i / 8
        a = outline_half(max(0.006, f), win=0.012) * H
        t = 1 - i / 8
        bf = (0.070 + 0.022 * t ** 0.7) * H
        bb = 0.062 * H
        ring = []
        for k in range(48):
            th = 2 * math.pi * k / 48 + math.pi / 2
            ct, st = math.cos(th), math.sin(th)
            bx = bf if st < 0 else bb
            rr = 0.985 if i == 0 else 1.0
            ring.append(Vector((rr * a * math.copysign(abs(ct) ** (2 / 3.2), ct), CY + rr * bx * math.copysign(abs(st) ** (2 / 3.2), st), f * H)))
        fr.append(ring)
    loft(bm, fr, mat=MAT_GOLD, cap_bottom=True, cap_top=True)

    bm_tmp = bm.copy()

    # --- collar: a plain gold band lying on the shoulders and chest, kept outside by a measured offset ---
    COLLAR_OFF = 0.014
    ct_f, cb_f = TH["collar top"], TH["collar bottom (beside the band)"]
    neck_c = Vector((0.0, lm["neck_01_head"].y))
    neck_v = [v.co for v in bm_h.verts if abs(v.co.z - ct_f * H) < 0.03]
    n_rx = max(abs(p.x) for p in neck_v) + 0.012
    n_ry = 0.5 * (max(p.y for p in neck_v) - min(p.y for p in neck_v)) + 0.012
    n_cy = 0.5 * (max(p.y for p in neck_v) + min(p.y for p in neck_v))
    reach = 0.5 * TW["collar reach"] * H
    NC, NR = 56, 7
    bmesh.ops.recalc_face_normals(bm_tmp, faces=bm_tmp.faces)
    bvh_all = BVHTree.FromBMesh(bm_tmp)

    def on_surface(p, core):
        """The point of the outer surface on the line from far outside through p toward core, lifted by COLLAR_OFF."""
        d = (p - core).normalized()
        hit, nor, _, _ = bvh_all.ray_cast(core + d * 3.0, -d)
        if hit is None:
            return p
        return hit + d * (COLLAR_OFF / max(0.35, abs(d.dot(nor))))

    grid = []
    for ir in range(NR + 1):
        t = ir / NR
        ring = []
        for i in range(NC):
            a = 2 * math.pi * i / NC
            ca, sa = math.cos(a), math.sin(a)  # sa = -1 at the front
            front = max(0.0, -sa)
            rx = n_rx + (reach - n_rx) * t
            ry = n_ry + ((reach * (0.95 if sa < 0 else 0.80)) - n_ry) * t
            z = ct_f * H - t * ((ct_f - cb_f) * H * (0.60 + 0.70 * front ** 1.5))
            p = Vector((rx * ca, n_cy + ry * sa, z))
            core = Vector((0.0, n_cy, z - 0.30 - 0.25 * t))
            ring.append(on_surface(p, core) if ir > 0 else p)
        grid.append(ring)
    # give it thickness: top sheet lifted by 0.012 along the surface normal, closed at both rims
    top, bot = [], []
    for ring in grid:
        tr = []
        for p in ring:
            loc, nor, _, _ = bvh_all.find_nearest(p)
            nn = nor.normalized()
            if (p - loc).dot(nn) < 0:
                nn = -nn
            tr.append(p + nn * 0.016)
        top.append(tr)
        bot.append(ring)
    loft(bm, [bot[0]] + top + [bot[-1]], mat=MAT_GOLD)
    collar_pts = [p for r in top for p in r]
    collar_min_off = min(bvh_all.find_nearest(p)[3] for r in grid for p in r)
    bm_tmp.free()

    # --- crown: skull cap and ring as one closed shape wrapped over the skull, rim cut at the ring's lower edge ---
    hc = Vector((0.0, 0.5 * (max(v.co.y for v in head_v if v.co.z > ring_b) + min(v.co.y for v in head_v if v.co.z > ring_b))))
    NCAP = 48
    skull_pts = [(math.atan2(v.co.y - hc.y, v.co.x - hc.x), math.hypot(v.co.x - hc.x, v.co.y - hc.y), v.co.z) for v in head_v if v.co.z > ring_b - 0.03 and ear_w[v.index] < 0.5]

    def skull_r(ang, z0, z1):
        best = 0.0
        for a, r, z in skull_pts:
            if z0 <= z <= z1:
                da = abs((a - ang + math.pi) % (2 * math.pi) - math.pi)
                if da < 0.22:
                    best = max(best, r)
        return best

    dome_top = TH["cap dome top"] * H
    dome_top = max(dome_top, skull_top + 0.012)
    ring_out = 0.5 * TW["crown at base (ring)"] * H
    temple = max(abs(v.co.x) for v in head_v if ring_b - 0.02 <= v.co.z <= ring_b + 0.02 and ear_w[v.index] < 0.5)
    ring_add = max(0.014, ring_out - temple)
    levels = [(ring_b, 0.004, "in"), (ring_b - 0.004, ring_add * 0.85, "ring"), (ring_b + 0.010, ring_add, "ring"), (ring_t - 0.010, ring_add, "ring"), (ring_t, ring_add * 0.85, "ring"), (ring_t + 0.004, 0.012, "cap")]
    nlev = 9
    for i in range(1, nlev):
        levels.append((ring_t + (dome_top - ring_t) * i / nlev, 0.012, "cap"))
    base_r = [max(skull_r(2 * math.pi * i / NCAP, ring_b - 0.03, ring_t + 0.02), 0.05) for i in range(NCAP)]
    base_r = [(base_r[i - 1] + 2 * base_r[i] + base_r[(i + 1) % NCAP]) / 4 for i in range(NCAP)]
    cap_rings = []
    for z, add, kind in levels:
        ring = []
        for i in range(NCAP):
            ang = 2 * math.pi * i / NCAP
            if kind == "cap" and z > ring_t + 0.01:
                u = (z - ring_t) / (dome_top - ring_t)
                r = max(skull_r(ang, z - 0.02, z + 0.05) + add, (base_r[i] + 0.012) * math.sqrt(max(0.0, 1 - u ** 2.4)) )
                r = min(r, base_r[i] + 0.012)
            else:
                r = base_r[i] + add
            ring.append(Vector((hc.x + r * math.cos(ang), hc.y + r * math.sin(ang), z)))
        cap_rings.append(ring)
    crv, _ = loft(bm, cap_rings, mat=MAT_GOLD)
    apex = bm.verts.new(Vector((hc.x, hc.y, dome_top)))
    for i in range(NCAP):
        bm.faces.new((crv[-1][i], crv[-1][(i + 1) % NCAP], apex)).material_index = MAT_GOLD
    # the rim's underside: closes the shape against the head
    under = [bm.verts.new(Vector((hc.x + (base_r[i] - 0.02) * math.cos(2 * math.pi * i / NCAP), hc.y + (base_r[i] - 0.02) * math.sin(2 * math.pi * i / NCAP), ring_b + 0.006))) for i in range(NCAP)]
    for i in range(NCAP):
        j = (i + 1) % NCAP
        bm.faces.new((under[i], under[j], crv[0][j], crv[0][i])).material_index = MAT_GOLD
    # studs on the ring: round stones, black and red by turns (the sheet's ring)
    NSTUD = 14
    zr = 0.5 * (ring_b + ring_t)
    for k in range(NSTUD):
        ang = -math.pi / 2 + 2 * math.pi * (k + 0.5) / NSTUD
        i = int(round(ang / (2 * math.pi) * NCAP)) % NCAP
        r = base_r[i] + ring_add
        ellipsoid(bm, (hc.x + r * math.cos(ang), hc.y + r * math.sin(ang), zr), (0.016, 0.016, 0.016), u=8, v=6, mat=MAT_RED if k % 2 else MAT_BLACK)

    # --- the horned emblem on the ring's front: a scorpion, its two claws raised as horns to the crown's top ---
    fr_i = (3 * NCAP) // 4  # front, -Y
    yf = lambda z: hc.y - (max(skull_r(-math.pi / 2, z - 0.03, z + 0.03), 0.02) + 0.012) if z < dome_top - 0.02 else hc.y - 0.06  # noqa: E731
    z_emb0 = ring_b + 0.005
    z_emb1 = dome_top + 0.022 * H * 0.0 + 0.012
    nseg = 6
    for k in range(nseg):
        t = k / (nseg - 1)
        z = z_emb0 + (z_emb1 - z_emb0) * t
        wseg = (0.030 - 0.010 * abs(t - 0.45) * 2) * 1.0
        yb = min(yf(z), hc.y - 0.02) if z < dome_top - 0.02 else hc.y - (base_r[fr_i] + 0.012) * 0.55
        ellipsoid(bm, (0.0, yb - 0.012, z), (wseg, 0.020, 0.026), u=10, v=6, mat=MAT_GOLD)
        if 0 < k < nseg - 1:  # legs
            for sx in (-1, 1):
                tube(bm, [(sx * wseg * 0.8, yb - 0.012, z), (sx * (wseg + 0.030), yb - 0.004, z + 0.012), (sx * (wseg + 0.050), yb + 0.012, z - 0.012)], [0.007, 0.006, 0.004], segs=6, mat=MAT_GOLD)
    y_h = hc.y - (base_r[fr_i] + 0.012) * 0.55 - 0.012
    span = 0.5 * TW["crown at top (horn span)"] * H
    ztip = TH["crown top (horn tips)"] * H
    for sx in (-1, 1):
        pts = [(sx * 0.012, y_h, z_emb1), (sx * span * 0.75, y_h, z_emb1 + 0.25 * (ztip - z_emb1)), (sx * span * 0.98, y_h, z_emb1 + 0.55 * (ztip - z_emb1)),
               (sx * span * 0.92, y_h, z_emb1 + 0.80 * (ztip - z_emb1)), (sx * span * 0.62, y_h, ztip - 0.012), (sx * span * 0.36, y_h, ztip - 0.03)]
        tube(bm, pts, [0.013, 0.014, 0.016, 0.015, 0.010, 0.004], segs=8, mat=MAT_GOLD)
        # outer tip of the claw, reaching the crown's top
        tube(bm, [(sx * span * 0.86, y_h, z_emb1 + 0.72 * (ztip - z_emb1)), (sx * span * 0.80, y_h, ztip - 0.02), (sx * span * 0.66, y_h, ztip)], [0.010, 0.008, 0.003], segs=6, mat=MAT_GOLD)

    # --- blades: each rises from its fist; the handle ends at the fist's lower edge with a round knob ---
    blades = {}
    for side, sx in (("r", -1.0), ("l", 1.0)):
        fx = -sx  # the fist lies on the far side
        d = Vector((fx * math.sin(BLADE_TILT), 0.0, math.cos(BLADE_TILT)))
        joints = []
        for fn in ("index", "middle", "ring", "pinky"):
            joints += [lm[f"{fn}_01_{side}_head"], lm[f"{fn}_02_{side}_head"], lm[f"{fn}_03_{side}_head"], lm[f"{fn}_03_{side}_tail"]]
        g = sum(joints, Vector()) / len(joints)
        proj = [(j - g).dot(d) for j in joints]
        lo, hi = min(proj), max(proj)
        tip_f = SHEET["blade_tips_frac_H"]["sheet_right" if fx > 0 else "sheet_left"][1]
        tip = g + d * ((tip_f * H - g.z) / d.z)
        top_fist = g + d * (hi + 0.035)
        bot_fist = g + d * (lo - 0.030)
        hr = 0.026
        tube(bm, [bot_fist, top_fist], [hr, hr], segs=10, mat=MAT_GOLD)
        ellipsoid(bm, bot_fist - d * 0.02, (0.040, 0.040, 0.040), u=10, v=8, mat=MAT_GOLD)  # knob
        side_v = Vector((d.z, 0.0, -d.x))  # across the blade, in the front plane
        nrm = Vector((0.0, -1.0, 0.0))
        gw = 0.5 * 0.046 * H
        # guard
        gr = []
        for s, hw, th in ((0.0, gw * 0.9, 0.022), (0.02, gw, 0.024), (0.045, gw, 0.024), (0.06, gw * 0.75, 0.018)):
            c = top_fist + d * s
            gr.append([c + side_v * (hw * math.cos(2 * math.pi * k / 12)) + nrm * (th * math.sin(2 * math.pi * k / 12)) for k in range(12)])
        loft(bm, gr, mat=MAT_GOLD, cap_bottom=True, cap_top=True)
        # leaf blade with a mid ridge: sections are flat diamonds
        b0 = top_fist + d * 0.055
        L = (tip - b0).length
        bw = 0.5 * 0.036 * H
        secs = []
        for s, wf in ((0.0, 0.70), (0.10, 0.92), (0.25, 1.0), (0.45, 0.93), (0.65, 0.74), (0.82, 0.46), (0.94, 0.18)):
            c = b0 + d * (L * s)
            hw = bw * wf
            tk = 0.016 * (0.5 + 0.5 * wf)
            secs.append([c + side_v * hw, c + nrm * tk, c - side_v * hw, c - nrm * tk])
        secs.append([tip, tip, tip, tip])
        for sa_, sb_ in zip(secs, secs[1:]):  # each facet has its own corners, so the ridge and the edges stay crisp
            for k in range(4):
                q = [sa_[k], sa_[(k + 1) % 4], sb_[(k + 1) % 4], sb_[k]]
                if (q[2] - q[3]).length < 1e-6:
                    q = q[:3]
                bm.faces.new([bm.verts.new(x) for x in q]).material_index = MAT_GOLD
        blades[side] = {"tip": tip, "fist": g, "handle_bottom": bot_fist - d * 0.06}

    # --- finish: normals, turn to the aisle, move to the plinth ---
    bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 3])
    local_pts = {
        "skull_top": skull_top, "dome_top": dome_top, "ring_b": ring_b, "ring_t": ring_t, "Z_CHIN": Z_CHIN,
        "eyes_z": [c.z for c in eyes], "collar_min_offset_m": collar_min_off,
        "collar_top_z": max(p.z for p in collar_pts), "collar_bot_z": min(p.z for p in collar_pts),
        "collar_w": max(p.x for p in collar_pts) - min(p.x for p in collar_pts),
        "blade_tips": {k: list(v["tip"]) for k, v in blades.items()}, "fists": {k: list(v["fist"]) for k, v in blades.items()},
        "handle_bottoms": {k: list(v["handle_bottom"]) for k, v in blades.items()},
        "shoulder_joint_z": lm["upperarm_l_head"].z, "elbow_z": [lm["lowerarm_l_head"].z, lm["lowerarm_r_head"].z],
        "wrist_z": [lm["hand_l_head"].z, lm["hand_r_head"].z], "wrist_x": [lm["hand_l_head"].x, lm["hand_r_head"].x],
        "H": H, "hem_z": hem_f * H, "robe_top_z": robe_top_f * H, "SB": SB, "SH": SH,
        "pose": info, "temple_half": temple,
    }
    # geometry for the measuring script (king-local metres, before the turn)
    bm.verts.index_update()
    np.savez(os.path.join(OUT, "geom.npz"), verts=np.array([v.co[:] for v in bm.verts], dtype=np.float32),
             tris=np.array([[v.index for v in f.verts] for f in bm.faces], dtype=np.int32),
             mats=np.array([f.material_index for f in bm.faces], dtype=np.int8))
    json.dump(local_pts, open(os.path.join(OUT, "built_landmarks.json"), "w"), indent=1)

    turn = Matrix.Rotation(math.radians(-90.0), 4, "Z")  # front -Y becomes -X: toward the aisle
    for v in bm.verts:
        v.co = (turn @ v.co) + base_bl
    obj = make_object_from_bmesh("king7", bm, col, smooth=True)
    for n in MAT_NAMES:
        m = bpy.data.materials.get(n) or bpy.data.materials.new(n)
        m.use_nodes = True
        obj.data.materials.append(m)
    obj["king7_base_blender"] = list(base_bl)
    for o in (basemesh, rig):
        bpy.data.objects.remove(o, do_unlink=True)
    for o in list(bpy.data.objects):
        if o.name != "king7":
            bpy.data.objects.remove(o, do_unlink=True)
    tris = len(obj.data.polygons)
    zs = [v.co.z for v in obj.data.vertices]
    print(f"[king7] triangles={tris} z from {min(zs):.3f} to {max(zs):.3f} (plinth top {plinth_top}, crown top wanted {plinth_top + H})")
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, "king7.blend"))
    bm_h.free()


if __name__ == "__main__":
    build()
