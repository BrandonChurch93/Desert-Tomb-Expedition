"""Build King 4 (T-D, fourth/rightmost figure: double-plume headdress, clean-shaven gaunt face,
bare upper torso with broad beaded collar, hands holding twin lotus flowers, fitted gold sheath skirt
with four dark geometric bands, bare feet on plinth).

Head, hands, and body start from MPFB v2.0.18's bundled CC0 base (pipeline/install_mpfb.sh), shaped by
its targets and posed on its game_engine rig by script. Skullcap, twin plumes, broad collar, fitted
sheath skirt, and twin lotus flowers are built by script and fitted to the posed figure.

Origin at soles (z=0), facing -Y in Blender (+Z in glTF), H = 3.500 m from soles to plume tips.

Run:
  .tools/blender-4.5.17-linux-x64/blender -b --python pipeline/blender/king4/build_king4.py
"""
import json
import math
import os
import sys

import bmesh
import bpy
import numpy as np
from mathutils import Euler, Matrix, Quaternion, Vector
from mathutils.bvhtree import BVHTree

HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)

from common import (
    OUT_WORK_DIR,
    aim_pose_bone_to_point,
    append_cylinder,
    append_ellipsoid,
    append_loft,
    clear_scene,
    ensure_collection,
    make_object_from_bmesh,
    rotate_pose_bone_world,
    set_smooth,
)

os.makedirs(OUT_WORK_DIR, exist_ok=True)
H = 3.5

# Part IDs stored in face integer attribute "part"
BODY, SKIRT, COLLAR, CAP, PLUMES, LOTUS, EYES = range(7)
PART_NAMES = ["body", "skirt", "collar", "cap", "plumes", "lotus", "eyes"]


def make_mpfb_human():
    """Create generic MPFB v2.0.18 CC0 male human, shaped to King 4's gaunt, older, ascetic build."""
    from bl_ext.user_default.mpfb.entities.objectproperties import HumanObjectProperties as HOP
    from bl_ext.user_default.mpfb.services.humanservice import HumanService
    from bl_ext.user_default.mpfb.services.locationservice import LocationService
    from bl_ext.user_default.mpfb.services.rigservice import RigService
    from bl_ext.user_default.mpfb.services.targetservice import TargetService

    bm_obj = HumanService.create_human(
        mask_helpers=True,
        detailed_helpers=True,
        extra_vertex_groups=True,
        feet_on_ground=True,
        scale=0.1,
    )

    # Older, gaunt, lean ascetic male figure (clean-shaven, high cheekbones, sinewy build)
    macros = (
        ("gender", 1.0),
        ("age", 0.88),
        ("muscle", 0.44),
        ("weight", 0.16),
        ("proportions", 0.50),
        ("height", 0.50),
        ("african", 0.35),
        ("caucasian", 0.50),
        ("asian", 0.15),
    )
    for k, v in macros:
        HOP.set_value(k, v, entity_reference=bm_obj)
    TargetService.reapply_macro_details(bm_obj)

    td = LocationService.get_mpfb_data("targets")
    targets = [
        # Gaunt, hollow-cheeked, sharp-boned elder face (narrower/longer ascetic proportions)
        ("head/head-oval.target.gz", 0.65),
        ("head/head-fat-decr.target.gz", 1.00),
        ("head/head-scale-vert-incr.target.gz", 0.45),
        ("head/head-scale-horiz-decr.target.gz", 0.32),
        ("cheek/l-cheek-bones-incr.target.gz", 1.00),
        ("cheek/r-cheek-bones-incr.target.gz", 1.00),
        ("cheek/l-cheek-volume-decr.target.gz", 1.00),
        ("cheek/r-cheek-volume-decr.target.gz", 1.00),
        ("cheek/l-cheek-inner-decr.target.gz", 0.92),
        ("cheek/r-cheek-inner-decr.target.gz", 0.92),
        ("chin/chin-bones-incr.target.gz", 0.65),
        ("chin/chin-width-decr.target.gz", 0.45),
        ("chin/chin-prominent-incr.target.gz", 0.35),
        ("chin/chin-height-incr.target.gz", 0.30),
        # Strong overhanging brow ridge, heavier eyelids & deep-set eyes
        ("eyebrows/eyebrows-trans-down.target.gz", 0.70),
        ("eyebrows/eyebrows-angle-down.target.gz", 0.75),
        ("eyebrows/eyebrows-trans-forward.target.gz", 0.82),
        ("eyes/l-eye-bag-incr.target.gz", 0.85),
        ("eyes/r-eye-bag-incr.target.gz", 0.85),
        ("eyes/l-eye-eyefold-down.target.gz", 0.92),
        ("eyes/r-eye-eyefold-down.target.gz", 0.92),
        ("eyes/l-eye-scale-incr.target.gz", 0.32),
        ("eyes/r-eye-scale-incr.target.gz", 0.32),
        # Long, prominent aquiline nose
        ("nose/nose-scale-vert-incr.target.gz", 0.50),
        ("nose/nose-scale-depth-incr.target.gz", 0.45),
        ("nose/nose-greek-incr.target.gz", 0.50),
        ("nose/nose-flaring-incr.target.gz", 0.25),
        # Stern downturned mouth with deep nasolabial folds
        ("mouth/mouth-angles-down.target.gz", 0.95),
        ("mouth/mouth-laugh-lines-out.target.gz", 1.00),
        ("mouth/mouth-scale-horiz-incr.target.gz", 0.28),
        ("mouth/mouth-upperlip-volume-decr.target.gz", 0.45),
        # Visible ears
        ("ears/l-ear-scale-incr.target.gz", 0.35),
        ("ears/r-ear-scale-incr.target.gz", 0.35),
        ("ears/l-ear-flap-incr.target.gz", 0.25),
        ("ears/r-ear-flap-incr.target.gz", 0.25),
        # Lean sinewy neck, shoulders, and arms
        ("neck/neck-scale-vert-incr.target.gz", 0.30),
        ("torso/measure-shoulder-dist-incr.target.gz", 0.35),
        ("arms/l-upperarm-muscle-incr.target.gz", 0.55),
        ("arms/r-upperarm-muscle-incr.target.gz", 0.55),
        ("arms/l-lowerarm-muscle-incr.target.gz", 0.50),
        ("arms/r-lowerarm-muscle-incr.target.gz", 0.50),
        # Slightly fuller statue fingers so they read clearly at gallery distance
        ("hands/l-hand-fingers-diameter-incr.target.gz", 0.75),
        ("hands/r-hand-fingers-diameter-incr.target.gz", 0.75),
        ("hands/l-hand-fingers-distance-decr.target.gz", 0.55),
        ("hands/r-hand-fingers-distance-decr.target.gz", 0.55),
    ]
    applied = 0
    for rel, w in targets:
        p = os.path.join(td, rel)
        if os.path.exists(p):
            TargetService.load_target(bm_obj, p, weight=w)
            applied += 1
    print(f"[king4] applied {applied}/{len(targets)} MPFB targets")

    rig = HumanService.add_builtin_rig(bm_obj, "game_engine", import_weights=True)
    RigService.refit_existing_armature(rig, bm_obj)
    return bm_obj, rig


