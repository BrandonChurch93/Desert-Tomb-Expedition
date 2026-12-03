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
        ("eyebrows/eyebrows-trans-forward.target.gz", 0.45),
        ("eyes/l-eye-scale-incr.target.gz", 0.34),
        ("eyes/r-eye-scale-incr.target.gz", 0.34),
        ("eyes/l-eye-corner2-up.target.gz", 0.24),
        ("eyes/r-eye-corner2-up.target.gz", 0.24),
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
    for bname in ("head", "neck_01", "clavicle_l", "clavicle_r", "upperarm_l", "upperarm_r", "hand_l", "hand_r", "middle_01_l", "middle_01_r", "pelvis"):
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
        # A. Solid golden eyeballs with subtle incised iris seated smoothly inside MPFB's own sculpted eyelids (zero bumpy cylinder artifacts!)
        hs = head_ry / 0.145  # proportional scale factor relative to previous head size
        for s in (-1, 1):
            ey_c = head_cy + s * eye_y_off
            _append_ellipsoid(
                bm,
                (eye_x, ey_c, eye_z),
                (0.025 * hs, 0.025 * hs, 0.025 * hs),
                u_segs=16 if high_detail else 12,
                v_segs=12 if high_detail else 8,
                mat_idx=0,
            )
            # Subtle incised iris ring on front of eyeball
            _append_ellipsoid(
                bm,
                (eye_x + 0.023 * hs, ey_c, eye_z),
                (0.003 * hs, 0.009 * hs, 0.009 * hs),
                u_segs=12,
                v_segs=6,
                mat_idx=0,
            )

        # B. Gold brow circlet with 28 closely-packed bright turquoise beads seated snugly on the brow (matches T-D)
        rx_c = head_rx * 0.95
        ry_c = head_ry * 0.97
        hb_rings = []
        n_hb = 56 if high_detail else 36
        for dz, s_r in [(-0.024 * hs, 0.97), (0.0, 1.03), (0.024 * hs, 0.99)]:
            r = []
            for i in range(n_hb):
                a = 2.0 * math.pi * i / n_hb
                r.append(Vector((head_cx - 0.008 * hs + rx_c * s_r * math.cos(a), head_cy + ry_c * s_r * math.sin(a), z_brow + dz)))
            hb_rings.append(r)
        _append_loft(bm, hb_rings, mat_idx=0, cap_bottom=True, cap_top=True)

        n_beads = 28
        for i in range(n_beads):
            a = 2.0 * math.pi * i / n_beads
            bx = head_cx - 0.008 * hs + rx_c * 1.045 * math.cos(a)
            by = head_cy + ry_c * 1.045 * math.sin(a)
            _append_ellipsoid(bm, (bx, by, z_brow), (0.016 * hs, 0.018 * hs, 0.018 * hs), u_segs=10, v_segs=8, mat_idx=2)

        # C. Ring of 10 separate overlapping lotus petals (exact 0.154 H height -> crown_top = 1.000 H, matches T-D!),
        #    each a curved leaf with a raised centre midrib and outward-flaring tip, overlapping at the base
        crown_base_z = z_brow + 0.018 * hs
        crown_h = max(0.35, H - crown_base_z)  # rises from ~0.846 H to exactly 1.000 H (~0.154 H!)
        crown_cx = head_cx - 0.010 * hs

        # Inner dark-gold core cap recessed inside the petals so no sky shows through between petal tips
        _append_cylinder(
            bm,
            (crown_cx, head_cy, crown_base_z),
            (crown_cx, head_cy, crown_base_z + crown_h * 0.52),
            rx_c * 0.90,
            rx_c * 0.96,
            segs=24,
            mat_idx=0,
        )

        n_petals = 10
        n_u = 10 if high_detail else 7  # vertical subdivisions along each leaf
        n_w = 7 if high_detail else 5   # cross-leaf subdivisions (odd so center index is the midrib ridge!)
        petal_half_ang = (math.pi / n_petals) * 1.38  # overlaps adjacent petals cleanly at the base

        for ip in range(n_petals):
            a_center = 2.0 * math.pi * ip / n_petals
            # Alternate slight radial layering so overlapping bases never coplanar-fight
            layer_r = 0.007 if (ip % 2 == 0) else 0.0
            out_grid = []
            in_grid = []
            for iu in range(n_u + 1):
                u = iu / n_u  # 0 at brow band -> 1 at pointed tip
                # Leaf width profile: broad overlapping base, slight swell at u=0.35, crisp pointed lotus tip at u=1
                w_prof = math.sin(math.pi * (0.12 + 0.88 * u)) ** 0.72
                if iu == n_u:
                    w_prof = 0.03
                # Outward curve & tip flare
                flare = 1.01 + 0.18 * (u ** 1.2) + 0.22 * (u ** 2.8)
                pz = crown_base_z + u * crown_h
                wall_t = 0.015 * (1.0 - 0.55 * u)
                row_out = []
                row_in = []
                for iw in range(n_w):
                    # s in [-1, +1] across leaf width; s=0 is the raised centre midrib line
                    s = (iw / (n_w - 1)) * 2.0 - 1.0
                    a = a_center + s * petal_half_ang * w_prof
                    ca, sa = math.cos(a), math.sin(a)
                    # Convex leaf curve + crisp raised central midrib ridge at s=0
                    leaf_belly = 0.014 * (1.0 - s * s) * (0.4 + 0.6 * math.sin(math.pi * u))
                    midrib = 0.011 * ((1.0 - abs(s)) ** 2.4) * (1.0 - 0.35 * u)
                    rx_u = rx_c * flare + layer_r + leaf_belly + midrib
                    ry_u = ry_c * flare + layer_r + leaf_belly + midrib
                    p_out = Vector((crown_cx + rx_u * ca, head_cy + ry_u * sa, pz))
                    p_in = Vector((crown_cx + max(0.04, rx_u - wall_t) * ca, head_cy + max(0.04, ry_u - wall_t) * sa, pz))
                    row_out.append(bm.verts.new(p_out))
                    row_in.append(bm.verts.new(p_in))
                out_grid.append(row_out)
                in_grid.append(row_in)

            # Front & back leaf faces
            for iu in range(n_u):
                for iw in range(n_w - 1):
                    bm.faces.new((out_grid[iu][iw], out_grid[iu][iw + 1], out_grid[iu + 1][iw + 1], out_grid[iu + 1][iw])).material_index = 0
                    bm.faces.new((in_grid[iu][iw + 1], in_grid[iu][iw], in_grid[iu + 1][iw], in_grid[iu + 1][iw + 1])).material_index = 0
            # Left & right leaf edges
            for iu in range(n_u):
                bm.faces.new((in_grid[iu][0], out_grid[iu][0], out_grid[iu + 1][0], in_grid[iu + 1][0])).material_index = 0
                bm.faces.new((out_grid[iu][-1], in_grid[iu][-1], in_grid[iu + 1][-1], out_grid[iu + 1][-1])).material_index = 0
            # Tip cap
            for iw in range(n_w - 1):
                bm.faces.new((out_grid[-1][iw], out_grid[-1][iw + 1], in_grid[-1][iw + 1], in_grid[-1][iw])).material_index = 0

        # D. Flat body-hugging Egyptian usekh collar conforming tightly to chest & both shoulder tops via BVH (ZERO dome!)
        # Build BVH strictly on the torso and shoulder tops (excluding throat/chin above neck base and forearms in front)
        bm_torso = bm_human.copy()
        for f in list(bm_torso.faces):
            fc = f.calc_center_median()
            # Drop lower body, neck/throat/chin above collar_z1, outer arms below deltoid top, and forearms in front of chest
            if (
                fc.z < sh_z - 0.28
                or fc.z > neck_z - 0.012
                or (abs(fc.y) > sh_half_y * 1.15 and fc.z < sh_z - 0.03)
                or (fc.x > head_cx + 0.135 and fc.z < sh_z - 0.01)
            ):
                bm_torso.faces.remove(f)
        bm_torso.normal_update()
        bvh_torso = BVHTree.FromBMesh(bm_torso)

        chest_verts = [v.co for v in bm_torso.verts if sh_z - 0.08 <= v.co.z <= neck_z - 0.01 and abs(v.co.y) < sh_half_y * 1.25]
        chest_cx = 0.5 * (min(p.x for p in chest_verts) + max(p.x for p in chest_verts))
        chest_rx = 0.5 * (max(p.x for p in chest_verts) - min(p.x for p in chest_verts))

        collar_z0 = sh_z - 0.095  # mid-chest, right where the crossed wrists meet the lower edge
        collar_z1 = neck_z - 0.015  # cleanly at base of neck, leaving full neck clearly visible above
        # 9 thin alternating rows matching T-D: lapis blue (4), gold (0), thin terracotta-red lines (3)
        c_prof = [
            (0.00, 1.02, 1.32, 0.055, 0),  # outer gold rim over shoulder tops
            (0.10, 1.01, 1.26, 0.050, 4),  # lapis blue row
            (0.24, 0.99, 1.19, 0.044, 0),  # thin gold divider
            (0.32, 0.96, 1.12, 0.038, 3),  # thin terracotta-red line
            (0.42, 0.93, 1.04, 0.032, 0),  # thin gold divider
            (0.50, 0.89, 0.95, 0.026, 4),  # lapis blue row
            (0.66, 0.84, 0.84, 0.020, 0),  # thin gold divider
            (0.75, 0.78, 0.73, 0.014, 3),  # thin terracotta-red line
            (0.86, 0.71, 0.61, 0.008, 4),  # inner lapis blue row
            (0.95, 0.63, 0.49, 0.004, 0),  # inner gold neck rim
            (1.00, 0.56, 0.40, 0.002, 0),  # neck seat
        ]
        n_c = 64 if high_detail else 40
        c_rings = []
        for frac, rxs, rys, dip_f, _ in c_prof:
            z_b = collar_z0 + frac * (collar_z1 - collar_z0)
            rx_b = chest_rx * rxs
            ry_b = sh_half_y * rys
            ring = []
            for i in range(n_c):
                a = 2.0 * math.pi * i / n_c
                ca, sa = math.cos(a), math.sin(a)
                dip = -dip_f * (max(0.0, ca) ** 1.15)
                sh_drape = -0.015 * (1.0 - frac) * (sa * sa)
                raw_p = Vector((chest_cx + rx_b * ca, ry_b * sa, z_b + dip + sh_drape))
                loc, nor, _, _ = bvh_torso.find_nearest(raw_p)
                if loc is not None and nor is not None and nor.length > 1e-4:
                    # Lie flat on the body surface at a tiny +6 mm offset (follows chest & shoulder contour)
                    pt_on_body = loc + nor.normalized() * 0.006
                else:
                    pt_on_body = raw_p
                ring.append(pt_on_body)
            c_rings.append(ring)
        bm_torso.free()

        v_c = [[bm.verts.new(p) for p in r] for r in c_rings]
        for ir in range(len(v_c) - 1):
            r0, r1 = v_c[ir], v_c[ir + 1]
            midx = c_prof[ir][4]
            for i in range(n_c):
                j = (i + 1) % n_c
                f = bm.faces.new((r0[i], r0[j], r1[j], r1[i]))
                f.material_index = midx
        # Tiny flush bottom bevel tucked straight into the chest surface (no protruding lip)
        r_bot_in = [bm.verts.new(p - Vector((0.005, 0.0, 0.003))) for p in c_rings[0]]
        for i in range(n_c):
            j = (i + 1) % n_c
            f = bm.faces.new((r_bot_in[i], r_bot_in[j], v_c[0][j], v_c[0][i]))
            f.material_index = 0

        # E. Clinging columnar chevron-inlaid royal robe starting under the arms down to the ankles (matches T-D!)
        sheath_z0 = 0.075 * H
        sheath_z1 = sh_z - 0.125  # starts directly under the arms / armpits, behind crossed forearms
        sheath_steps = 44 if high_detail else 26
        sheath_segs = 48 if high_detail else 32
        sheath_rings = []
        sheath_mats = []
        # Measure torso/hip/leg widths cleanly (excluding arms & forearms protruding in front!) so robe clings with zero shelf
        for iz in range(sheath_steps + 1):
            t = iz / sheath_steps
            z_cur = sheath_z0 + t * (sheath_z1 - sheath_z0)
            # Exclude upper arms/elbows and crossed forearms in front of the chest
            y_lim = sh_half_y * 0.84 if z_cur > 0.45 * H else 1.5
            x_lim = head_cx + 0.135 if z_cur > 0.50 * H else 2.0
            band_v = [v.co for v in bm_human.verts if abs(v.co.z - z_cur) < 0.11 and abs(v.co.y) < y_lim and v.co.x < x_lim]
            if band_v:
                bx0, bx1 = min(p.x for p in band_v), max(p.x for p in band_v)
                by0, by1 = min(p.y for p in band_v), max(p.y for p in band_v)
                scx = 0.5 * (bx0 + bx1)
                scy = 0.5 * (by0 + by1)
                # Clinging columnar envelope: always clears MPFB torso, hips, thighs, and calves by +4.5 cm (ZERO skin poke-through)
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

        # F. Two short golden sun-disc sceptres gripped at mid-chest, shafts visibly CROSSING each other in an X
        #    in front of the crossed wrists, with the two discs standing just above the shoulders beside the jaw (matches T-D!).
        # fist_l has crossed to the right chest (y < 0); fist_r has crossed to the left chest (y > 0).
        cross_x = max(fist_l.x, fist_r.x) + 0.018
        for fist_pt, y_sign, x_off in ((fist_l, -1.0, 0.0), (fist_r, +1.0, 0.016)):
            s_top = Vector((head_cx + 0.145 + x_off, y_sign * (sh_half_y * 1.15), neck_z + 0.055))
            # Pass cleanly through the front of the gripped fist and extend across y=0 in front of the wrists so shafts cross in an X
            grip_pt = Vector((cross_x + x_off, fist_pt.y, fist_pt.z))
            s_bot = Vector((cross_x + 0.012 + x_off, -y_sign * 0.14, fist_pt.z - 0.19))
            _append_cylinder(bm, s_bot, grip_pt, 0.0105, 0.0100, segs=12, mat_idx=0)
            _append_cylinder(bm, grip_pt, s_top, 0.0100, 0.0090, segs=12, mat_idx=0)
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

        # Write seam-free cylindrical UVSource on high-poly mesh only (for generated chevron inlay mapping)
        if high_detail:
            uv_layer = bm.loops.layers.uv.new("UVSource")
            for f in bm.faces:
                us, vs = [], []
                for loop in f.loops:
                    co = loop.vert.co
                    a = math.atan2(co.y, co.x)
                    us.append((a / (2.0 * math.pi) + 0.5) * 2.0)
                    hn_v = co.z / H
                    # 3.60 vertical repeat -> ~10 narrower chevron bands down to the ankles (matching T-D count)
                    vs.append(1.0 - ((hn_v - 0.075) / (0.620 - 0.075)) * 3.60)
                u0 = us[0]
                for loop, u, v in zip(f.loops, us, vs):
                    if u - u0 > 1.0:
                        u -= 2.0
                    elif u - u0 < -1.0:
                        u += 2.0
                    loop[uv_layer].uv = (u, v)

        for v in bm.verts:
            v.co += base_bl

        if not high_detail:
            bmesh.ops.triangulate(bm, faces=bm.faces[:])

        obj = make_object_from_bmesh(name, bm, col, smooth=True)
        for mname in ("king_gold", "king_lapis", "king_turquoise", "king_terracotta", "king_obsidian"):
            _add_mat_slot(obj, mname)

        # Keep high-poly and low-poly human surfaces aligned 1:1 (no Subsurf shrinkage on face/fingers -> zero black bake specks!)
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

    # Measure feet inner gap (between left foot y>0 and right foot y<0 below 0.06*H)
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
        f"eyes={(eye_z - z_lo)/H_tot:.3f} "
        f"chin={(head_base.z - z_lo)/H_tot:.3f} "
        f"neck_mid={(neck_z - z_lo)/H_tot:.3f} "
        f"collar_top={(neck_z - 0.015 - z_lo)/H_tot:.3f} "
        f"collar_bot={(sh_z - 0.095 - z_lo)/H_tot:.3f} "
        f"shoulders_z={(sh_z - z_lo)/H_tot:.3f} shoulders_w={_slice_w((sh_z - z_lo)/H_tot):.3f} "
        f"wrist_cross_z={(wrist_mid_z - z_lo)/H_tot:.3f} "
        f"waist_w={_slice_w(0.401):.3f} knees_w={_slice_w(0.230):.3f} "
        f"feet_w={feet_w/H_tot:.3f} feet_gap={feet_gap/H_tot:.4f} ({feet_gap*100:.1f}cm)"
    )

    bm_human.free()
    return low, high
