"""Build Round 6 weight-bearing fallen gold treasury figure silhouettes from pinned CC0 MPFB v2.0.18.

Architecture:
1. Build the anatomically verified R4 royal figure (CC0 MPFB v2.0.18 basemesh + sculpted sun crown +
   royal false beard + seamless gravity-draped pleated wrap & broad collar) in normalized rest pose
   so the belt-to-hip transition is continuous and both articulated hands ride cleanly outside the wrap.
2. Keep the aligned MPFB default rig, rigid-bind crown & beard to `head` (1.0), and transfer torso/pelvis/
   leg vertex weights (excluding arm/hand groups so arms never pull drapery!) from basemesh to robe.
3. Pose the unified rigged statue into two distinct weight-bearing silhouettes:
   - `r6_slump`: shoulder/back lower against the north carved wall, pelvis slipped farther out (+Z/+X),
     gentle lumbar settle, soft bilateral knee ease, grounded heels, gravity-heavy shoulders.
   - `r6_twist`: quiet axial contrapposto twist (ribcage gently turned toward room/chest while left
     scapula anchors on wall) + uneven knee/foot loading (right leg braced on grounded heel, left knee
     softly bent/unloaded).
4. Solve exact world placement against ACTUAL `public/assets/pillars_treasury/treasury.glb` shell
   (BVH triangle overlap == 0, upper-back/shoulder flush on wall, grounded heel on floor, crown clear,
   unmoved bronze spoked wheel clear) and export in R4/R5-loader-compatible coordinates.

Provenance:
- MPFB v2.0.18 (mpfb2-v2.0.18.tar.gz, sha256 2909fdf3de140d7ba13b024f3316e8c9862b312d80b39469dfeaba25af30d1c8),
  CC0 1.0 assets, zero external MakeHuman asset packs.
"""

from __future__ import annotations

import hashlib
import json
import math
import sys
from pathlib import Path

import bmesh
import bpy
from mathutils import Euler, Matrix, Vector
from mathutils.bvhtree import BVHTree

from bl_ext.user_default.mpfb.entities.objectproperties import HumanObjectProperties
from bl_ext.user_default.mpfb.services.humanservice import HumanService
from bl_ext.user_default.mpfb.services.targetservice import TargetService

SCRIPT_DIR = Path(__file__).resolve().parent
if str(SCRIPT_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPT_DIR))

import build_treasury_figure_r4 as r4  # noqa: E402

REPO_ROOT = SCRIPT_DIR.parents[2]
ROOM_GLB = REPO_ROOT / "public" / "assets" / "pillars_treasury" / "treasury.glb"
TRIALS_DIR = REPO_ROOT / "out" / "work" / "treasury_figure_r6" / "trials"

# Unmodified R4/R5 loader transform from src/world/treasury/fallenFigureAsset.ts
LOADER_FOOT_PIVOT = Vector((9.76, -3.4629, -41.8606))
LOADER_ROT_XYZ = (-0.22, -0.12, 0.32)

# Exact room & wheel constants (unmoved!)
WALL_Z = -42.2500
FLOOR_Y = -3.5000
WHEEL_CENTER = Vector((8.832, -3.000, -41.950))
WHEEL_MAJOR_R = 0.455
WHEEL_TUBE_R = 0.045
WHEEL_TILT_X = -0.18

M_GLTF_FROM_BLENDER = Matrix((
    (1.0, 0.0, 0.0, 0.0),
    (0.0, 0.0, 1.0, 0.0),
    (0.0, -1.0, 0.0, 0.0),
    (0.0, 0.0, 0.0, 1.0),
))
M_BLENDER_FROM_GLTF = M_GLTF_FROM_BLENDER.inverted()

ARM_KEYWORDS = ("clavicle", "shoulder", "upperarm", "lowerarm", "wrist", "metacarpal", "finger")


def euler_xyz_mat4(rx: float, ry: float, rz: float, t: Vector) -> Matrix:
    m = Euler((rx, ry, rz), "XYZ").to_matrix().to_4x4()
    m.translation = t
    return m


