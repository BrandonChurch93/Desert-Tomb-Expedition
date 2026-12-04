"""Build King 5 (Gallery of Kings, right 4) from MPFB v2.0.18 CC0 base mesh + scripted regalia.

Target reference: T-E (`references/approved/Desert Tomb Expedition - SR1 Anchor Kings 5 to 8 - 2720x1530.png`),
leftmost figure:
- Tall flaring cylindrical hammered-gold crown with crisp inlaid turquoise-and-gold band at its base.
- Warm, smiling, fuller royal gold face (clean-shaven, gentle cheeks, open eyes, serene smile).
- Broad semicircular multi-row inlaid collar (turquoise, carnelian red, gold beads).
- Bare golden upper torso/arms holding a tall slender gold ceremonial scepter/staff with square loop top
  in his right hand (extending down to the plinth) and a small bulbous gold ceremonial jar in his left hand
  against his chest.
- Hammered-gold mummiform lower robe covered in neat rows of circular floral rosette medallions down to
  solid mummiform feet resting cleanly on the stone plinth.

Run headless:
  .tools/blender-4.5.17-linux-x64/blender -b --python pipeline/blender/king5/build_king5.py
"""
import json
import math
import os
import sys

import bmesh
import bpy
import numpy as np
from mathutils import Matrix, Vector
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
    link_to_collection,
    make_object_from_bmesh,
    rotate_pose_bone_world,
    set_smooth,
)

H = 3.500  # Exact target statue height in meters (world/layout.json)
PART_NAMES = ["body", "robe", "collar", "crown", "scepter", "jar", "eyes"]


def build_mpfb_base():
    """Create a fresh MPFB v2.0.18 CC0 male human mesh + game_engine rig shaped for King 5."""
    from bl_ext.user_default.mpfb.entities.objectproperties import HumanObjectProperties as HOP
    from bl_ext.user_default.mpfb.services.humanservice import HumanService
    from bl_ext.user_default.mpfb.services.locationservice import LocationService
    from bl_ext.user_default.mpfb.services.targetservice import TargetService

    body = HumanService.create_human(
        mask_helpers=True,
        detailed_helpers=True,
        extra_vertex_groups=True,
        feet_on_ground=True,
        scale=0.1,
    )
    body.name = "king5_body_raw"

    # Warm, fuller, smiling, prosperous royal monarch matching T-E leftmost figure
    macros = (
        ("gender", 1.0),
        ("age", 0.50),
        ("muscle", 0.42),
        ("weight", 0.72),
        ("proportions", 0.50),
        ("height", 0.50),
        ("african", 0.35),
        ("caucasian", 0.45),
        ("asian", 0.20),
    )
    for k, v in macros:
        HOP.set_value(k, v, entity_reference=body)
    TargetService.reapply_macro_details(body)

    td = LocationService.get_mpfb_data("targets")
    targets = [
        # Fuller, rounder, warm smiling royal face
        ("head/head-round.target.gz", 0.55),
        ("head/head-fat-incr.target.gz", 0.60),
        ("head/head-scale-horiz-incr.target.gz", 0.22),
        ("cheek/l-cheek-bones-incr.target.gz", 0.30),
        ("cheek/r-cheek-bones-incr.target.gz", 0.30),
        ("cheek/l-cheek-volume-incr.target.gz", 0.75),
        ("cheek/r-cheek-volume-incr.target.gz", 0.75),
        ("cheek/l-cheek-inner-incr.target.gz", 0.45),
        ("cheek/r-cheek-inner-incr.target.gz", 0.45),
        ("chin/chin-width-incr.target.gz", 0.35),
        ("chin/chin-height-decr.target.gz", 0.15),
        ("nose/nose-width1-incr.target.gz", 0.28),
        ("nose/nose-width2-incr.target.gz", 0.25),
        ("nose/nose-flaring-incr.target.gz", 0.20),
        # Calm, open, benevolent almond eyes and gently lifted brows
        ("eyes/l-eye-scale-incr.target.gz", 0.32),
        ("eyes/r-eye-scale-incr.target.gz", 0.32),
        ("eyebrows/eyebrows-trans-up.target.gz", 0.30),
        # Warm serene royal smile
        ("mouth/mouth-angles-up.target.gz", 0.95),
        ("mouth/mouth-scale-horiz-incr.target.gz", 0.25),
        ("mouth/mouth-upperlip-volume-incr.target.gz", 0.30),
        ("mouth/mouth-lowerlip-volume-incr.target.gz", 0.35),
        # Visible ears
        ("ears/l-ear-scale-incr.target.gz", 0.30),
        ("ears/r-ear-scale-incr.target.gz", 0.30),
        ("ears/l-ear-flap-incr.target.gz", 0.20),
        ("ears/r-ear-flap-incr.target.gz", 0.20),
        # Solid royal arms & fuller statue fingers
        ("torso/measure-shoulder-dist-incr.target.gz", 0.20),
        ("arms/l-upperarm-muscle-incr.target.gz", 0.35),
        ("arms/r-upperarm-muscle-incr.target.gz", 0.35),
        ("arms/l-lowerarm-muscle-incr.target.gz", 0.30),
        ("arms/r-lowerarm-muscle-incr.target.gz", 0.30),
        ("hands/l-hand-fingers-diameter-incr.target.gz", 0.75),
        ("hands/r-hand-fingers-diameter-incr.target.gz", 0.75),
        ("hands/l-hand-fingers-distance-decr.target.gz", 0.55),
        ("hands/r-hand-fingers-distance-decr.target.gz", 0.55),
    ]
    applied = 0
    for rel, w in targets:
        p = os.path.join(td, rel)
        if os.path.exists(p):
            TargetService.load_target(body, p, weight=w)
            applied += 1
    print(f"[king5] applied {applied}/{len(targets)} MPFB targets")

    rig = HumanService.add_builtin_rig(body, "game_engine", import_weights=True)
    bpy.context.view_layer.update()
    return body, rig


