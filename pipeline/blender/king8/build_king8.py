"""Build King 8 (Gallery of Kings, right 3) from MPFB v2.0.18 CC0 base + script-built regalia.

Target: references/approved/Desert Tomb Expedition - SR1 Anchor Kings 5 to 8 - 2720x1530.png (T-E, 4th/rightmost figure).
Coordinates: world/layout.json Area 7, "Gold king, right 3: King 8 (P08: blue star robe, tall crown)"
  centre: [3.85, -1.05, -82.4], size: [0.8, 3.5, 1.0], soles at y = -2.80, crown spire tip at y = +0.70, facing -X.

Run:
  .tools/blender-4.5.17-linux-x64/blender -b --python pipeline/blender/king8/build_king8.py
"""
import math
import os
import sys

import bmesh
import bpy
from mathutils import Euler, Matrix, Quaternion, Vector

HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)

from common import (
    WORK_DIR,
    clear_scene,
    ensure_collection,
    find_solid,
    link_to_collection,
    load_gallery_layout,
    set_smooth,
    three_to_blender,
)

# Material slot names (used by bake_king8.py)
MAT_NAMES = [
    "k8_gold",       # 0: face, neck, hands, spire, brow rim, braid, bird, mirror rim/handle, panel rails, cuff/collar rims
    "k8_robe",       # 1: deep lapis blue star robe & sleeves
    "k8_turquoise",  # 2: turquoise stone inlays (center panel, collar, cuffs)
    "k8_red",        # 3: carnelian red stone inlays (center panel, collar, cuffs)
    "k8_cap_blue",   # 4: deep lapis blue beaded cap dome & blue bead rows
    "k8_mirror",     # 5: pale polished silver-grey mirror disc
]


def _append_loft(bm, rings, mat_idx=0, cap_bottom=False, cap_top=False, closed_u=True):
    v_rings = [[bm.verts.new(Vector(p)) for p in ring] for ring in rings]
    n_r = len(v_rings[0])
    for iz in range(len(v_rings) - 1):
        r0, r1 = v_rings[iz], v_rings[iz + 1]
        count = n_r if closed_u else n_r - 1
        for i in range(count):
            j = (i + 1) % n_r
            try:
                f = bm.faces.new((r0[i], r0[j], r1[j], r1[i]))
                f.material_index = mat_idx
            except ValueError:
                pass
    if cap_bottom and len(v_rings[0]) >= 3:
        try:
            f = bm.faces.new(list(reversed(v_rings[0])))
            f.material_index = mat_idx
        except ValueError:
            pass
    if cap_top and len(v_rings[-1]) >= 3:
        try:
            f = bm.faces.new(v_rings[-1])
            f.material_index = mat_idx
        except ValueError:
            pass


def _append_tube(bm, pts, radii, segs=18, mat_idx=0, cap_start=True, cap_end=True):
    """Loft a smooth tube along 3D polyline pts with per-point radius (scalar or (rx, ry))."""
    pts = [Vector(p) for p in pts]
    n = len(pts)
    rings = []
    prev_n = None
    for idx in range(n):
        if idx == 0:
            t = (pts[1] - pts[0]).normalized()
        elif idx == n - 1:
            t = (pts[-1] - pts[-2]).normalized()
        else:
            t = (pts[idx + 1] - pts[idx - 1]).normalized()
        if t.length < 1e-6:
            t = Vector((0, 0, 1))
        if prev_n is None:
            ref = Vector((1, 0, 0)) if abs(t.x) < 0.85 else Vector((0, 1, 0))
            u = t.cross(ref).normalized()
        else:
            u = prev_n - t * prev_n.dot(t)
            if u.length < 1e-5:
                ref = Vector((1, 0, 0)) if abs(t.x) < 0.85 else Vector((0, 1, 0))
                u = t.cross(ref).normalized()
            else:
                u.normalize()
        v = t.cross(u).normalized()
        prev_n = u
        r = radii[idx]
        rx, ry = (r, r) if isinstance(r, (int, float)) else r
        ring = []
        for s in range(segs):
            a = 2.0 * math.pi * s / segs
            ring.append(pts[idx] + u * (rx * math.cos(a)) + v * (ry * math.sin(a)))
        rings.append(ring)
    _append_loft(bm, rings, mat_idx=mat_idx, cap_bottom=cap_start, cap_top=cap_end)


def _append_ellipsoid(bm, center, radii, u_segs=14, v_segs=10, mat_idx=0, rot_mat=None):
    c = Vector(center)
    rx, ry, rz = radii
    R = rot_mat if rot_mat is not None else Matrix.Identity(3)
    rings = []
    for iv in range(1, v_segs):
        phi = math.pi * iv / v_segs - 0.5 * math.pi
        cp, sp = math.cos(phi), math.sin(phi)
        ring = []
        for iu in range(u_segs):
            th = 2.0 * math.pi * iu / u_segs
            local = Vector((rx * cp * math.cos(th), ry * cp * math.sin(th), rz * sp))
            ring.append(c + R @ local)
        rings.append(ring)
    _append_loft(bm, rings, mat_idx=mat_idx, cap_bottom=True, cap_top=True)


def _rotate_pose_bone_world(rig, bone_name, world_quat):
    bpy.context.view_layer.update()
    pb = rig.pose.bones[bone_name]
    pb.rotation_mode = "QUATERNION"
    bone_world_mat = (rig.matrix_world @ pb.matrix).to_3x3().normalized()
    bone_world_q = bone_world_mat.to_quaternion()
    local_delta = bone_world_q.inverted() @ world_quat @ bone_world_q
    pb.rotation_quaternion = (pb.rotation_quaternion @ local_delta).normalized()
    bpy.context.view_layer.update()


def _aim_pose_bone_to_point(rig, bone_name, target_world_pt):
    bpy.context.view_layer.update()
    pb = rig.pose.bones[bone_name]
    head_w = rig.matrix_world @ pb.head
    tail_w = rig.matrix_world @ pb.tail
    cur_dir = (tail_w - head_w).normalized()
    want_dir = (Vector(target_world_pt) - head_w).normalized()
    q_world = cur_dir.rotation_difference(want_dir)
    _rotate_pose_bone_world(rig, bone_name, q_world)