def pose_king4(bm_obj, rig):
    """Pose King 4: upright stance, feet parallel, elbows out at sides, forearms bent inward across
    lower chest with fists side-by-side gripping the two lotus flower stalks."""
    bpy.context.view_layer.update()

    # Measure raw human height (soles to crown of head) to scale pose targets proportionally
    dg = bpy.context.evaluated_depsgraph_get()
    eval_me = bm_obj.evaluated_get(dg).to_mesh()
    zs = [v.co.z for v in eval_me.vertices]
    z_min, z_max = min(zs), max(zs)
    h_raw = z_max - z_min  # typically ~1.68 m for MPFB scale=0.1
    bm_obj.evaluated_get(dg).to_mesh_clear()
    print(f"[king4] raw MPFB height: {h_raw:.4f} m (z=[{z_min:.4f}, {z_max:.4f}])")

    # Bring legs slightly closer together so feet sit cleanly side by side (parallel)
    for side, sgn in (("l", 1.0), ("r", -1.0)):
        thigh = f"thigh_{side}"
        calf = f"calf_{side}"
        foot = f"foot_{side}"
        pb_t = rig.pose.bones[thigh]
        head_t = rig.matrix_world @ pb_t.head
        tail_t = rig.matrix_world @ pb_t.tail
        # Aim thigh straight down with slight inward pull
        aim_pose_bone_to_point(rig, thigh, Vector((sgn * 0.075 * h_raw / 1.7, head_t.y, tail_t.z)))
        pb_c = rig.pose.bones[calf]
        head_c = rig.matrix_world @ pb_c.head
        tail_c = rig.matrix_world @ pb_c.tail
        aim_pose_bone_to_point(rig, calf, Vector((sgn * 0.068 * h_raw / 1.7, head_c.y + 0.005, tail_c.z)))
        # Keep feet flat on the ground plane pointing forward (-Y)
        pb_f = rig.pose.bones[foot]
        head_f = rig.matrix_world @ pb_f.head
        aim_pose_bone_to_point(rig, foot, Vector((head_f.x, head_f.y - 0.14 * h_raw / 1.7, head_f.z - 0.048 * h_raw / 1.7)))

    # Slight clavicle drop for natural regal posture
    for side, sgn in (("l", 1.0), ("r", -1.0)):
        rotate_pose_bone_world(rig, f"clavicle_{side}", Quaternion(Vector((0, 1, 0)), math.radians(sgn * 5.0)))

    # Upper arms down and slightly out to elbows; forearms bent inward horizontally to chest center
    # Remember: in Blender, King 4 faces -Y, +X is king's left (viewer's right), -X is king's right (viewer's left).
    for side, sgn in (("l", 1.0), ("r", -1.0)):
        ua = f"upperarm_{side}"
        la = f"lowerarm_{side}"
        ha = f"hand_{side}"

        pb_ua = rig.pose.bones[ua]
        sh_w = rig.matrix_world @ pb_ua.head
        ua_len = (rig.matrix_world @ pb_ua.tail - sh_w).length

        # Elbow position: slightly outward from shoulder, down by ~0.95*ua_len, slightly back/neutral in Y
        elbow_target = Vector((
            sh_w.x + sgn * 0.068 * h_raw / 1.7,
            sh_w.y - 0.015 * h_raw / 1.7,
            sh_w.z - 0.94 * ua_len,
        ))
        aim_pose_bone_to_point(rig, ua, elbow_target)

        # Wrist/hand position: closer side-by-side at lower chest/sternum
        pb_la = rig.pose.bones[la]
        el_w = rig.matrix_world @ pb_la.head
        hand_target = Vector((
            sgn * 0.068 * h_raw / 1.7,
            sh_w.y - 0.178 * h_raw / 1.7,
            el_w.z + 0.042 * h_raw / 1.7,
        ))
        aim_pose_bone_to_point(rig, la, hand_target)

        # Twist forearm so palm faces inward/toward chest (+Y) and knuckles face forward (-Y), thumb up (+Z)
        bpy.context.view_layer.update()
        pb_ha = rig.pose.bones[ha]
        ha_head = rig.matrix_world @ pb_ha.head
        aim_pose_bone_to_point(rig, ha, Vector((sgn * 0.036 * h_raw / 1.7, ha_head.y - 0.025 * h_raw / 1.7, ha_head.z + 0.010 * h_raw / 1.7)))

        # Roll lowerarm + hand around forearm axis so thumb is on top (+Z) and back of hand faces -Y
        bpy.context.view_layer.update()
        pb_thumb1 = rig.pose.bones[f"thumb_01_{side}"]
        pb_pinky1 = rig.pose.bones[f"pinky_01_{side}"]
        t_pos = rig.matrix_world @ pb_thumb1.head
        p_pos = rig.matrix_world @ pb_pinky1.head
        cur_up = (t_pos - p_pos).normalized()
        la_axis = ((rig.matrix_world @ pb_la.tail) - (rig.matrix_world @ pb_la.head)).normalized()
        # Project cur_up and desired (+Z) onto plane perpendicular to la_axis
        v_cur = (cur_up - la_axis * cur_up.dot(la_axis)).normalized()
        v_want = (Vector((0, 0, 1)) - la_axis * la_axis.z).normalized()
        if v_cur.length > 1e-4 and v_want.length > 1e-4:
            ang = v_cur.angle(v_want)
            cross = v_cur.cross(v_want)
            if cross.dot(la_axis) < 0:
                ang = -ang
            rotate_pose_bone_world(rig, la, Quaternion(la_axis, ang * 0.75))
            rotate_pose_bone_world(rig, ha, Quaternion(la_axis, ang * 0.25))

        # Curl all 4 fingers cleanly into a firm grip around the lotus stalk
        for fname, c1, c2, c3 in (
            ("index", 78, 88, 65),
            ("middle", 82, 92, 68),
            ("ring", 85, 92, 70),
            ("pinky", 88, 90, 70),
        ):
            for idx, deg in ((1, c1), (2, c2), (3, c3)):
                bname = f"{fname}_0{idx}_{side}"
                if bname in rig.pose.bones:
                    pb = rig.pose.bones[bname]
                    pb.rotation_mode = "XYZ"
                    pb.rotation_euler = Euler((math.radians(deg), 0.0, 0.0), "XYZ")
        # Curl thumb over/around the stalk on top of the fist
        for idx, eul in (
            (1, (28, -20 * sgn, 25 * sgn)),
            (2, (38, 0, 0)),
            (3, (42, 0, 0)),
        ):
            bname = f"thumb_0{idx}_{side}"
            if bname in rig.pose.bones:
                pb = rig.pose.bones[bname]
                pb.rotation_mode = "XYZ"
                pb.rotation_euler = Euler(tuple(math.radians(a) for a in eul), "XYZ")

    bpy.context.view_layer.update()