def pose_king5(rig, body):
    """Pose King 5: right arm across chest gripping vertical scepter at center;
    left arm bent across lower chest cradling the bulbous gold ceremonial jar against left chest."""
    bpy.context.view_layer.objects.active = rig
    bpy.ops.object.mode_set(mode="POSE")
    for pb in rig.pose.bones:
        pb.rotation_mode = "QUATERNION"
        pb.rotation_quaternion = (1.0, 0.0, 0.0, 0.0)
    bpy.context.view_layer.update()

    zs = [v.co.z for v in body.data.vertices]
    h_raw = max(zs) - min(zs)
    print(f"[king5] raw MPFB height: {h_raw:.4f} m (z=[{min(zs):.4f}, {max(zs):.4f}])")
    s_u = h_raw / 1.70

    # Upright regal head with gentle serene tilt
    rotate_pose_bone_world(rig, "head", Matrix.Rotation(math.radians(-1.5), 3, "X").to_quaternion())

    # RIGHT ARM (King's right = -X, viewer's left): holds vertical scepter at mid-chest
    ua_r, la_r, ha_r = "upperarm_r", "lowerarm_r", "hand_r"
    sh_r = rig.matrix_world @ rig.pose.bones[ua_r].head
    ua_len_r = ((rig.matrix_world @ rig.pose.bones[ua_r].tail) - sh_r).length
    elbow_r = Vector((
        sh_r.x - 0.075 * s_u,
        sh_r.y - 0.025 * s_u,
        sh_r.z - 0.90 * ua_len_r,
    ))
    aim_pose_bone_to_point(rig, ua_r, elbow_r)

    pb_la_r = rig.pose.bones[la_r]
    el_r = rig.matrix_world @ pb_la_r.head
    hand_r_target = Vector((
        -0.028 * s_u,
        sh_r.y - 0.215 * s_u,
        el_r.z + 0.070 * s_u,
    ))
    aim_pose_bone_to_point(rig, la_r, hand_r_target)

    bpy.context.view_layer.update()
    pb_ha_r = rig.pose.bones[ha_r]
    ha_r_head = rig.matrix_world @ pb_ha_r.head
    aim_pose_bone_to_point(rig, ha_r, Vector((0.012 * s_u, ha_r_head.y - 0.020 * s_u, ha_r_head.z + 0.008 * s_u)))

    # Roll right forearm so thumb is up (+Z) and knuckles face forward (-Y)
    bpy.context.view_layer.update()
    t_r = rig.matrix_world @ rig.pose.bones["thumb_01_r"].head
    p_r = rig.matrix_world @ rig.pose.bones["pinky_01_r"].head
    cur_up_r = (t_r - p_r).normalized()
    la_ax_r = ((rig.matrix_world @ pb_la_r.tail) - (rig.matrix_world @ pb_la_r.head)).normalized()
    proj_cur_r = (cur_up_r - la_ax_r * cur_up_r.dot(la_ax_r)).normalized()
    proj_want_r = (Vector((0, 0, 1)) - la_ax_r * la_ax_r.z).normalized()
    ang_r = proj_cur_r.angle(proj_want_r)
    if proj_cur_r.cross(proj_want_r).dot(la_ax_r) < 0:
        ang_r = -ang_r
    rotate_pose_bone_world(rig, la_r, Matrix.Rotation(ang_r * 0.85, 3, la_ax_r).to_quaternion())
    rotate_pose_bone_world(rig, ha_r, Matrix.Rotation(ang_r * 0.15, 3, la_ax_r).to_quaternion())

    # Curl right fingers tightly around vertical scepter shaft
    for fname in ("index", "middle", "ring", "pinky"):
        for seg, deg in ((1, 68.0), (2, 74.0), (3, 56.0)):
            bname = f"{fname}_0{seg}_r"
            if bname in rig.pose.bones:
                pb = rig.pose.bones[bname]
                pb.rotation_mode = "XYZ"
                pb.rotation_euler = (math.radians(deg), 0.0, 0.0)
                pb.rotation_mode = "QUATERNION"
    for seg, deg_x, deg_z in ((1, 18.0, 26.0), (2, 34.0, 14.0), (3, 36.0, 0.0)):
        bname = f"thumb_0{seg}_r"
        if bname in rig.pose.bones:
            pb = rig.pose.bones[bname]
            pb.rotation_mode = "XYZ"
            pb.rotation_euler = (math.radians(deg_x), 0.0, math.radians(deg_z))
            pb.rotation_mode = "QUATERNION"

    # LEFT ARM (King's left = +X, viewer's right): forearm crosses lower chest just below right hand,
    # cradling the bulbous gold ceremonial jar against his left chest
    ua_l, la_l, ha_l = "upperarm_l", "lowerarm_l", "hand_l"
    sh_l = rig.matrix_world @ rig.pose.bones[ua_l].head
    ua_len_l = ((rig.matrix_world @ rig.pose.bones[ua_l].tail) - sh_l).length
    elbow_l = Vector((
        sh_l.x + 0.080 * s_u,
        sh_l.y - 0.025 * s_u,
        sh_l.z - 0.92 * ua_len_l,
    ))
    aim_pose_bone_to_point(rig, ua_l, elbow_l)

    pb_la_l = rig.pose.bones[la_l]
    el_l = rig.matrix_world @ pb_la_l.head
    hand_l_target = Vector((
        0.055 * s_u,
        sh_l.y - 0.215 * s_u,
        el_l.z + 0.020 * s_u,
    ))
    aim_pose_bone_to_point(rig, la_l, hand_l_target)

    bpy.context.view_layer.update()
    pb_ha_l = rig.pose.bones[ha_l]
    ha_l_head = rig.matrix_world @ pb_ha_l.head
    aim_pose_bone_to_point(rig, ha_l, Vector((0.005 * s_u, ha_l_head.y - 0.018 * s_u, ha_l_head.z + 0.015 * s_u)))

    # Roll left forearm so palm faces upward/inward supporting the lower scepter & jar base
    bpy.context.view_layer.update()
    t_l = rig.matrix_world @ rig.pose.bones["thumb_01_l"].head
    p_l = rig.matrix_world @ rig.pose.bones["pinky_01_l"].head
    cur_up_l = (t_l - p_l).normalized()
    la_ax_l = ((rig.matrix_world @ pb_la_l.tail) - (rig.matrix_world @ pb_la_l.head)).normalized()
    proj_cur_l = (cur_up_l - la_ax_l * cur_up_l.dot(la_ax_l)).normalized()
    proj_want_l = (Vector((0, 0, 1)) - la_ax_l * la_ax_l.z).normalized()
    ang_l = proj_cur_l.angle(proj_want_l)
    if proj_cur_l.cross(proj_want_l).dot(la_ax_l) < 0:
        ang_l = -ang_l
    rotate_pose_bone_world(rig, la_l, Matrix.Rotation(ang_l * 0.85, 3, la_ax_l).to_quaternion())
    rotate_pose_bone_world(rig, ha_l, Matrix.Rotation(ang_l * 0.15, 3, la_ax_l).to_quaternion())

    # Gently curl left fingers around lower staff/cupped under jar
    for fname in ("index", "middle", "ring", "pinky"):
        for seg, deg in ((1, 56.0), (2, 62.0), (3, 46.0)):
            bname = f"{fname}_0{seg}_l"
            if bname in rig.pose.bones:
                pb = rig.pose.bones[bname]
                pb.rotation_mode = "XYZ"
                pb.rotation_euler = (math.radians(deg), 0.0, 0.0)
                pb.rotation_mode = "QUATERNION"
    for seg, deg_x, deg_z in ((1, 16.0, -24.0), (2, 30.0, -12.0), (3, 30.0, 0.0)):
        bname = f"thumb_0{seg}_l"
        if bname in rig.pose.bones:
            pb = rig.pose.bones[bname]
            pb.rotation_mode = "XYZ"
            pb.rotation_euler = (math.radians(deg_x), 0.0, math.radians(deg_z))
            pb.rotation_mode = "QUATERNION"

    bpy.context.view_layer.update()
    bpy.ops.object.mode_set(mode="OBJECT")