def rot_local(rig: bpy.types.Object, name: str, rx_deg: float, ry_deg: float, rz_deg: float) -> None:
    pb = rig.pose.bones.get(name)
    if pb is None:
        return
    pb.rotation_mode = "XYZ"
    pb.rotation_euler = Euler((math.radians(rx_deg), math.radians(ry_deg), math.radians(rz_deg)), "XYZ")


def add_world_rot(rig: bpy.types.Object, name: str, wx_deg: float, wy_deg: float, wz_deg: float) -> None:
    """Compose a world-axis Euler delta onto a pose bone's current local rotation."""
    pb = rig.pose.bones.get(name)
    if pb is None:
        return
    b_rot = pb.bone.matrix_local.to_3x3()
    w_delta = Euler((math.radians(wx_deg), math.radians(wy_deg), math.radians(wz_deg)), "XYZ").to_matrix()
    local_delta = b_rot.inverted() @ w_delta @ b_rot
    pb.rotation_mode = "XYZ"
    cur = pb.rotation_euler.to_matrix()
    pb.rotation_euler = (local_delta @ cur).to_euler("XYZ")


def apply_r4_base_arm_head_pose(rig: bpy.types.Object) -> None:
    """Apply the clean R4 arm/hand/head pose (straight spine & legs) so robe drapery fits seamlessly."""
    r4.set_active_only(rig)
    bpy.ops.object.mode_set(mode="POSE")
    rot_local(rig, "neck01", 6.0, 0.0, 0.0)
    rot_local(rig, "head", 8.0, 0.0, 0.0)

    rot_local(rig, "clavicle.R", 1.5, 0.0, 7.5)
    rot_local(rig, "upperarm01.R", 3.0, 5.0, 31.0)
    rot_local(rig, "lowerarm01.R", -14.0, -7.0, 5.0)
    rot_local(rig, "wrist.R", -10.0, -9.0, 12.0)

    rot_local(rig, "clavicle.L", -1.5, 0.0, -5.0)
    rot_local(rig, "upperarm01.L", 8.5, -6.0, -39.0)
    rot_local(rig, "lowerarm01.L", -21.0, 12.0, -4.0)
    rot_local(rig, "wrist.L", -6.0, 14.0, -9.0)

    for side, spread in (("R", 0.85), ("L", 1.05)):
        s = 1.0 if side == "L" else -1.0
        rot_local(rig, f"finger1-1.{side}", 11.0 * spread, 6.0 * s, -6.0 * s)
        rot_local(rig, f"finger1-2.{side}", 9.0 * spread, 0.0, 0.0)
        rot_local(rig, f"finger1-3.{side}", 7.0 * spread, 0.0, 0.0)
        for fi, c1, c2, c3 in (
            (2, 9.0, 11.0, 7.0),
            (3, 12.0, 13.0, 9.0),
            (4, 15.0, 15.0, 11.0),
            (5, 18.0, 17.0, 13.0),
        ):
            rot_local(rig, f"finger{fi}-1.{side}", c1 * spread, 0.0, 0.0)
            rot_local(rig, f"finger{fi}-2.{side}", c2 * spread, 0.0, 0.0)
            rot_local(rig, f"finger{fi}-3.{side}", c3 * spread, 0.0, 0.0)

    rot_local(rig, "foot.R", 12.0, -8.0, -20.0)
    rot_local(rig, "foot.L", 8.0, 4.0, -10.0)
    bpy.context.view_layer.update()
    bpy.ops.object.mode_set(mode="OBJECT")