def _apply_mpfb_targets_king8(basemesh):
    """Shape the generic MPFB v2.0.18 CC0 base to match T-E King 8's youthful, serene royal face (no beard)."""
    from bl_ext.user_default.mpfb.entities.objectproperties import HumanObjectProperties
    from bl_ext.user_default.mpfb.services.locationservice import LocationService
    from bl_ext.user_default.mpfb.services.targetservice import TargetService

    # Youthful, serene, idealized royal figure (slim youthful cheeks/jaw, open almond eyes, clean neck)
    HumanObjectProperties.set_value("gender", 0.54, entity_reference=basemesh)
    HumanObjectProperties.set_value("age", 0.44, entity_reference=basemesh)
    HumanObjectProperties.set_value("muscle", 0.34, entity_reference=basemesh)
    HumanObjectProperties.set_value("weight", 0.34, entity_reference=basemesh)
    HumanObjectProperties.set_value("proportions", 0.50, entity_reference=basemesh)
    HumanObjectProperties.set_value("height", 0.50, entity_reference=basemesh)
    HumanObjectProperties.set_value("african", 0.45, entity_reference=basemesh)
    HumanObjectProperties.set_value("caucasian", 0.45, entity_reference=basemesh)
    HumanObjectProperties.set_value("asian", 0.10, entity_reference=basemesh)
    TargetService.reapply_macro_details(basemesh)

    targets_dir = LocationService.get_mpfb_data("targets")
    face_targets = [
        ("head/head-oval.target.gz", 0.56),
        ("head/head-scale-horiz-decr.target.gz", 0.10),
        ("head/head-scale-vert-incr.target.gz", 0.16),
        ("head/head-scale-depth-incr.target.gz", 0.14),
        ("neck/neck-scale-vert-incr.target.gz", 0.30),
        ("neck/neck-scale-horiz-decr.target.gz", 0.16),
        ("eyebrows/eyebrows-trans-forward.target.gz", 0.42),
        ("eyebrows/eyebrows-trans-up.target.gz", 0.25),
        ("eyebrows/eyebrows-angle-up.target.gz", 0.22),
        ("eyes/l-eye-scale-incr.target.gz", 0.48),
        ("eyes/r-eye-scale-incr.target.gz", 0.48),
        ("eyes/l-eye-height1-incr.target.gz", 0.65),
        ("eyes/r-eye-height1-incr.target.gz", 0.65),
        ("eyes/l-eye-height2-incr.target.gz", 0.72),
        ("eyes/r-eye-height2-incr.target.gz", 0.72),
        ("eyes/l-eye-bag-decr.target.gz", 0.75),
        ("eyes/r-eye-bag-decr.target.gz", 0.75),
        ("cheek/l-cheek-volume-decr.target.gz", 0.18),
        ("cheek/r-cheek-volume-decr.target.gz", 0.18),
        ("cheek/l-cheek-bones-incr.target.gz", 0.26),
        ("cheek/r-cheek-bones-incr.target.gz", 0.26),
        ("nose/nose-bridge-height-incr.target.gz", 0.26),
        ("nose/nose-width2-decr.target.gz", 0.10),
        ("mouth/mouth-scale-vert-incr.target.gz", 0.22),
        ("mouth/mouth-cupidsbow-incr.target.gz", 0.46),
        ("mouth/mouth-lowerlip-height-incr.target.gz", 0.24),
        ("mouth/mouth-upperlip-height-incr.target.gz", 0.22),
        ("mouth/mouth-lowerlip-ext-incr.target.gz", 0.24),
        ("mouth/mouth-upperlip-ext-incr.target.gz", 0.24),
        ("chin/chin-width-decr.target.gz", 0.24),
    ]
    loaded = 0
    for rel_path, weight in face_targets:
        full_p = os.path.join(targets_dir, rel_path)
        if os.path.exists(full_p):
            TargetService.load_target(basemesh, full_p, weight=weight)
            loaded += 1
    print(f"[king8] MPFB applied {loaded}/{len(face_targets)} facial targets")


def _pose_king8_arms(rig):
    """Pose MPFB game_engine rig for King 8 (T-E 4th figure):
    - MPFB local: -Y forward, +Z up, +X is character's left (viewer's right, mirror side),
      -X is character's right (viewer's left, bird side).
    - Right arm (-X, viewer's left) bends at elbow and crosses diagonally up-right to hold the mirror handle on viewer's right (+X).
    - Left arm (+X, viewer's right) bends at elbow and crosses across the chest toward viewer's left (-X) to cradle/support the gold bird.
    """
    # Bring legs together straight
    for side, sgn in (("l", 1.0), ("r", -1.0)):
        if f"thigh_{side}" in rig.pose.bones and f"calf_{side}" in rig.pose.bones:
            _rotate_pose_bone_world(rig, f"thigh_{side}", Quaternion((0.0, 1.0, 0.0), math.radians(sgn * 14.0)))
            _rotate_pose_bone_world(rig, f"calf_{side}", Quaternion((0.0, 1.0, 0.0), math.radians(-sgn * 13.0)))

    # Upper arms down along the sides (slightly forward so elbows sit cleanly in front of torso)
    _aim_pose_bone_to_point(rig, "upperarm_l", (+0.200, -0.055, +0.340))
    _aim_pose_bone_to_point(rig, "upperarm_r", (-0.200, -0.055, +0.340))

    # Forearms crossed cleanly in front of chest:
    # Right forearm (from viewer's left -> viewer's right) sits slightly IN FRONT (-Y) holding the mirror handle at x ~ +0.095
    # Left forearm (from viewer's right -> viewer's left) sits just behind it, cradling the bird at x ~ -0.090
    _aim_pose_bone_to_point(rig, "lowerarm_l", (-0.085, -0.175, +0.435))
    _aim_pose_bone_to_point(rig, "lowerarm_r", (+0.095, -0.220, +0.440))

    # Pose hands & curl fingers naturally around mirror handle (hand_r) and bird perch (hand_l)
    for side in ("l", "r"):
        bpy.context.view_layer.update()
        pb_lo = rig.pose.bones[f"lowerarm_{side}"]
        lo_axis = ((rig.matrix_world @ pb_lo.tail) - (rig.matrix_world @ pb_lo.head)).normalized()
        pb_h = rig.pose.bones[f"hand_{side}"]
        h_head = rig.matrix_world @ pb_h.head
        _aim_pose_bone_to_point(rig, f"hand_{side}", h_head + lo_axis * 0.08)

        bpy.context.view_layer.update()
        p_idx = rig.matrix_world @ rig.pose.bones[f"index_01_{side}"].head
        p_pnk = rig.matrix_world @ rig.pose.bones[f"pinky_01_{side}"].head
        across = (p_pnk - p_idx).normalized()
        h_dir = ((rig.matrix_world @ pb_h.tail) - (rig.matrix_world @ pb_h.head)).normalized()
        palm_center = (rig.matrix_world @ pb_h.head) + h_dir * 0.032 + Vector((0.0, 0.068, -0.012))

        def _curl_toward_palm(bname, deg, axis_hint):
            pb_f = rig.pose.bones[bname]
            pb_f.rotation_mode = "QUATERNION"
            q_orig = pb_f.rotation_quaternion.copy()
            _rotate_pose_bone_world(rig, bname, Quaternion(axis_hint, math.radians(deg)))
            d_plus = ((rig.matrix_world @ pb_f.tail) - palm_center).length
            pb_f.rotation_quaternion = q_orig.copy()
            bpy.context.view_layer.update()
            _rotate_pose_bone_world(rig, bname, Quaternion(axis_hint, math.radians(-deg)))
            d_minus = ((rig.matrix_world @ pb_f.tail) - palm_center).length
            if d_plus < d_minus:
                pb_f.rotation_quaternion = q_orig.copy()
                bpy.context.view_layer.update()
                _rotate_pose_bone_world(rig, bname, Quaternion(axis_hint, math.radians(deg)))

        # Tight grip for mirror handle (r), gentle cradling curl for bird (l)
        curl_degs = (72.0, 84.0, 62.0) if side == "r" else (58.0, 68.0, 48.0)
        for finger in ("index", "middle", "ring", "pinky"):
            for idx_seg, deg in enumerate(curl_degs, start=1):
                bname = f"{finger}_0{idx_seg}_{side}"
                if bname in rig.pose.bones:
                    _curl_toward_palm(bname, deg, across)

        for idx_seg, deg in enumerate((40.0, 48.0, 34.0), start=1):
            bname = f"thumb_0{idx_seg}_{side}"
            if bname in rig.pose.bones:
                pb_t = rig.pose.bones[bname]
                t_dir = ((rig.matrix_world @ pb_t.tail) - (rig.matrix_world @ pb_t.head)).normalized()
                t_axis = t_dir.cross((palm_center - (rig.matrix_world @ pb_t.head)).normalized())
                t_axis = h_dir if t_axis.length < 1e-4 else t_axis.normalized()
                _curl_toward_palm(bname, deg, t_axis)

    bpy.context.view_layer.update()