def bake_posed_body(body, rig, col):
    """Evaluate posed MPFB mesh, scale so top-of-head = 0.870 H (leaving 0.830..1.000 H for tall crown),
    trim lower legs inside the mummiform robe (below 0.51 H), and record bone landmarks."""
    deps = bpy.context.evaluated_depsgraph_get()
    eval_obj = body.evaluated_get(deps)
    mesh = bpy.data.meshes.new_from_object(eval_obj)

    verts = np.array([v.co for v in mesh.vertices], dtype=np.float64)
    z_min = float(verts[:, 2].min())
    z_max = float(verts[:, 2].max())
    raw_h = z_max - z_min

    # Tall flaring cylindrical crown occupies top ~16% of statue (0.834..1.000 H).
    # Scaling MPFB head top to 0.875 H puts brow at ~0.838 H, chin at ~0.755 H, shoulders at ~0.718 H.
    target_body_h = 0.875 * H
    scale = target_body_h / raw_h

    # Center X symmetrically, align torso Y cleanly using chest/back midpoint (excluding forward arms)
    x_mid = 0.5 * (float(verts[:, 0].min()) + float(verts[:, 0].max()))
    torso_mask = (verts[:, 2] > z_min + 0.65 * raw_h) & (verts[:, 2] < z_min + 0.78 * raw_h) & (np.abs(verts[:, 0]) < 0.16)
    y_mid = 0.5 * (float(verts[torso_mask, 1].min()) + float(verts[torso_mask, 1].max()))

    def xform(pt):
        return Vector((
            (pt[0] - x_mid) * scale,
            (pt[1] - y_mid) * scale,
            (pt[2] - z_min) * scale,
        ))

    for v in mesh.vertices:
        v.co = xform(v.co)

    # Gentle sculptural polish on the warm smiling cheeks & brow
    head_top = target_body_h
    head_h = 0.130 * H
    for v in mesh.vertices:
        if v.co.z > head_top - head_h * 1.05 and v.co.y < -0.02:
            fz = (head_top - v.co.z) / head_h  # 0 at skull top, ~0.55 eyes, ~0.78 mouth, 1.0 chin
            ax = abs(v.co.x)
            # Warm fuller smiling apple cheeks (fz ~ 0.58..0.74, ax ~ 0.04..0.11)
            cheek_g = math.exp(-((fz - 0.65) / 0.08) ** 2) * math.exp(-((ax - 0.072) / 0.038) ** 2)
            v.co.y -= 0.0055 * cheek_g
            v.co.x += math.copysign(0.0035 * cheek_g, v.co.x)
            # Gentle upturned smile corner lift (fz ~ 0.77..0.82, ax ~ 0.028..0.055)
            smile_g = math.exp(-((fz - 0.79) / 0.028) ** 2) * math.exp(-((ax - 0.042) / 0.018) ** 2)
            v.co.z += 0.0040 * smile_g

    mesh.update()

    # Trim lower legs/lower torso completely hidden inside the solid mummiform robe (below 0.535 H)
    bm = bmesh.new()
    bm.from_mesh(mesh)
    to_del = [v for v in bm.verts if v.co.z < 0.535 * H]
    bmesh.ops.delete(bm, geom=to_del, context="VERTS")
    bm.to_mesh(mesh)
    bm.free()
    mesh.update()

    landmarks = {}
    for bname in (
        "head", "neck_01", "spine_03", "spine_02", "spine_01",
        "clavicle_l", "clavicle_r",
        "upperarm_l", "upperarm_r",
        "lowerarm_l", "lowerarm_r",
        "hand_l", "hand_r",
        "middle_01_l", "middle_01_r",
        "index_01_l", "index_01_r",
    ):
        if bname in rig.pose.bones:
            pb = rig.pose.bones[bname]
            landmarks[bname] = {
                "head": xform(rig.matrix_world @ pb.head),
                "tail": xform(rig.matrix_world @ pb.tail),
            }

    posed_obj = bpy.data.objects.new("king5_body", mesh)
    link_to_collection(posed_obj, col)
    set_smooth(posed_obj)

    bpy.data.objects.remove(body, do_unlink=True)
    bpy.data.objects.remove(rig, do_unlink=True)
    print(f"[king5] scaled upper body: head_top={target_body_h:.4f} m, verts={len(mesh.vertices)}")
    return posed_obj, landmarks