def build_rigged_r4_base() -> tuple[bpy.types.Object, bpy.types.Object, dict[str, tuple[float, float, float]]]:
    """Create CC0 MPFB basemesh + aligned default rig in the clean R4 rest pose, scaled to target stature."""
    basemesh = HumanService.create_human()
    bpy.context.view_layer.update()

    for prop, val in (
        ("gender", 0.94),
        ("age", 0.46),
        ("muscle", 0.72),
        ("weight", 0.40),
        ("proportions", 0.56),
        ("height", 0.50),
    ):
        HumanObjectProperties.set_value(prop, val, entity_reference=basemesh)
    TargetService.reapply_macro_details(basemesh, remove_zero_weight_targets=True)
    bpy.context.view_layer.update()

    rig = HumanService.add_builtin_rig(basemesh, "default", import_weights=True)
    bpy.context.view_layer.update()

    # Remove any extra helper objects MPFB may have created
    for obj in list(bpy.data.objects):
        if obj not in (basemesh, rig):
            bpy.data.objects.remove(obj, do_unlink=True)

    # Apply the clean R4 base arm/hand/head pose, then bake it as the new REST pose of both rig & basemesh!
    apply_r4_base_arm_head_pose(rig)

    r4.set_active_only(basemesh)
    if basemesh.data.shape_keys:
        bpy.ops.object.shape_key_remove(all=True, apply_mix=True)
    for mod in list(basemesh.modifiers):
        if mod.type == "ARMATURE":
            bpy.ops.object.modifier_apply(modifier=mod.name)
        elif mod.type == "MASK":
            bpy.ops.object.modifier_apply(modifier=mod.name)
        else:
            basemesh.modifiers.remove(mod)

    # Bake current pose as the rig's rest pose so subsequent R6 poses are clean deltas!
    r4.set_active_only(rig)
    bpy.ops.object.mode_set(mode="POSE")
    bpy.ops.pose.armature_apply(selected=False)
    bpy.ops.object.mode_set(mode="OBJECT")

    # Normalize BOTH basemesh and rig identically to target_body_h with min_z = 0
    basemesh.parent = None
    verts = basemesh.data.vertices
    min_z = min(v.co.z for v in verts)
    max_z = max(v.co.z for v in verts)
    head_xs = [v.co.x for v in verts if v.co.z > min_z + 0.85 * (max_z - min_z)]
    mid_x = 0.5 * (min(head_xs) + max(head_xs))
    target_body_h = r4.TARGET_STATURE_M - r4.CROWN_HEIGHT_ABOVE_HEAD_M
    scale_f = target_body_h / (max_z - min_z)

    for v in verts:
        v.co.x = (v.co.x - mid_x) * scale_f
        v.co.y = v.co.y * scale_f
        v.co.z = (v.co.z - min_z) * scale_f
    basemesh.data.update()

    # Apply exact same affine transform to rig edit bones
    r4.set_active_only(rig)
    bpy.ops.object.mode_set(mode="EDIT")
    for eb in rig.data.edit_bones:
        eb.head = Vector(((eb.head.x - mid_x) * scale_f, eb.head.y * scale_f, (eb.head.z - min_z) * scale_f))
        eb.tail = Vector(((eb.tail.x - mid_x) * scale_f, eb.tail.y * scale_f, (eb.tail.z - min_z) * scale_f))
    bpy.ops.object.mode_set(mode="OBJECT")
    bpy.context.view_layer.update()

    # Re-extract landmarks from the normalized rig
    lm: dict[str, tuple[float, float, float]] = {}
    for bn in (
        "head", "neck01", "clavicle.L", "clavicle.R",
        "upperarm01.L", "upperarm01.R", "lowerarm01.L", "lowerarm01.R",
        "wrist.L", "wrist.R", "finger2-3.L", "finger2-3.R",
        "finger3-3.L", "finger3-3.R", "finger4-3.L", "finger4-3.R",
        "foot.L", "foot.R",
    ):
        pb = rig.pose.bones.get(bn)
        if pb:
            h = rig.matrix_world @ pb.head
            t = rig.matrix_world @ pb.tail
            lm[f"{bn}_head"] = (h.x, h.y, h.z)
            lm[f"{bn}_tail"] = (t.x, t.y, t.z)

    head_verts = [v.co for v in verts if v.co.z > target_body_h * 0.84]
    head_top_z = max(v.z for v in head_verts)
    head_front_y = min(v.y for v in head_verts)
    head_back_y = max(v.y for v in head_verts)
    head_cx = 0.5 * (min(v.x for v in head_verts) + max(v.x for v in head_verts))
    head_half_x = 0.5 * (max(v.x for v in head_verts) - min(v.x for v in head_verts))
    lm["head_center"] = (head_cx, 0.5 * (head_front_y + head_back_y), head_top_z)
    lm["head_bounds"] = (head_half_x, 0.5 * (head_front_y + head_back_y), head_top_z)

    # Sculpted eyeballs tucked behind MPFB eyelids (assigned to `head` vertex group)
    bm_eyes = bmesh.new()
    bm_eyes.from_mesh(basemesh.data)
    eye_z = head_top_z - 0.095
    eye_y = head_front_y + 0.044
    n_before = len(bm_eyes.verts)
    for sx in (-0.027, 0.027):
        bmesh.ops.create_uvsphere(
            bm_eyes,
            u_segments=12,
            v_segments=8,
            radius=0.0095,
            matrix=Matrix.Translation((head_cx + sx, eye_y, eye_z)),
        )
    bm_eyes.to_mesh(basemesh.data)
    bm_eyes.free()
    basemesh.data.update()
    head_vg = basemesh.vertex_groups.get("head") or basemesh.vertex_groups.new(name="head")
    head_vg.add(list(range(n_before, len(basemesh.data.vertices))), 1.0, "REPLACE")

    return basemesh, rig, lm