def _extract_posed_human_bmesh(basemesh, rig):
    depsgraph = bpy.context.evaluated_depsgraph_get()
    eval_obj = basemesh.evaluated_get(depsgraph)
    eval_mesh = eval_obj.to_mesh()

    landmarks = {}
    bone_names = (
        "head", "neck_01", "clavicle_l", "clavicle_r",
        "upperarm_l", "upperarm_r", "lowerarm_l", "lowerarm_r",
        "hand_l", "hand_r", "middle_01_l", "middle_01_r",
        "index_01_l", "index_01_r", "pinky_01_l", "pinky_01_r",
        "pelvis",
    )
    for bname in bone_names:
        if bname in rig.pose.bones:
            pb = rig.pose.bones[bname]
            landmarks[f"{bname}_head"] = (rig.matrix_world @ pb.head).copy()
            landmarks[f"{bname}_tail"] = (rig.matrix_world @ pb.tail).copy()

    bm = bmesh.new()
    bm.from_mesh(eval_mesh)
    eval_obj.to_mesh_clear()
    for f in bm.faces:
        f.material_index = 0
    return bm, landmarks


def _build_robe_and_panel(bm, H, lm):
    """Build King 8's mummiform deep blue star robe (mat 1), sleeves (mat 1), and central inlaid panel (mats 0, 2, 3).
    King-local space: -Y forward, +X king's left (viewer's right), +Z up, soles at z=0.0.
    """
    # Profile of the mummiform robe: (z_m, half_width_x, front_y_ext, back_y_ext)
    # Measured from T-E King 8 (total H=3.50m):
    #   feet flare forward at bottom, ankles 0.63m wide, calves 0.72m, hips 0.85m, chest/elbows ~0.92m, shoulders 0.90m -> collar 0.25m
    profile = [
        (0.000, 0.345, 0.340, 0.200),  # flat sole contact on plinth
        (0.040, 0.350, 0.345, 0.205),  # foot base rim
        (0.115, 0.335, 0.315, 0.205),  # instep
        (0.210, 0.305, 0.240, 0.205),  # ankle flare transition
        (0.340, 0.298, 0.215, 0.208),  # ankles
        (0.580, 0.326, 0.232, 0.222),  # lower calves
        (0.900, 0.354, 0.248, 0.238),  # mid calves
        (1.220, 0.376, 0.260, 0.248),  # knees
        (1.520, 0.408, 0.274, 0.260),  # thighs
        (1.800, 0.432, 0.280, 0.268),  # hips
        (2.040, 0.438, 0.276, 0.266),  # waist / below crossed arms
        (2.260, 0.448, 0.268, 0.260),  # ribcage
        (2.440, 0.455, 0.250, 0.244),  # upper chest
        (2.550, 0.420, 0.225, 0.220),  # rounded shoulder curve
        (2.610, 0.320, 0.188, 0.186),  # smooth trapezius slope
        (2.642, 0.178, 0.158, 0.158),  # neck opening (meets flat collar cleanly)
    ]

    segs = 48
    rings = []
    for z, rx, fy, by in profile:
        ring = []
        for i in range(segs):
            th = 2.0 * math.pi * i / segs
            ct, st = math.cos(th), math.sin(th)
            # Superellipse-ish cross section for monumental carved robe silhouette
            sign_x = 1.0 if ct >= 0 else -1.0
            sign_y = 1.0 if st >= 0 else -1.0
            px = sign_x * (abs(ct) ** 0.88) * rx
            ry = by if st >= 0 else fy  # -Y is front!
            py = sign_y * (abs(st) ** 0.88) * ry
            # Subtle organic vertical drape pleats on sides and lower front
            if 0.22 < z < 2.40:
                pleat_env = math.sin(math.pi * (z - 0.22) / (2.40 - 0.22))
                pleat = 0.0045 * pleat_env * math.sin(10.0 * th + 0.4 * z)
                # Keep central front panel band smooth (around th = -pi/2 -> st ~ -1, abs(ct) < 0.25)
                if st < -0.7 and abs(ct) < 0.30:
                    pleat *= 0.1
                px += ct * pleat
                py += st * pleat
            ring.append(Vector((px, py, z)))
        rings.append(ring)
    _append_loft(bm, rings, mat_idx=1, cap_bottom=True, cap_top=True)

    # Helper to sample front surface y at x, z on the robe
    def robe_front_y(z_q, x_q=0.0):
        # Interpolate profile at z_q
        for k in range(len(profile) - 1):
            z0, rx0, fy0, _ = profile[k]
            z1, rx1, fy1, _ = profile[k + 1]
            if z0 <= z_q <= z1:
                t = (z_q - z0) / max(1e-6, z1 - z0)
                rx = rx0 * (1 - t) + rx1 * t
                fy = fy0 * (1 - t) + fy1 * t
                u = min(0.95, abs(x_q) / max(1e-5, rx))
                return -fy * ((1.0 - u ** 2.2) ** 0.45)
        return -0.26

    # Sculpted continuous smooth blue sleeves from shoulder -> curved elbow -> wrist cuff (zero seam at elbow!)
    for side in ("l", "r"):
        sgn = 1.0 if side == "l" else -1.0
        sh = lm[f"upperarm_{side}_head"]
        el = lm[f"lowerarm_{side}_head"]
        wr = lm[f"hand_{side}_head"]
        wr_dir = (wr - el).normalized()
        cuff_start = wr - wr_dir * 0.045

        # Control points for a single smooth quadratic-rounded elbow curve (total width ~1.00 m matching layout.json)
        p_sh_in = Vector((sgn * 0.27, -0.02, 2.48))
        p_sh_out = Vector((sgn * 0.36, -0.04, 2.40))
        p_arm_mid = Vector((sgn * 0.395, -0.08, 2.24))
        p_el_pre = Vector((sgn * 0.395, -0.13, 2.12))
        p_el = Vector((sgn * 0.37, -0.18, 2.05))
        p_el_post = el.lerp(cuff_start, 0.22) + Vector((0.0, -0.025, -0.01))
        p_fore_mid = el.lerp(cuff_start, 0.56) + Vector((0.0, -0.015, 0.0))
        p_fore_end = cuff_start

        sleeve_pts = [p_sh_in, p_sh_out, p_arm_mid, p_el_pre, p_el, p_el_post, p_fore_mid, p_fore_end]
        sleeve_rads = [0.124, 0.118, 0.105, 0.096, 0.088, 0.082, 0.074, 0.066]
        _append_tube(bm, sleeve_pts, sleeve_rads, segs=24, mat_idx=1, cap_start=True, cap_end=True)

        # Wrist cuff (slim gold rims + flat alternating turquoise/red inlay segments)
        cuff_end = wr + wr_dir * 0.028
        cuff_mid1 = cuff_start.lerp(cuff_end, 0.18)
        cuff_mid2 = cuff_start.lerp(cuff_end, 0.82)
        _append_tube(bm, [cuff_start, cuff_mid1], [0.073, 0.075], segs=24, mat_idx=0, cap_start=True, cap_end=True)
        _append_tube(bm, [cuff_mid2, cuff_end], [0.073, 0.070], segs=24, mat_idx=0, cap_start=True, cap_end=True)
        # Inlaid band between rims
        ref = Vector((0, 0, 1)) if abs(wr_dir.z) < 0.85 else Vector((1, 0, 0))
        cu = wr_dir.cross(ref).normalized()
        cv = wr_dir.cross(cu).normalized()
        n_seg = 14
        for k in range(n_seg):
            a0 = 2.0 * math.pi * k / n_seg
            a1 = 2.0 * math.pi * (k + 0.84) / n_seg
            mat_i = 2 if (k % 2 == 0) else 3
            r_in, r_out = 0.068, 0.0735
            p00 = cuff_mid1 + (cu * math.cos(a0) + cv * math.sin(a0)) * r_out
            p01 = cuff_mid1 + (cu * math.cos(a1) + cv * math.sin(a1)) * r_out
            p10 = cuff_mid2 + (cu * math.cos(a0) + cv * math.sin(a0)) * r_out
            p11 = cuff_mid2 + (cu * math.cos(a1) + cv * math.sin(a1)) * r_out
            q00 = cuff_mid1 + (cu * math.cos(a0) + cv * math.sin(a0)) * r_in
            q01 = cuff_mid1 + (cu * math.cos(a1) + cv * math.sin(a1)) * r_in
            q10 = cuff_mid2 + (cu * math.cos(a0) + cv * math.sin(a0)) * r_in
            q11 = cuff_mid2 + (cu * math.cos(a1) + cv * math.sin(a1)) * r_in
            vs = [bm.verts.new(p) for p in (p00, p01, p11, p10, q00, q01, q11, q10)]
            for face_idx in ((0, 1, 2, 3), (4, 7, 6, 5), (0, 3, 7, 4), (1, 5, 6, 2), (0, 4, 5, 1), (3, 2, 6, 7)):
                try:
                    f = bm.faces.new([vs[ii] for ii in face_idx])
                    f.material_index = mat_i
                except ValueError:
                    pass

    # Central vertical inlaid panel running down the exact front center of the robe (x=0)
    # Narrower, flat low-relief panel matching T-E: thin gold border rails + crisp flat rectangular
    # turquoise / carnelian / lapis inlays separated by thin horizontal gold bars.
    panel_z_top = 2.08
    panel_z_bot = 0.015
    panel_half_w = 0.044
    rail_w = 0.008
    proud = 0.0045

    # Two thin raised gold outer border strips
    n_rail_steps = 48
    for sgn in (-1.0, 1.0):
        x_in = sgn * (panel_half_w - rail_w)
        x_out = sgn * panel_half_w
        rail_rings = []
        for i in range(n_rail_steps + 1):
            z = panel_z_bot + (panel_z_top - panel_z_bot) * (i / n_rail_steps)
            y_surf = robe_front_y(z, x_out)
            y_front = y_surf - proud
            y_back = y_surf + 0.010
            if sgn > 0:
                ring = [Vector((x_in, y_front, z)), Vector((x_out, y_front, z)),
                        Vector((x_out, y_back, z)), Vector((x_in, y_back, z))]
            else:
                ring = [Vector((x_out, y_front, z)), Vector((x_in, y_front, z)),
                        Vector((x_in, y_back, z)), Vector((x_out, y_back, z))]
            rail_rings.append(ring)
        _append_loft(bm, rail_rings, mat_idx=0, cap_bottom=True, cap_top=True)

    # Flush gold backing strip (creates the thin horizontal gold divider bars between stones)
    back_rings = []
    for i in range(n_rail_steps + 1):
        z = panel_z_bot + (panel_z_top - panel_z_bot) * (i / n_rail_steps)
        y_surf = robe_front_y(z, 0.0)
        y_f = y_surf - proud * 0.72
        y_b = y_surf + 0.010
        hw = panel_half_w - rail_w * 0.4
        back_rings.append([Vector((-hw, y_f, z)), Vector((hw, y_f, z)),
                           Vector((hw, y_b, z)), Vector((-hw, y_b, z))])
    _append_loft(bm, back_rings, mat_idx=0, cap_bottom=True, cap_top=True)

    # Crisp flat rectangular inlaid plaques cycling turquoise (2), carnelian red (3), lapis (4)
    n_blocks = 30
    dz = (panel_z_top - panel_z_bot) / n_blocks
    block_hw = panel_half_w - rail_w - 0.0025
    inlay_cycle = (2, 3, 2, 4, 3, 2)
    for b in range(n_blocks):
        zb0 = panel_z_bot + b * dz + 0.0065
        zb1 = panel_z_bot + (b + 1) * dz - 0.0065
        if zb1 <= zb0:
            continue
        mat_i = inlay_cycle[b % len(inlay_cycle)]
        y0 = robe_front_y(zb0, 0.0)
        y1 = robe_front_y(zb1, 0.0)
        # Flat crisp plaque (only 0.0042 m proud, flush with rails — no rounded pillow look)
        r0 = [Vector((-block_hw, y0 - proud * 0.94, zb0)), Vector((block_hw, y0 - proud * 0.94, zb0)),
              Vector((block_hw, y0 + 0.005, zb0)), Vector((-block_hw, y0 + 0.005, zb0))]
        r1 = [Vector((-block_hw, y1 - proud * 0.94, zb1)), Vector((block_hw, y1 - proud * 0.94, zb1)),
              Vector((block_hw, y1 + 0.005, zb1)), Vector((-block_hw, y1 + 0.005, zb1))]
        _append_loft(bm, [r0, r1], mat_idx=mat_i, cap_bottom=True, cap_top=True)