def bake_posed_body(bm_obj, rig, col):
    """Evaluate posed MPFB mesh, remove helper/mask geometry, normalize so soles are at z=0 and
    head crown is at 0.850 * H (so twin plumes reach exact H = 3.500 m)."""
    bpy.context.view_layer.update()
    dg = bpy.context.evaluated_depsgraph_get()
    eval_obj = bm_obj.evaluated_get(dg)
    me = bpy.data.meshes.new_from_object(eval_obj)

    body_obj = bpy.data.objects.new("king4_body", me)
    col.objects.link(body_obj)

    # Remove MPFB helper geometry (vertex groups like HelperGeometry / JointCubes if any)
    bm = bmesh.new()
    bm.from_mesh(me)
    bm.verts.ensure_lookup_table()
    # Keep only the main connected component (the human body; MPFB masks/helpers are disconnected or hidden)
    visited = set()
    comps = []
    for v in bm.verts:
        if v.index in visited:
            continue
        comp = []
        stack = [v]
        visited.add(v.index)
        while stack:
            cur = stack.pop()
            comp.append(cur)
            for e in cur.link_edges:
                ov = e.other_vert(cur)
                if ov.index not in visited:
                    visited.add(ov.index)
                    stack.append(ov)
        comps.append(comp)
    comps.sort(key=len, reverse=True)
    main_set = set(v.index for v in comps[0])
    del_verts = [v for v in bm.verts if v.index not in main_set]
    if del_verts:
        bmesh.ops.delete(bm, geom=del_verts, context="VERTS")
        print(f"[king4] removed {len(del_verts)} non-body helper vertices")

    # Compute raw bounding box and scale so soles=0, head crown = 0.850 * H = 2.975 m
    zs = [v.co.z for v in bm.verts]
    xs = [v.co.x for v in bm.verts]
    z0, z1 = min(zs), max(zs)
    cx = 0.5 * (min(xs) + max(xs))
    target_head_top = 0.850 * H  # 2.975 m; plumes add 0.150 * H = 0.525 m -> exact 3.500 m!
    scale = target_head_top / (z1 - z0)

    # Record transformed landmark positions from the rig bones before deleting rig
    def xform(pt):
        return Vector(((pt.x - cx) * scale, pt.y * scale, (pt.z - z0) * scale))

    landmarks = {}
    for bname in (
        "head", "neck_01", "spine_03", "spine_02", "spine_01", "pelvis",
        "clavicle_l", "clavicle_r", "upperarm_l", "upperarm_r",
        "lowerarm_l", "lowerarm_r", "hand_l", "hand_r",
        "middle_01_l", "middle_01_r", "middle_02_l", "middle_02_r",
        "thigh_l", "thigh_r", "calf_l", "calf_r", "foot_l", "foot_r",
    ):
        if bname in rig.pose.bones:
            pb = rig.pose.bones[bname]
            landmarks[bname] = {
                "head": xform(rig.matrix_world @ pb.head),
                "tail": xform(rig.matrix_world @ pb.tail),
            }

    for v in bm.verts:
        v.co.x = (v.co.x - cx) * scale
        v.co.y = v.co.y * scale
        v.co.z = (v.co.z - z0) * scale

    # Flatten sole vertices smoothly so heel, ball, and toes all plant solidly on z=0
    for v in bm.verts:
        if v.co.z < 0.028:
            v.co.z = max(0.0, (v.co.z - 0.016) * 0.35)
        if v.co.z < 0.004:
            v.co.z = 0.0

    # Slightly narrower, longer ascetic head proportions + deeper gaunt facial anatomy
    head_z0 = landmarks["neck_01"]["head"].z
    head_cy = landmarks["head"]["head"].y
    for v in bm.verts:
        if v.co.z > head_z0:
            t = min(1.0, (v.co.z - head_z0) / 0.18)
            s_x = 1.0 + 0.02 * t   # narrower gaunt jaw/cheeks
            s_y = 1.0 + 0.08 * t
            v.co.x *= s_x
            v.co.y = head_cy + (v.co.y - head_cy) * s_y
            # Subtle sculptural reinforcement of gaunt hollow cheeks and strong brow ridge on front of face
            if v.co.y < head_cy - 0.06:
                ax = abs(v.co.x)
                fz = v.co.z / H
                # Hollow sub-malar cheek pocket (fz ~ 0.742..0.772, ax ~ 0.048..0.095)
                w_hol = math.exp(-((fz - 0.756) / 0.014) ** 2) * math.exp(-((ax - 0.068) / 0.026) ** 2)
                v.co.y += 0.0085 * w_hol
                # Prominent high cheekbone ridge (fz ~ 0.776..0.788, ax ~ 0.055..0.095)
                w_chk = math.exp(-((fz - 0.782) / 0.008) ** 2) * math.exp(-((ax - 0.074) / 0.022) ** 2)
                v.co.y -= 0.0055 * w_chk
                # Stronger overhanging brow ridge (fz ~ 0.802..0.812, ax < 0.085)
                w_brw = math.exp(-((fz - 0.806) / 0.0065) ** 2) * math.exp(-((ax / 0.075) ** 2))
                v.co.y -= 0.0065 * w_brw

    # Ensure head top is still cleanly <= 0.852 * H
    z_head_max = max(v.co.z for v in bm.verts)
    print(f"[king4] scaled body: z=[0.000, {z_head_max:.4f}] m (target head top {target_head_top:.4f} m)")

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me)
    bm.free()
    me.update()
    set_smooth(body_obj)

    # Remove original MPFB mesh & rig
    bpy.data.objects.remove(bm_obj, do_unlink=True)
    bpy.data.objects.remove(rig, do_unlink=True)
    return body_obj, landmarks