def bind_rigid_to_bone(obj: bpy.types.Object, bone_name: str) -> None:
    obj.vertex_groups.clear()
    vg = obj.vertex_groups.new(name=bone_name)
    vg.add(list(range(len(obj.data.vertices))), 1.0, "REPLACE")


def transfer_body_weights_to_robe(robe: bpy.types.Object, source_body: bpy.types.Object) -> None:
    """Transfer torso/pelvis/leg weights from full basemesh to robe, stripping arm/hand groups cleanly."""
    # Create a temporary weight-donor copy of source_body with arm/hand vertex groups removed
    donor = source_body.copy()
    donor.data = source_body.data.copy()
    bpy.context.collection.objects.link(donor)
    for vg in list(donor.vertex_groups):
        if any(k in vg.name for k in ARM_KEYWORDS):
            donor.vertex_groups.remove(vg)

    robe.vertex_groups.clear()
    r4.set_active_only(robe)
    mod = robe.modifiers.new("TransferWeights", "DATA_TRANSFER")
    mod.object = donor
    mod.use_vert_data = True
    mod.data_types_verts = {"VGROUP_WEIGHTS"}
    mod.vert_mapping = "NEAREST"
    bpy.ops.object.datalayout_transfer(modifier=mod.name)
    bpy.ops.object.modifier_apply(modifier=mod.name)

    # Smooth vertex weights slightly on robe so pleats flow naturally across spine/knee bends
    bpy.ops.object.mode_set(mode="WEIGHT_PAINT")
    bpy.ops.object.vertex_group_smooth(group_select_mode="ALL", factor=0.45, repeat=3)
    bpy.ops.object.vertex_group_normalize_all(group_select_mode="ALL", lock_active=False)
    bpy.ops.object.mode_set(mode="OBJECT")

    bpy.data.objects.remove(donor, do_unlink=True)