def build_eyes(body_obj, landmarks, col):
    """Build smooth golden eyeball spheres seated cleanly INSIDE the MPFB eye sockets."""
    bm = bmesh.new()
    # Find actual eyelid/socket opening vertices on the front of the face
    head_v = [v.co for v in body_obj.data.vertices if v.co.z >= 0.76 * H]
    cy_head = 0.5 * (min(v.y for v in head_v) + max(v.y for v in head_v))
    for sgn in (-1.0, 1.0):
        # Eye socket sits around z = 0.798..0.822 H, x = sgn * (0.038..0.088)
        sock = [
            v.co for v in body_obj.data.vertices
            if 0.795 * H <= v.co.z <= 0.822 * H
            and v.co.y < cy_head - 0.05
            and (0.036 <= sgn * v.co.x <= 0.086)
        ]
        if sock:
            ex = float(np.median([v.x for v in sock]))
            ez = float(np.median([v.z for v in sock]))
            # Seat sphere center 22 mm behind the median eyelid surface so cornea peeks cleanly between lids
            ey = float(np.median([v.y for v in sock])) + 0.024
        else:
            ex, ey, ez = sgn * 0.056, cy_head - 0.135, 0.808 * H
        append_ellipsoid(bm, (ex, ey, ez), (0.023, 0.022, 0.022), u_segs=16, v_segs=12, mat_idx=0)
    return make_object_from_bmesh("king5_eyes", bm, col)


