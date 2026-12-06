"""Build Round 6 weight-bearing fallen gold treasury figure silhouettes from pinned CC0 MPFB v2.0.18.

Preserves R4 full-detail film (treasury_fallen_figure.glb) and R5 rough (treasury_fallen_figure_rough.glb)
completely untouched on their respective branches. Tests two distinct weight-bearing silhouettes:
  1. r6_slump: shoulder/back lower against the north carved wall, pelvis slipped farther out into
     the room (+Z/+X), soft lumbar curve & bilateral knee settle, grounded heels.
  2. r6_twist: quiet contrapposto axial twist (ribcage turned gently toward room/chest while left
     scapula anchors on wall) + uneven knee/foot loading (right leg braced on grounded heel,
     left knee softly bent/unloaded).

Both silhouettes are solved against the ACTUAL `public/assets/pillars_treasury/treasury.glb` shell
(exact BVH triangle overlap == 0, upper-back/shoulder flush on north wall, grounded heel on floor,
crown clear of wall, unmoved bronze wheel clear) and exported in R4/R5-loader-compatible local
coordinates so they drop directly into the unmodified room with zero code changes.

Provenance:
- Base human mesh & default rig: MPFB v2.0.18 (mpfb2-v2.0.18.tar.gz,
  sha256 2909fdf3de140d7ba13b024f3316e8c9862b312d80b39469dfeaba25af30d1c8),
  CC0 1.0 assets, zero external MakeHuman asset packs.

Usage:
  .tools/blender-4.5.17-linux-x64/blender --background --python \
      pipeline/blender/treasury/build_treasury_figure_r6.py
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

# glTF Y-up <-> Blender Z-up conversions:
# glTF_from_Blender: (x, y, z)_B -> (x, z, -y)_G
M_GLTF_FROM_BLENDER = Matrix((
    (1.0, 0.0, 0.0, 0.0),
    (0.0, 0.0, 1.0, 0.0),
    (0.0, -1.0, 0.0, 0.0),
    (0.0, 0.0, 0.0, 1.0),
))
M_BLENDER_FROM_GLTF = M_GLTF_FROM_BLENDER.inverted()


def euler_xyz_mat4(rx: float, ry: float, rz: float, t: Vector) -> Matrix:
    """Three.js Euler('XYZ') matrix R = Rx @ Ry @ Rz with translation t."""
    m = Euler((rx, ry, rz), "XYZ").to_matrix().to_4x4()
    m.translation = t
    return m


def rot_bone_world(rig: bpy.types.Object, name: str, wx_deg: float, wy_deg: float, wz_deg: float) -> None:
    """Apply a clean world-axis Euler rotation delta (degrees) to a pose bone."""
    pb = rig.pose.bones.get(name)
    if pb is None:
        return
    b_rot = pb.bone.matrix_local.to_3x3()
    w_delta = Euler((math.radians(wx_deg), math.radians(wy_deg), math.radians(wz_deg)), "XYZ").to_matrix()
    local_delta = b_rot.inverted() @ w_delta @ b_rot
    pb.rotation_mode = "XYZ"
    pb.rotation_euler = local_delta.to_euler("XYZ")


def create_and_pose_mpfb_variant(variant: str) -> tuple[bpy.types.Object, dict[str, tuple[float, float, float]]]:
    """Build CC0 MPFB v2.0.18 male royal base in one of two weight-bearing silhouettes."""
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

    r4.set_active_only(rig)
    bpy.ops.object.mode_set(mode="POSE")

    def rot_local(name: str, rx_deg: float, ry_deg: float, rz_deg: float) -> None:
        pb = rig.pose.bones.get(name)
        if pb is None:
            return
        pb.rotation_mode = "XYZ"
        pb.rotation_euler = Euler(
            (math.radians(rx_deg), math.radians(ry_deg), math.radians(rz_deg)),
            "XYZ",
        )

    if variant == "r6_slump":
        # Silhouette A: lower shoulder/back against wall + pelvis slipped farther out.
        # Subtle, sculptural lumbar ease (+4 deg total) so the belt-to-torso join stays seamless
        # while the deeper diagonal lean (~27.5 deg roll, ~19 deg back pitch) settles the shoulder
        # noticeably lower against the wall and slips the pelvis/heels farther out into the room.
        rot_bone_world(rig, "spine05", 1.5, -0.5, 0.0)
        rot_bone_world(rig, "spine04", 1.5, -1.0, 0.0)
        rot_bone_world(rig, "spine03", 1.0, -0.8, 0.0)
        rot_bone_world(rig, "spine02", 0.5, -0.5, 0.0)

        # Calm resting head/neck nod so upper back / left scapula takes flush wall contact
        rot_local("neck01", 6.0, 0.0, 0.0)
        rot_local("head", 8.0, 0.0, -2.5)

        # Gravity-heavy shoulders & arms, cleanly OUTSIDE the pleated hip/wrap (full hands visible!)
        rot_local("clavicle.R", 1.5, 0.0, 8.5)
        rot_local("upperarm01.R", 2.0, 5.0, 35.0)
        rot_local("lowerarm01.R", -14.0, -7.0, 5.0)
        rot_local("wrist.R", -9.0, -9.0, 12.0)

        rot_local("clavicle.L", -1.5, 0.0, -5.5)
        rot_local("upperarm01.L", 8.0, -6.0, -40.0)
        rot_local("lowerarm01.L", -20.0, 12.0, -4.0)
        rot_local("wrist.L", -6.0, 14.0, -9.0)

        # Subtle bilateral knee ease so pelvis settles naturally and weight loads grounded heels
        rot_bone_world(rig, "upperleg01.R", -3.5, -1.0, -1.5)
        rot_bone_world(rig, "lowerleg01.R", 4.0, 0.0, 0.0)
        rot_bone_world(rig, "upperleg01.L", -3.0, 1.0, 1.5)
        rot_bone_world(rig, "lowerleg01.L", 3.5, 0.0, 0.0)

        # Planted grounded heel under deeper ~27.5 deg roll / ~19 deg back pitch
        rot_local("foot.R", 18.0, -9.0, -26.0)
        rot_local("foot.L", 14.0, 5.0, -16.0)

    elif variant == "r6_twist":
        # Silhouette B: quiet axial contrapposto twist + uneven knee/foot loading.
        # Ribcage turns gently (~9 deg) toward room/chest while left scapula anchors against wall,
        # keeping belt-to-torso geometry continuous and sculptural.
        rot_bone_world(rig, "spine05", 0.8, -0.4, 2.0)
        rot_bone_world(rig, "spine04", 0.8, -0.8, 2.5)
        rot_bone_world(rig, "spine03", 0.6, -0.8, 2.5)
        rot_bone_world(rig, "spine02", 0.4, -0.5, 2.0)

        # Subtle counter-turn of head toward chest/viewer + natural forward nod
        rot_local("neck01", 6.0, -1.5, 0.0)
        rot_local("head", 8.0, -4.0, -2.0)

        # Asymmetric gravity-weighted shoulders & arms following quiet twist (hands cleanly outside wrap!)
        rot_local("clavicle.R", 1.5, 0.0, 8.0)
        rot_local("upperarm01.R", 3.5, 6.0, 36.0)
        rot_local("lowerarm01.R", -15.0, -8.0, 6.0)
        rot_local("wrist.R", -10.0, -9.0, 12.0)

        rot_local("clavicle.L", -1.5, 0.0, -5.0)
        rot_local("upperarm01.L", 8.5, -6.5, -41.0)
        rot_local("lowerarm01.L", -21.0, 12.0, -4.0)
        rot_local("wrist.L", -6.0, 14.0, -9.0)

        # Uneven knee/foot loading:
        # Right leg braced weight-bearing on grounded heel; left leg softly bent/unloaded
        rot_bone_world(rig, "upperleg01.R", -1.5, -0.8, -1.0)
        rot_bone_world(rig, "lowerleg01.R", 2.0, 0.0, 0.0)
        rot_bone_world(rig, "upperleg01.L", -6.5, 1.5, 4.0)
        rot_bone_world(rig, "lowerleg01.L", 7.5, 0.0, 0.0)

        # Right heel firmly grounded; left foot relaxed slightly forward & turned gently outward
        rot_local("foot.R", 16.0, -9.0, -24.0)
        rot_local("foot.L", 10.0, 6.0, -11.0)
    else:
        raise ValueError(f"Unknown variant: {variant}")

    # Relaxed, subtly asymmetric articulated fingers (preserved from R4)
    for side, spread in (("R", 0.85), ("L", 1.05)):
        s = 1.0 if side == "L" else -1.0
        rot_local(f"finger1-1.{side}", 11.0 * spread, 6.0 * s, -6.0 * s)
        rot_local(f"finger1-2.{side}", 9.0 * spread, 0.0, 0.0)
        rot_local(f"finger1-3.{side}", 7.0 * spread, 0.0, 0.0)
        for fi, c1, c2, c3 in (
            (2, 9.0, 11.0, 7.0),
            (3, 12.0, 13.0, 9.0),
            (4, 15.0, 15.0, 11.0),
            (5, 18.0, 17.0, 13.0),
        ):
            rot_local(f"finger{fi}-1.{side}", c1 * spread, 0.0, 0.0)
            rot_local(f"finger{fi}-2.{side}", c2 * spread, 0.0, 0.0)
            rot_local(f"finger{fi}-3.{side}", c3 * spread, 0.0, 0.0)

    bpy.context.view_layer.update()

    landmarks: dict[str, tuple[float, float, float]] = {}
    for bn in (
        "head",
        "neck01",
        "clavicle.L",
        "clavicle.R",
        "upperarm01.L",
        "upperarm01.R",
        "lowerarm01.L",
        "lowerarm01.R",
        "wrist.L",
        "wrist.R",
        "finger2-3.L",
        "finger2-3.R",
        "finger3-3.L",
        "finger3-3.R",
        "finger4-3.L",
        "finger4-3.R",
        "foot.L",
        "foot.R",
    ):
        pb = rig.pose.bones.get(bn)
        if pb:
            h = rig.matrix_world @ pb.head
            t = rig.matrix_world @ pb.tail
            landmarks[f"{bn}_head"] = (h.x, h.y, h.z)
            landmarks[f"{bn}_tail"] = (t.x, t.y, t.z)

    bpy.ops.object.mode_set(mode="OBJECT")
    r4.set_active_only(basemesh)
    if basemesh.data.shape_keys:
        bpy.ops.object.shape_key_remove(all=True, apply_mix=True)

    for mod in list(basemesh.modifiers):
        if mod.type == "ARMATURE":
            bpy.ops.object.modifier_apply(modifier=mod.name)
    for mod in list(basemesh.modifiers):
        if mod.type == "MASK":
            bpy.ops.object.modifier_apply(modifier=mod.name)
        else:
            basemesh.modifiers.remove(mod)

    basemesh.parent = None
    bpy.data.objects.remove(rig, do_unlink=True)
    for obj in list(bpy.data.objects):
        if obj != basemesh:
            bpy.data.objects.remove(obj, do_unlink=True)

    verts = basemesh.data.vertices
    min_z = min(v.co.z for v in verts)
    max_z = max(v.co.z for v in verts)
    head_xs = [v.co.x for v in verts if v.co.z > min_z + 0.85 * (max_z - min_z)]
    mid_x = 0.5 * (min(head_xs) + max(head_xs))

    body_h = max_z - min_z
    target_body_h = r4.TARGET_STATURE_M - r4.CROWN_HEIGHT_ABOVE_HEAD_M
    scale_f = target_body_h / body_h

    for v in verts:
        v.co.x = (v.co.x - mid_x) * scale_f
        v.co.y = v.co.y * scale_f
        v.co.z = (v.co.z - min_z) * scale_f
    basemesh.data.update()

    scaled_landmarks: dict[str, tuple[float, float, float]] = {}
    for k, (lx, ly, lz) in landmarks.items():
        scaled_landmarks[k] = (
            (lx - mid_x) * scale_f,
            ly * scale_f,
            (lz - min_z) * scale_f,
        )

    head_verts = [v.co for v in verts if v.co.z > target_body_h * 0.84]
    head_top_z = max(v.z for v in head_verts)
    head_front_y = min(v.y for v in head_verts)
    head_back_y = max(v.y for v in head_verts)
    head_cx = 0.5 * (min(v.x for v in head_verts) + max(v.x for v in head_verts))
    head_half_x = 0.5 * (max(v.x for v in head_verts) - min(v.x for v in head_verts))
    scaled_landmarks["head_center"] = (head_cx, 0.5 * (head_front_y + head_back_y), head_top_z)
    scaled_landmarks["head_bounds"] = (head_half_x, 0.5 * (head_front_y + head_back_y), head_top_z)

    # Sculpted eyeballs tucked behind MPFB eyelids
    bm_eyes = bmesh.new()
    bm_eyes.from_mesh(basemesh.data)
    eye_z = head_top_z - 0.095
    eye_y = head_front_y + 0.044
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

    return basemesh, scaled_landmarks


def load_room_bvh_gltf_space() -> BVHTree:
    """Import actual public/assets/pillars_treasury/treasury.glb and build a BVHTree in glTF Y-up world space."""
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
    """Solve exact world-space placement on actual treasury.glb floor & wall with 0 BVH overlaps."""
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

    # Ensure clean positive wheel clearance (>= 3.5 cm) without ever moving the wheel
    for _ in range(40):
        t_vec = Vector((tx, ty, tz))
        w_pts = [p + t_vec for p in rot_pts]
        wc = wheel_clearance_m(w_pts)
        if wc >= 0.036:
            break
        tx += 0.005

    # Verify exact BVH shell overlaps against actual treasury.glb; nudge by 0.1 mm if grazing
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
    """Bake p_glb = inv(M_loader) @ M_world so the GLB drops directly into unmodified R4/R5 loader."""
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
    basemesh, lm = create_and_pose_mpfb_variant(variant)
    r4.cull_hidden_under_robe_faces(basemesh, lm)
    crown = r4.build_hand_forged_sun_crown(basemesh, lm)
    beard = r4.build_royal_false_beard(basemesh, lm)
    robe = r4.build_gravity_draped_robe_and_collar(basemesh, lm)

    clay_mat = r4.create_clay_material()
    clearances = r4.measure_clearances(basemesh, robe, lm)
    statue = r4.join_and_finalize([basemesh, crown, beard, robe], clay_mat)
    statue.name = f"treasury_fallen_figure_{variant}"

    room_bvh = load_room_bvh_gltf_space()
    world_mat, metrics = solve_world_pose_and_verify(statue, room_bvh, target_rot, target_x)
    metrics["hand_robe_clearances_m"] = {k: round(v, 4) for k, v in clearances.items()}

    out_glb = TRIALS_DIR / f"treasury_fallen_figure_{variant}_film.glb"
    file_info = bake_compatible_and_export(statue, world_mat, out_glb)
    metrics.update(file_info)
    metrics["variant"] = variant
    print(f"[R6] {variant}: {json.dumps(metrics)}")
    return metrics


def main() -> None:
    TRIALS_DIR.mkdir(parents=True, exist_ok=True)
    results = []
    # Silhouette A: shoulder/back lower against wall, pelvis slipped farther out into room (+Z/+X)
    results.append(build_variant("r6_slump", target_rot=(-0.330, -0.10, 0.480), target_x=9.90))
    # Silhouette B: quiet axial twist + uneven knee/foot loading (braced right heel, relaxed left knee)
    results.append(build_variant("r6_twist", target_rot=(-0.295, -0.06, 0.440), target_x=9.86))

    out_json = TRIALS_DIR / "r6_film_silhouettes_metrics.json"
    out_json.write_text(json.dumps(results, indent=2), encoding="utf-8")
    print(f"[R6] Wrote {out_json}")


if __name__ == "__main__":
    main()