def _build_collar(bm, lm):
    """Build King 8's flat, refined royal collar hugging the collarbone below a clean slender neck."""
    neck_c = Vector((0.0, lm["neck_01_head"].y * 0.65 - 0.012, 2.648))
    rx, ry = 0.188, 0.172
    # Thin, flat gold upper and lower rims
    for z_off, rad in ((-0.020, 0.0085), (+0.020, 0.0085)):
        pts = []
        for i in range(40):
            a = 2.0 * math.pi * i / 40
            pts.append(Vector((neck_c.x + rx * math.cos(a), neck_c.y + ry * math.sin(a), neck_c.z + z_off)))
        pts.append(pts[0])
        _append_tube(bm, pts, [rad] * len(pts), segs=10, mat_idx=0, cap_start=False, cap_end=False)

    # Flush flat alternating turquoise & carnelian inlaid stones
    n_stones = 26
    for k in range(n_stones):
        a0 = 2.0 * math.pi * k / n_stones
        a1 = 2.0 * math.pi * (k + 0.84) / n_stones
        mat_i = 2 if (k % 2 == 0) else 3
        r_in_s, r_out_s = 0.94, 1.025
        z0, z1 = neck_c.z - 0.017, neck_c.z + 0.017
        r_bot = [
            Vector((neck_c.x + rx * r_out_s * math.cos(a0), neck_c.y + ry * r_out_s * math.sin(a0), z0)),
            Vector((neck_c.x + rx * r_out_s * math.cos(a1), neck_c.y + ry * r_out_s * math.sin(a1), z0)),
            Vector((neck_c.x + rx * r_in_s * math.cos(a1), neck_c.y + ry * r_in_s * math.sin(a1), z0)),
            Vector((neck_c.x + rx * r_in_s * math.cos(a0), neck_c.y + ry * r_in_s * math.sin(a0), z0)),
        ]
        r_top = [Vector((p.x, p.y, z1)) for p in r_bot]
        _append_loft(bm, [r_bot, r_top], mat_idx=mat_i, cap_bottom=True, cap_top=True)