def apply_r6_silhouette_pose(rig: bpy.types.Object, variant: str) -> None:
    """Apply clean weight-bearing delta pose on top of the R4 rest pose."""
    r4.set_active_only(rig)
    bpy.ops.object.mode_set(mode="POSE")
    for pb in rig.pose.bones:
        pb.rotation_mode = "XYZ"
        pb.rotation_euler = Euler((0.0, 0.0, 0.0), "XYZ")

    if variant == "r6_slump":
        # Silhouette A: lower shoulder/back against wall + pelvis slipped farther out.
        # Gentle lumbar settle (+5.5 deg total forward curve), subtle downhill lateral settle,
        # soft bilateral knee ease so pelvis drops/slips out and heels plant solidly.
        add_world_rot(rig, "spine05", 1.8, -0.8, 0.0)
        add_world_rot(rig, "spine04", 1.8, -1.0, 0.0)
        add_world_rot(rig, "spine03", 1.2, -0.8, 0.0)
        add_world_rot(rig, "spine02", 0.7, -0.5, 0.0)

        # Gentle gravity head settle (slight downhill roll + subtle nod)
        add_world_rot(rig, "neck01", 2.0, -1.0, 0.0)
        add_world_rot(rig, "head", 2.5, -2.0, 0.0)

        # Gravity-heavy shoulder drop keeping BOTH hands cleanly outside the pleated wrap
        add_world_rot(rig, "clavicle.R", 1.0, -2.5, 0.0)
        add_world_rot(rig, "upperarm01.R", 2.0, 3.0, 0.0)
        add_world_rot(rig, "clavicle.L", -1.0, -1.5, 0.0)
        add_world_rot(rig, "upperarm01.L", 2.0, -2.5, 0.0)

        # Soft bilateral knee ease & grounded heel dorsiflexion for deeper ~28 deg diagonal lean
        add_world_rot(rig, "upperleg01.R", -5.0, -1.5, 0.0)
        add_world_rot(rig, "lowerleg01.R", 6.0, 0.0, 0.0)
        add_world_rot(rig, "upperleg01.L", -4.5, 1.0, 0.0)
        add_world_rot(rig, "lowerleg01.L", 5.5, 0.0, 0.0)
        add_world_rot(rig, "foot.R", 5.0, -6.0, 0.0)
        add_world_rot(rig, "foot.L", 4.0, -4.0, 0.0)

    elif variant == "r6_twist":
        # Silhouette B: quiet contrapposto axial twist + uneven knee/foot loading.
        # Ribcage turns ~10 deg quietly toward room/chest while left scapula anchors against wall.
        add_world_rot(rig, "spine05", 1.0, -0.5, 2.2)
        add_world_rot(rig, "spine04", 1.0, -0.8, 2.8)
        add_world_rot(rig, "spine03", 0.8, -0.8, 2.8)
        add_world_rot(rig, "spine02", 0.5, -0.5, 2.2)

        # Quiet counter-turn of head toward chest/viewer
        add_world_rot(rig, "neck01", 1.5, -1.0, -1.5)
        add_world_rot(rig, "head", 2.0, -1.5, -3.5)

        # Asymmetric gravity shoulders keeping BOTH hands cleanly outside the pleated wrap
        add_world_rot(rig, "clavicle.R", 1.0, -2.0, 0.0)
        add_world_rot(rig, "upperarm01.R", 2.5, 4.0, 0.0)
        add_world_rot(rig, "clavicle.L", -1.5, -1.0, 0.0)
        add_world_rot(rig, "upperarm01.L", 1.5, -3.0, 0.0)

        # Uneven knee/foot loading:
        # Right leg braced weight-bearing on grounded heel; left leg softly bent/unloaded forward
        add_world_rot(rig, "upperleg01.R", -1.5, -1.0, 0.0)
        add_world_rot(rig, "lowerleg01.R", 2.0, 0.0, 0.0)
        add_world_rot(rig, "upperleg01.L", -9.5, 2.0, 5.0)
        add_world_rot(rig, "lowerleg01.L", 11.5, 0.0, 0.0)
        add_world_rot(rig, "foot.R", 4.0, -5.0, 0.0)
        add_world_rot(rig, "foot.L", 1.0, 3.0, 6.0)
    else:
        raise ValueError(f"Unknown variant: {variant}")

    bpy.context.view_layer.update()
    bpy.ops.object.mode_set(mode="OBJECT")


def load_room_bvh_gltf_space() -> BVHTree:
    existing = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=str(ROOM_GLB))
    imported = [o for o in bpy.data.objects if o not in existing]
    verts_world: list[Vector] = []
    tris_world: list[tuple[int, int, int]] = []
    depsgraph = bpy.context.evaluated_depsgraph_get()
    for obj in imported:
        if obj.type != "MESH":
            continue
        ev = obj.evaluated_get(depsgraph)
        me = ev.to_mesh()
        me.calc_loop_triangles()
        mw = M_GLTF_FROM_BLENDER @ obj.matrix_world
        base = len(verts_world)
        for v in me.vertices:
            verts_world.append(mw @ v.co)
        for lt in me.loop_triangles:
            tris_world.append((base + lt.vertices[0], base + lt.vertices[1], base + lt.vertices[2]))
        ev.to_mesh_clear()
    for obj in imported:
        bpy.data.objects.remove(obj, do_unlink=True)
    return BVHTree.FromPolygons(verts_world, tris_world)


def wheel_clearance_m(world_pts: list[Vector]) -> float:
    c = math.cos(-WHEEL_TILT_X)
    s = math.sin(-WHEEL_TILT_X)
    best = 1e9
    for p in world_pts:
        rx = p.x - WHEEL_CENTER.x
        ry = p.y - WHEEL_CENTER.y
        rz = p.z - WHEEL_CENTER.z
        ly = c * ry - s * rz
        lz = s * ry + c * rz
        d = math.sqrt((math.hypot(rx, ly) - WHEEL_MAJOR_R) ** 2 + lz * lz) - WHEEL_TUBE_R
        if d < best:
            best = d
    return best