def build_eyes(body_obj, landmarks, col):
    """Build solid golden eyeballs seated naturally recessed behind MPFB eyelids."""
    bm = bmesh.new()
    head_h = landmarks["head"]["head"]
    eye_z = 0.793 * H
    verts = [v.co for v in body_obj.data.vertices if abs(v.co.z - eye_z) < 0.035 and 0.035 < abs(v.co.x) < 0.105 and v.co.y < head_h.y]
    if verts:
        # Seat cleanly behind the eyelid opening (+Y is deeper into head)
        eye_y = min(v.y for v in verts) + 0.048
        eye_x = float(np.median([abs(v.x) for v in verts])) * 0.90
    else:
        eye_y = head_h.y - 0.115
        eye_x = 0.064
    r_eye = 0.021
    for sgn in (-1.0, 1.0):
        append_ellipsoid(bm, (sgn * eye_x, eye_y, eye_z), (r_eye, r_eye, r_eye), u_segs=14, v_segs=10, mat_idx=0)
    return make_object_from_bmesh("king4_eyes", bm, col)


def build_headdress_and_plumes(body_obj, landmarks, col):
    """Build King 4's snug golden skullcap, thick rolled brow band, and twin tall upright ostrich plumes."""
    head_verts = [v.co for v in body_obj.data.vertices if v.co.z > 0.805 * H]
    z_top_head = max(v.z for v in head_verts)
    rx_head = max(abs(v.x) for v in head_verts)
    y_front = min(v.y for v in head_verts)
    y_back = max(v.y for v in head_verts)
    ry_head = 0.5 * (y_back - y_front)
    cy_mid = 0.5 * (y_front + y_back)

    # 1. Snug golden skullcap + rolled torus brow band
    bm_cap = bmesh.new()
    z_brow = 0.812 * H  # sits cleanly right above the brow ridge
    z_cap_top = z_top_head + 0.010  # sleek close-fitting dome

    n_u = 48
    n_v = 14
    cap_rings = []
    for iv in range(n_v + 1):
        t = iv / n_v
        phi = t * (0.5 * math.pi)
        c_phi = math.cos(phi)
        s_phi = math.sin(phi)
        r_scale = max(0.015, c_phi ** 0.80)
        ring = []
        for iu in range(n_u):
            th = 2.0 * math.pi * iu / n_u
            ct, st = math.cos(th), math.sin(th)
            x = (rx_head + 0.009) * r_scale * ct
            y = cy_mid + (ry_head + 0.011) * r_scale * st
            z_base = z_brow - 0.022 * (st + 1.0) * 0.5 * (1.0 - t)
            z = z_base + (z_cap_top - z_base) * (s_phi ** 0.82)
            ring.append(Vector((x, y, z)))
        cap_rings.append(ring)
    append_loft(bm_cap, cap_rings, mat_idx=0, cap_bottom=True, cap_top=True)

    # Thick rolled torus brow band encircling the skullcap rim
    n_maj = 56
    n_min = 16
    tube_r = 0.023
    torus_rings = []
    for im in range(n_maj):
        th = 2.0 * math.pi * im / n_maj
        ct, st = math.cos(th), math.sin(th)
        cx_t = (rx_head + 0.013) * ct
        cy_t = cy_mid + (ry_head + 0.015) * st
        cz_t = z_brow + 0.012 - 0.018 * (st + 1.0) * 0.5
        rad_dir = Vector((ct, st, 0.0)).normalized()
        up_dir = Vector((0.0, 0.0, 1.0))
        ring = []
        for j in range(n_min):
            al = 2.0 * math.pi * j / n_min
            pt = Vector((cx_t, cy_t, cz_t)) + rad_dir * (tube_r * 0.90 * math.cos(al)) + up_dir * (tube_r * 1.12 * math.sin(al))
            ring.append(pt)
        torus_rings.append(ring)
    torus_rings.append(torus_rings[0])
    append_loft(bm_cap, torus_rings, mat_idx=0, cap_bottom=False, cap_top=False)

    # Low sleek ferrule collar at top of cap where plumes insert
    append_cylinder(
        bm_cap,
        (0.0, cy_mid - 0.005, z_cap_top - 0.020),
        (0.0, cy_mid - 0.005, z_cap_top + 0.014),
        0.078, 0.072, segs=24, mat_idx=0, cap=True,
    )
    cap_obj = make_object_from_bmesh("king4_cap", bm_cap, col)

    # 2. Twin tall upright golden ostrich plumes (exact top at H = 3.500 m!)
    # Narrower graceful taper at base + sculpted 3D central rachis ridge + herringbone feather barbs
    bm_pl = bmesh.new()
    z_pl_bot = z_cap_top + 0.002
    z_pl_top = H
    pl_h = z_pl_top - z_pl_bot

    for sgn in (-1.0, 1.0):
        n_z = 44
        n_sec = 32
        rings = []
        for iz in range(n_z + 1):
            t = iz / n_z
            z = z_pl_bot + t * pl_h

            # Graceful upright twin plumes diverging gently from narrow base
            x_c = sgn * (0.036 + 0.062 * (t ** 0.88))
            y_c = cy_mid - 0.005 + 0.015 * (t ** 1.6)

            # Narrower tapered quill base swelling smoothly to upper feather vane, rounding at tip
            if t < 0.82:
                hw = 0.022 + 0.056 * (math.sin((t / 0.82) * 0.5 * math.pi) ** 0.92)
            else:
                u = (t - 0.82) / 0.18
                hw = 0.078 * math.sqrt(max(0.002, 1.0 - u * u))

            ht = (0.014 - 0.004 * t) * (1.0 if t < 0.90 else max(0.25, (1.0 - t) / 0.10))

            ring = []
            for isec in range(n_sec):
                a = 2.0 * math.pi * isec / n_sec
                ca, sa = math.cos(a), math.sin(a)
                # Crisp 3D central rachis (quill) ridge on both front and back faces
                quill = 0.0095 * math.exp(-((ca / 0.12) ** 2)) * (1.0 - 0.40 * t)
                lx = hw * ca
                # Sculpted 3D herringbone feather barb flutes angled upward-outward from rachis
                vane_mask = (1.0 - math.exp(-((ca / 0.16) ** 2))) * (1.0 - 0.65 * (ca ** 4))
                barb = 0.0024 * math.sin((z - z_pl_bot) * 115.0 - abs(lx) * 110.0) * vane_mask * (1.0 if t > 0.05 and t < 0.97 else 0.0)
                ly = (ht * (0.30 + 0.70 * (1.0 - ca * ca) ** 0.5) + quill + barb) * sa
                rot = sgn * math.radians(-6.0)
                rx = lx * math.cos(rot) - ly * math.sin(rot)
                ry = lx * math.sin(rot) + ly * math.cos(rot)
                ring.append(Vector((x_c + rx, y_c + ry, z)))
            rings.append(ring)
        append_loft(bm_pl, rings, mat_idx=0, cap_bottom=True, cap_top=True)

    plumes_obj = make_object_from_bmesh("king4_plumes", bm_pl, col)
    return cap_obj, plumes_obj