def _build_cap_spire_and_braid(bm, H, head_bounds):
    """Build King 8's snug beaded lapis-and-gold domed skullcap, tall slender gold spire (to z=3.50m),
    and braided gold youth sidelock on viewer's left (king's right, -X) draped flush over the shoulder."""
    hx_c, hy_c, hz_brow, hx_r, hy_r, hz_top = head_bounds
    # Snug skullcap wrapping closely around the forehead & skull (like T-E)
    cap_rx = hx_r * 1.00
    cap_ry = hy_r * 1.01
    cap_z0 = hz_brow - 0.015
    cap_z_top = 3.285
    cap_h = cap_z_top - cap_z0

    # 1. Raised gold brow circlet / rim band
    brow_rings = []
    segs = 44
    for dz, rad_s in ((-0.014, 0.99), (-0.006, 1.032), (+0.010, 1.032), (+0.018, 0.995)):
        ring = []
        for i in range(segs):
            a = 2.0 * math.pi * i / segs
            back_dip = -0.045 * max(0.0, math.sin(a))
            ring.append(Vector((
                hx_c + cap_rx * rad_s * math.cos(a),
                hy_c + cap_ry * rad_s * math.sin(a),
                cap_z0 + dz + back_dip,
            )))
        brow_rings.append(ring)
    _append_loft(bm, brow_rings, mat_idx=0, cap_bottom=True, cap_top=True)

    # 2. Inner lapis dome base (mat 4)
    dome_rings = []
    n_lat = 12
    for il in range(n_lat):
        t = il / (n_lat - 1)
        phi = t * (0.48 * math.pi)
        cp, sp = math.cos(phi), math.sin(phi)
        r_scale = max(0.06, cp ** 0.85)
        z_cur = cap_z0 + 0.010 + cap_h * (sp ** 0.90)
        ring = []
        for i in range(segs):
            a = 2.0 * math.pi * i / segs
            back_dip = -0.045 * max(0.0, math.sin(a)) * (1.0 - t)
            ring.append(Vector((
                hx_c + cap_rx * r_scale * math.cos(a),
                hy_c + cap_ry * r_scale * math.sin(a),
                z_cur + back_dip,
            )))
        dome_rings.append(ring)
    _append_loft(bm, dome_rings, mat_idx=4, cap_bottom=True, cap_top=True)

    # 3. 3D Sculpted bead rows across the dome (alternating lapis blue & gold beads!)
    n_rows = 8
    for row in range(n_rows):
        t = (row + 0.55) / (n_rows + 0.35)
        phi = t * (0.46 * math.pi)
        cp, sp = math.cos(phi), math.sin(phi)
        r_scale = cp ** 0.85
        z_cur = cap_z0 + 0.014 + cap_h * (sp ** 0.90)
        ring_rx = cap_rx * r_scale
        ring_ry = cap_ry * r_scale
        circ = math.pi * (ring_rx + ring_ry)
        n_beads = max(8, int(circ / 0.028))
        bead_r = 0.0125
        mat_b = 0 if (row % 3 == 0) else 4
        for ib in range(n_beads):
            a = 2.0 * math.pi * (ib + 0.5 * (row % 2)) / n_beads
            back_dip = -0.045 * max(0.0, math.sin(a)) * (1.0 - t)
            bc = Vector((
                hx_c + (ring_rx + 0.004) * math.cos(a),
                hy_c + (ring_ry + 0.004) * math.sin(a),
                z_cur + back_dip,
            ))
            _append_ellipsoid(bm, bc, (bead_r, bead_r, bead_r * 0.85), u_segs=8, v_segs=6, mat_idx=mat_b)

    # 4. Tall slender pointed gold finial spire rising cleanly from cap_z_top to H = 3.500 m!
    spire_pts = [
        (cap_z_top - 0.015, 0.052),
        (cap_z_top + 0.005, 0.058),
        (cap_z_top + 0.022, 0.040),
        (cap_z_top + 0.038, 0.026),
        (cap_z_top + 0.095, 0.017),
        (cap_z_top + 0.160, 0.009),
        (H - 0.006, 0.003),
        (H, 0.0005),
    ]
    spire_rings = []
    for z, r in spire_pts:
        ring = []
        for i in range(24):
            a = 2.0 * math.pi * i / 24
            ring.append(Vector((hx_c + r * math.cos(a), hy_c + r * math.sin(a), z)))
        spire_rings.append(ring)
    _append_loft(bm, spire_rings, mat_idx=0, cap_bottom=True, cap_top=True)

    # 5. Tight braided gold youth sidelock plait hugging temple, neck, and right shoulder/collarbone
    n_braid = 26
    spine = []
    for i in range(n_braid):
        t = i / (n_braid - 1)
        # Hugs closely against right temple (-cap_rx*0.80), tucks inward along jaw/neck, rests flush on upper right collarbone
        bx = -(cap_rx * 0.80) - 0.008 * math.sin(math.pi * t * 0.85) - 0.008 * (t ** 1.4)
        by = (hy_c + 0.005) * (1.0 - t) + (-0.205) * t - 0.010 * math.sin(math.pi * t)
        bz = (cap_z0 - 0.018) * (1.0 - t) + 2.505 * t
        spine.append(Vector((bx, by, bz)))

    # Continuous braided inner core + tight herringbone woven links (reads as a sleek plait, not loose beads)
    _append_tube(bm, spine, [0.016 * (1.0 - 0.25 * (i / (n_braid - 1))) for i in range(n_braid)], segs=12, mat_idx=0)
    for i in range(n_braid - 1):
        t = i / (n_braid - 1)
        p = spine[i]
        for strand in (-1, 1):
            phase = i * 1.45 + (0.0 if strand < 0 else math.pi)
            off = Vector((0.0075 * math.cos(phase), 0.0065 * math.sin(phase), 0.0))
            rad = (0.0145 * (1.0 - 0.28 * t), 0.0125 * (1.0 - 0.28 * t), 0.017 * (1.0 - 0.22 * t))
            _append_ellipsoid(bm, p + off, rad, u_segs=10, v_segs=8, mat_idx=0)
    # Neat curled finial tip resting on the upper right shoulder
    _append_ellipsoid(bm, spine[-1] + Vector((0.005, -0.008, -0.010)), (0.014, 0.014, 0.018), u_segs=10, v_segs=8, mat_idx=0)


