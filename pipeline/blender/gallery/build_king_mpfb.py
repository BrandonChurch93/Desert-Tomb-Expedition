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

    # Stocky, broad-shouldered royal statue build (matching T-D code-measured proportions)
    # Keep height=0.50 so MPFB's game_engine rig aligns 1:1 with the mesh; scaling to H is applied after posing.
    HumanObjectProperties.set_value("gender", 1.0, entity_reference=basemesh)
    HumanObjectProperties.set_value("age", 0.44, entity_reference=basemesh)
    HumanObjectProperties.set_value("muscle", 0.85, entity_reference=basemesh)
    HumanObjectProperties.set_value("weight", 0.64, entity_reference=basemesh)
    HumanObjectProperties.set_value("proportions", 0.28, entity_reference=basemesh)
    HumanObjectProperties.set_value("height", 0.50, entity_reference=basemesh)
    HumanObjectProperties.set_value("african", 0.52, entity_reference=basemesh)
    HumanObjectProperties.set_value("caucasian", 0.43, entity_reference=basemesh)
    HumanObjectProperties.set_value("asian", 0.05, entity_reference=basemesh)
    TargetService.reapply_macro_details(basemesh)

    # Sculpted regal statue proportions by numbers (full cheeks, long almond eyes, firm lip edge, broad jaw)
    targets_dir = LocationService.get_mpfb_data("targets")
    face_targets = [
        ("head/head-oval.target.gz", 0.30),
        ("head/head-rectangular.target.gz", 0.30),
        ("head/head-fat-incr.target.gz", 0.38),
        ("head/head-scale-horiz-incr.target.gz", 0.45),
        ("head/head-scale-vert-incr.target.gz", 0.40),
        ("head/head-scale-depth-incr.target.gz", 0.40),
        ("torso/torso-scale-horiz-incr.target.gz", 0.45),
        ("torso/torso-scale-depth-incr.target.gz", 0.35),
        ("forehead/forehead-scale-vert-decr.target.gz", 0.25),
        ("eyebrows/eyebrows-trans-forward.target.gz", 0.48),
        ("eyes/l-eye-scale-incr.target.gz", 0.32),
        ("eyes/r-eye-scale-incr.target.gz", 0.32),
        ("eyes/l-eye-corner2-up.target.gz", 0.22),
        ("eyes/r-eye-corner2-up.target.gz", 0.22),
        ("cheek/l-cheek-bones-incr.target.gz", 0.45),
        ("cheek/r-cheek-bones-incr.target.gz", 0.45),
        ("cheek/l-cheek-volume-incr.target.gz", 0.42),
        ("cheek/r-cheek-volume-incr.target.gz", 0.42),
        ("nose/nose-bridge-height-incr.target.gz", 0.30),
        ("nose/nose-width2-incr.target.gz", 0.22),
        ("nose/nose-flaring-incr.target.gz", 0.18),
        ("mouth/mouth-scale-vert-incr.target.gz", 0.36),
        ("mouth/mouth-scale-horiz-incr.target.gz", 0.22),
        ("mouth/mouth-cupidsbow-incr.target.gz", 0.48),
        ("mouth/mouth-lowerlip-height-incr.target.gz", 0.32),
        ("mouth/mouth-upperlip-height-incr.target.gz", 0.28),
        ("mouth/mouth-lowerlip-ext-incr.target.gz", 0.38),
        ("mouth/mouth-upperlip-ext-incr.target.gz", 0.38),
        ("chin/chin-prominent-incr.target.gz", 0.28),
        ("chin/chin-width-incr.target.gz", 0.26),
        ("neck/measure-neck-circ-incr.target.gz", 0.38),
        ("arms/l-upperarm-muscle-incr.target.gz", 0.35),
        ("arms/r-upperarm-muscle-incr.target.gz", 0.35),
        ("arms/l-lowerarm-muscle-incr.target.gz", 0.25),
        ("arms/r-lowerarm-muscle-incr.target.gz", 0.25),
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
    # 0. Bring legs & feet cleanly TOGETHER, parallel and side-by-side (matches T-D statue stance)
    for side, sgn in (("l", 1.0), ("r", -1.0)):
        if f"thigh_{side}" in rig.pose.bones and f"calf_{side}" in rig.pose.bones:
            _rotate_pose_bone_world(rig, f"thigh_{side}", Quaternion((0.0, 1.0, 0.0), math.radians(-sgn * 5.0)))
            _rotate_pose_bone_world(rig, f"calf_{side}", Quaternion((0.0, 1.0, 0.0), math.radians(sgn * 4.5)))
        if f"foot_{side}" in rig.pose.bones:
            _rotate_pose_bone_world(rig, f"foot_{side}", Quaternion((0.0, 0.0, 1.0), math.radians(-sgn * 5.0)))

    # 1. Bring both upper arms down along the ribcage with elbows slightly forward & high so forearms cross over the chest
    _aim_pose_bone_to_point(rig, "upperarm_l", (+0.185, -0.075, +0.305))
    _aim_pose_bone_to_point(rig, "upperarm_r", (-0.185, -0.075, +0.305))

    # 2. Cross forearms high over the upper chest: right forearm (R) crosses cleanly IN FRONT of left forearm (L) (matches T-D!)
    _aim_pose_bone_to_point(rig, "lowerarm_l", (-0.175, -0.165, +0.465))
    _aim_pose_bone_to_point(rig, "lowerarm_r", (+0.175, -0.220, +0.475))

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

    # Measure MPFB body vertical bounds in native coordinates (facing -Y, +Z up)
    z_min = min(v.co.z for v in bm_human.verts)
    z_max = max(v.co.z for v in bm_human.verts)
    body_h_native = z_max - z_min  # ~1.70 m

    # Scale human so feet rest at z = 0.0 and top of skull sits at 0.855 * H (leaving 0.855..1.000 * H for lotus crown)
    target_body_h = 0.855 * H
    scale_f = target_body_h / body_h_native

    # Transform matrix: shift feet to z=0, stocky statue proportions (broader shoulders/torso & larger head matching T-D),
    # rotate +90 deg around Z so king faces +X into aisle
    rot_z90 = Matrix.Rotation(math.radians(90.0), 4, "Z")

    def to_king_local(pt):
        # Stocky statue horizontal fullness (1.12x width, 1.08x depth) matching T-D code-measured silhouette
        p = Vector((pt.x * 1.12, pt.y * 1.08, pt.z - z_min)) * scale_f
        return rot_z90 @ p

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
    head_verts = [v.co for v in bm_human.verts if v.co.z >= head_base.z + 0.03 and abs(v.co.y) < 0.28]
    hx_min = min(p.x for p in head_verts)
    hx_max = max(p.x for p in head_verts)
    hy_min = min(p.y for p in head_verts)
    hy_max = max(p.y for p in head_verts)
    hz_max = max(p.z for p in head_verts)
    head_cx = 0.5 * (hx_min + hx_max)
    head_cy = 0.5 * (hy_min + hy_max)
    head_rx = 0.5 * (hx_max - hx_min)
    head_ry = 0.5 * (hy_max - hy_min)
    # Brow circlet sits directly on the forehead ABOVE the eyebrows so eyes, brows, nose & lips stay 100% open
    z_brow = head_base.z + 0.67 * (hz_max - head_base.z)

    # Measure eye socket centers for solid golden eyeballs (seated directly behind sculpted MPFB eyelids)
    eye_z = head_base.z + 0.44 * (hz_max - head_base.z)
    eye_x = hx_max - 0.072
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
        # A. Solid golden eyeballs with carved iris ring + sculpted Egyptian almond eye outlines & arched brow ridges (matches T-D)
        for s in (-1, 1):
            ey_c = head_cy + s * eye_y_off
            _append_ellipsoid(
                bm,
                (eye_x, ey_c, eye_z),
                (0.024, 0.024, 0.024),
                u_segs=14 if high_detail else 10,
                v_segs=10 if high_detail else 8,
                mat_idx=0,
            )
            # Subtle incised iris ring on front of eyeball
            _append_ellipsoid(
                bm,
                (eye_x + 0.022, ey_c, eye_z),
                (0.004, 0.009, 0.009),
                u_segs=10,
                v_segs=6,
                mat_idx=0,
            )
            # Sculpted carved almond eyelid rim (upper & lower cut outline extending slightly toward temple)
            for lid_sign in (-1.0, 1.0):
                pts = []
                n_lid = 9
                for il in range(n_lid):
                    t = il / (n_lid - 1)  # 0 = inner corner, 1 = outer extended kohl corner
                    yl = ey_c + s * (-0.024 + t * 0.056)
                    zl = eye_z + lid_sign * 0.0115 * math.sin(math.pi * min(1.0, t * 1.08)) + 0.002 * t
                    xl = eye_x + 0.019 - 0.012 * ((t - 0.42) ** 2)
                    pts.append(Vector((xl, yl, zl)))
                for il in range(n_lid - 1):
                    _append_cylinder(bm, pts[il], pts[il + 1], 0.0032, 0.0028, segs=6, mat_idx=0)
            # Sculpted arched pharaonic brow ridge above each eye
            b_pts = []
            for ib in range(7):
                t = ib / 6.0
                yb = ey_c + s * (-0.032 + t * 0.072)
                zb = eye_z + 0.030 + 0.009 * math.sin(math.pi * t)
                xb = eye_x + 0.022 - 0.016 * ((t - 0.35) ** 2)
                b_pts.append(Vector((xb, yb, zb)))
            for ib in range(6):
                _append_cylinder(bm, b_pts[ib], b_pts[ib + 1], 0.0048, 0.0042, segs=6, mat_idx=0)

        # B. Gold brow circlet with 20 turquoise cabochons seated snugly on the MPFB forehead (matches T-D)
        rx_c = head_rx * 0.95
        ry_c = head_ry * 0.97
        hb_rings = []
        n_hb = 48 if high_detail else 32
        for dz, s_r in [(-0.024, 0.97), (0.0, 1.03), (0.024, 0.99)]:
            r = []
            for i in range(n_hb):
                a = 2.0 * math.pi * i / n_hb
                r.append(Vector((head_cx - 0.008 + rx_c * s_r * math.cos(a), head_cy + ry_c * s_r * math.sin(a), z_brow + dz)))
            hb_rings.append(r)
        _append_loft(bm, hb_rings, mat_idx=0, cap_bottom=True, cap_top=True)

        for i in range(20):
            a = 2.0 * math.pi * i / 20.0
            bx = head_cx - 0.008 + rx_c * 1.045 * math.cos(a)
            by = head_cy + ry_c * 1.045 * math.sin(a)
            _append_ellipsoid(bm, (bx, by, z_brow), (0.013, 0.015, 0.015), u_segs=10, v_segs=8, mat_idx=2)

        # C. Closed flared lotus crown (~1 head tall) with 8 equal pointed petals, tips flared slightly outward, zero gaps (matches T-D)
        head_h = hz_max - head_base.z
        crown_base_z = z_brow + 0.022
        crown_h = 0.96 * head_h  # about as tall as the head
        n_petals = 8
        n_ang = n_petals * (12 if high_detail else 8)
        n_steps = 16 if high_detail else 10
        crown_cx = head_cx - 0.010

        outer_rings = []
        inner_rings = []
        for st in range(n_steps + 1):
            u = st / n_steps
            flare = 1.0 + 0.22 * (u ** 1.15) + 0.10 * (u ** 3.0)
            r_out_ring = []
            r_in_ring = []
            for i in range(n_ang):
                a = 2.0 * math.pi * i / n_ang
                p_phase = abs(((i % (n_ang // n_petals)) / (n_ang // n_petals)) * 2.0 - 1.0)
                tip_shape = (1.0 - p_phase) ** 1.35
                z_top_at_a = crown_base_z + crown_h * (0.74 + 0.26 * tip_shape)
                pz = crown_base_z + u * (z_top_at_a - crown_base_z)
                rib = 0.012 * (math.sin(math.pi * (1.0 - p_phase)) ** 1.4) * (0.35 + 0.65 * u)
                tip_flare = 0.020 * tip_shape * (u ** 2.2)
                ca, sa = math.cos(a), math.sin(a)
                rx_u = rx_c * flare + rib + tip_flare
                ry_u = ry_c * flare + rib + tip_flare
                wall_t = 0.022 * (1.0 - 0.45 * u)
                r_out_ring.append(Vector((crown_cx + rx_u * ca, head_cy + ry_u * sa, pz)))
                r_in_ring.append(Vector((crown_cx + max(0.04, rx_u - wall_t) * ca, head_cy + max(0.04, ry_u - wall_t) * sa, pz)))
            outer_rings.append(r_out_ring)
            inner_rings.append(r_in_ring)

        v_out = [[bm.verts.new(p) for p in r] for r in outer_rings]
        v_in = [[bm.verts.new(p) for p in r] for r in inner_rings]
        for st in range(n_steps):
            ro0, ro1 = v_out[st], v_out[st + 1]
            ri0, ri1 = v_in[st], v_in[st + 1]
            for i in range(n_ang):
                j = (i + 1) % n_ang
                bm.faces.new((ro0[i], ro0[j], ro1[j], ro1[i])).material_index = 0
                bm.faces.new((ri0[j], ri0[i], ri1[i], ri1[j])).material_index = 0
        ro_t, ri_t = v_out[-1], v_in[-1]
        for i in range(n_ang):
            j = (i + 1) % n_ang
            bm.faces.new((ro_t[i], ro_t[j], ri_t[j], ri_t[i])).material_index = 0
        bm.faces.new(list(reversed(v_in[n_steps // 2]))).material_index = 0

        # D. Broad shoulder-spanning Egyptian usekh collar in alternating lapis blue & gold bands (matches T-D!)
        chest_verts = [v.co for v in bm_human.verts if sh_z - 0.08 <= v.co.z <= neck_z + 0.04 and abs(v.co.y) < sh_half_y * 0.92]
        chest_cx = 0.5 * (min(p.x for p in chest_verts) + max(p.x for p in chest_verts))
        chest_rx = 0.5 * (max(p.x for p in chest_verts) - min(p.x for p in chest_verts))

        collar_z0 = sh_z - 0.015
        collar_z1 = neck_z + 0.022
        # Broad bands spanning both shoulders/clavicles and upper chest in lapis blue (4) and gold (0)
        c_prof = [
            (0.00, 1.18, 1.06, 0.135, 0),  # outer gold rim
            (0.16, 1.15, 1.01, 0.120, 4),  # wide lapis blue band
            (0.36, 1.10, 0.94, 0.100, 0),  # gold band
            (0.52, 1.04, 0.85, 0.082, 4),  # lapis blue band
            (0.70, 0.96, 0.74, 0.060, 0),  # gold band
            (0.84, 0.88, 0.62, 0.040, 4),  # inner lapis blue band
            (0.94, 0.78, 0.50, 0.024, 0),  # gold neck rim
            (1.00, 0.68, 0.42, 0.015, 0),  # inner collar seat
        ]
        n_c = 56 if high_detail else 36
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
                # Gentle shoulder drape downward at the sides so collar sits over both clavicles/deltoid tops
                sh_drape = -0.028 * (1.0 - frac) * (sa * sa)
                ring.append(Vector((chest_cx + rx_b * ca, ry_b * sa, z_b + dip + sh_drape)))
            c_rings.append(ring)

        v_c = [[bm.verts.new(p) for p in r] for r in c_rings]
        for ir in range(len(v_c) - 1):
            r0, r1 = v_c[ir], v_c[ir + 1]
            midx = c_prof[ir][4]
            for i in range(n_c):
                j = (i + 1) % n_c
                f = bm.faces.new((r0[i], r0[j], r1[j], r1[i]))
                f.material_index = midx
        r_bot_in = [bm.verts.new(Vector((chest_cx + (p.x - chest_cx) * 0.86, p.y * 0.86, p.z - 0.012))) for p in c_rings[0]]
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
        # Measure torso/hip/leg widths cleanly (excluding arms above waist!) so robe clings smoothly with zero hip poke-through
        for iz in range(sheath_steps + 1):
            t = iz / sheath_steps
            z_cur = sheath_z0 + t * (sheath_z1 - sheath_z0)
            # Exclude upper arms/elbows when measuring torso width above hip level
            y_lim = sh_half_y * 0.84 if z_cur > 0.45 * H else 1.5
            band_v = [v.co for v in bm_human.verts if abs(v.co.z - z_cur) < 0.11 and abs(v.co.y) < y_lim]
            if band_v:
                bx0, bx1 = min(p.x for p in band_v), max(p.x for p in band_v)
                by0, by1 = min(p.y for p in band_v), max(p.y for p in band_v)
                scx = 0.5 * (bx0 + bx1)
                scy = 0.5 * (by0 + by1)
                # Clinging columnar taper: generous enough at hips (+0.036 m) so zero skin patches poke through,
                # gently tapering inward toward the ankles so it never flares like a bell
                ankle_taper = 0.82 + 0.18 * (t ** 0.55)
                srx = max(0.18, 0.5 * (bx1 - bx0) + 0.036) * ankle_taper
                sry = max(0.21, 0.5 * (by1 - by0) + 0.036) * ankle_taper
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

        # F. Two short golden sun-disc sceptres gripped at chest height, shafts crossing over the chest,
        #    with the two discs standing just above the shoulders beside the neck (matches T-D!).
        # Note: after rotating +90 deg around Z, character's left (+X MPFB) is +Y king-local and right (-X MPFB) is -Y.
        # fist_l has crossed to the right chest (y < 0); fist_r has crossed to the left chest (y > 0).
        for fist_pt, y_sign in ((fist_l, -1.0), (fist_r, +1.0)):
            # Disc just above shoulder, beside the neck (chin/neck height, not up at ear height)
            s_top = Vector((head_cx + 0.145, y_sign * (sh_half_y * 1.12), neck_z + 0.055))
            s_dir = (s_top - fist_pt).normalized()
            # Short lower butt extending down-inward across the chest so the two shafts cross each other
            s_bot = fist_pt - s_dir * 0.19
            _append_cylinder(bm, s_bot, s_top, 0.011, 0.0095, segs=12, mat_idx=0)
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
                    vs.append(1.0 - ((hn_v - 0.095) / (0.540 - 0.095)) * 2.15)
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

        if high_detail:
            # Subtle Catmull-Clark subdiv on high-poly for silky baked normal map
            sub = obj.modifiers.new("SubsurfHigh", "SUBSURF")
            sub.levels = 1
            sub.render_levels = 1
            bpy.context.view_layer.objects.active = obj
            bpy.ops.object.modifier_apply(modifier=sub.name)

        return obj

    low = make_final_obj("king_left1", col_low, high_detail=False)
    high = make_final_obj("king_left1_high", col_high, high_detail=True)
    bm_human.free()
    return low, high