def solve_world_pose_and_verify(
    statue: bpy.types.Object,
    room_bvh: BVHTree,
    target_rot: tuple[float, float, float],
    target_x: float,
) -> tuple[Matrix, dict]:
    me = statue.data
    me.calc_loop_triangles()
    local_gltf_pts = [M_GLTF_FROM_BLENDER @ v.co for v in me.vertices]
    tris = [(lt.vertices[0], lt.vertices[1], lt.vertices[2]) for lt in me.loop_triangles]

    rx, ry, rz = target_rot
    R = Euler((rx, ry, rz), "XYZ").to_matrix().to_4x4()
    rot_pts = [R @ p for p in local_gltf_pts]

    min_y = min(p.y for p in rot_pts)
    min_z = min(p.z for p in rot_pts)
    ty = (FLOOR_Y + 0.00008) - min_y
    tz = (WALL_Z + 0.00008) - min_z
    tx = target_x

    for _ in range(50):
        t_vec = Vector((tx, ty, tz))
        w_pts = [p + t_vec for p in rot_pts]
        if wheel_clearance_m(w_pts) >= 0.038:
            break
        tx += 0.005

    overlaps = -1
    for _ in range(30):
        t_vec = Vector((tx, ty, tz))
        w_pts = [p + t_vec for p in rot_pts]
        statue_bvh = BVHTree.FromPolygons(w_pts, tris)
        overlaps = len(statue_bvh.overlap(room_bvh))
        if overlaps == 0:
            break
        tz += 0.0002
        ty += 0.0002

    world_mat = euler_xyz_mat4(rx, ry, rz, Vector((tx, ty, tz)))
    w_pts = [world_mat @ p for p in local_gltf_pts]

    floor_gaps = [p.y - FLOOR_Y for p in w_pts]
    wall_gaps = [p.z - WALL_Z for p in w_pts]
    crown_wall_gaps = [w_pts[i].z - WALL_Z for i, lp in enumerate(local_gltf_pts) if lp.y >= 1.38]
    upper_back_wall_gaps = [w_pts[i].z - WALL_Z for i, lp in enumerate(local_gltf_pts) if 1.00 <= lp.y < 1.38]
    shoulder_max_y = max(w_pts[i].y for i, lp in enumerate(local_gltf_pts) if 1.05 <= lp.y <= 1.28)
    pelvis_center_z = sum(w_pts[i].z for i, lp in enumerate(local_gltf_pts) if 0.72 <= lp.y <= 0.88) / max(
        1, sum(1 for lp in local_gltf_pts if 0.72 <= lp.y <= 0.88)
    )
    crown_top_y = max(p.y for p in w_pts)

    metrics = {
        "world_rot_xyz_rad": [round(rx, 4), round(ry, 4), round(rz, 4)],
        "world_rot_xyz_deg": [round(math.degrees(rx), 2), round(math.degrees(ry), 2), round(math.degrees(rz), 2)],
        "world_translation_m": [round(tx, 5), round(ty, 5), round(tz, 5)],
        "triangles": len(tris),
        "vertices": len(w_pts),
        "bvh_shell_overlaps": overlaps,
        "floor_gap_mm": round(min(floor_gaps) * 1000.0, 3),
        "floor_verts_le_3mm": sum(1 for g in floor_gaps if g <= 0.003),
        "wall_gap_mm": round(min(wall_gaps) * 1000.0, 3),
        "wall_verts_le_3mm": sum(1 for g in wall_gaps if g <= 0.003),
        "upper_back_wall_gap_mm": round(min(upper_back_wall_gaps) * 1000.0, 3) if upper_back_wall_gaps else None,
        "crown_wall_gap_cm": round(min(crown_wall_gaps) * 100.0, 3) if crown_wall_gaps else None,
        "wheel_clearance_cm": round(wheel_clearance_m(w_pts) * 100.0, 3),
        "shoulder_world_y_m": round(shoulder_max_y, 4),
        "pelvis_world_z_m": round(pelvis_center_z, 4),
        "crown_top_world_y_m": round(crown_top_y, 4),
    }
    return world_mat, metrics


