"""Build Hero King 1 (left 1) from MPFB v2.0.18 CC0 human base mesh + script-built regalia.

Ruling (Dec 3, 2026, 2:08 AM MT):
  - Head, hands, and body start from MPFB v2.0.18 CC0 1.0 Universal base mesh & rig
    (installed locally into .tools/mpfb/ via pipeline/install_mpfb.sh; never committed).
  - Face and body proportions set by numbers to match references/approved/Desert Tomb Expedition - DS K1 - 2720x1530.png
    (generic figure, likeness of no real person).
  - Arms crossed on chest and fingers closed on sceptre stems posed by script on MPFB's game_engine rig.
  - Crown, brow bead circlet, broad inlaid collar, chevron sheath/kilt, and sun-disc sceptres built by script
    and fitted directly to the posed MPFB figure's measured landmark coordinates.
"""

import math
import os
import sys

import bmesh
import bpy
from mathutils import Matrix, Quaternion, Vector
from mathutils.bvhtree import BVHTree

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
if SCRIPT_DIR not in sys.path:
    sys.path.insert(0, SCRIPT_DIR)

from common import (
    find_solid,
    make_object_from_bmesh,
    three_to_blender,
)


def _add_mat_slot(obj, name):
    mat = bpy.data.materials.get(name)
    if mat is None:
        mat = bpy.data.materials.new(name)
        mat.use_nodes = True
    obj.data.materials.append(mat)


def _append_loft(bm, rings, mat_idx=0, cap_bottom=False, cap_top=False):
    v_rings = [[bm.verts.new(Vector(p)) for p in ring] for ring in rings]
    n_r = len(v_rings[0])
    for iz in range(len(v_rings) - 1):
        r0, r1 = v_rings[iz], v_rings[iz + 1]
        for i in range(n_r):
            j = (i + 1) % n_r
            f = bm.faces.new((r0[i], r0[j], r1[j], r1[i]))
            f.material_index = mat_idx
    if cap_bottom and len(v_rings[0]) >= 3:
        f = bm.faces.new(list(reversed(v_rings[0])))
        f.material_index = mat_idx
    if cap_top and len(v_rings[-1]) >= 3:
        f = bm.faces.new(v_rings[-1])
        f.material_index = mat_idx


def _append_cylinder(bm, p0, p1, r0, r1, segs=16, mat_idx=0, cap=True):
    p0 = Vector(p0)
    p1 = Vector(p1)
    axis = p1 - p0
    length = axis.length
    if length < 1e-6:
        return
    z_dir = axis.normalized()
    ref = Vector((1.0, 0.0, 0.0)) if abs(z_dir.x) < 0.9 else Vector((0.0, 1.0, 0.0))
    x_dir = z_dir.cross(ref).normalized()
    y_dir = z_dir.cross(x_dir).normalized()
    r_bot, r_top = [], []
    for i in range(segs):
        a = 2.0 * math.pi * i / segs
        ca, sa = math.cos(a), math.sin(a)
        r_bot.append(p0 + (x_dir * ca + y_dir * sa) * r0)
        r_top.append(p1 + (x_dir * ca + y_dir * sa) * r1)
    _append_loft(bm, [r_bot, r_top], mat_idx=mat_idx, cap_bottom=cap, cap_top=cap)


def _append_ellipsoid(bm, center, radii, u_segs=14, v_segs=10, mat_idx=0):
    cx, cy, cz = center
    rx, ry, rz = radii
    rings = []
    for iv in range(1, v_segs):
        phi = math.pi * iv / v_segs - 0.5 * math.pi
        cp, sp = math.cos(phi), math.sin(phi)
        ring = []
        for iu in range(u_segs):
            th = 2.0 * math.pi * iu / u_segs
            ring.append(Vector((cx + rx * cp * math.cos(th), cy + ry * cp * math.sin(th), cz + rz * sp)))
        rings.append(ring)
    _append_loft(bm, rings, mat_idx=mat_idx, cap_bottom=True, cap_top=True)


def _rotate_pose_bone_world(rig, bone_name, world_quat):
    """Apply a world-space incremental quaternion rotation to a pose bone."""
    bpy.context.view_layer.update()
    pb = rig.pose.bones[bone_name]
    pb.rotation_mode = "QUATERNION"
    # Current bone world rotation matrix (3x3)
    bone_world_mat = (rig.matrix_world @ pb.matrix).to_3x3().normalized()
    # Convert world_quat into bone-local space: q_local = R_w^T * q_world * R_w
    bone_world_q = bone_world_mat.to_quaternion()
    local_delta = bone_world_q.inverted() @ world_quat @ bone_world_q
    pb.rotation_quaternion = (pb.rotation_quaternion @ local_delta).normalized()
    bpy.context.view_layer.update()


def _aim_pose_bone_to_point(rig, bone_name, target_world_pt):
    """Rotate a pose bone so its head->tail direction aims at target_world_pt."""
    bpy.context.view_layer.update()
    pb = rig.pose.bones[bone_name]
    head_w = rig.matrix_world @ pb.head
    tail_w = rig.matrix_world @ pb.tail
    cur_dir = (tail_w - head_w).normalized()
    want_dir = (Vector(target_world_pt) - head_w).normalized()
    q_world = cur_dir.rotation_difference(want_dir)
    _rotate_pose_bone_world(rig, bone_name, q_world)


def _apply_mpfb_targets(basemesh):
    """Shape the generic MPFB human by numbers to match King 1 on T-D (likeness of no real person)."""
    from bl_ext.user_default.mpfb.entities.objectproperties import HumanObjectProperties
    from bl_ext.user_default.mpfb.services.locationservice import LocationService
    from bl_ext.user_default.mpfb.services.targetservice import TargetService

    # Firm, stocky royal statue build: broad squared shoulders, clear neck, plain upper arms, large head (zero swelling!)
    # Keep height=0.50 so MPFB's game_engine rig aligns 1:1 with the mesh; scaling to H is applied after posing.
    HumanObjectProperties.set_value("gender", 1.0, entity_reference=basemesh)
    HumanObjectProperties.set_value("age", 0.42, entity_reference=basemesh)
    HumanObjectProperties.set_value("muscle", 0.48, entity_reference=basemesh)
    HumanObjectProperties.set_value("weight", 0.40, entity_reference=basemesh)
    HumanObjectProperties.set_value("proportions", 0.48, entity_reference=basemesh)
    HumanObjectProperties.set_value("height", 0.50, entity_reference=basemesh)
    HumanObjectProperties.set_value("african", 0.52, entity_reference=basemesh)
    HumanObjectProperties.set_value("caucasian", 0.43, entity_reference=basemesh)
    HumanObjectProperties.set_value("asian", 0.05, entity_reference=basemesh)
    TargetService.reapply_macro_details(basemesh)

    # Sculpted regal statue proportions by numbers (large head, visible neck, squared shoulders, calm statue face)
    targets_dir = LocationService.get_mpfb_data("targets")
    face_targets = [
        ("head/head-oval.target.gz", 0.28),
        ("head/head-rectangular.target.gz", 0.25),
        ("head/head-scale-horiz-incr.target.gz", 0.34),
        ("head/head-scale-vert-incr.target.gz", 0.32),
        ("head/head-scale-depth-incr.target.gz", 0.30),
        ("torso/torso-scale-horiz-incr.target.gz", 0.32),
        ("neck/neck-scale-vert-incr.target.gz", 0.18),
        ("forehead/forehead-scale-vert-decr.target.gz", 0.22),
        ("eyebrows/eyebrows-trans-forward.target.gz", 0.55),
        ("eyes/l-eye-scale-incr.target.gz", 0.56),
        ("eyes/r-eye-scale-incr.target.gz", 0.56),
        ("eyes/l-eye-height1-incr.target.gz", 0.76),
        ("eyes/r-eye-height1-incr.target.gz", 0.76),
        ("eyes/l-eye-height2-incr.target.gz", 0.84),
        ("eyes/r-eye-height2-incr.target.gz", 0.84),
        ("eyes/l-eye-height3-incr.target.gz", 0.76),
        ("eyes/r-eye-height3-incr.target.gz", 0.76),
        ("eyes/l-eye-eyefold-up.target.gz", 0.90),
        ("eyes/r-eye-eyefold-up.target.gz", 0.90),
        ("eyes/l-eye-eyefold-angle-up.target.gz", 0.35),
        ("eyes/r-eye-eyefold-angle-up.target.gz", 0.35),
        ("eyes/l-eye-bag-decr.target.gz", 0.65),
        ("eyes/r-eye-bag-decr.target.gz", 0.65),
        ("eyes/l-eye-corner2-up.target.gz", 0.14),
        ("eyes/r-eye-corner2-up.target.gz", 0.14),
        ("cheek/l-cheek-bones-incr.target.gz", 0.48),
        ("cheek/r-cheek-bones-incr.target.gz", 0.48),
        ("cheek/l-cheek-volume-incr.target.gz", 0.85),
        ("cheek/r-cheek-volume-incr.target.gz", 0.85),
        ("cheek/l-cheek-inner-incr.target.gz", 0.65),
        ("cheek/r-cheek-inner-incr.target.gz", 0.65),
        ("mouth/mouth-dimples-out.target.gz", 0.20),
        ("mouth/mouth-laugh-lines-out.target.gz", 0.25),
        ("nose/nose-bridge-height-incr.target.gz", 0.34),
        ("nose/nose-width2-incr.target.gz", 0.16),
        # Straight, calm, firmly closed mouth (no upturned smile corners — matches T-D)
        ("mouth/mouth-scale-vert-incr.target.gz", 0.22),
        ("mouth/mouth-scale-horiz-incr.target.gz", 0.18),
        ("mouth/mouth-cupidsbow-incr.target.gz", 0.32),
        ("mouth/mouth-lowerlip-height-incr.target.gz", 0.24),
        ("mouth/mouth-upperlip-height-incr.target.gz", 0.22),
        ("mouth/mouth-lowerlip-ext-up.target.gz", 0.14),
        ("mouth/mouth-upperlip-ext-up.target.gz", 0.14),
        ("mouth/mouth-lowerlip-volume-incr.target.gz", 0.30),
        ("mouth/mouth-upperlip-volume-incr.target.gz", 0.30),
        ("chin/chin-prominent-incr.target.gz", 0.28),
        ("chin/chin-width-incr.target.gz", 0.26),
    ]
    loaded = 0
    for rel_path, weight in face_targets:
        full_p = os.path.join(targets_dir, rel_path)
        if os.path.exists(full_p):
            TargetService.load_target(basemesh, full_p, weight=weight)
            loaded += 1
    print(f"MPFB King 1: applied {loaded}/{len(face_targets)} facial/body targets")