def build_crown(body_obj, landmarks, col):
    """Build King 5's tall flaring cylindrical hammered-gold crown with crisp inlaid
    turquoise-and-gold brow band at its base (0.828 H .. 1.000 H)."""
    bm = bmesh.new()

    head_v = [v.co for v in body_obj.data.vertices if v.co.z >= 0.78 * H]
    cx = 0.0
    cy_head = 0.5 * (min(v.y for v in head_v) + max(v.y for v in head_v))
    # Measure brow ring radius around z = 0.830 H
    brow_v = [v.co for v in body_obj.data.vertices if abs(v.co.z - 0.832 * H) < 0.030]
    rx_brow = max(abs(v.x) for v in brow_v) + 0.008 if brow_v else 0.145
    ry_brow = 0.5 * (max(v.y for v in brow_v) - min(v.y for v in brow_v)) + 0.008 if brow_v else 0.175

    z_base = 0.840 * H
    z_band_top = 0.866 * H
    z_top = H  # exact 3.500 m!

    # Profile: (z, rx, ry, y_shift)
    # Crisp rolled lower rim -> recessed turquoise band -> rolled upper rim -> tall gently flaring cylinder -> soft beveled top
    profile = [
        (z_base - 0.010, rx_brow - 0.012, ry_brow - 0.012, 0.0),    # tucked inner lip
        (z_base, rx_brow + 0.006, ry_brow + 0.006, 0.0),            # lower gold rim bead
        (z_base + 0.006, rx_brow + 0.011, ry_brow + 0.011, 0.0),    # lower gold rim peak
        (z_base + 0.012, rx_brow + 0.004, ry_brow + 0.004, 0.0),    # bottom of turquoise band
        (z_band_top - 0.010, rx_brow + 0.006, ry_brow + 0.006, 0.003),  # top of turquoise band
        (z_band_top - 0.004, rx_brow + 0.012, ry_brow + 0.012, 0.004),  # upper gold rim peak
        (z_band_top + 0.003, rx_brow + 0.007, ry_brow + 0.007, 0.005),  # crown cylinder start
        (0.895 * H, rx_brow + 0.018, ry_brow + 0.014, 0.008),
        (0.945 * H, rx_brow + 0.034, ry_brow + 0.024, 0.012),
        (0.988 * H, rx_brow + 0.048, ry_brow + 0.034, 0.015),       # widest near top
        (0.996 * H, rx_brow + 0.043, ry_brow + 0.030, 0.015),       # soft bevel
        (z_top, rx_brow + 0.026, ry_brow + 0.018, 0.015),           # flat-topped crown cap
    ]

    n_u = 48
    rings = []
    for z, rx, ry, ys in profile:
        ring = []
        for iu in range(n_u):
            th = 2.0 * math.pi * iu / n_u
            ring.append(Vector((cx + rx * math.cos(th), cy_head + ys + ry * math.sin(th), z)))
        rings.append(ring)

    append_loft(bm, rings, mat_idx=0, cap_bottom=True, cap_top=True)
    return make_object_from_bmesh("king5_crown", bm, col)


def build_usekh_collar(body_obj, landmarks, col):
    """Build King 5's broad semicircular multi-row inlaid collar resting flush on clavicles, chest, and shoulders."""
    bm = bmesh.new()
    bvh = BVHTree.FromObject(body_obj, bpy.context.evaluated_depsgraph_get())

    neck_z = landmarks["neck_01"]["head"].z if "neck_01" in landmarks else 0.745 * H
    collar_top_front_z = min(neck_z - 0.048, 0.725 * H)
    collar_top_back_z = min(neck_z - 0.018, 0.736 * H)
    collar_bot_front_z = 0.652 * H
    collar_bot_side_z = 0.692 * H
    collar_bot_back_z = 0.678 * H

    neck_verts = [v.co for v in body_obj.data.vertices if abs(v.co.z - collar_top_front_z) < 0.04 and abs(v.co.x) < 0.25]
    cy_neck = float(np.mean([v.y for v in neck_verts])) if neck_verts else 0.0

    n_u = 64
    n_v = 14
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

            r_in_x, r_in_y = 0.135, 0.140
            r_out_x = 0.360
            r_out_y = 0.235 if st < 0 else 0.205

            rx = r_in_x + t * (r_out_x - r_in_x)
            ry = r_in_y + t * (r_out_y - r_in_y)

            z_top = collar_top_front_z * (1.0 - 0.5 * (st + 1.0)) + collar_top_back_z * (0.5 * (st + 1.0))
            z_bot = (
                collar_bot_front_z * (front_w ** 1.3)
                + collar_bot_back_z * (back_w ** 1.3)
                + collar_bot_side_z * (side_w ** 1.3)
            ) / max(1e-5, (front_w ** 1.3 + back_w ** 1.3 + side_w ** 1.3))
            z = z_top * (1.0 - t ** 0.92) + z_bot * (t ** 0.92)

            probe = Vector((rx * ct, cy_neck + ry * st, z))
            loc, norm, _, _ = bvh.find_nearest(probe)
            if loc is not None and loc.z <= collar_top_back_z + 0.028:
                ridge = 0.0026 * (math.sin(t * 5.0 * math.pi) ** 2)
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
    return make_object_from_bmesh("king5_collar", bm, col)