def bake_compatible_and_export(statue: bpy.types.Object, world_mat: Matrix, out_path: Path) -> dict:
    m_loader = euler_xyz_mat4(*LOADER_ROT_XYZ, LOADER_FOOT_PIVOT)
    m_delta_gltf = m_loader.inverted() @ world_mat
    m_delta_blender = M_BLENDER_FROM_GLTF @ m_delta_gltf @ M_GLTF_FROM_BLENDER

    for v in statue.data.vertices:
        v.co = m_delta_blender @ v.co
    statue.data.update()

    r4.set_active_only(statue)
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.mesh.normals_make_consistent(inside=False)
    bpy.ops.object.mode_set(mode="OBJECT")

    out_path.parent.mkdir(parents=True, exist_ok=True)
    bpy.ops.export_scene.gltf(
        filepath=str(out_path),
        export_format="GLB",
        use_selection=True,
        export_apply=True,
        export_yup=True,
        export_normals=True,
        export_texcoords=True,
        export_vertex_color="ACTIVE",
        export_all_vertex_colors=True,
        export_materials="EXPORT",
    )
    raw = out_path.read_bytes()
    return {
        "file": str(out_path.relative_to(REPO_ROOT)),
        "bytes": len(raw),
        "sha256": hashlib.sha256(raw).hexdigest(),
    }


def build_variant(variant: str, target_rot: tuple[float, float, float], target_x: float) -> dict:
    r4.clear_scene()
    basemesh, rig, lm = build_rigged_r4_base()

    # Build crown, beard, and seamless R4 robe BEFORE culling under-robe faces (so donor weights are complete!)
    crown = r4.build_hand_forged_sun_crown(basemesh, lm)
    beard = r4.build_royal_false_beard(basemesh, lm)
    robe = r4.build_gravity_draped_robe_and_collar(basemesh, lm)

    bind_rigid_to_bone(crown, "head")
    bind_rigid_to_bone(beard, "head")
    transfer_body_weights_to_robe(robe, basemesh)

    # Now cull hidden under-robe faces on basemesh
    r4.cull_hidden_under_robe_faces(basemesh, lm)

    # Attach armature modifier to all 4 parts, pose the rig, apply modifiers cleanly!
    for part in (basemesh, crown, beard, robe):
        mod = part.modifiers.new("R6Armature", "ARMATURE")
        mod.object = rig
        mod.use_vertex_groups = True

    apply_r6_silhouette_pose(rig, variant)

    for part in (basemesh, crown, beard, robe):
        r4.set_active_only(part)
        bpy.ops.object.modifier_apply(modifier="R6Armature")

    bpy.data.objects.remove(rig, do_unlink=True)

    clay_mat = r4.create_clay_material()
    statue = r4.join_and_finalize([basemesh, crown, beard, robe], clay_mat)
    statue.name = f"treasury_fallen_figure_{variant}"

    room_bvh = load_room_bvh_gltf_space()
    world_mat, metrics = solve_world_pose_and_verify(statue, room_bvh, target_rot, target_x)

    out_glb = TRIALS_DIR / f"treasury_fallen_figure_{variant}_film.glb"
    file_info = bake_compatible_and_export(statue, world_mat, out_glb)
    metrics.update(file_info)
    metrics["variant"] = variant
    print(f"[R6] {variant}: {json.dumps(metrics)}")
    return metrics


def main() -> None:
    TRIALS_DIR.mkdir(parents=True, exist_ok=True)
    results = []
    # Silhouette A: shoulder/back lower against wall, pelvis slipped farther out (+Z/+X)
    results.append(build_variant("r6_slump", target_rot=(-0.330, -0.10, 0.480), target_x=9.90))
    # Silhouette B: quiet axial contrapposto twist + uneven knee/foot loading
    results.append(build_variant("r6_twist", target_rot=(-0.295, -0.06, 0.440), target_x=9.86))

    out_json = TRIALS_DIR / "r6_film_silhouettes_metrics.json"
    out_json.write_text(json.dumps(results, indent=2), encoding="utf-8")
    print(f"[R6] Wrote {out_json}")


if __name__ == "__main__":
    main()