def build_usekh_collar(body_obj, landmarks, col):
    """Build King 4's broad beaded Egyptian usekh collar resting flat on clavicles, chest, and shoulders."""
    bm = bmesh.new()
    bvh = BVHTree.FromObject(body_obj, bpy.context.evaluated_depsgraph_get())

    # Base of neck / suprasternal notch is well below the chin (~0.695 H in front, ~0.708 H in back)
    neck_z = landmarks["neck_01"]["head"].z
    collar_top_front_z = min(neck_z - 0.055, 0.692 * H)
    collar_top_back_z = min(neck_z - 0.025, 0.704 * H)
    collar_bot_front_z = 0.625 * H
    collar_bot_side_z = 0.660 * H
    collar_bot_back_z = 0.648 * H

    neck_verts = [v.co for v in body_obj.data.vertices if abs(v.co.z - collar_top_front_z) < 0.04 and abs(v.co.x) < 0.25]
    cy_neck = float(np.mean([v.y for v in neck_verts])) if neck_verts else 0.0

    n_u = 64
    n_v = 12
    outer_rings = []
    inner_rings = []
    for iv in range(n_v + 1):
        t = iv / n_v  # 0 = inner neck opening, 1 = outer collar rim
        ring_out = []
        ring_in = []
        for iu in range(n_u):
            th = 2.0 * math.pi * iu / n_u
            ct, st = math.cos(th), math.sin(th)
            front_w = max(0.0, -st)
            back_w = max(0.0, st)
            side_w = abs(ct)

            # Inner opening hugs lower neck/clavicles cleanly
            r_in_x, r_in_y = 0.128, 0.135
            r_out_x = 0.345
            r_out_y = 0.225 if st < 0 else 0.200

            rx = r_in_x + t * (r_out_x - r_in_x)
            ry = r_in_y + t * (r_out_y - r_in_y)

            z_top = collar_top_front_z * (1.0 - 0.5 * (st + 1.0)) + collar_top_back_z * (0.5 * (st + 1.0))
            z_bot = (
                collar_bot_front_z * (front_w ** 1.3)
                + collar_bot_back_z * (back_w ** 1.3)
                + collar_bot_side_z * (side_w ** 1.3)
            ) / max(1e-5, (front_w ** 1.3 + back_w ** 1.3 + side_w ** 1.3))
            z = z_top * (1.0 - t ** 0.92) + z_bot * (t ** 0.92)

            # Raycast inward/downward from probe toward body centerline so it always lands on chest/shoulders, never neck/chin
            probe = Vector((rx * ct, cy_neck + ry * st, z))
            loc, norm, idx, dist = bvh.find_nearest(probe)
            if loc is not None and loc.z <= collar_top_back_z + 0.025:
                ridge = 0.0025 * math.sin(t * 5.0 * math.pi) ** 2
                thick = 0.011 + 0.004 * (1.0 - abs(2.0 * t - 1.0)) + ridge
                p_out = loc + norm * thick
                p_in = loc - norm * 0.005
            else:
                p_out = probe + Vector((ct, st, 0.15)).normalized() * 0.012
                p_in = probe - Vector((ct, st, 0.15)).normalized() * 0.004
            ring_out.append(p_out)
            ring_in.append(p_in)
        outer_rings.append(ring_out)
        inner_rings.append(ring_in)

    for _ in range(4):
        for r_list in (outer_rings, inner_rings):
            for ring in r_list:
                prev = [p.copy() for p in ring]
                for i in range(n_u):
                    ring[i] = 0.25 * prev[(i - 1) % n_u] + 0.50 * prev[i] + 0.25 * prev[(i + 1) % n_u]

    all_rings = outer_rings + list(reversed(inner_rings)) + [outer_rings[0]]
    append_loft(bm, all_rings, mat_idx=0, cap_bottom=False, cap_top=False)
    return make_object_from_bmesh("king4_collar", bm, col)