def _build_bird_and_mirror(bm, lm):
    """Build King 8's two signature attributes from T-E:
    1. Smooth sculpted gold bird figurine perched on viewer's left (-X, king's right chest), facing inward (+X).
    2. Round gold-rimmed hand mirror with bright brushed silver-grey disc angled to catch torchlight cleanly.
    """
    # --- 1. GOLD BIRD FIGURINE (viewer's left = -X, smooth continuous lofted tail->body->neck->head->beak!) ---
    hand_l = lm["hand_l_head"]
    bird_base = Vector((min(-0.18, hand_l.x - 0.04), min(hand_l.y, -0.255) - 0.045, hand_l.z + 0.045))
    bird_pts = [
        bird_base + Vector((-0.155, 0.010, -0.010)),  # tail tip
        bird_base + Vector((-0.105, 0.006, 0.014)),   # mid tail
        bird_base + Vector((-0.055, 0.002, 0.040)),   # rump
        bird_base + Vector((0.000, 0.000, 0.062)),    # plump belly/back
        bird_base + Vector((0.048, -0.004, 0.088)),   # upright breast
        bird_base + Vector((0.070, -0.008, 0.128)),   # lower neck
        bird_base + Vector((0.078, -0.010, 0.162)),   # upper neck
        bird_base + Vector((0.088, -0.012, 0.184)),   # head crown
        bird_base + Vector((0.114, -0.012, 0.178)),   # beak base
        bird_base + Vector((0.145, -0.012, 0.168)),   # beak tip
    ]
    bird_rads = [
        (0.010, 0.016),
        (0.018, 0.026),
        (0.042, 0.044),
        (0.056, 0.052),
        (0.048, 0.044),
        (0.028, 0.026),
        (0.024, 0.023),
        (0.030, 0.028),
        (0.013, 0.012),
        (0.002, 0.002),
    ]
    _append_tube(bm, bird_pts, bird_rads, segs=18, mat_idx=0, cap_start=True, cap_end=True)
    # Sculpted folded wings blended onto sides of body
    rot_bird = Euler((0.0, math.radians(-24.0), math.radians(8.0)), "XYZ").to_matrix()
    for wy in (-0.038, +0.038):
        _append_ellipsoid(bm, bird_base + Vector((-0.012, wy, 0.058)), (0.068, 0.018, 0.036), u_segs=14, v_segs=10, mat_idx=0, rot_mat=rot_bird)
    for lx in (-0.016, 0.016):
        _append_tube(bm, [bird_base + Vector((lx, 0.0, 0.025)), bird_base + Vector((lx, 0.0, -0.028))], [0.010, 0.009], segs=10, mat_idx=0)

    # --- 2. ROUND HAND MIRROR (viewer's right = +X, angled slightly outward & upward to catch Gallery torchlight) ---
    grip_c = lm["middle_01_r_head"] if "middle_01_r_head" in lm else lm["hand_r_head"]
    # Tilt mirror stem gently outward (+X) and angle disc normal slightly toward the front-right torch
    m_dir = Vector((0.26, -0.10, 0.96)).normalized()
    m_x = Vector((0.96, 0.24, 0.0)).normalized()
    m_y = m_dir.cross(m_x).normalized()
    if m_y.y > 0:
        m_y = -m_y
    m_x = m_y.cross(m_dir).normalized()

    h_bot = grip_c - m_dir * 0.130
    h_top = grip_c + m_dir * 0.095
    handle_pts = [
        h_bot,
        h_bot.lerp(grip_c, 0.35),
        grip_c,
        grip_c.lerp(h_top, 0.65),
        h_top,
    ]
    _append_tube(bm, handle_pts, [0.013, 0.018, 0.020, 0.022, 0.030], segs=16, mat_idx=0, cap_start=True, cap_end=True)

    disc_r = 0.120
    disc_c = h_top + m_dir * (disc_r + 0.005)

    # Sleek thin gold bezel rim (0.011 m radius so it frames cleanly without shadowing the face)
    rim_pts = []
    segs_m = 44
    for i in range(segs_m + 1):
        a = 2.0 * math.pi * i / segs_m
        rim_pts.append(disc_c + (m_x * math.cos(a) + m_dir * math.sin(a)) * disc_r)
    _append_tube(bm, rim_pts, [0.011] * len(rim_pts), segs=12, mat_idx=0, cap_start=False, cap_end=False)

    back_rings = []
    for r_f, y_off in ((0.05, 0.010), (0.55, 0.011), (0.98, 0.006)):
        ring = []
        for i in range(segs_m):
            a = 2.0 * math.pi * i / segs_m
            ring.append(disc_c + (m_x * math.cos(a) + m_dir * math.sin(a)) * (disc_r * r_f) - m_y * y_off)
        back_rings.append(ring)
    _append_loft(bm, back_rings, mat_idx=0, cap_bottom=True, cap_top=True)

    # Flush, gently convex brushed silver-grey mirror face (sits proud of the inner bezel lip so it catches torchlight!)
    face_rings = []
    for r_f, y_off in ((0.97, 0.007), (0.55, 0.011), (0.04, 0.0125)):
        ring = []
        for i in range(segs_m):
            a = 2.0 * math.pi * i / segs_m
            ring.append(disc_c + (m_x * math.cos(a) + m_dir * math.sin(a)) * (disc_r * r_f) + m_y * y_off)
        face_rings.append(ring)
    _append_loft(bm, face_rings, mat_idx=5, cap_bottom=True, cap_top=True)