def build_mummiform_robe(body_obj, landmarks, col):
    """Build King 5's hammered-gold mummiform lower robe (0.000 H .. 0.568 H) concentric with the torso,
    tapering smoothly to ankles and sweeping forward into a solid flat-soled mummiform foot block."""
    bm = bmesh.new()

    # Measure torso centerline from upper torso (0.60..0.68 H, |x| < 0.18) so forward arms never skew cy_torso!
    torso_v = [
        v.co for v in body_obj.data.vertices
        if 0.58 * H <= v.co.z <= 0.67 * H and abs(v.co.x) < 0.18
    ]
    waist_v = [
        v.co for v in body_obj.data.vertices
        if 0.525 * H <= v.co.z <= 0.575 * H and abs(v.co.x) < 0.28 and v.co.y > -0.22
    ]
    if torso_v:
        cy_torso = 0.5 * (min(v.y for v in torso_v) + max(v.y for v in torso_v))
    else:
        cy_torso = 0.0
    if waist_v:
        wx = max(abs(v.x) for v in waist_v) + 0.012
        wy = 0.5 * (max(v.y for v in waist_v) - min(v.y for v in waist_v)) + 0.014
    else:
        wx, wy = 0.285, 0.205

    # Profile: (z_frac, rx, ry, cy_shift)
    # Foot block (0.000..0.088 H) protrudes forward toward -Y with flat sole at z=0.000
    profile = [
        (0.000, 0.242, 0.275, -0.095),   # flat sole resting on stone plinth
        (0.012, 0.246, 0.280, -0.098),   # subtle rounded foot base edge
        (0.042, 0.242, 0.270, -0.088),   # rounded mummiform forefoot top
        (0.068, 0.232, 0.232, -0.055),   # instep sweep up into ankles
        (0.088, 0.224, 0.190, -0.015),   # ankle constriction
        (0.135, 0.236, 0.192, -0.006),   # lower calf
        (0.200, 0.254, 0.200, -0.002),   # mid calf
        (0.280, 0.278, 0.212, 0.000),    # knee / lower thigh
        (0.365, 0.312, 0.224, 0.000),    # upper thigh
        (0.455, 0.338, 0.244, 0.012),    # broad royal hip swell
        (0.515, max(wx + 0.032, 0.326), max(wy + 0.028, 0.238), 0.015),  # upper hip
        (0.548, max(wx + 0.014, 0.305), max(wy + 0.020, 0.226), 0.015),  # robe upper rim under forearms
        (0.572, max(wx - 0.012, 0.265), max(wy - 0.005, 0.198), 0.012),  # snug tuck smoothly into torso
    ]

    z_fracs = np.linspace(0.000, 0.570, 92)
    p_f = [p[0] for p in profile]
    p_rx = [p[1] for p in profile]
    p_ry = [p[2] for p in profile]
    p_cy = [p[3] for p in profile]

    n_u = 64
    rings = []
    for f in z_fracs:
        z = float(f) * H
        rx = float(np.interp(f, p_f, p_rx))
        ry = float(np.interp(f, p_f, p_ry))
        cy_z = cy_torso + float(np.interp(f, p_f, p_cy))

        # Slight raised hammered hem band at ankle (0.086..0.100 H) and upper waist rim (0.548..0.562 H)
        lift = 0.0
        if 0.085 <= f <= 0.098:
            lift = 0.003 * math.sin(math.pi * (f - 0.085) / 0.013)
        elif 0.548 <= f <= 0.562:
            lift = 0.003 * math.sin(math.pi * (f - 0.548) / 0.014)

        ring = []
        for iu in range(n_u):
            th = 2.0 * math.pi * iu / n_u
            ct, st = math.cos(th), math.sin(th)
            # Soft squircle-oval cross-section matching monumental Egyptian mummiform statues
            sx = math.copysign(abs(ct) ** 0.88, ct)
            sy = math.copysign(abs(st) ** 0.92, st)
            # Subtle central foot ridge on the forefoot (-Y)
            foot_shape = 0.0
            if f < 0.075 and st < 0:
                foot_shape = 0.010 * (1.0 - f / 0.075) * (abs(st) ** 2)
            x = (rx + lift) * sx
            y = cy_z + (ry + lift + foot_shape) * sy
            ring.append(Vector((x, y, z)))
        rings.append(ring)

    append_loft(bm, rings, mat_idx=0, cap_bottom=True, cap_top=True)
    return make_object_from_bmesh("king5_robe", bm, col)


