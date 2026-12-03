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

OUT = os.environ.get("K7_OUT") or os.path.join(REPO_ROOT, "out", "work", "king7")
os.makedirs(OUT, exist_ok=True)
SHEET = json.load(open(os.path.join(HERE, "sheet_measure.json")))
TH = SHEET["heights_frac_H"]
TW = SHEET["widths_frac_H"]
OUTLINE = SHEET["outline_frac_H"]

HAND_SCALE = 1.28
MAT_GOLD, MAT_ROBE, MAT_RED, MAT_BLACK = 0, 1, 2, 3
MAT_NAMES = ("king7_gold", "king7_robe", "king7_red", "king7_black")

# ---- numbers set by hand against the table (each is printed back, sheet against built) ----
SB = 2.02            # body scale: MPFB units to metres (shoulder width)
SH_TOP = 0.940       # skull top as a fraction of H (the cap's dome lies over it)
HEAD_X = 1.32        # extra width of the head (temples)
SHOULDER_IN = 0.07   # shoulders drawn in, as a share of their width
NECK_THIN = 0.24     # the neck drawn thin between shoulders and jaw
DOME_TOP = 0.957     # the cap\'s dome top, fraction of H
ARM_DIAM = (0.060, 0.052)  # upper arm and forearm, thickness as fractions of H (the sheet's heavy arms)
SHRUG = 12.0            # degrees: the collar bones raised, so the shoulders stand square
SKULL_IN = 0.10        # the skull above the brows drawn in, so the ring is the sheet's width
BLADE_W = 0.035       # a blade\'s greatest width, fraction of H (about a forearm\'s)
BLADE_TILT = math.radians(19.0)  # each blade leans outward across its shoulder (fist near the mid chest to the sheet's tip)
SHOULDER_TOP_OVER_JOINT = 0.058
SHOULDER_DROP = 0.024   # fraction of H: with SHRUG, makes the shoulder line square and nearly level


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
    # Lean, old, strong cheekbones, deep eyes that read as open, a thin mouth: as the sheet has it (generic, likeness of no real person).
    sym = [
        ("cheek/%s-cheek-volume-decr", 1.00), ("cheek/%s-cheek-bones-incr", 1.00), ("cheek/%s-cheek-inner-decr", 0.75),
        ("ears/%s-ear-scale-incr", 0.55), ("ears/%s-ear-wing-incr", 0.60), ("ears/%s-ear-scale-vert-incr", 0.35),
        ("eyes/%s-eye-height2-incr", 1.00), ("eyes/%s-eye-height1-incr", 0.60), ("eyes/%s-eye-height3-incr", 0.60), ("eyes/%s-eye-push2-in", 0.60),
        ("eyes/%s-eye-push1-in", 0.85), ("eyes/%s-eye-eyefold-up", 0.35), ("eyes/%s-eye-bag-incr", 0.55),
        ("eyes/%s-eye-scale-incr", 0.60),
    ]
    one = [
        ("head/head-rectangular", 0.55), ("head/head-age-incr", 0.90), ("head/head-fat-decr", 0.85), ("head/head-scale-vert-incr", 0.25),
        ("forehead/forehead-temple-decr", 0.30), ("eyebrows/eyebrows-trans-forward", 0.55), ("eyebrows/eyebrows-trans-down", 0.40),
        ("nose/nose-scale-vert-incr", 0.30), ("nose/nose-width2-incr", 0.25), ("nose/nose-bridge-height-incr", 0.30), ("nose/nose-hump-incr", 0.15),
        ("mouth/mouth-scale-horiz-incr", 0.45), ("mouth/mouth-scale-vert-decr", 0.65), ("mouth/mouth-angles-down", 0.55), ("mouth/mouth-laugh-lines-in", 0.80),
        ("mouth/mouth-lowerlip-volume-decr", 0.75), ("mouth/mouth-upperlip-volume-decr", 0.85), ("mouth/mouth-philtrum-volume-incr", 0.3),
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
        if f"clavicle_{side}" in rig.pose.bones:  # square shoulders
            rot_bone_world(rig, f"clavicle_{side}", Quaternion((0.0, 1.0, 0.0), math.radians(-sx * SHRUG)))
        aim_and_reach(rig, f"upperarm_{side}", P[f"elbow_{side}"])
        s = aim_and_reach(rig, f"lowerarm_{side}", P[f"wrist_{side}"])
        info[f"lowerarm_scale_{side}"] = s
        # hand: wrist bent so the handle stands BLADE_TILT from upright, leaning outward on the far side
        d = Vector((-sx * math.sin(BLADE_TILT), 0.0, math.cos(BLADE_TILT)))  # the blade's direction (the fist lies on the far side)
        fa_h, fa_t = bone_pts(rig, f"lowerarm_{side}")
        fa = (fa_t - fa_h).normalized()
        h_t = (fa - d * fa.dot(d))
        h_t.y = -0.12 * h_t.length  # the fist lies flat to the chest, its back to the aisle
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
        # the sheet's fists are broad and blocky, taller than the forearm is thick (by eye; no measure): the hand and its fingers are made larger
        rig.pose.bones[f"hand_{side}"].scale = (HAND_SCALE, HAND_SCALE, HAND_SCALE)
        bpy.context.view_layer.update()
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

        # the palm faces the chest (+Y): every joint of a finger turns the same way about the knuckle line, toward the palm,
        # so the fingers close round the grip into a fist (a sign found joint by joint left them half open)
        n_palm = Vector((0.0, 1.0, 0.0))
        n_palm = (n_palm - across * n_palm.dot(across)).normalized()
        for finger in ("index", "middle", "ring", "pinky"):
            fh, ft = bone_pts(rig, f"{finger}_01_{side}")
            sg = 1.0 if across.cross((ft - fh).normalized()).dot(n_palm) > 0 else -1.0
            for seg, deg in ((1, 78.0), (2, 96.0), (3, 58.0)):
                rot_bone_world(rig, f"{finger}_0{seg}_{side}", Quaternion(across, math.radians(sg * deg)))
        # the thumb wraps round the grip toward the index finger's tip (it stood up beside the blade's foot before)
        tgt = bone_pts(rig, f"index_03_{side}")[1]
        for seg, lim in ((1, 60.0), (2, 75.0), (3, 75.0)):
            bname = f"thumb_0{seg}_{side}"
            th, tt = bone_pts(rig, bname)
            q = (tt - th).normalized().rotation_difference((tgt - th).normalized())
            if q.angle > 1e-4:
                rot_bone_world(rig, bname, Quaternion(q.axis, min(q.angle, math.radians(lim))))
    bpy.context.view_layer.update()
    for side in ("r", "l"):  # what the hands do, printed
        wr, _ = bone_pts(rig, f"hand_{side}")
        kn, _ = bone_pts(rig, f"middle_01_{side}")
        i0, _ = bone_pts(rig, f"index_01_{side}")
        p0, _ = bone_pts(rig, f"pinky_01_{side}")
        _, tip = bone_pts(rig, f"middle_03_{side}")
        _, tht = bone_pts(rig, f"thumb_03_{side}")
        f = lambda v: tuple(round(x, 3) for x in v)
        print(f"[king7] hand {side}: axis {f((kn - wr).normalized())} knuckle line {f((i0 - p0).normalized())} middle tip from knuckle {f(tip - kn)} thumb tip from knuckle {f(tht - kn)} thumb tip above the index knuckle along the knuckle line {(tht - i0).dot((i0 - p0).normalized()):+.3f} hand length {(kn - wr).length:.3f}")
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
    sk = basemesh.data.shape_keys
    if sk is not None:  # the shaped human is the mix of its targets, not the basis
        basis = np.array([d.co[:] for d in sk.reference_key.data])
        co = basis.copy()
        for kb in sk.key_blocks:
            if kb != sk.reference_key and abs(kb.value) > 1e-6:
                co += kb.value * (np.array([d.co[:] for d in kb.data]) - basis)
    vg = {g.name: g.index for g in basemesh.vertex_groups}
    body_idx = [v.index for v in basemesh.data.vertices if any(g.group == vg["body"] for g in v.groups)]
    cb = co[body_idx]
    sj = bone_pts(rig, "upperarm_l")[0]
    z_shn = sj.z + SHOULDER_TOP_OVER_JOINT  # top of the arm over the shoulder joint, MPFB units (checked on the built outline)
    eye_n = []
    for n in ("helper-l-eye", "helper-r-eye"):
        pts = co[[v.index for v in basemesh.data.vertices if any(g.group == vg[n] for g in v.groups)]]
        eye_n.append((Vector(pts.mean(0)), float(0.5 * (pts[:, 0].max() - pts[:, 0].min()))))
    z_hj = bone_pts(rig, "head")[0].z
    z_top_n = float(cb[:, 2].max())
    # chin: the lowest point of the jaw on the mid line, under the lips and in front of the neck
    lips = co[[v.index for v in basemesh.data.vertices if any(g.group == vg["lips"] for g in v.groups)]]
    z_lips, y_lips = float(lips[:, 2].mean()), float(lips[:, 1].min())
    midl = cb[(np.abs(cb[:, 0]) < 0.012) & (cb[:, 2] < z_lips) & (cb[:, 2] > z_lips - 0.09) & (cb[:, 1] < y_lips + 0.030)]
    z_chin_n = float(midl[:, 2].min())
    z_nb = z_shn + 0.012       # the neck's stretch starts just over the shoulders
    z_piv = z_chin_n - 0.006   # and ends just under the chin: the head above it is scaled whole
    print(f"[king7] rest: z_shn={z_shn:.3f} z_nb={z_nb:.3f} z_piv={z_piv:.3f} z_chin={z_chin_n:.3f} z_hj={z_hj:.3f} z_top={z_top_n:.3f}")

    # --- the map from MPFB units to king-local metres ---
    Z_SH = (TH["shoulders (top of the arm)"] - SHOULDER_DROP) * H  # the neck side lies lower; the raised collar bones bring the outer points back up
    Z_CHIN = TH["chin"] * H
    SH = (SH_TOP * H - Z_CHIN) / (z_top_n - z_chin_n)  # head scale: chin to skull top
    Z_NB = Z_SH + (z_nb - z_shn) * SB
    Z_PIV = Z_CHIN - (z_chin_n - z_piv) * SH
    head_piv = Vector((0.0, bone_pts(rig, "head")[0].y))
    print(f"[king7] SB={SB} SH={SH:.3f} neck base at {Z_NB / H:.3f} H, pivot at {Z_PIV / H:.3f} H")

    z_eye_n = float(eye_n[0][0].z)
    z_el_n = z_shn - 0.16  # about the elbows' height at rest pose scale, MPFB units

    def to_local(p):
        if p.z <= z_nb:
            t = min(1.0, max(0.0, (p.z - z_el_n) / (z_shn - z_el_n)))
            sx = 1.0 - SHOULDER_IN * t * t * (3 - 2 * t)  # the sheet's shoulders are narrower than its elbows
            return Vector((p.x * SB * sx, p.y * SB, Z_SH + (p.z - z_shn) * SB))
        if p.z <= z_piv:
            t = (p.z - z_nb) / (z_piv - z_nb)
            ts = t * t * (3 - 2 * t)
            thin = 1.0
            sxy = (SB * (1 - ts) + SH * ts) * thin
            return Vector((p.x * (SB * (1 - SHOULDER_IN) * (1 - ts) + SH * HEAD_X * ts) * thin, head_piv.y * SB + (p.y - head_piv.y) * sxy, Z_NB + t * (Z_PIV - Z_NB)))
        u = min(1.0, max(0.0, (p.z - z_eye_n) / 0.035))
        return Vector((p.x * SH * HEAD_X * (1.0 - SKULL_IN * u * u * (3 - 2 * u)), head_piv.y * SB + (p.y - head_piv.y) * SH, Z_PIV + (p.z - z_piv) * SH))

    def to_native(x_m, y_m, z_m):  # below the neck only
        zn = z_shn + (z_m - Z_SH) / SB
        t = min(1.0, max(0.0, (zn - z_el_n) / (z_shn - z_el_n)))
        return Vector((x_m / (SB * (1.0 - SHOULDER_IN * t * t * (3 - 2 * t))), y_m / SB, zn))

    # --- robe sections (king-local metres), from the sheet's outline ---
    hem_f = TH["hem"]
    el_f = TH["elbows (outline steps in)"]
    robe_top_f = 0.762
    ROBE_SHOULDER_F = 0.705
    CY = -0.02

    robe_full_f = el_f + 0.035  # the column keeps its width up to under the forearms: no ledge below the elbows

    def robe_ab(f):
        if f <= robe_full_f:
            a = outline_half(min(max(f, hem_f + 0.005), el_f - 0.02)) * H
            b = max(0.066 * H, 0.70 * a)
        else:
            a0 = outline_half(el_f - 0.02) * H
            t = (f - robe_full_f) / (robe_top_f - robe_full_f)
            # chest between the arms: the sheet shows 0.18 H of robe between the upper arms; closes under the collar
            a = a0 + (0.090 * H - a0) * min(1.0, t / 0.22)
            b = max(0.066 * H, 0.70 * a0) * (1.0 - 0.22 * t * t)
            if f > ROBE_SHOULDER_F:  # the robe's shoulder: it closes in a rounded slope to the neck, under the collar
                q = (f - ROBE_SHOULDER_F) / (robe_top_f - ROBE_SHOULDER_F)
                k = math.sqrt(max(0.0, 1.0 - q ** 1.6))
                a = 0.030 * H + (a - 0.030 * H) * k
                b = 0.030 * H + (b - 0.030 * H) * k
        return a, b

    chest_front = CY - robe_ab(0.63)[1]
    arm_r = 0.070  # forearm radius near the wrist, metres
    y_back_arm = chest_front - arm_r - 0.02           # the figure's left arm, behind
    y_front_arm = y_back_arm - 1.6 * arm_r           # the figure's right arm, in front
    wz = TH["wrists (crossing, mid)"] * H
    P = {
        "elbow_r": to_native(-0.114 * H, -0.17, 0.550 * H), "elbow_l": to_native(0.120 * H, -0.12, 0.550 * H),
        # each wrist lies just past the mid line, on the far side
        "wrist_r": to_native(-0.006 * H, y_front_arm, wz - 0.002 * H), "wrist_l": to_native(+0.006 * H, y_back_arm, wz - 0.002 * H),  # the wrists cross at the mid chest; the fists lie near it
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
    # heavy arms, as the sheet has them: each arm's flesh is pushed out from its bone's axis
    def arm_diam(side, part, a, b):
        rr = []
        ab = b - a
        for v in bm_h.verts:
            if w(v, [g for g in vg if g.startswith(part) and g.endswith(f"_{side}")]) > 0.6:
                t = (v.co - a).dot(ab) / ab.length_squared
                if 0.35 < t < 0.65:
                    rr.append((v.co - (a + ab * t)).length)
        return 2.0 * float(np.percentile(rr, 85)) if rr else 0.0

    def thicken(side):
        ua, ub, la, lb = lm[f"upperarm_{side}_head"], lm[f"lowerarm_{side}_head"], lm[f"lowerarm_{side}_head"], lm[f"hand_{side}_head"]
        ku = min(1.8, max(1.0, ARM_DIAM[0] * H / max(1e-6, arm_diam(side, "upperarm", ua, ub))))
        kl = min(1.8, max(1.0, ARM_DIAM[1] * H / max(1e-6, arm_diam(side, "lowerarm", la, lb))))
        segs = [(ua, ub, "upperarm", ku, 0.30), (la, lb, "lowerarm", kl, 0.0)]
        groups = {n: [g for g in vg if g.startswith(n) and g.endswith(f"_{side}")] for n in ("upperarm", "lowerarm")}
        for v in bm_h.verts:
            move = Vector()
            for a, b, name, k, t0 in segs:
                wv = w(v, groups[name])
                if wv <= 0.0:
                    continue
                ab = b - a
                t = max(0.0, min(1.0, (v.co - a).dot(ab) / ab.length_squared))
                ramp = 1.0 if t0 <= 0 else min(1.0, 0.35 + 0.65 * t / t0)  # eased at the shoulder joint
                move += (v.co - (a + ab * t)) * (k - 1.0) * wv * ramp
            v.co += move
        print(f"[king7] arm {side}: made heavier by {ku:.2f} (upper) and {kl:.2f} (fore); now {arm_diam(side, 'upperarm', ua, ub) / H:.3f} and {arm_diam(side, 'lowerarm', la, lb) / H:.3f} H")

    for v in bm_h.verts:
        v.co = to_local(v.co)
    for side in ("l", "r"):
        thicken(side)
    # a thin neck, as the sheet has it: the neck's flesh drawn toward its axis by its own weight
    nk_a, nk_b = lm["neck_01_head"], lm["head_head"]
    for v in bm_h.verts:
        wv = w(v, ["neck_01"])
        if wv > 0.0:
            t = max(0.0, min(1.0, (v.co.z - nk_a.z) / max(1e-6, nk_b.z - nk_a.z)))
            ax = nk_a + (nk_b - nk_a) * t
            k = NECK_THIN * min(1.0, wv * 1.5)
            v.co.x -= (v.co.x - ax.x) * k
            v.co.y -= (v.co.y - ax.y) * k * 0.6
    for side, sgn in (("l", 1.0), ("r", -1.0)):
        ua = [v.co.x * sgn for v in bm_h.verts if w(v, [f"upperarm_{side}"]) > 0.5 and 0.63 * H < v.co.z < 0.67 * H]
        if ua:
            print(f"[king7] upper arm {side}: thickness at 0.65 H = {(max(ua) - min(ua)) / H:.3f} H (sheet {TW['upper arm thickness']:.3f}), outer edge {max(ua) / H:.3f} H")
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
    robe_fs = [hem_f + (ROBE_SHOULDER_F - hem_f) * i / 50 for i in range(51)] + [ROBE_SHOULDER_F + (robe_top_f - ROBE_SHOULDER_F) * (1 - (1 - i / 10) ** 1.8) for i in range(1, 11)]
    NS = 72
    rings = []
    ab = [list(robe_ab(f)) for f in robe_fs]
    for _ in range(3):  # one smooth sheath: no ring where the sheet's outline was read row by row
        ab = [ab[i] if (i == 0 or robe_fs[i] > robe_full_f + 0.03) else [sum(ab[j][c] for j in range(max(0, i - 3), min(len(ab), i + 4))) / len(range(max(0, i - 3), min(len(ab), i + 4))) for c in (0, 1)] for i in range(len(ab))]
    for f, (a, b) in zip(robe_fs, ab):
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
    a_blk = 0.5 * TW["feet block"] * H
    a_hem, b_hem = robe_ab(hem_f)
    a_hem, b_hem = ab[0]
    # the foot block to the sheet's own rows (sheet_feet.json, measured by measure_feet.py): the sides stand nearly straight under
    # the hem, the sheet's right side swells a little near the base, the lower edge is rounded and worn. The wrapped feet come
    # forward from the hem as one rounded mass (the sheet's block is brightest at its middle, falling to both sides: no groove).
    FEET = json.load(open(os.path.join(HERE, "sheet_feet.json")))
    f_rows = [r for r in FEET["rows"] if r[0] < hem_f - 0.004]
    full_l = max(-r[1] for r in f_rows)
    full_r = max(r[2] for r in f_rows)
    top_f = hem_f + 0.006  # its top lies a little inside the hem, so there is no step and no groove
    F_TOE = 0.047 * H  # how far the toes stand before the hem's front
    levels = [(0.0, -f_rows[0][1] - 0.012, f_rows[0][2] - 0.012)] + [(r[0], -r[1], r[2]) for r in f_rows] + [(top_f, a_hem / H + 0.001, a_hem / H + 0.001)]
    for li, (f, al, ar) in enumerate(levels):
        al, ar = al * H, ar * H
        if 0 < li < len(levels) - 1 and f > 0.012:  # the sheet's rows waver by a pixel or two; the form is smooth
            al = (levels[li - 1][1] + 2 * levels[li][1] + levels[li + 1][1]) * H / 4
            ar = (levels[li - 1][2] + 2 * levels[li][2] + levels[li + 1][2]) * H / 4
        q = min(1.0, f / top_f)
        round_k = min(1.0, 0.5 * (al / (full_l * H) + ar / (full_r * H))) if f < 0.012 else 1.0  # the rounded lower edge, as the rows have it
        bf = (b_hem + 0.003 + F_TOE * max(0.0, 1.0 - q ** 1.6) ** 0.75) * (0.86 + 0.14 * round_k if f < 0.012 else 1.0)
        bb = (b_hem + 0.003 + 0.004 * H * (1.0 - q)) * (0.90 + 0.10 * round_k if f < 0.012 else 1.0)
        n_exp = 2.6 + 0.5 * (1.0 - q)
        ring = []
        for k in range(NS):
            th = 2 * math.pi * k / NS + math.pi / 2
            ct, st = math.cos(th), math.sin(th)
            bx = bf if st < 0 else bb
            ax_ = ar if ct > 0 else al
            x = ax_ * math.copysign(abs(ct) ** (2 / n_exp), ct)
            y = bx * math.copysign(abs(st) ** (2 / n_exp), st)
            if f < 0.021 and st < 0:  # worn: the lower front edge is uneven, and chipped at the sheet's left corner
                wear = 0.006 * (1.0 - f / 0.021) * (0.5 + 0.5 * math.sin(7.0 * th + 1.3) * math.sin(3.0 * th))
                chip = 0.030 * (1.0 - f / 0.021) * math.exp(-((th - math.radians(232.0)) / math.radians(9.0)) ** 2)
                k_in = 1.0 - (wear + chip) / max(1e-6, math.hypot(x, y))
                x, y = x * k_in, y * k_in
            ring.append(Vector((x, CY + y, f * H)))
        fr.append(ring)
    loft(bm, fr, mat=MAT_GOLD, cap_bottom=True, cap_top=True)

    bm_tmp = bm.copy()

    # --- collar: a plain gold band lying on the shoulders and chest, kept outside by a measured offset ---
    COLLAR_OFF = 0.007
    ct_f, cb_f = TH["collar top"], TH["collar bottom (beside the band)"]
    neck_c = Vector((0.0, lm["neck_01_head"].y))
    neck_v = [v.co for v in bm_h.verts if abs(v.co.z - ct_f * H) < 0.02 and w(v, ["neck_01", "head"]) > 0.5]
    n_rx = max(abs(p.x) for p in neck_v) + 0.010  # the band's inner rim lies close round the neck
    n_ry = 0.5 * (max(p.y for p in neck_v) - min(p.y for p in neck_v)) + 0.012
    n_cy = 0.5 * (max(p.y for p in neck_v) + min(p.y for p in neck_v))
    reach = 0.5 * TW["collar reach"] * H
    NC, NR = 56, 7
    bmesh.ops.recalc_face_normals(bm_tmp, faces=bm_tmp.faces)
    bvh_all = BVHTree.FromBMesh(bm_tmp)

    z_cast = ct_f * H + 0.03

    def lift_of(p):
        """How far p must rise to lie COLLAR_OFF over the shoulders and the chest (never sideways: the reach is the sheet's)."""
        hit, nor, _, _ = bvh_all.ray_cast(Vector((p.x, p.y, z_cast)), Vector((0, 0, -1)))
        return max(0.0, hit.z + COLLAR_OFF - p.z) if hit is not None else 0.0

    # A narrow gold rim that lies ON the shoulders and the chest (it was a plate held level and lifted clear, so it stood off the
    # chest). For each direction round the neck the surface is read from above, from the neck's rim outward, and the band is laid
    # along that surface by its own length: to the sheet's reach at the sides, shorter at the front, where the chest falls away.
    T_ROWS = (0.0, 0.05, 0.11, 0.16, 0.21, 0.27, 0.40, 0.55, 0.70, 0.82, 0.89, 0.95, 1.0)  # across the band: rim, two fine lines, field, rim
    T_LIFT = (0.0, 0.0080, 0.0110, 0.0030, 0.0110, 0.0040, 0.0040, 0.0040, 0.0040, 0.0040, 0.0115, 0.0080, 0.0)  # raised lines, in metres
    side_w = max(0.02 * H, reach - n_rx)
    grid = [[None] * NC for _ in T_ROWS]
    for i in range(NC):
        a = 2 * math.pi * i / NC
        ca, sa = math.cos(a), math.sin(a)  # sa = -1 at the front
        front = max(0.0, -sa)
        width = side_w * (1.0 + 0.35 * front ** 2 - 0.12 * max(0.0, sa))
        z_lim = (cb_f - 0.03 * (1.0 - front ** 2)) * H  # at the front the rim ends at the sheet's collar bottom
        prof = []  # the surface along this direction: (length along it, point, normal)
        arc, prev = 0.0, None
        for k in range(0, 180):
            u = k * 0.002
            rx, ry = n_rx + u, n_ry + u
            hit, nor, _, _ = bvh_all.ray_cast(Vector((rx * ca, n_cy + ry * sa, z_cast)), Vector((0, 0, -1)))
            if hit is None or (prev is not None and prev.z - hit.z > 0.05):  # past the shoulder, or a fall onto the arms below
                break
            if prev is not None:
                arc += (hit - prev).length
            prof.append((arc, hit.copy(), nor.copy()))
            prev = hit
            if arc > width or (front > 0.2 and hit.z < z_lim):
                break
        for ir, t in enumerate(T_ROWS):
            want = t * min(width, prof[-1][0])
            k = next((k for k in range(1, len(prof)) if prof[k][0] >= want), len(prof) - 1) if len(prof) > 1 else 0
            if k == 0:
                pt, nr_ = prof[0][1], prof[0][2]
            else:
                (a0, p0, n0), (a1, p1, n1) = prof[k - 1], prof[k]
                q = 0.0 if a1 - a0 < 1e-9 else (want - a0) / (a1 - a0)
                pt, nr_ = p0.lerp(p1, q), n0.lerp(n1, q).normalized()
            if nr_.z < 0.15:
                nr_ = Vector((nr_.x, nr_.y, 0.15)).normalized()
            grid[ir][i] = (pt, nr_)
    # one smooth rim, not a wavy one: each row is eased along the band
    rows_p = []
    for ir, row in enumerate(grid):
        ps = [sum((row[(i + k) % NC][0] for k in (-2, -1, 0, 1, 2)), Vector()) / 5 for i in range(NC)]
        ns = [sum((row[(i + k) % NC][1] for k in (-2, -1, 0, 1, 2)), Vector()).normalized() for i in range(NC)]
        rows_p.append([p + n * (0.0015 + T_LIFT[ir]) for p, n in zip(ps, ns)])
    top = rows_p
    grid = [[p for p in r] for r in rows_p]
    under = [[p - Vector((0, 0, 0.004)) for p in rows_p[0]], [p - Vector((0, 0, 0.004)) for p in rows_p[-1]]]
    loft(bm, [under[0]] + top + [under[1]], mat=MAT_GOLD)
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

    dome_top = max(DOME_TOP * H, skull_top + 0.012)  # the dome's own top under the emblem (the sheet's "cap dome top" row is the emblem's)
    ring_out = 0.5 * TW["crown at base (ring)"] * H
    temple = max(abs(v.co.x) for v in head_v if ring_b - 0.02 <= v.co.z <= ring_b + 0.02 and ear_w[v.index] < 0.5)
    ring_add = 0.014
    base_r = [max(skull_r(2 * math.pi * i / NCAP, ring_b - 0.03, ring_t + 0.02), 0.05) for i in range(NCAP)]
    base_r = [(base_r[i - 1] + 2 * base_r[i] + base_r[(i + 1) % NCAP]) / 4 for i in range(NCAP)]
    ring_add = max(0.010, ring_out - max(base_r[0], base_r[NCAP // 2]))  # the ring's width is the sheet's
    ring_add = max(ring_add, 0.020)  # the band stands proud of the dome, as on the sheet
    levels = [(ring_b, 0.004, "in"), (ring_b - 0.004, ring_add * 0.85, "ring"), (ring_b + 0.008, ring_add, "ring"), (ring_t - 0.008, ring_add, "ring"), (ring_t, ring_add * 0.85, "ring"), (ring_t + 0.004, 0.012, "cap")]
    nlev = 9
    for i in range(1, nlev):
        levels.append((ring_t + (dome_top - ring_t) * i / nlev, 0.012, "cap"))
    cap_rings = []
    for z, add, kind in levels:
        ring = []
        for i in range(NCAP):
            ang = 2 * math.pi * i / NCAP
            if kind == "cap" and z > ring_t + 0.01:
                u = (z - ring_t) / (dome_top - ring_t)
                r = max(skull_r(ang, z - 0.01, z + 0.05) + 0.008, (base_r[i] + 0.012) * math.sqrt(max(0.0, 1 - u ** 1.5)))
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
        ang = -math.pi / 2 + 2 * math.pi * k / NSTUD
        i = int(round(ang / (2 * math.pi) * NCAP)) % NCAP
        r = base_r[i] + ring_add - 0.0090  # set into the ring: a low round stone, not a knob
        ellipsoid(bm, (hc.x + r * math.cos(ang), hc.y + r * math.sin(ang), zr), (0.010, 0.010, 0.010), u=8, v=6, mat=MAT_RED if k % 2 else MAT_BLACK)

    # --- the horned emblem on the ring's front: a scorpion, its two claws raised as horns to the crown's top ---
    fr_i = (3 * NCAP) // 4  # front, -Y
    cap_front = sorted((ring[fr_i].z, ring[fr_i].y) for ring in cap_rings)

    def yf(z):
        """The cap's front (y) at height z."""
        if z >= cap_front[-1][0]:
            return hc.y - 0.02
        for (z0, y0), (z1, y1) in zip(cap_front, cap_front[1:]):
            if z0 <= z <= z1:
                return y0 + (y1 - y0) * (z - z0) / max(1e-6, z1 - z0)
        return cap_front[0][1]

    z_emb0 = ring_b + 0.005
    z_emb1 = dome_top + 0.022 * H * 0.0 + 0.012
    nseg = 6
    for k in range(nseg):
        t = k / (nseg - 1)
        z = z_emb0 + (z_emb1 - z_emb0) * t
        wseg = (0.030 - 0.010 * abs(t - 0.45) * 2) * 1.0
        yb = yf(z)
        ellipsoid(bm, (0.0, yb - 0.006, z), (wseg, 0.020, 0.024), u=10, v=6, mat=MAT_GOLD)
        if 0 < k < nseg - 1:  # legs
            for sx in (-1, 1):
                tube(bm, [(sx * wseg * 0.8, yb - 0.012, z), (sx * (wseg + 0.030), yb - 0.004, z + 0.012), (sx * (wseg + 0.050), yb + 0.012, z - 0.012)], [0.007, 0.006, 0.004], segs=6, mat=MAT_GOLD)
    y_h = yf(dome_top - 0.01) - 0.006
    span = 0.5 * TW["crown at top (horn span)"] * H - 0.012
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
        tip_x, tip_f = SHEET["blade_tips_frac_H"]["sheet_right" if fx > 0 else "sheet_left"][:2]
        tip = Vector((tip_x * H, g.y, tip_f * H))  # the sheet's own tip
        d = (tip - g).normalized()
        top_fist = g + d * (hi - 0.006)  # the grip ends inside the fist
        bot_fist = g + d * (lo + 0.006)
        hr = 0.024
        tube(bm, [bot_fist, top_fist], [hr, hr], segs=10, mat=MAT_GOLD)  # a plain grip, hidden in the fist
        side_v = Vector((d.z, 0.0, -d.x))  # across the blade, in the front plane
        nrm = Vector((0.0, -1.0, 0.0))
        # leaf blade with a mid ridge: sections are flat diamonds
        b0 = top_fist - d * 0.020  # the blade rises out of the fist
        L = (tip - b0).length
        bw = 0.5 * BLADE_W * H
        secs = []
        for s, wf in ((0.0, 0.74), (0.08, 0.90), (0.20, 0.98), (0.32, 1.0), (0.50, 0.88), (0.68, 0.66), (0.84, 0.38), (0.95, 0.14)):
            c = b0 + d * (L * s)
            hw = bw * wf
            tk = 0.011 * (0.5 + 0.5 * wf)
            secs.append([c + side_v * hw, c + nrm * tk, c - side_v * hw, c - nrm * tk])
        secs.append([tip, tip, tip, tip])
        for sa_, sb_ in zip(secs, secs[1:]):  # each facet has its own corners, so the ridge and the edges stay crisp
            for k in range(4):
                q = [sa_[k], sa_[(k + 1) % 4], sb_[(k + 1) % 4], sb_[k]]
                if (q[2] - q[3]).length < 1e-6:
                    q = q[:3]
                bm.faces.new([bm.verts.new(x) for x in q]).material_index = MAT_GOLD
        blades[side] = {"tip": tip, "fist": g, "handle_bottom": bot_fist}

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
        "shoulder_top_z": max(v.co.z for v in bm_h.verts if sum(v[dl].get(vg[n], 0.0) for n in ("upperarm_l", "upperarm_r") if n in vg) > 0.5),
        "wrist_z": [lm["hand_l_head"].z, lm["hand_r_head"].z], "wrist_x": [lm["hand_l_head"].x, lm["hand_r_head"].x],
        "H": H, "hem_z": hem_f * H, "robe_front_y_hem": CY - b_hem, "robe_top_z": robe_top_f * H, "SB": SB, "SH": SH,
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