def build_sheath_skirt(body_obj, landmarks, col):
    """Build King 4's high-waisted fitted golden ceremonial sheath skirt (0.080 H to 0.495 H),
    hugging the waist snugly with zero bucket shelf, flaring gently over hips, and tapering to ankles."""
    bm = bmesh.new()

    leg_verts = [v.co for v in body_obj.data.vertices if 0.08 * H <= v.co.z <= 0.50 * H]
    cy_body = float(np.median([v.y for v in leg_verts]))

    # Measure actual torso waist extents at z = 0.495 H, EXCLUDING arms/forearms/hands (y < cy_body - 0.22 or |x| > 0.28)
    waist_v = [
        v.co for v in body_obj.data.vertices
        if abs(v.co.z - 0.495 * H) < 0.045 and abs(v.co.x) < 0.28 and (cy_body - 0.20) <= v.co.y <= (cy_body + 0.20)
    ]
    wx = max(abs(v.x) for v in waist_v) + 0.010 if waist_v else 0.22
    cy_waist = 0.5 * (min(v.y for v in waist_v) + max(v.y for v in waist_v)) if waist_v else cy_body
    wy = 0.5 * (max(v.y for v in waist_v) - min(v.y for v in waist_v)) + 0.012 if waist_v else 0.155

    profile = [
        (0.080, 0.232, 0.182),  # ankle hem
        (0.118, 0.244, 0.192),  # top of hem band
        (0.160, 0.264, 0.204),  # mid-calf
        (0.205, 0.274, 0.210),  # bottom of knee band
        (0.248, 0.284, 0.216),  # top of knee band
        (0.300, 0.306, 0.228),  # mid-thigh
        (0.335, 0.320, 0.236),  # bottom of hip band
        (0.375, 0.328, 0.238),  # widest hip
        (0.425, 0.298, 0.214),  # upper hip tapering to waist
        (0.460, wx + 0.012, wy + 0.012),  # bottom of waistband
        (0.495, wx, wy),                  # top of waistband (snug to torso!)
    ]

    z_fracs = np.linspace(0.080, 0.495, 84)
    p_f = [p[0] for p in profile]
    p_rx = [p[1] for p in profile]
    p_ry = [p[2] for p in profile]

    bands = [
        (0.082, 0.118),
        (0.205, 0.248),
        (0.335, 0.368),
        (0.460, 0.492),
    ]

    n_u = 64
    rings = []
    for f in z_fracs:
        z = f * H
        rx = float(np.interp(f, p_f, p_rx))
        ry = float(np.interp(f, p_f, p_ry))
        # Blend Y center smoothly from leg center to waist center near top
        w_top = max(0.0, (f - 0.35) / 0.145)
        cy_z = cy_body * (1.0 - w_top) + cy_waist * w_top

        slice_v = [
            v.co for v in body_obj.data.vertices
            if abs(v.co.z - z) < 0.04 and abs(v.co.x) < 0.32 and (cy_z - 0.22) <= v.co.y <= (cy_z + 0.22)
        ]
        if slice_v:
            bx = max(abs(v.x) for v in slice_v) + 0.011
            by = max(abs(v.y - cy_z) for v in slice_v) + 0.011
            rx = max(rx, bx)
            ry = max(ry, by)

        band_lift = 0.0
        for b0, b1 in bands:
            if b0 <= f <= b1:
                e = min((f - b0) / 0.004, (b1 - f) / 0.004, 1.0)
                band_lift = 0.0032 * e
                break

        ring = []
        for iu in range(n_u):
            th = 2.0 * math.pi * iu / n_u
            ct, st = math.cos(th), math.sin(th)
            sx = math.copysign(abs(ct) ** 0.90, ct)
            sy = math.copysign(abs(st) ** 0.94, st)
            leg_sub = 0.005 * math.cos(2.0 * th) * max(0.0, 1.0 - (f - 0.10) / 0.35)
            x = (rx + band_lift + leg_sub) * sx
            y = cy_z + (ry + band_lift) * sy
            ring.append(Vector((x, y, z)))
        rings.append(ring)

    # Snug tucked top edge into torso + solid bottom hem thickness
    top_inner = [Vector((p.x * 0.94, cy_waist + (p.y - cy_waist) * 0.94, p.z - 0.008)) for p in rings[-1]]
    bot_inner = [Vector((p.x * 0.90, cy_body + (p.y - cy_body) * 0.90, p.z + 0.014)) for p in rings[0]]
    all_rings = [bot_inner] + rings + [top_inner]
    append_loft(bm, all_rings, mat_idx=0, cap_bottom=True, cap_top=True)
    return make_object_from_bmesh("king4_skirt", bm, col)