def build_scepter(body_obj, robe_obj, landmarks, col):
    """Build King 5's tall slender gold ceremonial scepter/staff held in his right hand:
    - Straight vertical shaft running from just above the mummiform foot instep (0.068 H)
      up the front midline through his right fist (~0.595 H).
    - Upper shaft angling diagonally upward-right (-X, viewer's left) past his right shoulder
      to a crisp open square-loop / rectangular frame finial."""
    bm = bmesh.new()

    h_r = landmarks["hand_r"]["tail"]
    m_r = landmarks["middle_01_r"]["tail"]
    grip = 0.45 * h_r + 0.55 * m_r

    # Find front surface of mummiform robe at x = grip.x so vertical shaft clears robe cleanly
    robe_front_y = min(v.co.y for v in robe_obj.data.vertices if 0.12 * H <= v.co.z <= 0.52 * H and abs(v.co.x - grip.x) < 0.08)
    # Shift slightly toward viewer's left (-X) so the shaft sits cleanly inside the right fist curl
    # with generous clearance from both the fingertips and the ceremonial jar on his left chest.
    sx = grip.x - 0.010
    sy = min(grip.y - 0.012, robe_front_y - 0.022)

    p_bot = Vector((sx, sy, 0.064 * H))
    p_blend = Vector((sx, sy, grip.z + 0.058))
    p_neck_end = Vector((-0.315, sy + 0.045, 0.720 * H))

    # Build ONE single C1-smooth continuous shaft from foot ferrule through right fist to square-loop finial:
    # - Straight vertical segment from p_bot to p_blend (passes cleanly through right fist)
    # - Cubic Bezier from p_blend to p_neck_end with P1 strictly vertical above p_blend (exact C1 continuity, zero kink)
    p1 = p_blend + Vector((0.0, 0.0, 0.165))
    p2 = Vector((sx - 0.165, sy + 0.032, p_neck_end.z - 0.115))

    path_pts = []
    path_rads = []
    n_straight = 14
    for i in range(n_straight):
        t = i / n_straight
        pt = p_bot.lerp(p_blend, t)
        rad = 0.0130 + 0.0018 * t
        path_pts.append(pt)
        path_rads.append(rad)

    n_curve = 24
    for i in range(n_curve + 1):
        t = i / n_curve
        mt = 1.0 - t
        pt = (mt ** 3) * p_blend + 3.0 * (mt ** 2) * t * p1 + 3.0 * mt * (t ** 2) * p2 + (t ** 3) * p_neck_end
        rad = 0.0148 - 0.0023 * t
        path_pts.append(pt)
        path_rads.append(rad)

    # Parallel-transport frame along the continuous path so the circular cross-section never twists
    shaft_rings = []
    n_rad = 16
    prev_bx = Vector((1.0, 0.0, 0.0))
    for i, (pt, rad) in enumerate(zip(path_pts, path_rads)):
        if i == 0:
            tang = (path_pts[1] - path_pts[0]).normalized()
        elif i == len(path_pts) - 1:
            tang = (path_pts[-1] - path_pts[-2]).normalized()
        else:
            tang = (path_pts[i + 1] - path_pts[i - 1]).normalized()
        bx = (prev_bx - tang * prev_bx.dot(tang))
        if bx.length < 1e-5:
            ref = Vector((0.0, -1.0, 0.0)) if abs(tang.y) < 0.9 else Vector((1.0, 0.0, 0.0))
            bx = tang.cross(ref)
        bx.normalize()
        by = tang.cross(bx).normalized()
        prev_bx = bx
        shaft_rings.append([
            pt + (bx * math.cos(2 * math.pi * k / n_rad) + by * math.sin(2 * math.pi * k / n_rad)) * rad
            for k in range(n_rad)
        ])
    append_loft(bm, shaft_rings, mat_idx=0, cap_bottom=True, cap_top=True)

    # Subtle finial ferrule ring at bottom tip
    append_cylinder(bm, p_bot + Vector((0, 0, 0.01)), p_bot + Vector((0, 0, 0.035)), 0.017, 0.017, segs=16, mat_idx=0, cap=True)

    # 3. Crisp open square-loop / rectangular frame finial aligned with the smooth end tangent
    ax_up = (path_pts[-1] - path_pts[-2]).normalized()
    ax_fwd = Vector((0.0, -1.0, 0.0))
    ax_side = ax_up.cross(ax_fwd).normalized()
    ax_fwd = ax_side.cross(ax_up).normalized()

    fw = 0.056   # half-width of square loop
    fh = 0.125   # length of square loop along axis
    bar_r = 0.011

    c0 = p_neck_end - ax_side * fw
    c1 = p_neck_end + ax_side * fw
    c2 = p_neck_end + ax_up * fh + ax_side * fw
    c3 = p_neck_end + ax_up * fh - ax_side * fw

    for a, b in ((c0, c1), (c1, c2), (c2, c3), (c3, c0)):
        append_cylinder(bm, a, b, bar_r, bar_r, segs=12, mat_idx=0, cap=True)
    # Crisp corner spheres so joints are completely seamless
    for c in (c0, c1, c2, c3):
        append_ellipsoid(bm, c, (bar_r * 1.05, bar_r * 1.05, bar_r * 1.05), u_segs=10, v_segs=8, mat_idx=0)

    return make_object_from_bmesh("king5_scepter", bm, col)


