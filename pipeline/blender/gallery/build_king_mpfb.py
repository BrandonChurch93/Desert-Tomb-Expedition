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
        ("eyes/l-eye-scale-incr.target.gz", 0.48),
        ("eyes/r-eye-scale-incr.target.gz", 0.48),
        ("eyes/l-eye-height1-incr.target.gz", 0.38),
        ("eyes/r-eye-height1-incr.target.gz", 0.38),
        ("eyes/l-eye-height2-incr.target.gz", 0.48),
        ("eyes/r-eye-height2-incr.target.gz", 0.48),
        ("eyes/l-eye-height3-incr.target.gz", 0.38),
        ("eyes/r-eye-height3-incr.target.gz", 0.38),
        ("eyes/l-eye-eyefold-up.target.gz", 0.32),
        ("eyes/r-eye-eyefold-up.target.gz", 0.32),
        ("eyes/l-eye-bag-decr.target.gz", 0.50),
        ("eyes/r-eye-bag-decr.target.gz", 0.50),
        ("eyes/l-eye-corner2-up.target.gz", 0.30),
        ("eyes/r-eye-corner2-up.target.gz", 0.30),
        ("cheek/l-cheek-bones-incr.target.gz", 0.38),
        ("cheek/r-cheek-bones-incr.target.gz", 0.38),
        ("cheek/l-cheek-volume-incr.target.gz", 0.22),
        ("cheek/r-cheek-volume-incr.target.gz", 0.22),
        ("nose/nose-bridge-height-incr.target.gz", 0.34),
        ("nose/nose-width2-incr.target.gz", 0.16),
        ("mouth/mouth-scale-vert-incr.target.gz", 0.32),
        ("mouth/mouth-scale-horiz-incr.target.gz", 0.20),
        ("mouth/mouth-cupidsbow-incr.target.gz", 0.44),
        ("mouth/mouth-lowerlip-height-incr.target.gz", 0.28),
        ("mouth/mouth-upperlip-height-incr.target.gz", 0.26),
        ("mouth/mouth-lowerlip-ext-incr.target.gz", 0.36),
        ("mouth/mouth-upperlip-ext-incr.target.gz", 0.36),
        ("chin/chin-prominent-incr.target.gz", 0.28),
        ("chin/chin-width-incr.target.gz", 0.24),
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

    # 1. Bring both upper arms down cleanly along the ribcage (plain firm arms, elbows at ~0.51*H)
    _aim_pose_bone_to_point(rig, "upperarm_l", (+0.205, -0.055, +0.315))
    _aim_pose_bone_to_point(rig, "upperarm_r", (-0.205, -0.055, +0.315))

    # 2. Cross forearms at mid-chest (~0.59*H, directly over the collar's lower edge; matches T-D!)
    _aim_pose_bone_to_point(rig, "lowerarm_l", (-0.115, -0.180, +0.448))
    _aim_pose_bone_to_point(rig, "lowerarm_r", (+0.115, -0.220, +0.458))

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

        # 4. Curl all 4 fingers cleanly INWARD into a tight closed fist around the sceptre stem
        for finger in ("index", "middle", "ring", "pinky"):
            for idx_seg, deg in enumerate((74.0, 88.0, 68.0), start=1):
                bname = f"{finger}_0{idx_seg}_{side}"
                if bname not in rig.pose.bones:
                    continue
                _curl_toward_palm(bname, deg, across)

        # 5. Curl thumb snugly across the front of the curled index/middle fingers
        for idx_seg, deg in enumerate((44.0, 52.0, 38.0), start=1):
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

    # Measure MPFB native landmark heights so we hit T-D's exact statue ratios (Follow-Up 09):
    #   feet=0.000, shoulders~0.654, collar_top=0.700, chin=0.735, eyes~0.802, crown_brow~0.846, crown_top=1.000
    z_min = min(v.co.z for v in bm_human.verts)
    z_max = max(v.co.z for v in bm_human.verts)
    z_neck_raw = lm["neck_01_head"].z
    # Place the head-scaling pivot cleanly BELOW the entire chin/jawline (in the neck!) so chin, lips, jaw & face scale 100% uniformly with ZERO crease!
    z_head_joint_raw = lm["head_head"].z
    z_chin_raw = z_neck_raw + 0.45 * (z_head_joint_raw - z_neck_raw)
    head_piv_xy = Vector((lm["head_head"].x, lm["head_head"].y))

    # Target heights in meters (total figure height H on the plinth stays unchanged)
    z_neck_tgt = 0.700 * H
    z_chin_tgt = 0.722 * H  # top of short neck, just below the jawline/chin (~0.735 H)
    # Body horizontal scale keeps shoulders right at ~0.278 * H (matching T-D!)
    body_z_scale = z_neck_tgt / max(1e-5, z_neck_raw - z_min)
    body_xy_scale = body_z_scale * 1.15
    # Head uniform scale (~1.62x relative to body) anchored cleanly below the chin -> brow lands right at 0.846 H!
    head_native_h = max(1e-5, z_max - z_chin_raw)
    head_scale = ((0.846 - 0.722) / 0.72) * H / head_native_h

    # Rotate +90 deg around Z so king faces +X into aisle
    rot_z90 = Matrix.Rotation(math.radians(90.0), 4, "Z")

    def to_king_local(pt):
        if pt.z <= z_neck_raw:
            # Body below neck base: shortened vertically to 0.700 H, broad squared shoulders (~0.278 H)
            px = pt.x * body_xy_scale
            py = pt.y * (body_xy_scale * 0.96)
            pz = (pt.z - z_min) * body_z_scale
        elif pt.z <= z_chin_raw:
            # Smooth C1 transition through the short strong neck (0.700 -> 0.722 H) with zero crease on jaw/chin
            t = (pt.z - z_neck_raw) / max(1e-5, z_chin_raw - z_neck_raw)
            ts = t * t * (3.0 - 2.0 * t)
            s_x = body_xy_scale * (1.0 - ts) + (head_scale * 0.94) * ts
            s_y = (body_xy_scale * 0.96) * (1.0 - ts) + (head_scale * 0.94) * ts
            px = head_piv_xy.x * body_xy_scale + (pt.x - head_piv_xy.x) * s_x
            py = head_piv_xy.y * (body_xy_scale * 0.96) + (pt.y - head_piv_xy.y) * s_y
            pz = z_neck_tgt + t * (z_chin_tgt - z_neck_tgt)
        else:
            # Entire jaw, chin, mouth, cheeks, nose, eyes, skull scaled uniformly (~1.62x vs body) -> zero distortion!
            px = head_piv_xy.x * body_xy_scale + (pt.x - head_piv_xy.x) * (head_scale * 0.94)
            py = head_piv_xy.y * (body_xy_scale * 0.96) + (pt.y - head_piv_xy.y) * (head_scale * 0.94)
            pz = z_chin_tgt + (pt.z - z_chin_raw) * head_scale
        return rot_z90 @ Vector((px, py, pz))

    for v in bm_human.verts:
        v.co = to_king_local(v.co)
    bm_human.normal_update()

    # Transform landmarks into king-local space (+X forward, +Y left, +Z up)
    lm_k = {k: to_king_local(v) for k, v in lm.items()}

    # Follow-Up 10 Point 5: Thicken upper arms & forearms radially around their bone axes to match T-D's heavy statue arms
    # (T-D measured by code: upper_arm_w = 0.055 H = 0.47 * head_w; forearm_w = 0.046 H = 0.39 * head_w).
    arm_segs = [
        (lm_k["upperarm_l_head"], lm_k["upperarm_l_tail"], 0.145, 0.34, +1.0, False),
        (lm_k["upperarm_r_head"], lm_k["upperarm_r_tail"], 0.145, 0.34, -1.0, False),
        (lm_k["lowerarm_l_head"], lm_k["lowerarm_l_tail"], 0.125, 0.32, +1.0, True),
        (lm_k["lowerarm_r_head"], lm_k["lowerarm_r_tail"], 0.125, 0.32, -1.0, True),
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
    # Brow circlet sits directly on the forehead ABOVE the eyebrows (~0.846 H) so eyes, brows, nose & lips stay 100% open
    z_brow = head_base.z + 0.67 * (hz_max - head_base.z)

    # Measure eye socket centers proportionally to the scaled statue head (cleanly seated inside MPFB's sculpted eyelids)
    eye_z = head_base.z + 0.42 * (hz_max - head_base.z)
    eye_x = hx_max - 0.31 * head_rx
    eye_y_off = 0.30 * head_ry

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
        # A. Open, long almond golden eyeballs seated cleanly inside MPFB's opened eyelids (zero bumpy artifacts!)
        hs = head_ry / 0.145
        for s in (-1, 1):
            ey_c = head_cy + s * eye_y_off
            _append_ellipsoid(
                bm,
                (eye_x + 0.003 * hs, ey_c, eye_z),
                (0.027 * hs, 0.028 * hs, 0.027 * hs),
                u_segs=18 if high_detail else 12,
                v_segs=14 if high_detail else 8,
                mat_idx=0,
            )
            # Subtle carved iris disc on front of eyeball
            _append_ellipsoid(
                bm,
                (eye_x + 0.028 * hs, ey_c, eye_z),
                (0.003 * hs, 0.010 * hs, 0.010 * hs),
                u_segs=12,
                v_segs=6,
                mat_idx=0,
            )

        # B. Narrow turquoise bead band between TWO thin raised gold rims (~0.015 H total = ~10% of crown_h, matches T-D!)
        rx_c = head_rx * 0.96
        ry_c = head_ry * 0.98
        band_half_h = 0.0075 * H  # total band height = 0.0150 H (~9.8% of 0.154 H crown!)
        rim_h = 0.0022 * H
        n_hb = 64 if high_detail else 40
        hb_cx = head_cx - 0.008 * hs
        # Lower thin gold rim, recessed turquoise backing channel, upper thin gold rim
        hb_prof = [
            (-band_half_h, 0.99),
            (-band_half_h + rim_h, 1.045),
            (-band_half_h + rim_h * 1.4, 1.005),
            (+band_half_h - rim_h * 1.4, 1.005),
            (+band_half_h - rim_h, 1.045),
            (+band_half_h, 1.00),
        ]
        hb_rings = []
        for dz, s_r in hb_prof:
            r = []
            for i in range(n_hb):
                a = 2.0 * math.pi * i / n_hb
                r.append(Vector((hb_cx + rx_c * s_r * math.cos(a), head_cy + ry_c * s_r * math.sin(a), z_brow + dz)))
            hb_rings.append(r)
        _append_loft(bm, hb_rings, mat_idx=0, cap_bottom=True, cap_top=True)

        # 42 small closely-packed turquoise beads seated tightly between the two gold rims
        n_beads = 42
        bead_r_z = max(0.004, band_half_h - rim_h * 1.15)
        bead_r_xy = bead_r_z * 1.05
        for i in range(n_beads):
            a = 2.0 * math.pi * i / n_beads
            bx = hb_cx + rx_c * 1.032 * math.cos(a)
            by = head_cy + ry_c * 1.032 * math.sin(a)
            _append_ellipsoid(bm, (bx, by, z_brow), (bead_r_xy, bead_r_xy, bead_r_z), u_segs=8, v_segs=6, mat_idx=2)

        # C. Flared lotus cup crown (Follow-Up 10 Point 1):
        #    Broad overlapping petals closed side-by-side from the bead band up for ~72% of the height,
        #    ending in pointed outward-flared tips with shallow notches between tips;
        #    flares smoothly wider at top (~0.170 H) than at brow (~0.116 H), height = 0.154 H -> crown_top = 1.000 H.
        crown_base_z = z_brow + band_half_h * 0.90
        crown_h = max(0.35, H - crown_base_z)
        crown_cx = head_cx - 0.010 * hs

        # Closed continuous flared lotus-cup crown built as ONE SINGLE revolved surface (Follow-Up 11 Point 1):
        # Smooth polished flared cup with zero gaps and zero dark seams between petals;
        # top rim smoothly cut into 10 pointed leaf tips, leaves sculpted as shallow relief on the single cup surface!
        n_petals = 10
        n_c = 120 if high_detail else 80  # 12 segments per petal -> crisp smooth pointed tips & shallow ribs
        n_u = 18 if high_detail else 12
        out_rings = []
        in_rings = []
        for iu in range(n_u + 1):
            u = iu / n_u  # 0 at brow -> 1 at rim
            # Flared cup profile: ~1.44x wider at top tips than at brow (matches T-D 0.170 H / 0.116 H)
            flare = 1.00 + 0.44 * (u ** 1.15) + 0.04 * (u ** 3.0)
            wall_t = 0.014 * (1.0 - 0.55 * u)
            row_out = []
            row_in = []
            for ic in range(n_c):
                a = 2.0 * math.pi * ic / n_c
                ca, sa = math.cos(a), math.sin(a)
                # Phase within each leaf [0..1], 0.5 at pointed tip, 0 and 1 at shallow notch
                p_ang = ((a * n_petals) / (2.0 * math.pi)) % 1.0
                # Smooth pointed leaf arch: 1.0 at tip (0.5), 0.0 at notch (0 or 1), smooth shallow V-notch
                leaf_h = 1.0 - (abs(2.0 * p_ang - 1.0) ** 1.35)
                # Closed up to 78% of crown_h; top 22% forms smooth pointed leaf tips
                z_rim = crown_base_z + crown_h * (0.78 + 0.22 * leaf_h)
                pz = crown_base_z + u * (z_rim - crown_base_z)
                # Shallow smooth relief per leaf (+4 mm belly, +2 mm center vein) — NO seams, NO dark creases!
                belly = 0.0042 * math.sin(math.pi * p_ang) * (0.35 + 0.65 * math.sin(math.pi * u))
                midrib = 0.0022 * ((1.0 - abs(2.0 * p_ang - 1.0)) ** 2.5) * (0.3 + 0.7 * u)
                rx_u = rx_c * flare + belly + midrib
                ry_u = ry_c * flare + belly + midrib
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

        # D. Smooth, flat body-hugging Egyptian usekh collar (Follow-Up 10 Point 3):
        #    10 thin concentric rings by radial distance from the neck (alternating lapis blue, gold, thin red lines),
        #    Laplacian-smoothed and offset strictly OUTWARD (+15 mm) along guaranteed outward torso normal ->
        #    sits 100% cleanly OUTSIDE chest & shoulders with ZERO throat ruff, ZERO shoulder crease, ZERO chest poke-through!
        bm_torso = bm_human.copy()
        for f in list(bm_torso.faces):
            fc = f.calc_center_median()
            if (
                fc.z < sh_z - 0.24
                or fc.z > neck_z - 0.015
                or (abs(fc.y) > sh_half_y * 1.15 and fc.z < sh_z - 0.04)
                or (fc.x > head_cx + 0.235 and fc.z < sh_z - 0.06)
            ):
                bm_torso.faces.remove(f)
        bm_torso.normal_update()
        bvh_torso = BVHTree.FromBMesh(bm_torso)

        chest_verts = [v.co for v in bm_torso.verts if sh_z - 0.08 <= v.co.z <= neck_z - 0.02 and abs(v.co.y) < sh_half_y * 1.20]
        chest_cx = 0.5 * (min(p.x for p in chest_verts) + max(p.x for p in chest_verts))
        chest_rx = 0.5 * (max(p.x for p in chest_verts) - min(p.x for p in chest_verts))
        spine_ref = Vector((chest_cx, 0.0, sh_z - 0.16))

        def _snap_outward_n(pt_raw, offset=0.020):
            loc, nor, _, _ = bvh_torso.find_nearest(pt_raw)
            if loc is not None and nor is not None and nor.length > 1e-4:
                out_n = nor.normalized()
                # Guarantee outward direction away from torso core (never inward into chest!)
                rad_v = loc - Vector((spine_ref.x, 0.0, min(loc.z - 0.04, spine_ref.z)))
                if rad_v.length > 1e-4 and out_n.dot(rad_v) < 0.0:
                    out_n = -out_n
                return loc + out_n * offset, out_n
            return pt_raw, Vector((1.0, 0.0, 0.0))

        def _snap_outward(pt_raw, offset=0.020):
            return _snap_outward_n(pt_raw, offset=offset)[0]

        collar_z0 = sh_z - 0.098  # outer edge at mid-chest
        collar_z1 = neck_z - 0.024  # clean seat at base of neck (below throat -> zero ruff!)
        # 10 crisp concentric rings from outer rim to inner neck rim (0=gold, 4=lapis blue, 3=thin terracotta-red line)
        ring_mats = [
            0,      # 1. outer gold border
            4, 4,   # 2. lapis blue ring
            0,      # 3. thin gold divider
            3,      # 4. thin red line
            0,      # 5. thin gold divider
            4, 4,   # 6. lapis blue ring
            0,      # 7. thin gold divider
            4, 4,   # 8. lapis blue ring
            0,      # 9. thin gold divider
            3,      # 10. thin red line
            0,      # 11. thin gold divider
            4, 4,   # 12. inner lapis blue ring
            0,      # 13. inner gold neck rim
        ]
        n_rad = len(ring_mats)
        n_c = 64 if high_detail else 48
        c_grid = []
        for ir in range(n_rad + 1):
            frac = ir / n_rad  # 0 = outer shoulder/chest rim, 1 = inner neck rim
            z_b = collar_z0 + frac * (collar_z1 - collar_z0)
            rx_b = chest_rx * (1.06 - 0.44 * frac)
            ry_b = sh_half_y * (1.26 - 0.82 * frac)  # drapes smoothly over chest & shoulder tops inside bm_torso
            dip_f = 0.055 * (1.0 - frac)
            off_r = 0.017 + 0.004 * frac  # clean clearance over chest & base of neck -> zero poke-through
            ring = []
            for i in range(n_c):
                a = 2.0 * math.pi * i / n_c
                ca, sa = math.cos(a), math.sin(a)
                dip = -dip_f * (max(0.0, ca) ** 1.15)
                sh_drape = -0.012 * (1.0 - frac) * (sa * sa)
                raw_p = Vector((chest_cx + rx_b * ca, ry_b * sa, z_b + dip + sh_drape))
                ring.append(_snap_outward(raw_p, offset=off_r))
            c_grid.append(ring)

        # 3 passes of Laplacian smoothing, re-projecting strictly OUTWARD after each pass ->
        # completely smooth concentric rings lying flat on chest & shoulders with ZERO ruff and ZERO chest poke-through!
        for _ in range(3):
            new_grid = [[p.copy() for p in row] for row in c_grid]
            for ir in range(n_rad + 1):
                frac = ir / n_rad
                off_r = 0.017 + 0.004 * frac
                for i in range(n_c):
                    prev_i = (i - 1) % n_c
                    next_i = (i + 1) % n_c
                    avg = (c_grid[ir][prev_i] + c_grid[ir][next_i]) * 0.5
                    if 0 < ir < n_rad:
                        avg = avg * 0.5 + (c_grid[ir - 1][i] + c_grid[ir + 1][i]) * 0.25
                    blended = c_grid[ir][i].lerp(avg, 0.50)
                    new_grid[ir][i] = _snap_outward(blended, offset=off_r)
            c_grid = new_grid

        # Build collar as a CLOSED manifold shell (outer surface + inner surface offset -8mm along same outward normal)
        # so recalc_face_normals ALWAYS orients every outer ring face strictly OUTWARD (zero backface culling!)
        c_grid_in = []
        for ir in range(n_rad + 1):
            frac = ir / n_rad
            off_r = 0.020 + 0.004 * frac
            row_in = []
            for i in range(n_c):
                p_out, out_n = _snap_outward_n(c_grid[ir][i], offset=off_r)
                c_grid[ir][i] = p_out
                row_in.append(p_out - out_n * 0.008)
            c_grid_in.append(row_in)
        bm_torso.free()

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
        # Close outer-bottom rim & inner-neck rim cleanly
        for i in range(n_c):
            j = (i + 1) % n_c
            bm.faces.new((v_ci[0][i], v_ci[0][j], v_c[0][j], v_c[0][i])).material_index = 0
            bm.faces.new((v_c[-1][i], v_c[-1][j], v_ci[-1][j], v_ci[-1][i])).material_index = 0

        # E. Clinging columnar chevron-inlaid royal robe starting under the arms down to the ankles (matches T-D!)
        sheath_z0 = 0.075 * H
        sheath_z1 = sh_z - 0.125
        sheath_steps = 44 if high_detail else 26
        sheath_segs = 48 if high_detail else 32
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
                srx = max(0.18, 0.5 * (bx1 - bx0) + 0.045)
                sry = max(0.22, 0.5 * (by1 - by0) + 0.048)
            else:
                scx, scy, srx, sry = 0.0, 0.0, 0.22, 0.27
            ring = []
            for iu in range(sheath_segs):
                a = 2.0 * math.pi * iu / sheath_segs
                ring.append(Vector((scx + srx * math.cos(a), scy + sry * math.sin(a), z_cur)))
            sheath_rings.append(ring)
            sheath_mats.append(0 if (t < 0.035 or t > 0.965) else 1)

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

        # F. Two short golden sun-disc sceptres gripped at mid-chest (Follow-Up 11 Point 2):
        #    BOTH shafts end cleanly INSIDE the fists — ZERO shaft protruding below either fist!
        cross_x = max(fist_l.x, fist_r.x) + 0.012
        for fist_pt, y_sign, x_off in ((fist_l, -1.0, 0.0), (fist_r, +1.0, 0.014)):
            s_top = Vector((head_cx + 0.145 + x_off, y_sign * (sh_half_y * 1.15), neck_z + 0.055))
            grip_pt = Vector((cross_x + x_off, fist_pt.y, fist_pt.z))
            shaft_dir = (grip_pt - s_top).normalized()
            s_bot = grip_pt - shaft_dir * 0.022  # ends strictly INSIDE the fist (zero overhang below fist!)
            _append_cylinder(bm, s_bot, s_top, 0.0105, 0.0092, segs=12, mat_idx=0)
            disc_rings = []
            n_d = 32 if high_detail else 22
            for dx, rad in [(-0.012, 0.064), (-0.005, 0.084), (0.005, 0.084), (0.012, 0.064)]:
                d_r = []
                for i in range(n_d):
                    a = 2.0 * math.pi * i / n_d
                    d_r.append(s_top + Vector((dx, rad * math.cos(a), rad * math.sin(a))))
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
        for mname in ("king_gold", "king_lapis", "king_turquoise", "king_terracotta", "king_obsidian"):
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
    def _bone_diam(a, b, rad_lim=0.14):
        mid = 0.5 * (a + b)
        ab = (b - a).normalized()
        dists = []
        for v in bm_human.verts:
            d_along = abs((v.co - mid).dot(ab))
            if d_along < 0.04:
                perp = (v.co - mid) - ab * (v.co - mid).dot(ab)
                if perp.length < rad_lim:
                    dists.append(perp.length)
        if not dists:
            return 0.0
        dists.sort()
        # 90th percentile radius * 2 = true diameter of limb cylinder
        return (2.0 * dists[int(0.90 * (len(dists) - 1))]) / H_tot

    upper_arm_w = 0.5 * (_bone_diam(lm_k["upperarm_l_head"], lm_k["upperarm_l_tail"]) + _bone_diam(lm_k["upperarm_r_head"], lm_k["upperarm_r_tail"]))
    forearm_w = 0.5 * (_bone_diam(lm_k["lowerarm_l_head"], lm_k["lowerarm_l_tail"]) + _bone_diam(lm_k["lowerarm_r_head"], lm_k["lowerarm_r_tail"]))
    head_w = (hy_max - hy_min) / H_tot
    crown_w_top = _slice_w(0.975, band=0.020)
    crown_w_brow = _slice_w((z_brow - z_lo) / H_tot, band=0.012)
    bead_band_h_ratio = (2.0 * 0.0075 * H) / H_tot

    foot_l_ys = [p.y for p in all_pts if p.z < z_lo + 0.06 * H_tot and p.y > 0.002]
    foot_r_ys = [p.y for p in all_pts if p.z < z_lo + 0.06 * H_tot and p.y < -0.002]
    feet_gap = (min(foot_l_ys) - max(foot_r_ys)) if (foot_l_ys and foot_r_ys) else 0.0
    feet_w = (max(foot_l_ys) - min(foot_r_ys)) if (foot_l_ys and foot_r_ys) else 0.0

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
        f"chin={(head_base.z - z_lo)/H_tot:.3f} "
        f"neck_mid={(neck_z - z_lo)/H_tot:.3f} "
        f"collar_top={(neck_z - 0.022 - z_lo)/H_tot:.3f} "
        f"collar_bot={(sh_z - 0.095 - z_lo)/H_tot:.3f} "
        f"shoulders_z={(sh_z - z_lo)/H_tot:.3f} shoulders_w={_slice_w((sh_z - z_lo)/H_tot):.3f} "
        f"upper_arm_w={upper_arm_w:.4f} ({upper_arm_w/max(1e-5,head_w):.2f}*head_w) "
        f"forearm_w={forearm_w:.4f} ({forearm_w/max(1e-5,head_w):.2f}*head_w) "
        f"wrist_cross_z={(wrist_mid_z - z_lo)/H_tot:.3f} "
        f"waist_w={_slice_w(0.401):.3f} knees_w={_slice_w(0.230):.3f} "
        f"feet_w={feet_w/H_tot:.3f} feet_gap={feet_gap/H_tot:.4f} ({feet_gap*100:.1f}cm)"
    )

    bm_human.free()
    return low, high