def build_king8():
    from bl_ext.user_default.mpfb.services.humanservice import HumanService
    from bl_ext.user_default.mpfb.services.rigservice import RigService

    clear_scene()
    area = load_gallery_layout()
    solid = find_solid(area, "Gold king, right 3: King 8 (P08: blue star robe, tall crown)")
    cx, cy, cz = solid["centre"]
    _, H, _ = solid["size"]  # H = 3.50 m
    base_bl = three_to_blender(cx, cy - H * 0.5, cz)  # (3.85, 82.40, -2.80)
    print(f"[king8] Layout centre={solid['centre']}, H={H} m, base_bl={tuple(round(x, 4) for x in base_bl)}")

    # 1. Create MPFB v2.0.18 CC0 base human & rig
    basemesh = HumanService.create_human(
        mask_helpers=True,
        detailed_helpers=False,
        extra_vertex_groups=True,
        feet_on_ground=False,
        scale=0.1,
    )
    _apply_mpfb_targets_king8(basemesh)
    rig = HumanService.add_builtin_rig(basemesh, "game_engine", import_weights=True)
    RigService.refit_existing_armature(rig, basemesh)
    _pose_king8_arms(rig)

    bm_human, lm_raw = _extract_posed_human_bmesh(basemesh, rig)

    # Remove MPFB temporary objects now that we have the evaluated posed bmesh
    for o in list(bpy.data.objects):
        bpy.data.objects.remove(o, do_unlink=True)

    # 2. Scale MPFB mesh cleanly into canonical king-local space (-Y forward, +Z up, H=3.50m)
    # Measured from T-E King 8:
    #   shoulders/collar = 2.66m (0.760 H), chin = 2.76m (0.789 H), brow = 3.04m (0.869 H),
    #   cap dome = 3.04..3.285m, gold spire tip = 3.500m (1.000 H)
    z_min = min(v.co.z for v in bm_human.verts)
    z_max = max(v.co.z for v in bm_human.verts)
    z_neck_raw = lm_raw["neck_01_head"].z
    z_head_joint_raw = lm_raw["head_head"].z
    z_chin_raw = z_neck_raw + 0.42 * (z_head_joint_raw - z_neck_raw)
    head_piv_xy = Vector((lm_raw["head_head"].x, lm_raw["head_head"].y))

    z_neck_tgt = 0.750 * H     # 2.625 m (clean slender neck rising above flat collar at 2.648 m)
    z_chin_tgt = 0.788 * H     # 2.758 m
    body_z_scale = z_neck_tgt / max(1e-5, z_neck_raw - z_min)
    body_xy_scale = body_z_scale * 1.05
    head_native_h = max(1e-5, z_max - z_chin_raw)
    # Target skull top around 3.24m (inside beaded cap dome at 3.285m)
    head_scale = (3.240 - z_chin_tgt) / head_native_h

    def to_local(pt):
        if pt.z <= z_neck_raw:
            px = pt.x * body_xy_scale
            py = pt.y * (body_xy_scale * 0.96)
            pz = (pt.z - z_min) * body_z_scale
        elif pt.z <= z_chin_raw:
            t = (pt.z - z_neck_raw) / max(1e-5, z_chin_raw - z_neck_raw)
            ts = t * t * (3.0 - 2.0 * t)
            sx = body_xy_scale * (1.0 - ts) + (head_scale * 0.90) * ts
            sy = (body_xy_scale * 0.96) * (1.0 - ts) + (head_scale * 0.93) * ts
            px = head_piv_xy.x * body_xy_scale + (pt.x - head_piv_xy.x) * sx
            py = head_piv_xy.y * (body_xy_scale * 0.96) + (pt.y - head_piv_xy.y) * sy
            pz = z_neck_tgt + t * (z_chin_tgt - z_neck_tgt)
        else:
            px = head_piv_xy.x * body_xy_scale + (pt.x - head_piv_xy.x) * (head_scale * 0.90)
            py = head_piv_xy.y * (body_xy_scale * 0.96) + (pt.y - head_piv_xy.y) * (head_scale * 0.93)
            pz = z_chin_tgt + (pt.z - z_chin_raw) * head_scale
        return Vector((px, py, pz))

    for v in bm_human.verts:
        v.co = to_local(v.co)
    bm_human.normal_update()
    print(f"[king8] raw z=[{z_min:.3f},{z_max:.3f}] neck={z_neck_raw:.3f} head={z_head_joint_raw:.3f} -> scaled z=[{min(v.co.z for v in bm_human.verts):.3f},{max(v.co.z for v in bm_human.verts):.3f}]")

    lm = {k: to_local(v) for k, v in lm_raw.items()}

    # Strip interior MPFB torso/leg/upper-arm faces that are completely enclosed inside the mummiform robe & sleeves,
    # keeping 100% of the MPFB head, neck, and both posed hands/wrists!
    hand_l_c = lm["hand_l_head"]
    hand_r_c = lm["hand_r_head"]
    mid_l_c = lm["middle_01_l_head"]
    mid_r_c = lm["middle_01_r_head"]
    to_del = []
    for f in bm_human.faces:
        c = f.calc_center_median()
        keep_head_neck = c.z >= 2.60
        keep_hand_l = (c - hand_l_c).length < 0.21 or (c - mid_l_c).length < 0.18
        keep_hand_r = (c - hand_r_c).length < 0.21 or (c - mid_r_c).length < 0.18
        if not (keep_head_neck or keep_hand_l or keep_hand_r):
            to_del.append(f)
    bmesh.ops.delete(bm_human, geom=to_del, context="FACES")
    loose = [v for v in bm_human.verts if not v.link_faces]
    if loose:
        bmesh.ops.delete(bm_human, geom=loose, context="VERTS")

    # Measure scaled MPFB head bounds for snug beaded cap fitting
    head_vs = [v.co for v in bm_human.verts if v.co.z > 2.82]
    hx_min = min(p.x for p in head_vs)
    hx_max = max(p.x for p in head_vs)
    hy_min = min(p.y for p in head_vs)
    hy_max = max(p.y for p in head_vs)
    hz_top = max(p.z for p in head_vs)
    hx_c = 0.5 * (hx_min + hx_max)
    hy_c = 0.5 * (hy_min + hy_max)
    hx_r = 0.5 * (hx_max - hx_min)
    hy_r = 0.5 * (hy_max - hy_min)
    hz_brow = 3.035
    head_bounds = (hx_c, hy_c, hz_brow, hx_r, hy_r, hz_top)
    print(f"[king8] Head bounds: c=({hx_c:.3f},{hy_c:.3f}), rx={hx_r:.3f}, ry={hy_r:.3f}, top={hz_top:.3f}")

    # Sculpt crisp open almond eyes (seated eyeballs + delicate raised upper/lower almond eyelid rims)
    # and refined arched brow ridges conforming directly to the MPFB face surface.
    face_front_vs = [v.co.copy() for v in bm_human.verts if 2.84 < v.co.z < 3.06 and v.co.y < hy_c - 0.04]

    def sample_face_y(xq, zq):
        # Find nearest front-face vertex in (x, z) to conform flush onto the MPFB skin
        best_d2 = 1e9
        best_y = hy_min + 0.06
        for p in face_front_vs:
            d2 = (p.x - xq) ** 2 + (p.z - zq) ** 2
            if d2 < best_d2:
                best_d2 = d2
                best_y = p.y
        return best_y

    for side_name, sgn in (("L", 1.0), ("R", -1.0)):
        # Locate eye center directly from the MPFB face socket vertices (local deepest recess around z=2.965..2.985)
        eye_x_c = sgn * 0.062
        eye_z_c = 2.966
        eye_y_surf = sample_face_y(eye_x_c, eye_z_c)
        # Seated smooth gold eyeball cleanly visible inside the open almond aperture
        eyeball_c = Vector((eye_x_c, eye_y_surf + 0.014, eye_z_c))
        er = 0.022
        _append_ellipsoid(bm_human, eyeball_c, (er, er * 0.88, er * 0.90), u_segs=20, v_segs=14, mat_idx=0)

        # Delicate raised Egyptian-style almond upper & lower eyelid rims framing the open eye
        n_lid = 11
        upper_pts = []
        lower_pts = []
        for i in range(n_lid):
            t = i / (n_lid - 1)  # 0 = inner corner, 1 = outer corner
            # Slight graceful outward wing on upper lid
            lx = sgn * (0.032 + 0.066 * t)
            arch_u = 0.015 * math.sin(math.pi * t) + 0.003 * t
            arch_l = -0.011 * math.sin(math.pi * t) + 0.002 * t
            zu = eye_z_c + arch_u
            zl = eye_z_c + arch_l
            yu = sample_face_y(lx, zu) - 0.0028
            yl = sample_face_y(lx, zl) - 0.0020
            upper_pts.append(Vector((lx, yu, zu)))
            lower_pts.append(Vector((lx, yl, zl)))
        r_upper = [0.0022 + 0.0018 * math.sin(math.pi * (i / (n_lid - 1))) for i in range(n_lid)]
        r_lower = [0.0018 + 0.0011 * math.sin(math.pi * (i / (n_lid - 1))) for i in range(n_lid)]
        _append_tube(bm_human, upper_pts, r_upper, segs=8, mat_idx=0, cap_start=True, cap_end=True)
        _append_tube(bm_human, lower_pts, r_lower, segs=8, mat_idx=0, cap_start=True, cap_end=True)

        # Sculpted arched royal eyebrow conforming to the MPFB brow ridge
        n_brow = 11
        brow_pts = []
        for i in range(n_brow):
            t = i / (n_brow - 1)
            bx = sgn * (0.022 + 0.088 * t)
            bz = eye_z_c + 0.030 + 0.013 * math.sin(math.pi * (t ** 0.85)) - 0.004 * (t ** 2)
            by = sample_face_y(bx, bz) - 0.0032
            brow_pts.append(Vector((bx, by, bz)))
        r_brow = [0.0038 * (1.0 - 0.45 * (i / (n_brow - 1))) for i in range(n_brow)]
        _append_tube(bm_human, brow_pts, r_brow, segs=8, mat_idx=0, cap_start=True, cap_end=True)
        print(f"[king8] Sculpted open almond eye & brow {side_name} at ({eye_x_c:.3f}, {eye_y_surf:.3f}, {eye_z_c:.3f})")

    # 3. Append script-built King 8 regalia directly onto bm_human (in king-local space)
    _build_robe_and_panel(bm_human, H, lm)
    _build_collar(bm_human, lm)
    _build_cap_spire_and_braid(bm_human, H, head_bounds)
    _build_bird_and_mirror(bm_human, lm)

    # Fix normals and verify local height & plinth contact
    bmesh.ops.recalc_face_normals(bm_human, faces=bm_human.faces)
    loc_zmin = min(v.co.z for v in bm_human.verts)
    loc_zmax = max(v.co.z for v in bm_human.verts)
    loc_xmin = min(v.co.x for v in bm_human.verts)
    loc_xmax = max(v.co.x for v in bm_human.verts)
    loc_ymin = min(v.co.y for v in bm_human.verts)
    loc_ymax = max(v.co.y for v in bm_human.verts)
    print(
        f"[king8] Local bounds: X=[{loc_xmin:.3f},{loc_xmax:.3f}] (W={loc_xmax-loc_xmin:.3f}m), "
        f"Y=[{loc_ymin:.3f},{loc_ymax:.3f}] (D={loc_ymax-loc_ymin:.3f}m), "
        f"Z=[{loc_zmin:.4f},{loc_zmax:.4f}] (H={loc_zmax-loc_zmin:.4f}m)"
    )

    # 4. Transform from king-local space into Blender world space (facing -X into aisle, soles at base_bl.z = -2.80)
    xform = Matrix.Translation(base_bl) @ Matrix.Rotation(math.radians(-90.0), 4, "Z")
    bmesh.ops.transform(bm_human, matrix=xform, verts=bm_human.verts)

    col = ensure_collection("King8")
    mesh = bpy.data.meshes.new("king8")
    bm_human.to_mesh(mesh)
    bm_human.free()

    for mname in MAT_NAMES:
        mat = bpy.data.materials.get(mname) or bpy.data.materials.new(mname)
        mat.use_nodes = True
        mesh.materials.append(mat)

    obj = bpy.data.objects.new("king8", mesh)
    link_to_collection(obj, col)
    set_smooth(obj)
    # Keep the central inlaid panel plaques & thin gold border rails razor-crisp flat-shaded (no rounded pillows!)
    for p in mesh.polygons:
        c = p.center
        if c.z < base_bl.z + 2.12 and abs(c.y - base_bl.y) < 0.052 and c.x < base_bl.x - 0.14:
            if p.material_index in (0, 2, 3, 4):
                p.use_smooth = False

    tris = sum(max(0, len(p.vertices) - 2) for p in mesh.polygons)
    world_zs = [v.co.z for v in mesh.vertices]
    print(f"[king8] World mesh: {len(mesh.vertices)} verts, {tris} tris, Z=[{min(world_zs):.4f}, {max(world_zs):.4f}]")

    os.makedirs(WORK_DIR, exist_ok=True)
    blend_path = os.path.join(WORK_DIR, "king8_build.blend")
    bpy.ops.wm.save_as_mainfile(filepath=blend_path)
    print(f"[king8] Saved {blend_path}")

    # 5. Render clay front + clay 3/4 side verification stills in Blender Cycles
    _render_clay_stills(obj, base_bl, H)