def build_ceremonial_jar(body_obj, landmarks, col):
    """Build King 5's small bulbous hammered-gold ceremonial jar cradled above his left wrist/hand
    against his left chest (+X, viewer's right)."""
    bm = bmesh.new()

    h_l = landmarks["hand_l"]["head"]
    la_l = landmarks["lowerarm_l"]["tail"]
    # Position jar nestled cleanly against his left chest right above his left wrist/forearm
    jx = max(0.165, h_l.x + 0.060)
    jy = min(h_l.y, la_l.y) - 0.008
    jz_bot = h_l.z + 0.015

    # Lathe profile: (dz, radius) — plump bulbous ovoid belly, short cinched neck, flared rolled lip
    jar_prof = [
        (0.000, 0.030),
        (0.010, 0.048),
        (0.032, 0.068),
        (0.062, 0.080),  # plump belly
        (0.095, 0.078),
        (0.125, 0.062),  # shoulder
        (0.140, 0.042),  # shoulder collar ring
        (0.146, 0.046),
        (0.152, 0.038),  # cinched neck
        (0.168, 0.040),
        (0.180, 0.056),  # flared rim lip
        (0.188, 0.058),
        (0.192, 0.046),  # inner lip
        (0.174, 0.032),  # recessed interior mouth
    ]

    n_u = 32
    rings = []
    # Slight regal tilt toward chest/outward
    tilt = Matrix.Rotation(math.radians(-6.0), 3, "Y") @ Matrix.Rotation(math.radians(5.0), 3, "X")
    base_pt = Vector((jx, jy, jz_bot))
    for dz, rad in jar_prof:
        ring = []
        for iu in range(n_u):
            th = 2.0 * math.pi * iu / n_u
            local_p = Vector((rad * math.cos(th), rad * math.sin(th), dz))
            ring.append(base_pt + tilt @ local_p)
        rings.append(ring)

    append_loft(bm, rings, mat_idx=0, cap_bottom=True, cap_top=True)
    return make_object_from_bmesh("king5_jar", bm, col)


def join_with_part_attribute(part_objs, col):
    """Join all part meshes into one clean mesh 'king5' with integer face attribute 'part'."""
    for idx, obj in enumerate(part_objs):
        mesh = obj.data
        attr = mesh.attributes.new(name="part", type="INT", domain="FACE")
        attr.data.foreach_set("value", [idx] * len(mesh.polygons))

    bpy.ops.object.select_all(action="DESELECT")
    for obj in part_objs:
        obj.select_set(True)
    bpy.context.view_layer.objects.active = part_objs[0]
    bpy.ops.object.join()
    joined = bpy.context.active_object
    joined.name = "king5"
    joined.data.name = "king5_mesh"
    link_to_collection(joined, col)
    set_smooth(joined)

    # Ensure exact z_min = 0.000 and exact z_max = 3.500 m
    zs = [v.co.z for v in joined.data.vertices]
    z0, z1 = min(zs), max(zs)
    sc = H / (z1 - z0)
    for v in joined.data.vertices:
        v.co.z = (v.co.z - z0) * sc
        v.co.x *= sc
        v.co.y *= sc
    joined.data.update()
    return joined


def main():
    clear_scene()
    os.makedirs(OUT_WORK_DIR, exist_ok=True)
    col = ensure_collection("King5")

    body_raw, rig = build_mpfb_base()
    pose_king5(rig, body_raw)
    body_obj, landmarks = bake_posed_body(body_raw, rig, col)

    eyes_obj = build_eyes(body_obj, landmarks, col)
    crown_obj = build_crown(body_obj, landmarks, col)
    collar_obj = build_usekh_collar(body_obj, landmarks, col)
    robe_obj = build_mummiform_robe(body_obj, landmarks, col)
    scepter_obj = build_scepter(body_obj, robe_obj, landmarks, col)
    jar_obj = build_ceremonial_jar(body_obj, landmarks, col)

    # Order matches PART_NAMES: ["body", "robe", "collar", "crown", "scepter", "jar", "eyes"]
    king = join_with_part_attribute(
        [body_obj, robe_obj, collar_obj, crown_obj, scepter_obj, jar_obj, eyes_obj],
        col,
    )

    verts = np.array([v.co for v in king.data.vertices], dtype=np.float64)
    tris = sum(max(0, len(p.vertices) - 2) for p in king.data.polygons)
    report = {
        "height_m": float(verts[:, 2].max() - verts[:, 2].min()),
        "width_m": float(verts[:, 0].max() - verts[:, 0].min()),
        "depth_m": float(verts[:, 1].max() - verts[:, 1].min()),
        "z_min": float(verts[:, 2].min()),
        "z_max": float(verts[:, 2].max()),
        "x_min": float(verts[:, 0].min()),
        "x_max": float(verts[:, 0].max()),
        "y_min": float(verts[:, 1].min()),
        "y_max": float(verts[:, 1].max()),
        "vertices": len(king.data.vertices),
        "polygons": len(king.data.polygons),
        "triangles": int(tris),
        "parts": PART_NAMES,
    }
    print("[king5] built form:", json.dumps(report, indent=2))
    with open(os.path.join(OUT_WORK_DIR, "form_report.json"), "w", encoding="utf-8") as f:
        json.dump(report, f, indent=2)

    blend_path = os.path.join(OUT_WORK_DIR, "king5_form.blend")
    bpy.ops.wm.save_as_mainfile(filepath=blend_path)
    print(f"[king5] saved {blend_path}")


if __name__ == "__main__":
    main()