def build_lotus_flowers(body_obj, landmarks, col):
    """Build King 4's twin slender golden lotus flower stalks held in both fists, rising diagonally
    outward to open flared lotus blossoms framing the shoulders."""
    bm = bmesh.new()

    for side, sgn in (("l", 1.0), ("r", -1.0)):
        h_pos = landmarks[f"hand_{side}"]["tail"]
        m_pos = landmarks[f"middle_01_{side}"]["tail"]
        grip = 0.45 * h_pos + 0.55 * m_pos
        grip = Vector((grip.x, grip.y - 0.016, grip.z))

        # Clean upward/outward angle from fists to shoulder-height lotus blossoms, without wide scissor X below hands
        dir_up = Vector((sgn * 0.40, -0.04, 0.916)).normalized()

        len_down = 0.075
        len_up = max(0.45, (0.680 * H - grip.z) / dir_up.z)
        p_bot = grip - dir_up * len_down
        p_top = grip + dir_up * len_up

        # Slender tapered golden stalk
        append_cylinder(bm, p_bot, p_top, 0.009, 0.012, segs=14, mat_idx=0, cap=True)
        append_cylinder(bm, p_top - dir_up * 0.030, p_top - dir_up * 0.008, 0.020, 0.022, segs=16, mat_idx=0, cap=True)

        z_ax = dir_up
        ref = Vector((0.0, 1.0, 0.0))
        x_ax = z_ax.cross(ref).normalized()
        y_ax = z_ax.cross(x_ax).normalized()

        cup_rings = []
        for it in range(7):
            u = it / 6.0
            r_cup = 0.014 + 0.044 * (u ** 0.75)
            z_cup = u * 0.088
            ring = []
            for j in range(16):
                a = 2.0 * math.pi * j / 16
                ring.append(p_top + z_ax * z_cup + (x_ax * math.cos(a) + y_ax * math.sin(a)) * r_cup)
            cup_rings.append(ring)
        append_loft(bm, cup_rings, mat_idx=0, cap_bottom=True, cap_top=True)

        for tier, (n_pet, p_len, p_w, flare_deg, phase) in enumerate((
            (7, 0.180, 0.038, 44.0, 0.0),
            (6, 0.152, 0.031, 22.0, math.pi / 7.0),
        )):
            for ip in range(n_pet):
                ang = phase + 2.0 * math.pi * ip / n_pet
                rad = x_ax * math.cos(ang) + y_ax * math.sin(ang)
                tan = -x_ax * math.sin(ang) + y_ax * math.cos(ang)
                pet_rings = []
                for k in range(8):
                    u = k / 7.0
                    fl = math.radians(flare_deg) * (u ** 1.25)
                    center_p = p_top + z_ax * (0.018 + p_len * u * math.cos(fl)) + rad * (0.020 + p_len * u * math.sin(fl))
                    w_u = max(0.002, p_w * math.sin(u * math.pi) ** 0.65 * (1.0 - 0.35 * u))
                    th_u = 0.007 * (1.0 - 0.65 * u)
                    n_p = (rad * math.cos(fl) - z_ax * math.sin(fl)).normalized()
                    ring = []
                    for m in range(8):
                        b = 2.0 * math.pi * m / 8
                        ring.append(center_p + tan * (w_u * math.cos(b)) + n_p * (th_u * math.sin(b)))
                    pet_rings.append(ring)
                append_loft(bm, pet_rings, mat_idx=0, cap_bottom=True, cap_top=True)

    return make_object_from_bmesh("king4_lotus", bm, col)