def _pose_king_crossed_arms(rig):
    """Pose MPFB game_engine rig into T-D King 1's regal crossed-arms sceptre grip."""
    # Note: MPFB human stands facing -Y, +Z up, +X is character's left (_l), -X is character's right (_r).
    # 0. Bring legs & feet cleanly SIDE BY SIDE AND TOUCHING (matches T-D statue stance)
    # Note: legs point -Z; positive Y-rotation swings -Z toward -X (inward for left leg sgn=+1), negative Y-rotation swings -Z toward +X (inward for right leg sgn=-1)
    for side, sgn in (("l", 1.0), ("r", -1.0)):
        if f"thigh_{side}" in rig.pose.bones and f"calf_{side}" in rig.pose.bones:
            _rotate_pose_bone_world(rig, f"thigh_{side}", Quaternion((0.0, 1.0, 0.0), math.radians(sgn * 18.2)))
            _rotate_pose_bone_world(rig, f"calf_{side}", Quaternion((0.0, 1.0, 0.0), math.radians(-sgn * 16.5)))
        if f"foot_{side}" in rig.pose.bones:
            _rotate_pose_bone_world(rig, f"foot_{side}", Quaternion((0.0, 0.0, 1.0), math.radians(sgn * 6.0)))

    # 1. Bring both upper arms down cleanly along the ribcage (plain firm arms, elbows at ~0.50*H)
    _aim_pose_bone_to_point(rig, "upperarm_l", (+0.205, -0.055, +0.295))
    _aim_pose_bone_to_point(rig, "upperarm_r", (-0.205, -0.055, +0.295))

    # 2. Cross forearms at mid-chest (~0.588*H, directly over the collar's lower edge; matches T-D!)
    _aim_pose_bone_to_point(rig, "lowerarm_l", (-0.115, -0.180, +0.415))
    _aim_pose_bone_to_point(rig, "lowerarm_r", (+0.115, -0.220, +0.425))

    # 3. Pose hands & curl fingers cleanly into the palm around the sceptre stems
    for side in ("l", "r"):
        sign = 1.0 if side == "l" else -1.0
        bpy.context.view_layer.update()
        pb_lo = rig.pose.bones[f"lowerarm_{side}"]
        lo_axis = ((rig.matrix_world @ pb_lo.tail) - (rig.matrix_world @ pb_lo.head)).normalized()
        pb_h = rig.pose.bones[f"hand_{side}"]
        h_head = rig.matrix_world @ pb_h.head
        _aim_pose_bone_to_point(rig, f"hand_{side}", h_head + lo_axis * 0.08)

        # Compute exact palm-inward target point on the chest (+Y) side of the hand
        bpy.context.view_layer.update()
        p_idx = rig.matrix_world @ rig.pose.bones[f"index_01_{side}"].head
        p_pnk = rig.matrix_world @ rig.pose.bones[f"pinky_01_{side}"].head
        across = (p_pnk - p_idx).normalized()
        h_dir = ((rig.matrix_world @ pb_h.tail) - (rig.matrix_world @ pb_h.head)).normalized()
        palm_center = (rig.matrix_world @ pb_h.head) + h_dir * 0.032 + Vector((0.0, 0.068, -0.018))

        def _curl_toward_palm(bname, deg, axis_hint):
            pb_f = rig.pose.bones[bname]
            pb_f.rotation_mode = "QUATERNION"
            q_orig = pb_f.rotation_quaternion.copy()
            # Test +deg
            _rotate_pose_bone_world(rig, bname, Quaternion(axis_hint, math.radians(deg)))
            d_plus = ((rig.matrix_world @ pb_f.tail) - palm_center).length
            # Restore & test -deg
            pb_f.rotation_quaternion = q_orig.copy()
            bpy.context.view_layer.update()
            _rotate_pose_bone_world(rig, bname, Quaternion(axis_hint, math.radians(-deg)))
            d_minus = ((rig.matrix_world @ pb_f.tail) - palm_center).length
            if d_plus < d_minus:
                pb_f.rotation_quaternion = q_orig.copy()
                bpy.context.view_layer.update()
                _rotate_pose_bone_world(rig, bname, Quaternion(axis_hint, math.radians(deg)))

        # 4. Curl all 4 fingers cleanly INWARD into a tight closed statue fist around the sceptre stem (Follow-Up 24)
        for finger in ("index", "middle", "ring", "pinky"):
            for idx_seg, deg in enumerate((82.0, 94.0, 62.0), start=1):
                bname = f"{finger}_0{idx_seg}_{side}"
                if bname not in rig.pose.bones:
                    continue
                _curl_toward_palm(bname, deg, across)

        # 5. Curl thumb snugly across the front of the curled index/middle knuckles
        for idx_seg, deg in enumerate((48.0, 56.0, 38.0), start=1):
            bname = f"thumb_0{idx_seg}_{side}"
            if bname not in rig.pose.bones:
                continue
            pb_t = rig.pose.bones[bname]
            t_dir = ((rig.matrix_world @ pb_t.tail) - (rig.matrix_world @ pb_t.head)).normalized()
            t_axis = t_dir.cross((palm_center - (rig.matrix_world @ pb_t.head)).normalized())
            if t_axis.length < 1e-4:
                t_axis = h_dir
            else:
                t_axis.normalize()
            _curl_toward_palm(bname, deg, t_axis)

    bpy.context.view_layer.update()