def _render_clay_stills(king_obj, base_bl, H):
    """Render unmarked clay front and 3/4 side views to verify large form, anatomy, and plinth contact."""
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = 32
    scene.cycles.use_denoising = True
    scene.render.resolution_x = 1280
    scene.render.resolution_y = 1440
    scene.render.image_settings.file_format = "PNG"

    # Neutral matte clay material
    clay = bpy.data.materials.new("clay_mat")
    clay.use_nodes = True
    nt = clay.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (0.58, 0.55, 0.50, 1.0)
    bsdf.inputs["Roughness"].default_value = 0.62
    bsdf.inputs["Metallic"].default_value = 0.0

    orig_mats = list(king_obj.data.materials)
    king_obj.data.materials.clear()
    king_obj.data.materials.append(clay)
    for p in king_obj.data.polygons:
        p.material_index = 0

    # Add plinth box for visual contact check
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(3.45, 82.40, -3.15))
    plinth = bpy.context.object
    plinth.scale = (1.6, 1.2, 0.7)
    plinth.data.materials.append(clay)

    # Studio 3-point lighting
    world = bpy.data.worlds.new("clay_world")
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    bg.inputs["Color"].default_value = (0.08, 0.08, 0.09, 1.0)
    bg.inputs["Strength"].default_value = 0.6
    scene.world = world

    cx, cy, cz = base_bl.x, base_bl.y, base_bl.z + H * 0.5
    lights = [
        ("key", (cx - 4.5, cy - 2.6, cz + 2.4), 950.0, 1.2),
        ("fill", (cx - 3.6, cy + 3.0, cz + 0.5), 260.0, 1.8),
        ("rim", (cx + 1.8, cy + 1.5, cz + 2.5), 550.0, 1.0),
    ]
    for lname, lpos, energy, size in lights:
        ld = bpy.data.lights.new(lname, "AREA")
        ld.energy = energy
        ld.size = size
        lo = bpy.data.objects.new(lname, ld)
        lo.location = lpos
        direction = Vector((cx, cy, cz)) - Vector(lpos)
        lo.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
        scene.collection.objects.link(lo)

    cam_d = bpy.data.cameras.new("clay_cam")
    cam_d.lens = 58.0
    cam_o = bpy.data.objects.new("clay_cam", cam_d)
    scene.collection.objects.link(cam_o)
    scene.camera = cam_o

    views = [
        ("king8_clay_front.png", (cx - 7.6, cy, cz - 0.08), (cx, cy, cz - 0.12)),
        ("king8_clay_side.png", (cx - 5.4, cy - 5.2, cz - 0.05), (cx, cy, cz - 0.12)),
    ]
    for fname, cpos, tgt in views:
        cam_o.location = cpos
        cam_o.rotation_euler = (Vector(tgt) - Vector(cpos)).to_track_quat("-Z", "Y").to_euler()
        out_p = os.path.join(WORK_DIR, fname)
        scene.render.filepath = out_p
        bpy.ops.render.render(write_still=True)
        print(f"[king8] Rendered {out_p}")


if __name__ == "__main__":
    build_king8()