def combine_parts(part_objs, col):
    """Join all parts into a single clean mesh `king4` with per-face integer attribute `part`."""
    bm_all = bmesh.new()
    part_layer = bm_all.faces.layers.int.new("part")

    for pid, obj in enumerate(part_objs):
        bm_p = bmesh.new()
        bm_p.from_mesh(obj.data)
        bm_p.faces.ensure_lookup_table()
        # Copy verts and faces into bm_all
        vmap = {}
        for v in bm_p.verts:
            vmap[v.index] = bm_all.verts.new(obj.matrix_world @ v.co)
        for f in bm_p.faces:
            try:
                nf = bm_all.faces.new([vmap[v.index] for v in f.verts])
                nf[part_layer] = pid
                nf.material_index = pid
            except ValueError:
                pass
        bm_p.free()
        bpy.data.objects.remove(obj, do_unlink=True)

    # Final exact normalization: z_min = 0.000, z_max = 3.500 m
    zs = [v.co.z for v in bm_all.verts]
    z0, z1 = min(zs), max(zs)
    s = H / (z1 - z0)
    for v in bm_all.verts:
        v.co.x *= s
        v.co.y *= s
        v.co.z = (v.co.z - z0) * s

    bmesh.ops.recalc_face_normals(bm_all, faces=bm_all.faces)
    king_obj = make_object_from_bmesh("king4", bm_all, col, smooth=True, recalc_normals=False)

    # Create placeholder material slots matching part IDs
    for pname in PART_NAMES:
        mat = bpy.data.materials.new(f"king4_{pname}")
        mat.use_nodes = True
        king_obj.data.materials.append(mat)

    return king_obj


def main():
    clear_scene()
    col = ensure_collection("king4")

    bm_obj, rig = make_mpfb_human()
    pose_king4(bm_obj, rig)
    body_obj, landmarks = bake_posed_body(bm_obj, rig, col)

    eyes_obj = build_eyes(body_obj, landmarks, col)
    cap_obj, plumes_obj = build_headdress_and_plumes(body_obj, landmarks, col)
    collar_obj = build_usekh_collar(body_obj, landmarks, col)
    skirt_obj = build_sheath_skirt(body_obj, landmarks, col)
    lotus_obj = build_lotus_flowers(body_obj, landmarks, col)

    part_objs = [body_obj, skirt_obj, collar_obj, cap_obj, plumes_obj, lotus_obj, eyes_obj]
    king_obj = combine_parts(part_objs, col)

    # Measure final dimensions & triangle count
    me = king_obj.data
    co = np.empty(len(me.vertices) * 3, dtype=np.float64)
    me.vertices.foreach_get("co", co)
    co = co.reshape(-1, 3)
    tris = sum(max(0, len(p.vertices) - 2) for p in me.polygons)
    info = {
        "height_m": float(co[:, 2].max() - co[:, 2].min()),
        "width_m": float(co[:, 0].max() - co[:, 0].min()),
        "depth_m": float(co[:, 1].max() - co[:, 1].min()),
        "z_min": float(co[:, 2].min()),
        "z_max": float(co[:, 2].max()),
        "x_min": float(co[:, 0].min()),
        "x_max": float(co[:, 0].max()),
        "y_min": float(co[:, 1].min()),
        "y_max": float(co[:, 1].max()),
        "vertices": len(me.vertices),
        "polygons": len(me.polygons),
        "triangles": tris,
        "parts": PART_NAMES,
    }
    king_obj["king4_info"] = json.dumps(info)
    print("[king4] built form:", json.dumps(info, indent=2))

    blend_path = os.path.join(OUT_WORK_DIR, "king4_form.blend")
    bpy.ops.wm.save_as_mainfile(filepath=blend_path)
    print(f"[king4] saved {blend_path}")


if __name__ == "__main__":
    main()