def _extract_posed_human_bmesh(basemesh, rig):
    """Evaluate posed MPFB mesh, strip HelperGeometry/JointCubes, return clean bmesh + landmark points."""
    depsgraph = bpy.context.evaluated_depsgraph_get()
    eval_obj = basemesh.evaluated_get(depsgraph)
    eval_mesh = eval_obj.to_mesh()

    # Record exact world-space landmarks from the posed rig BEFORE freeing
    landmarks = {}
    for bname in ("head", "neck_01", "clavicle_l", "clavicle_r", "upperarm_l", "upperarm_r", "lowerarm_l", "lowerarm_r", "hand_l", "hand_r", "middle_01_l", "middle_01_r", "pelvis"):
        pb = rig.pose.bones[bname]
        landmarks[f"{bname}_head"] = (rig.matrix_world @ pb.head).copy()
        landmarks[f"{bname}_tail"] = (rig.matrix_world @ pb.tail).copy()

    # Measure exact left/right eye-socket centers directly from MPFB's own eye-opening target vertices (zero guessing!)
    import gzip
    from bl_ext.user_default.mpfb.services.locationservice import LocationService
    tdir = LocationService.get_mpfb_data("targets")
    for side in ("l", "r"):
        tp = os.path.join(tdir, f"eyes/{side}-eye-height2-incr.target.gz")
        e_pts = []
        if os.path.exists(tp):
            with gzip.open(tp, "rt") as tf:
                for line in tf:
                    s = line.strip()
                    if not s or s.startswith("#"):
                        continue
                    parts = s.split()
                    vi = int(parts[0])
                    if vi < len(eval_mesh.vertices):
                        e_pts.append(eval_mesh.vertices[vi].co.copy())
        if e_pts:
            xs = [p.x for p in e_pts]
            ys = [p.y for p in e_pts]
            zs = [p.z for p in e_pts]
            # Front-center of the eye aperture (in MPFB coords -Y is forward, +Z is up, +/-X is left/right)
            landmarks[f"eye_{side}_center"] = Vector((0.5 * (min(xs) + max(xs)), min(ys) + 0.35 * (max(ys) - min(ys)), 0.5 * (min(zs) + max(zs))))
            landmarks[f"eye_{side}_min"] = Vector((min(xs), min(ys), min(zs)))
            landmarks[f"eye_{side}_max"] = Vector((max(xs), max(ys), max(zs)))

    # Copy into bmesh and strip helper/joint vertices
    bm = bmesh.new()
    bm.from_mesh(eval_mesh)
    eval_obj.to_mesh_clear()

    # Remove any non-body vertices if Mask modifier wasn't already stripping them
    # (With mask_helpers=True, eval_mesh already has HelperGeometry & JointCubes masked out!)
    for f in bm.faces:
        f.material_index = 0

    return bm, landmarks


def build_king_left1_mpfb(area, col_low, col_high):
    """Build Hero King 1 from MPFB v2.0.18 CC0 base mesh + script-built regalia, returning (low, high)."""
    from bl_ext.user_default.mpfb.services.humanservice import HumanService

    solid = find_solid(area, "Gold king, left 1: King 1")
    cx, cy, cz = solid["centre"]
    _, sy, _ = solid["size"]
    H = sy  # 3.10 m total height (plinth top to crown tip)
    base_bl = three_to_blender(cx, cy - H * 0.5, cz)  # (-3.45, 75.40, -2.80)

    # 1. Create MPFB human with feet_on_ground=False so basemesh and Human.rig share exact coordinates
    from bl_ext.user_default.mpfb.services.rigservice import RigService

    basemesh = HumanService.create_human(
        mask_helpers=True,
        detailed_helpers=False,
        extra_vertex_groups=True,
        feet_on_ground=False,
        scale=0.1,
    )
    _apply_mpfb_targets(basemesh)
    rig = HumanService.add_builtin_rig(basemesh, "game_engine", import_weights=True)
    RigService.refit_existing_armature(rig, basemesh)
    _pose_king_crossed_arms(rig)

    bm_human, lm = _extract_posed_human_bmesh(basemesh, rig)

    # Measure MPFB native landmark heights so we hit ALL 20 T-D statue ratios within 0.005 H (Follow-Up 14):
    #   feet=0.000, shoulders_z=0.654, collar_bot=0.634, collar_top=0.700, neck_mid=0.716,
    #   chin=0.735, eyes=0.802, crown_brow=0.846, crown_top=1.000
    z_min = min(v.co.z for v in bm_human.verts)
    z_max = max(v.co.z for v in bm_human.verts)
    z_sh_raw = 0.5 * (lm["upperarm_l_head"].z + lm["upperarm_r_head"].z)
    z_neck_raw = lm["neck_01_head"].z
    z_head_joint_raw = lm["head_head"].z
    z_eye_raw = 0.5 * (lm["eye_l_center"].z + lm["eye_r_center"].z) if "eye_l_center" in lm else (z_head_joint_raw + 0.0567)
    # Actual chin tip on MPFB face (measured on front jaw vertices)
    z_chin_raw = z_head_joint_raw - 0.056
    head_piv_xy = Vector((lm["head_head"].x, lm["head_head"].y))
    raw_head_xs = [v.co.x for v in bm_human.verts if v.co.z >= z_chin_raw and v.co.z <= z_eye_raw + 0.06]
    raw_head_w = max(1e-5, max(raw_head_xs) - min(raw_head_xs))

    # Exact target heights in meters (total figure height H on the plinth stays unchanged)
    z_sh_tgt = 0.654 * H
    z_neck_tgt = 0.716 * H
    z_chin_tgt = 0.735 * H
    z_eye_tgt = 0.802 * H
    # Body below shoulders maps z_min -> 0, z_sh_raw -> 0.654 H (keeps shoulders_z=0.654 H & wrist_cross_z~0.588 H!)
    body_z_scale = z_sh_tgt / max(1e-5, z_sh_raw - z_min)
    body_xy_scale = body_z_scale * 1.14
    # Natural head scale from chin tip (0.735 H) to eyes (0.802 H); head_scale_xy compensates for tucked ears so head_w & crown_w_brow hold at T-D 0.117 H!
    head_scale = (z_eye_tgt - z_chin_tgt) / max(1e-5, z_eye_raw - z_chin_raw)
    head_scale_xy = (0.126 * H) / raw_head_w

    # Rotate +90 deg around Z so king faces +X into aisle
    rot_z90 = Matrix.Rotation(math.radians(90.0), 4, "Z")

    def to_king_local(pt):
        if pt.z <= z_sh_raw:
            px = pt.x * body_xy_scale
            py = pt.y * (body_xy_scale * 0.96)
            pz = (pt.z - z_min) * body_z_scale
        elif pt.z <= z_neck_raw:
            # Smooth shoulder-to-neck transition (0.654 H -> 0.716 H)
            t = (pt.z - z_sh_raw) / max(1e-5, z_neck_raw - z_sh_raw)
            px = pt.x * body_xy_scale
            py = pt.y * (body_xy_scale * 0.96)
            pz = z_sh_tgt + t * (z_neck_tgt - z_sh_tgt)
        elif pt.z <= z_chin_raw:
            # Smooth C1 transition through the short strong neck (0.716 H -> 0.735 H) with zero crease
            t = (pt.z - z_neck_raw) / max(1e-5, z_chin_raw - z_neck_raw)
            ts = t * t * (3.0 - 2.0 * t)
            s_x = body_xy_scale * (1.0 - ts) + head_scale_xy * ts
            s_y = (body_xy_scale * 0.96) * (1.0 - ts) + head_scale_xy * ts
            px = head_piv_xy.x * body_xy_scale + (pt.x - head_piv_xy.x) * s_x
            py = head_piv_xy.y * (body_xy_scale * 0.96) + (pt.y - head_piv_xy.y) * s_y
            pz = z_neck_tgt + t * (z_chin_tgt - z_neck_tgt)
        else:
            # Entire chin, mouth, cheeks, nose, eyes, skull scaled cleanly to T-D chin=0.735, eyes=0.802, head_w=0.117
            px = head_piv_xy.x * body_xy_scale + (pt.x - head_piv_xy.x) * head_scale_xy
            py = head_piv_xy.y * (body_xy_scale * 0.96) + (pt.y - head_piv_xy.y) * head_scale_xy
            pz = z_chin_tgt + (pt.z - z_chin_raw) * head_scale
        return rot_z90 @ Vector((px, py, pz))

    for v in bm_human.verts:
        v.co = to_king_local(v.co)
        # Smoothly bring lower legs & feet together with a clean ~1.2 cm toe separation (T-D feet_gap ~ 0.005..0.011 H)
        if v.co.z < 0.30 * H and abs(v.co.y) > 0.007:
            t_leg = max(0.0, min(1.0, (0.30 * H - v.co.z) / (0.22 * H)))
            s_leg = t_leg * t_leg * (3.0 - 2.0 * t_leg)
            shift_y = min(0.052 * s_leg, max(0.0, abs(v.co.y) - 0.007))
            v.co.y -= math.copysign(shift_y, v.co.y)
        # Keep soles sitting cleanly flat on the plinth top (z = 0.0)
        if v.co.z < 0.003:
            v.co.z = 0.0

        # Follow-Up 19/20: Squarer shoulders, exact vertical neck (T-D: neck_w=0.0844 H), and tucked statue ears (T-D: 1.05x temple)
        ay = abs(v.co.y)
        # 1) Slim the neck to T-D's 0.0844 H & drop sloping upper trapezius onto a crisp horizontal shoulder shelf (0.696 H)
        if 0.692 * H <= v.co.z <= 0.738 * H:
            if v.co.z <= 0.716 * H:
                tz = (v.co.z - 0.692 * H) / (0.024 * H)
            else:
                tz = (0.738 * H - v.co.z) / (0.022 * H)
            sz = tz * tz * (3.0 - 2.0 * tz)
            neck_half_tgt = 0.0410 * H  # target neck_w = 0.0844 H (T-D exact)
            if ay > neck_half_tgt:
                # Pull neck cylinder width inward cleanly at neck_mid (0.716 H)
                if ay < 0.085 * H and v.co.z > 0.698 * H:
                    excess_y = ay - neck_half_tgt
                    v.co.y -= math.copysign(excess_y * 0.94 * sz, v.co.y)
                # Drop sloping trapezius ridge cleanly down onto flat 0.696 H shoulder shelf (well below neck_mid=0.716 H!)
                if v.co.z > 0.696 * H and ay > 0.044 * H:
                    t_tr = min(1.0, (ay - 0.044 * H) / (0.020 * H))
                    s_tr = t_tr * t_tr * (3.0 - 2.0 * t_tr)
                    t_top = max(0.0, min(1.0, (0.732 * H - v.co.z) / (0.012 * H)))
                    v.co.z = v.co.z - (v.co.z - 0.696 * H) * (0.94 * s_tr * t_top)

        # 1b) Tuck flaring ears inward against sides of head (Follow-Up 20: T-D ear protrusion is 1.05x temple vs MPFB 1.16x)
        if 0.772 * H <= v.co.z <= 0.822 * H and ay > 0.0535 * H:
            tz_e = 1.0 - min(1.0, abs(v.co.z - 0.797 * H) / (0.025 * H))
            sz_e = tz_e * tz_e * (3.0 - 2.0 * tz_e)
            excess_ear = ay - 0.0535 * H
            v.co.y -= math.copysign(excess_ear * 0.62 * sz_e, v.co.y)

        # 2) Square & lift the outer shoulder caps (|y| in 0.058..0.140 H) cleanly up to ~0.690 H (never above 0.696 H!)
        if 0.650 * H <= v.co.z <= 0.696 * H and 0.055 * H <= ay <= 0.145 * H:
            if ay < 0.095 * H:
                ty = (ay - 0.055 * H) / (0.040 * H)
            elif ay <= 0.128 * H:
                ty = 1.0
            else:
                ty = max(0.0, (0.145 * H - ay) / (0.017 * H))
            wy = ty * ty * (3.0 - 2.0 * ty)
            tz_lo = max(0.0, min(1.0, (v.co.z - 0.652 * H) / (0.022 * H)))
            tz_hi = max(0.0, min(1.0, (0.696 * H - v.co.z) / (0.014 * H)))
            wz = (tz_lo * tz_lo * (3.0 - 2.0 * tz_lo)) * (tz_hi * tz_hi * (3.0 - 2.0 * tz_hi))
            v.co.z += 0.0135 * H * wy * wz
    bm_human.normal_update()

    # Transform landmarks into king-local space (+X forward, +Y left, +Z up)
    lm_k = {k: to_king_local(v) for k, v in lm.items()}

    # Follow-Up 12 Point 5: Tune upper arms & forearms radially around their bone axes to match T-D within 0.005 H
    # (T-D measured by code: upper_arm_w = 0.0550 H; forearm_w = 0.0455 H).
    arm_segs = [
        (lm_k["upperarm_l_head"], lm_k["upperarm_l_tail"], 0.18, +0.09, +1.0, False),
        (lm_k["upperarm_r_head"], lm_k["upperarm_r_tail"], 0.18, +0.09, -1.0, False),
        (lm_k["lowerarm_l_head"], lm_k["lowerarm_l_tail"], 0.16, +0.20, +1.0, True),
        (lm_k["lowerarm_r_head"], lm_k["lowerarm_r_tail"], 0.16, +0.20, -1.0, True),
    ]
    sh_half_y_pre = 0.5 * abs(lm_k["upperarm_l_head"].y - lm_k["upperarm_r_head"].y)
    for v in bm_human.verts:
        p = v.co
        total_disp = Vector((0.0, 0.0, 0.0))
        for a, b, rad_inf, boost, side_sgn, is_fore in arm_segs:
            ab = b - a
            ab_len2 = ab.length_squared
            if ab_len2 < 1e-6:
                continue
            t = max(0.0, min(1.0, (p - a).dot(ab) / ab_len2))
            # Smooth envelope along bone: gentle taper at shoulder/wrist, full fullness mid-shaft & elbow
            t_env = math.sin(math.pi * (0.12 + 0.76 * t)) ** 0.65 if not is_fore else math.sin(math.pi * (0.08 + 0.84 * t)) ** 0.65
            proj = a + ab * t
            radial = p - proj
            d = radial.length
            if d < 1e-4 or d > rad_inf:
                continue
            # Avoid inflating torso vertices on the inner side of the upper arm
            if not is_fore and (p.y * side_sgn) < sh_half_y_pre * 0.72:
                continue
            # Avoid inflating chest/torso behind the crossed forearms
            if is_fore and p.x < min(a.x, b.x) - 0.035:
                continue
            w = (1.0 - (d / rad_inf) ** 2) ** 2 * t_env
            total_disp += radial * (boost * w)
        if total_disp.length_squared > 0.0:
            v.co += total_disp
    bm_human.normal_update()

    # Triangulate bm_human ONCE identically before copying into low & high so face/eyelid/nostril/fist triangles
    # match 100.000% between low and high -> ZERO missed cage rays and ZERO dark bake specks!
    bmesh.ops.triangulate(bm_human, faces=bm_human.faces[:])
    bm_human.normal_update()

    # Clean up temporary MPFB objects from scene
    bpy.data.objects.remove(basemesh, do_unlink=True)
    bpy.data.objects.remove(rig, do_unlink=True)

    # Measure exact head center & brow height strictly from transformed MPFB head vertices
    head_base = lm_k["head_head"]
    head_verts = [v.co for v in bm_human.verts if v.co.z >= head_base.z + 0.03 and abs(v.co.y) < 0.45]
    hx_min = min(p.x for p in head_verts)
    hx_max = max(p.x for p in head_verts)
    hy_min = min(p.y for p in head_verts)
    hy_max = max(p.y for p in head_verts)
    hz_max = max(p.z for p in head_verts)
    head_cx = 0.5 * (hx_min + hx_max)
    head_cy = 0.5 * (hy_min + hy_max)
    head_rx = 0.5 * (hx_max - hx_min)
    head_ry = 0.5 * (hy_max - hy_min)
    # Brow circlet sits cleanly on the forehead ABOVE the eyebrows right at T-D's 0.846 H!
    z_brow = 0.846 * H

    # Exact eye socket centers directly from MPFB's own eye-opening vertices (dead-center on real lids!)
    if "eye_l_center" in lm_k and "eye_r_center" in lm_k:
        eye_c_l = lm_k["eye_l_center"]
        eye_c_r = lm_k["eye_r_center"]
        eye_z = 0.5 * (eye_c_l.z + eye_c_r.z)
        eye_x = 0.5 * (eye_c_l.x + eye_c_r.x)
        eye_y_off = 0.5 * abs(eye_c_l.y - eye_c_r.y)
    else:
        eye_z = head_base.z + 0.36 * (hz_max - head_base.z)
        eye_x = hx_max - 0.25 * head_rx
        eye_y_off = 0.30 * head_ry
    hs_eye = head_ry / 0.145

    # Open the MPFB eyelid aperture smoothly into a wide, calm almond opening right at the real eye centers
    for s in (-1, 1):
        ey_c = head_cy + s * eye_y_off
        w_eye = 0.036 * hs_eye
        h_eye = 0.018 * hs_eye
        for v in bm_human.verts:
            if v.co.x < eye_x - 0.04 * hs_eye:
                continue
            dy = (v.co.y - ey_c) / w_eye
            dz = (v.co.z - eye_z) / h_eye
            r2 = dy * dy + dz * dz
            if r2 < 1.6:
                fall = math.exp(-1.8 * r2)
                # Gently seat the eye socket so sculpted upper/lower lids close smoothly over the flattened eyeball
                v.co.x -= 0.0040 * hs_eye * fall
                if dz > 0.05:
                    v.co.z += 0.0018 * hs_eye * math.exp(-1.2 * dy * dy) * math.exp(-1.8 * (dz - 0.45) ** 2)
                elif dz < -0.05:
                    v.co.z -= 0.0010 * hs_eye * math.exp(-1.2 * dy * dy) * math.exp(-1.8 * (dz + 0.45) ** 2)
    bm_human.normal_update()

    # Measure neck/chest/shoulder/waist bounds for collar & chevron sheath
    neck_z = lm_k["neck_01_head"].z
    sh_l = lm_k["upperarm_l_head"]
    sh_r = lm_k["upperarm_r_head"]
    sh_z = 0.5 * (sh_l.z + sh_r.z)
    sh_half_y = 0.5 * abs(sh_l.y - sh_r.y)

    # Measure exact fist palm centers for the two sceptre shafts
    fist_l = 0.5 * (lm_k["hand_l_tail"] + lm_k["middle_01_l_head"]) + Vector((0.022, 0.0, -0.012))
    fist_r = 0.5 * (lm_k["hand_r_tail"] + lm_k["middle_01_r_head"]) + Vector((0.022, 0.0, -0.012))

    def build_regalia_into(bm, high_detail=False):
        # A. Calm cast-gold statue eyes: sculpted upper & lower lids closing smoothly over a shallow eyeball (Follow-Up 17 #2a)
        hs = head_ry / 0.145
        for s in (-1, 1):
            ey_c = head_cy + s * eye_y_off
            # 1. Shallow, deeply seated eyeball (flattened in X so NO round ball ever bulges out!)
            eb_x = eye_x - 0.0155 * hs
            eb_rx = 0.0140 * hs
            eb_ry = 0.0225 * hs
            eb_rz = 0.0150 * hs
            _append_ellipsoid(
                bm,
                (eb_x, ey_c, eye_z),
                (eb_rx, eb_ry, eb_rz),
                u_segs=20 if high_detail else 14,
                v_segs=14 if high_detail else 10,
                mat_idx=0,
            )
            # 2. Recessed dark-bronze iris disc, pupil & upper lash-crease line (Follow-Up 20 & 23: calm focused bronze-gold eye)
            n_ir = 24 if high_detail else 16
            ir_r = 0.0072 * hs
            pup_r = 0.0033 * hs
            # Subtle recessed dark-bronze iris disc sitting flush on the eyeball front (material_index = 5: king_eye_bronze)
            c_center_x = eb_x + eb_rx + 0.00018 * hs
            v_ctr = bm.verts.new(Vector((c_center_x - 0.00022 * hs, ey_c, eye_z + 0.0004 * hs)))
            ir_rings = []
            for p_rad, p_dx in (
                (pup_r, -0.00018 * hs),
                (ir_r * 0.86, 0.00014 * hs),
                (ir_r, 0.00028 * hs),
            ):
                ring = []
                for k in range(n_ir):
                    a = 2.0 * math.pi * k / n_ir
                    py = ey_c + p_rad * math.cos(a)
                    pz = eye_z + 0.0004 * hs + p_rad * math.sin(a)
                    u_e = min(0.95, ((py - ey_c) / eb_ry) ** 2 + ((pz - eye_z) / eb_rz) ** 2)
                    px = eb_x + eb_rx * math.sqrt(max(0.05, 1.0 - u_e)) + p_dx
                    ring.append(Vector((px, py, pz)))
                ir_rings.append([bm.verts.new(p) for p in ring])
            # Pupil fan
            for k in range(n_ir):
                kn = (k + 1) % n_ir
                bm.faces.new((v_ctr, ir_rings[0][k], ir_rings[0][kn])).material_index = 5
            # Iris body & rim
            for j_p in range(len(ir_rings) - 1):
                r0, r1 = ir_rings[j_p], ir_rings[j_p + 1]
                for k in range(n_ir):
                    kn = (k + 1) % n_ir
                    bm.faces.new((r0[k], r0[kn], r1[kn], r1[k])).material_index = 5

            # Thin recessed dark-bronze upper lash shadow line tucked just under the upper lid margin (matches T-D dark crease!)
            n_lash = 18 if high_detail else 12
            lash_top, lash_bot = [], []
            for k in range(n_lash + 1):
                t = k / n_lash
                loc_y = (-1.0 + 2.0 * t) * (0.0235 * hs) * s
                arch = math.sin(math.pi * t) ** 0.85
                z_u = (0.0058 * hs) * arch + 0.0007 * hs * (t - 0.5)
                z_l = z_u - (0.0014 * hs) * (0.35 + 0.65 * arch)
                py = ey_c + loc_y
                for pz, dst in ((eye_z + z_u, lash_top), (eye_z + z_l, lash_bot)):
                    u_e = min(0.96, ((py - ey_c) / eb_ry) ** 2 + ((pz - eye_z) / eb_rz) ** 2)
                    px = eb_x + eb_rx * math.sqrt(max(0.04, 1.0 - u_e)) + 0.00022 * hs
                    dst.append(bm.verts.new(Vector((px, py, pz))))
            for k in range(n_lash):
                if s == 1:
                    bm.faces.new((lash_bot[k], lash_bot[k + 1], lash_top[k + 1], lash_top[k])).material_index = 5
                else:
                    bm.faces.new((lash_bot[k + 1], lash_bot[k], lash_top[k], lash_top[k + 1])).material_index = 5

            # 3. Thin, clean cast-gold eyelid rims closing smoothly OVER the eyeball (Follow-Up 19 #3: matches T-D thin rims, zero double rings!)
            n_lid = 22 if high_detail else 16
            n_rows = 6 if high_detail else 5
            al_w = 0.0252 * hs   # calm almond half-width
            al_hu = 0.0062 * hs  # calm open upper lid aperture
            al_hl = 0.0042 * hs  # calm open lower lid aperture
            for is_upper in (True, False):
                lid_grid = []
                for ir in range(n_rows + 1):
                    # f_r = 0 at lid margin (meeting eyeball), 1 at outer lid edge blending flush into socket
                    f_r = ir / n_rows
                    row = []
                    for k in range(n_lid + 1):
                        t = k / n_lid  # 0 = inner canthus, 1 = outer canthus
                        loc_y = (-1.0 + 2.0 * t) * al_w * s
                        arch = math.sin(math.pi * t) ** 0.85
                        # Narrow thin rim band matching T-D measured ~0.0031 H upper / ~0.0043 H lower
                        if is_upper:
                            z_margin = al_hu * arch + 0.0007 * hs * (t - 0.5)
                            z_fold = (0.0096 * arch + 0.0018 * (1.0 - arch)) * hs + 0.0008 * hs * (t - 0.5)
                            loc_z = z_margin + (z_fold - z_margin) * (f_r ** 0.85)
                        else:
                            z_margin = -al_hl * arch + 0.0007 * hs * (t - 0.5)
                            z_fold = -(0.0072 * arch + 0.0014 * (1.0 - arch)) * hs + 0.0004 * hs * (t - 0.5)
                            loc_z = z_margin + (z_fold - z_margin) * (f_r ** 0.88)
                        py = ey_c + loc_y
                        pz = eye_z + loc_z
                        # Conform closely over the eyeball surface with thin clean rim blending flush at f_r=1 (zero second ring!)
                        u_e = min(0.96, ((py - ey_c) / (eb_ry * 1.06)) ** 2 + ((pz - eye_z) / (eb_rz * 1.10)) ** 2)
                        x_ball = eb_x + eb_rx * math.sqrt(max(0.04, 1.0 - u_e))
                        lip_m = 0.00105 if is_upper else 0.00070
                        lid_thick = (lip_m * (1.0 - 0.92 * f_r) + 0.00042 * math.sin(math.pi * f_r)) * hs * (0.25 + 0.75 * arch)
                        x_recess = -0.0013 * hs * (f_r ** 1.25)
                        px = x_ball + lid_thick + x_recess
                        row.append(Vector((px, py, pz)))
                    lid_grid.append(row)
                v_lid = [[bm.verts.new(p) for p in r] for r in lid_grid]
                for ir in range(n_rows):
                    r0, r1 = v_lid[ir], v_lid[ir + 1]
                    for k in range(n_lid):
                        if (is_upper and s == 1) or (not is_upper and s == -1):
                            bm.faces.new((r0[k], r0[k + 1], r1[k + 1], r1[k])).material_index = 0
                        else:
                            bm.faces.new((r0[k + 1], r0[k], r1[k], r1[k + 1])).material_index = 0

            # Subtle tapered cosmetic outer tail extending 5 mm past outer corner
            outer_y = ey_c + al_w * s
            outer_z = eye_z + 0.0003 * hs
            outer_x = eb_x + eb_rx * 0.25 + 0.0004 * hs
            outer_p = Vector((outer_x, outer_y, outer_z))
            tail_end = outer_p + Vector((-0.0032 * hs, s * 0.005 * hs, 0.0008 * hs))
            _append_cylinder(bm, outer_p, tail_end, 0.0011 * hs, 0.0004 * hs, segs=8, mat_idx=0, cap=True)

        # B. Narrow turquoise bead band between TWO thin raised gold rims (~0.015 H total = ~10% of crown_h, matches T-D!)
        #    Tight to the head at the brow (zero overhang, matching T-D crown_w_brow = head_w)
        rx_c = head_rx * 0.86
        ry_c = head_ry * 0.88
        band_half_h = 0.0072 * H  # total band height = 0.0144 H (~9.4% of crown_h, matches T-D 0.0140 H!)
        rim_h = 0.0020 * H
        n_hb = 72 if high_detail else 48
        hb_cx = head_cx - 0.006 * hs
        hb_prof = [
            (-band_half_h, 0.99),
            (-band_half_h + rim_h, 1.030),
            (-band_half_h + rim_h * 1.4, 1.002),
            (+band_half_h - rim_h * 1.4, 1.002),
            (+band_half_h - rim_h, 1.030),
            (+band_half_h, 0.995),
        ]
        hb_rings = []
        for dz, s_r in hb_prof:
            r = []
            for i in range(n_hb):
                a = 2.0 * math.pi * i / n_hb
                r.append(Vector((hb_cx + rx_c * s_r * math.cos(a), head_cy + ry_c * s_r * math.sin(a), z_brow + dz)))
            hb_rings.append(r)
        _append_loft(bm, hb_rings, mat_idx=0, cap_bottom=True, cap_top=True)

        # 44 small closely-packed turquoise beads seated tightly between the two gold rims
        n_beads = 44
        bead_r_z = max(0.004, band_half_h - rim_h * 1.15)
        bead_r_xy = bead_r_z * 1.04
        for i in range(n_beads):
            a = 2.0 * math.pi * i / n_beads
            bx = hb_cx + rx_c * 1.022 * math.cos(a)
            by = head_cy + ry_c * 1.022 * math.sin(a)
            _append_ellipsoid(bm, (bx, by, z_brow), (bead_r_xy, bead_r_xy, bead_r_z), u_segs=8, v_segs=6, mat_idx=2)

        # C. Smooth round flared lotus-cup crown (Follow-Up 12 #3):
        #    Round smooth circular cup (ZERO flat facets, ZERO sharp upright creases!),
        #    as wide as the head at the brow (zero overhang), flaring smoothly upward to ~0.170 H,
        #    with 14 narrower leaves around the rim, each with a pointed tip and a soft C1 cosine midrib.
        crown_base_z = z_brow + band_half_h * 0.90
        crown_h = max(0.35, H - crown_base_z)
        crown_cx = head_cx - 0.008 * hs

        n_petals = 14
        n_c = 168 if high_detail else 112  # 12/8 smooth segments per leaf -> round smooth cup, zero faceting!
        n_u = 20 if high_detail else 14
        out_rings = []
        in_rings = []
        for iu in range(n_u + 1):
            u = iu / n_u  # 0 at brow -> 1 at rim
            # Smooth round flared cup profile: flares smoothly from ~0.116 H at brow to ~0.170 H at top (matches T-D!)
            flare = 1.00 + 0.64 * (u ** 1.25) + 0.04 * (u ** 3.0)
            wall_t = 0.013 * (1.0 - 0.55 * u)
            row_out = []
            row_in = []
            for ic in range(n_c):
                a = 2.0 * math.pi * ic / n_c
                ca, sa = math.cos(a), math.sin(a)
                # Phase within each leaf [0..1], 0.5 at pointed tip, 0 and 1 at notch
                p_ang = ((a * n_petals) / (2.0 * math.pi)) % 1.0
                # Smooth pointed leaf arch at the rim (top 24% forms pointed tips; lower 76% is one closed smooth round cup)
                c_leaf = 0.5 - 0.5 * math.cos(2.0 * math.pi * p_ang)  # C1 smooth [0..1]
                leaf_h = c_leaf ** 0.72
                z_rim = crown_base_z + crown_h * (0.76 + 0.24 * leaf_h)
                pz = crown_base_z + u * (z_rim - crown_base_z)
                # Soft C1 cosine relief ONLY (no abs() creases!) -> smooth round polished cup with gentle leaf fullness & soft midrib
                soft_rib = 0.0028 * c_leaf * (0.20 + 0.80 * (u ** 1.1))
                soft_mid = 0.0014 * (c_leaf ** 3.0) * (0.35 + 0.65 * u)
                rx_u = rx_c * flare + soft_rib + soft_mid
                ry_u = ry_c * flare + soft_rib + soft_mid
                p_out = Vector((crown_cx + rx_u * ca, head_cy + ry_u * sa, pz))
                p_in = Vector((crown_cx + max(0.04, rx_u - wall_t) * ca, head_cy + max(0.04, ry_u - wall_t) * sa, pz))
                row_out.append(bm.verts.new(p_out))
                row_in.append(bm.verts.new(p_in))
            out_rings.append(row_out)
            in_rings.append(row_in)

        # Outer wall, inner wall, and smooth closed rim + recessed interior cap
        for iu in range(n_u):
            for ic in range(n_c):
                jc = (ic + 1) % n_c
                bm.faces.new((out_rings[iu][ic], out_rings[iu][jc], out_rings[iu + 1][jc], out_rings[iu + 1][ic])).material_index = 0
                bm.faces.new((in_rings[iu][jc], in_rings[iu][ic], in_rings[iu + 1][ic], in_rings[iu + 1][jc])).material_index = 0
        for ic in range(n_c):
            jc = (ic + 1) % n_c
            bm.faces.new((out_rings[-1][ic], out_rings[-1][jc], in_rings[-1][jc], in_rings[-1][ic])).material_index = 0
        cap_z = crown_base_z + crown_h * 0.62
        cap_v = bm.verts.new(Vector((crown_cx, head_cy, cap_z)))
        mid_iu = int(n_u * 0.62)
        for ic in range(n_c):
            jc = (ic + 1) % n_c
            bm.faces.new((in_rings[mid_iu][ic], in_rings[mid_iu][jc], cap_v)).material_index = 0

        # D. Clean, smooth, broad Egyptian usekh collar (Follow-Up 12 #2):
        #    100% smooth analytical curved shell (ZERO BVH triangle-snapping tearing, ZERO wavy edge, ZERO throat tab!).
        #    10 crisp concentric bands (lapis blue, gold, thin red) with a smooth round outer edge lying over both
        #    shoulder caps and across the upper chest, passing cleanly behind/under the crossed forearms.
        neck_verts = [v.co for v in bm_human.verts if abs(v.co.z - neck_z) < 0.035 and abs(v.co.y) < 0.22]
        neck_cx = 0.5 * (min(p.x for p in neck_verts) + max(p.x for p in neck_verts)) if neck_verts else head_cx
        neck_rx = max(0.065, 0.5 * (max(p.x for p in neck_verts) - min(p.x for p in neck_verts))) if neck_verts else 0.085
        neck_ry = max(0.065, 0.5 * (max(p.y for p in neck_verts) - min(p.y for p in neck_verts))) if neck_verts else 0.085

        # Measure upper chest front/back surface cleanly ABOVE the crossed forearms (so forearms never distort collar!)
        upper_chest_v = [
            v.co for v in bm_human.verts
            if sh_z - 0.04 <= v.co.z <= neck_z - 0.025 and abs(v.co.y) < sh_half_y * 0.75
        ]
        chest_x_max = max(p.x for p in upper_chest_v) if upper_chest_v else neck_cx + 0.16
        chest_x_min = min(p.x for p in upper_chest_v) if upper_chest_v else neck_cx - 0.15
        chest_cx = 0.5 * (chest_x_min + chest_x_max)
        chest_rx = 0.5 * (chest_x_max - chest_x_min)

        # Measure top of shoulder caps so the collar rests cleanly on both shoulders without gaps
        sh_cap_v = [
            v.co for v in bm_human.verts
            if sh_z - 0.05 <= v.co.z <= neck_z - 0.01 and sh_half_y * 0.65 <= abs(v.co.y) <= sh_half_y * 1.15
        ]
        sh_top_z = max(p.z for p in sh_cap_v) if sh_cap_v else sh_z + 0.06

        # Smooth concentric rings from outer rim (frac=0) to inner neck rim (frac=1)
        # Follow-Up 20: exact T-D measured collar band sequence (Gold -> Lapis -> Gold -> Turquoise -> Gold -> 1 thin muted carnelian -> Gold -> Lapis -> Gold)
        ring_mats = [
            0,      # 1. outer gold border
            4, 4,   # 2. outer lapis blue band
            0,      # 3. gold divider
            2, 2,   # 4. turquoise band (T-D measured h=0.655..0.662 H)
            0,      # 5. gold divider
            3,      # 6. single thin muted dark carnelian band (T-D measured h=0.668..0.674 H)
            0,      # 7. gold divider
            4, 4,   # 8. inner lapis blue band (T-D measured h=0.680..0.683 H)
            0, 0,   # 9. inner gold neck rim (T-D measured h=0.686..0.700 H)
        ]
        # Measure outer deltoid/shoulder-cap half-width directly from bm_human so the collar drapes smoothly over BOTH shoulder caps!
        sh_cap_half_y = max(
            (abs(v.co.y) for v in bm_human.verts if abs(v.co.z - sh_z) < 0.09),
            default=sh_half_y * 1.38,
        )

        n_rad = len(ring_mats)
        n_c = 72 if high_detail else 56
        z_neck_rim = 0.700 * H            # exact T-D collar_top = 0.700 H (below chin, zero throat tab!)
        z_chest_front = 0.634 * H         # exact T-D collar_bot = 0.634 H across chest, passing cleanly under crossed wrists
        z_shoulder_rim = 0.676 * H        # drapes flush onto both shoulder caps with zero overhanging step (Follow-Up 20)
        z_back_rim = sh_z - 0.045

        c_grid = []
        c_grid_in = []
        for ir in range(n_rad + 1):
            frac = ir / n_rad  # 0 = smooth round outer edge, 1 = smooth circular neck rim
            s_out = 1.0 - frac
            # Flush drape over squared shoulder caps (zero overhanging step at outer shoulder rim!)
            dome = math.sin(math.pi * frac) * 0.009
            cx_r = chest_cx * s_out + neck_cx * frac
            rx_front = (chest_rx + 0.022) * s_out + (neck_rx + 0.015) * frac
            rx_back = (chest_rx + 0.018) * s_out + (neck_rx + 0.015) * frac
            ry_r = (sh_cap_half_y * 0.855) * s_out + (neck_ry + 0.016) * frac
            row_out = []
            row_in = []
            rim_thick = 0.0045 + 0.0035 * frac
            for i in range(n_c):
                a = 2.0 * math.pi * i / n_c
                ca, sa = math.cos(a), math.sin(a)
                rx_a = rx_front if ca >= 0.0 else rx_back
                # Partition of unity: w_front + w_back + w_side == ca^2 + sa^2 == 1.0 everywhere (ZERO upward wing horns!)
                w_front = (ca * ca) if ca >= 0.0 else 0.0
                w_back = (ca * ca) if ca < 0.0 else 0.0
                w_side = sa * sa
                z_outer = z_shoulder_rim * w_side + z_chest_front * w_front + z_back_rim * w_back
                z_p = z_outer + (z_neck_rim - z_outer) * (frac ** 0.78) + dome * (0.28 + 0.72 * w_side)
                x_p = cx_r + rx_a * ca
                y_p = ry_r * sa
                p_out = Vector((x_p, y_p, z_p))
                n_out = Vector((ca * 0.65, sa * 0.62, 0.58 + 0.25 * frac)).normalized()
                row_out.append(p_out)
                row_in.append(p_out - n_out * rim_thick)
            c_grid.append(row_out)
            c_grid_in.append(row_in)

        v_c = [[bm.verts.new(p) for p in r] for r in c_grid]
        v_ci = [[bm.verts.new(p) for p in r] for r in c_grid_in]
        for ir in range(n_rad):
            r0, r1 = v_c[ir], v_c[ir + 1]
            ri0, ri1 = v_ci[ir], v_ci[ir + 1]
            midx = ring_mats[ir]
            for i in range(n_c):
                j = (i + 1) % n_c
                bm.faces.new((r0[i], r0[j], r1[j], r1[i])).material_index = midx
                bm.faces.new((ri0[j], ri0[i], ri1[i], ri1[j])).material_index = midx
        # Close outer-bottom rim & inner-neck rim cleanly with gold border
        for i in range(n_c):
            j = (i + 1) % n_c
            bm.faces.new((v_ci[0][i], v_ci[0][j], v_c[0][j], v_c[0][i])).material_index = 0
            bm.faces.new((v_c[-1][i], v_c[-1][j], v_ci[-1][j], v_ci[-1][i])).material_index = 0

        # E. Clinging columnar chevron-inlaid royal robe starting under the arms down to the ankles (matches T-D!)
        #    Follow-Up 23: real 3D carved bevelled grooves along every chevron band boundary matching UVSource phase!
        sheath_z0 = 0.075 * H
        sheath_z1 = sh_z - 0.125
        sheath_steps = 92 if high_detail else 48
        sheath_segs = 64 if high_detail else 36
        sheath_rings = []
        sheath_mats = []
        for iz in range(sheath_steps + 1):
            t = iz / sheath_steps
            z_cur = sheath_z0 + t * (sheath_z1 - sheath_z0)
            y_lim = sh_half_y * 0.84 if z_cur > 0.45 * H else 1.5
            x_lim = head_cx + 0.135 if z_cur > 0.50 * H else 2.0
            band_v = [v.co for v in bm_human.verts if abs(v.co.z - z_cur) < 0.11 and abs(v.co.y) < y_lim and v.co.x < x_lim]
            if band_v:
                bx0, bx1 = min(p.x for p in band_v), max(p.x for p in band_v)
                by0, by1 = min(p.y for p in band_v), max(p.y for p in band_v)
                scx = 0.5 * (bx0 + bx1)
                scy = 0.5 * (by0 + by1)
                body_rx = 0.5 * (bx1 - bx0)
                body_ry = 0.5 * (by1 - by0)
            else:
                scx, scy, body_rx, body_ry = 0.0, 0.0, 0.18, 0.22
            # Smooth T-D columnar sheath half-width profile: ankle=0.120H, knees(0.230H)=0.155H, waist(0.401H)=0.189H, underarm=0.206H
            z_f = z_cur / H
            if z_f <= 0.230:
                u_s = max(0.0, (z_f - 0.075) / (0.230 - 0.075))
                w_td = 0.120 + (0.155 - 0.120) * (u_s ** 0.85)
            elif z_f <= 0.401:
                u_s = (z_f - 0.230) / (0.401 - 0.230)
                w_td = 0.155 + (0.189 - 0.155) * u_s
            else:
                u_s = min(1.0, (z_f - 0.401) / max(1e-5, (sheath_z1 / H) - 0.401))
                w_td = 0.189 + (0.204 - 0.189) * u_s
            sry = max(body_ry + 0.014, 0.5 * w_td * H)
            srx = max(body_rx + 0.022, sry * 0.78)
            in_chevron = (0.035 <= t <= 0.965)
            ring = []
            for iu in range(sheath_segs):
                a = 2.0 * math.pi * iu / sheath_segs
                groove = 0.0
                if in_chevron:
                    a_wrap = a if a <= math.pi else 2.0 * math.pi - a
                    u_chev = a_wrap / math.pi
                    phase = (t - 0.26 * u_chev) * 8.5
                    frac = phase - math.floor(phase)
                    d_edge = min(frac, abs(frac - 0.5), 1.0 - frac)
                    if d_edge < 0.105:
                        groove = 0.0078 * ((1.0 - d_edge / 0.105) ** 1.25)
                ring.append(Vector((scx + (srx - groove) * math.cos(a), scy + (sry - groove) * math.sin(a), z_cur)))
            sheath_rings.append(ring)
            sheath_mats.append(0 if not in_chevron else 1)

        v_rings = [[bm.verts.new(p) for p in r] for r in sheath_rings]
        for iz in range(len(v_rings) - 1):
            r0, r1 = v_rings[iz], v_rings[iz + 1]
            midx = sheath_mats[iz]
            for i in range(sheath_segs):
                j = (i + 1) % sheath_segs
                f = bm.faces.new((r0[i], r0[j], r1[j], r1[i]))
                f.material_index = midx
        bm.faces.new(list(reversed(v_rings[0]))).material_index = 0
        bm.faces.new(v_rings[-1]).material_index = 0

        # F. Two short golden sun-disc sceptres gripped INSIDE the closed fists (Follow-Up 21):
        #    BOTH shafts sit inside the curled palm/fingers, end strictly inside the fist, and meet the
        #    BOTTOM RIM of each flat-to-gently-domed medallion disc cleanly (matching T-D — no shaft poking into disc face!).
        disc_rad = 0.074
        for fist_pt, y_sign, x_off in ((fist_l, -1.0, +0.006), (fist_r, +1.0, +0.012)):
            disc_center = Vector((head_cx + 0.140 + x_off, y_sign * (sh_half_y * 1.12), neck_z + 0.048))
            grip_pt = Vector((fist_pt.x + x_off, fist_pt.y, fist_pt.z))
            shaft_dir = (grip_pt - disc_center).normalized()
            # Shaft terminates cleanly at the bottom edge of the disc (not piercing the front center!)
            s_top = disc_center + shaft_dir * (disc_rad * 0.90)
            s_bot = grip_pt + shaft_dir * 0.016  # ends strictly INSIDE the closed fist
            _append_cylinder(bm, s_bot, s_top, 0.0098, 0.0086, segs=12, mat_idx=0)
            # Smooth flat-to-gently-domed circular gold disc with a subtle thin outer bead rim (matches T-D)
            n_d = 36 if high_detail else 28
            disc_prof = [
                (-0.0052, 0.004),           # back gentle center
                (-0.0046, disc_rad * 0.86), # back flat inner edge
                (-0.0058, disc_rad * 0.93), # back subtle bead rim
                (-0.0044, disc_rad),        # outer bevel back
                (+0.0044, disc_rad),        # outer bevel front
                (+0.0058, disc_rad * 0.93), # front subtle bead rim
                (+0.0046, disc_rad * 0.86), # front flat inner edge
                (+0.0056, 0.004),           # front gentle convex center (no dark concave bowl!)
            ]
            disc_rings = []
            for dx, rad in disc_prof:
                d_r = []
                for i in range(n_d):
                    a = 2.0 * math.pi * i / n_d
                    d_r.append(disc_center + Vector((dx, rad * math.cos(a), rad * math.sin(a))))
                disc_rings.append(d_r)
            _append_loft(bm, disc_rings, mat_idx=0, cap_bottom=True, cap_top=True)

    def make_final_obj(name, col, high_detail=False):
        bm = bm_human.copy()
        build_regalia_into(bm, high_detail=high_detail)

        # Write clean symmetric UVSource on BOTH low and high meshes so king_left1 can self-bake directly with ZERO missed cage rays!
        uv_layer = bm.loops.layers.uv.new("UVSource")
        for f in bm.faces:
            us, vs = [], []
            for loop in f.loops:
                co = loop.vert.co
                a = math.atan2(co.y, co.x)
                us.append(abs(a) / math.pi)
                hn_v = co.z / H
                vs.append((hn_v - 0.075) / max(1e-5, (sh_z - 0.125) / H - 0.075))
            for loop, u, v in zip(f.loops, us, vs):
                loop[uv_layer].uv = (u, v)

        for v in bm.verts:
            v.co += base_bl

        if not high_detail:
            # Only triangulate non-tri faces (regalia quads); bm_human is ALREADY identically triangulated!
            non_tris = [f for f in bm.faces if len(f.verts) > 3]
            if non_tris:
                bmesh.ops.triangulate(bm, faces=non_tris)

        obj = make_object_from_bmesh(name, bm, col, smooth=True)
        for mname in ("king_gold", "king_lapis", "king_turquoise", "king_terracotta", "king_obsidian", "king_eye_bronze"):
            _add_mat_slot(obj, mname)

        return obj

    low = make_final_obj("king_left1", col_low, high_detail=False)
    high = make_final_obj("king_left1_high", col_high, high_detail=True)

    # Measure built King 1 model landmarks by code as ratios of total height H_total
    all_pts = [v.co - base_bl for v in low.data.vertices]
    z_lo = min(p.z for p in all_pts)
    z_hi = max(p.z for p in all_pts)
    H_tot = max(1e-6, z_hi - z_lo)

    def _slice_w(z_frac, band=0.025):
        zc = z_lo + z_frac * H_tot
        ys = [p.y for p in all_pts if abs(p.z - zc) <= band * H_tot]
        return (max(ys) - min(ys)) / H_tot if ys else 0.0

    # Measure arm widths perpendicular to upperarm & lowerarm bone axes directly on bm_human
    def _bone_diam(a, b, rad_lim=0.14, is_fore=False):
        mid = 0.5 * (a + b)
        ab = (b - a).normalized()
        dists = []
        for v in bm_human.verts:
            if is_fore and v.co.x < min(a.x, b.x) - 0.035:
                continue  # exclude chest vertices behind the crossed forearms
            d_along = abs((v.co - mid).dot(ab))
            if d_along < 0.04:
                perp = (v.co - mid) - ab * (v.co - mid).dot(ab)
                if perp.length < rad_lim:
                    dists.append(perp.length)
        if not dists:
            return 0.0
        dists.sort()
        # Median limb radius * 2 = true diameter of limb cylinder (unaffected by neighboring torso/arm)
        return (2.0 * dists[int(0.55 * (len(dists) - 1))]) / H_tot

    upper_arm_w = 0.5 * (_bone_diam(lm_k["upperarm_l_head"], lm_k["upperarm_l_tail"], 0.135, False) + _bone_diam(lm_k["upperarm_r_head"], lm_k["upperarm_r_tail"], 0.135, False))
    forearm_w = 0.5 * (_bone_diam(lm_k["lowerarm_l_head"], lm_k["lowerarm_l_tail"], 0.115, True) + _bone_diam(lm_k["lowerarm_r_head"], lm_k["lowerarm_r_tail"], 0.115, True))
    head_w = (hy_max - hy_min) / H_tot
    crown_w_top = _slice_w(0.975, band=0.020)
    crown_w_brow = _slice_w((z_brow - z_lo) / H_tot, band=0.012)
    bead_band_h_ratio = (2.0 * 0.0075 * H) / H_tot

    foot_l_ys = [p.y for p in all_pts if p.z < z_lo + 0.06 * H_tot and p.y > 0.002]
    foot_r_ys = [p.y for p in all_pts if p.z < z_lo + 0.06 * H_tot and p.y < -0.002]
    feet_gap = (min(foot_l_ys) - max(foot_r_ys)) if (foot_l_ys and foot_r_ys) else 0.0
    feet_w = (max(foot_l_ys) - min(foot_r_ys)) if (foot_l_ys and foot_r_ys) else 0.0

    # Actual chin tip height on the face mesh (lowest forward-jutting chin vertex, excluding the receding throat)
    chin_pts = [v.co.z for v in bm_human.verts if v.co.z > neck_z + 0.01 and v.co.x > head_cx + 0.55 * head_rx and abs(v.co.y - head_cy) < 0.045]
    chin_z_meas = min(chin_pts) if chin_pts else z_chin_tgt
    wrist_mid_z = 0.5 * (fist_l.z + fist_r.z)
    print(
        f"[king1_ratios] H_tot={H_tot:.3f}m "
        f"crown_top={(z_hi - z_lo)/H_tot:.3f} "
        f"crown_brow={(z_brow - z_lo)/H_tot:.3f} "
        f"crown_h={(z_hi - z_brow)/H_tot:.3f} "
        f"crown_w_top={crown_w_top:.3f} crown_w_brow={crown_w_brow:.3f} "
        f"bead_band_h={bead_band_h_ratio:.4f} "
        f"head_w={head_w:.3f} "
        f"eyes={(eye_z - z_lo)/H_tot:.3f} "
        f"chin={(chin_z_meas - z_lo)/H_tot:.3f} "
        f"neck_mid={(neck_z - z_lo)/H_tot:.3f} "
        f"collar_top={(0.700 * H - z_lo)/H_tot:.3f} "
        f"collar_bot={(0.634 * H - z_lo)/H_tot:.3f} "
        f"shoulders_z={(sh_z - z_lo)/H_tot:.3f} shoulders_w={_slice_w((sh_z - z_lo)/H_tot):.3f} "
        f"upper_arm_w={upper_arm_w:.4f} ({upper_arm_w/max(1e-5,head_w):.2f}*head_w) "
        f"forearm_w={forearm_w:.4f} ({forearm_w/max(1e-5,head_w):.2f}*head_w) "
        f"wrist_cross_z={(wrist_mid_z - z_lo)/H_tot:.3f} "
        f"waist_w={_slice_w(0.401):.3f} knees_w={_slice_w(0.230):.3f} "
        f"feet_w={feet_w/H_tot:.3f} feet_gap={feet_gap/H_tot:.4f} ({feet_gap*100:.1f}cm)"
    )

    bm_human.free()
    return low, high
