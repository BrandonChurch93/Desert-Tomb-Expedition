"""Build R8 Treasury Fallen Figure silhouettes with EXACT Three.js intrinsic XYZ Euler loader bake.

Fixes the R6 Blender-extrinsic vs Three.js-intrinsic XYZ Euler inversion mismatch:
- Three.js `root.rotation.order = 'XYZ'; root.rotation.set(rx, ry, rz)` evaluates
  `R_three = Rx(rx) @ Ry(ry) @ Rz(rz)`.
- Blender `Euler((rx, ry, rz), 'XYZ')` evaluates extrinsic `Rz(rz) @ Ry(ry) @ Rx(rx)`.
- Using `three_euler_xyz_mat4(rx, ry, rz, t) = T(t) @ Rx(rx) @ Ry(ry) @ Rz(rz)` guarantees
  0.000 mm discrepancy between Blender BVH solve and live Three.js `attachTreasuryFallenFigure`.

Builds two independent weight-bearing film variants (leaving R4/R5/R6 untouched):
1. `r8_slump`: promoted R6 lowered-shoulder pose rebaked with exact Three.js intrinsic XYZ.
2. `r8_grounded`: independent less-tilted weight-bearing stance (+19.5 deg roll instead of +27.5 deg)
   with lowered shoulder against the north wall and grounded/near-grounded left foot so neither foot
   looks suspended in mid-air.

Usage:
  .tools/blender-4.5.17-linux-x64/blender --background --python \
      pipeline/blender/treasury/build_treasury_figure_r8.py
"""

from __future__ import annotations

import hashlib
import json
import math
import sys
from pathlib import Path

import bpy
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree

SCRIPT_DIR = Path(__file__).resolve().parent
REPO_ROOT = SCRIPT_DIR.parents[2]
sys.path.insert(0, str(SCRIPT_DIR))

import build_treasury_figure_r4 as r4  # noqa: E402
import build_treasury_figure_r6 as r6  # noqa: E402

TRIALS_DIR = REPO_ROOT / "out/work/treasury_figure_r8/trials"
ROOM_GLB = REPO_ROOT / "public/assets/pillars_treasury/treasury.glb"

LOADER_FOOT_PIVOT = Vector((9.76, -3.4629, -41.8606))
LOADER_ROT_XYZ = (-0.22, -0.12, 0.32)

FLOOR_Y = -3.5000
WALL_Z = -42.2500

M_GLTF_FROM_BLENDER = Matrix((
    (1.0, 0.0, 0.0, 0.0),
    (0.0, 0.0, 1.0, 0.0),
    (0.0, -1.0, 0.0, 0.0),
    (0.0, 0.0, 0.0, 1.0),
))
M_BLENDER_FROM_GLTF = M_GLTF_FROM_BLENDER.inverted()


def three_euler_xyz_mat4(rx: float, ry: float, rz: float, t: Vector) -> Matrix:
    """Exact Three.js intrinsic 'XYZ' Euler matrix: T(t) @ Rx(rx) @ Ry(ry) @ Rz(rz)."""
    rot = (
        Matrix.Rotation(rx, 4, "X")
        @ Matrix.Rotation(ry, 4, "Y")
        @ Matrix.Rotation(rz, 4, "Z")
    )
    rot.translation = t
    return rot


def apply_r8_pose(rig: bpy.types.Object, variant: str) -> None:
    if variant == "r8_slump":
        r6.apply_r6_silhouette_pose(rig, "r6_slump")
        return

    # Independent less-tilted weight-bearing stance (`r8_grounded`):
    # Keep the lowered-shoulder slump in the upper spine/neck, relax lateral roll from +27.5 deg
    # to +19.5 deg, and extend/plant the left leg & ankle so BOTH feet rest near/on the floor.
    bpy.context.view_layer.objects.active = rig
    bpy.ops.object.mode_set(mode="POSE")

    r6.add_world_rot(rig, "spine05", 2.0, -0.8, 0.0)
    r6.add_world_rot(rig, "spine04", 2.0, -1.0, 0.0)
    r6.add_world_rot(rig, "spine03", 1.4, -0.8, 0.0)
    r6.add_world_rot(rig, "spine02", 0.8, -0.5, 0.0)

    r6.add_world_rot(rig, "neck01", 2.2, -1.0, 0.0)
    r6.add_world_rot(rig, "head", 2.8, -2.0, 0.0)

    r6.add_world_rot(rig, "clavicle.R", 1.2, -2.5, 0.0)
    r6.add_world_rot(rig, "upperarm01.R", 2.0, 3.0, 0.0)
    r6.add_world_rot(rig, "clavicle.L", -1.2, -1.5, 0.0)
    r6.add_world_rot(rig, "upperarm01.L", 2.0, -2.5, 0.0)

    # Right leg slightly flexed so the right heel settles lower while left leg reaches down to floor
    r6.add_world_rot(rig, "upperleg01.R", -7.5, -1.0, 0.0)
    r6.add_world_rot(rig, "lowerleg01.R", 11.5, 0.0, 0.0)
    r6.add_world_rot(rig, "foot.R", 4.0, -5.0, 0.0)

    # Left leg extended slightly and ankle plantarflexed to close the lifted-foot gap cleanly
    r6.add_world_rot(rig, "upperleg01.L", -2.0, 1.5, 0.0)
    r6.add_world_rot(rig, "lowerleg01.L", 2.5, 0.0, 0.0)
    r6.add_world_rot(rig, "foot.L", 8.0, 2.0, 0.0)

    bpy.context.view_layer.update()
    bpy.ops.object.mode_set(mode="OBJECT")


def solve_world_pose_intrinsic(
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
    rot_m = three_euler_xyz_mat4(rx, ry, rz, Vector((0.0, 0.0, 0.0)))
    rot_pts = [rot_m @ p for p in local_gltf_pts]

    min_y = min(p.y for p in rot_pts)
    min_z = min(p.z for p in rot_pts)

    tx = target_x
    ty = (FLOOR_Y + 0.00008) - min_y
    tz = (WALL_Z + 0.00008) - min_z

    overlaps = 0
    for _ in range(30):
        t_vec = Vector((tx, ty, tz))
        w_pts = [p + t_vec for p in rot_pts]
        statue_bvh = BVHTree.FromPolygons(w_pts, tris)
        overlaps = len(statue_bvh.overlap(room_bvh))
        if overlaps == 0:
            break
        tz += 0.0002
        ty += 0.0002

    world_mat = three_euler_xyz_mat4(rx, ry, rz, Vector((tx, ty, tz)))
    w_pts = [world_mat @ p for p in local_gltf_pts]

    floor_gaps = [p.y - FLOOR_Y for p in w_pts]
    wall_gaps = [p.z - WALL_Z for p in w_pts]
    top_y = max(p.y for p in w_pts)
    crown_top10 = [p.z - WALL_Z for p in w_pts if p.y > top_y - 0.10]
    crown_band = [w_pts[i].z - WALL_Z for i, lp in enumerate(local_gltf_pts) if lp.y >= 1.38]

    metrics = {
        "world_rot_intrinsic_xyz_rad": [round(rx, 4), round(ry, 4), round(rz, 4)],
        "world_rot_intrinsic_xyz_deg": [round(math.degrees(rx), 2), round(math.degrees(ry), 2), round(math.degrees(rz), 2)],
        "world_translation_m": [round(tx, 5), round(ty, 5), round(tz, 5)],
        "triangles": len(tris),
        "vertices": len(w_pts),
        "bvh_shell_overlaps": overlaps,
        "floor_gap_mm": round(min(floor_gaps) * 1000.0, 3),
        "floor_verts_le_3mm": sum(1 for g in floor_gaps if g <= 0.003),
        "wall_gap_mm": round(min(wall_gaps) * 1000.0, 3),
        "wall_verts_le_3mm": sum(1 for g in wall_gaps if g <= 0.003),
        "crown_band_wall_gap_cm": round(min(crown_band) * 100.0, 3) if crown_band else None,
        "crown_top10cm_wall_gap_cm": round(min(crown_top10) * 100.0, 3) if crown_top10 else None,
        "wheel_clearance_cm": round(r6.wheel_clearance_m(w_pts) * 100.0, 3),
        "crown_top_world_y_m": round(top_y, 4),
    }
    return world_mat, metrics


def bake_intrinsic_loader_and_export(statue: bpy.types.Object, world_mat: Matrix, out_path: Path) -> dict:
    """Bake using EXACT Three.js intrinsic XYZ loader matrix so M_three @ p_glb == world_mat @ p_local."""
    m_loader = three_euler_xyz_mat4(*LOADER_ROT_XYZ, LOADER_FOOT_PIVOT)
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
    basemesh, rig, lm = r6.build_rigged_r4_base()

    crown = r4.build_hand_forged_sun_crown(basemesh, lm)
    beard = r4.build_royal_false_beard(basemesh, lm)
    robe = r4.build_gravity_draped_robe_and_collar(basemesh, lm)

    r6.bind_rigid_to_bone(crown, "head")
    r6.bind_rigid_to_bone(beard, "head")
    r6.transfer_body_weights_to_robe(robe, basemesh)
    r4.cull_hidden_under_robe_faces(basemesh, lm)

    for part in (basemesh, crown, beard, robe):
        mod = part.modifiers.new("R8Armature", "ARMATURE")
        mod.object = rig
        mod.use_vertex_groups = True

    apply_r8_pose(rig, variant)

    for part in (basemesh, crown, beard, robe):
        r4.set_active_only(part)
        bpy.ops.object.modifier_apply(modifier="R8Armature")

    bpy.data.objects.remove(rig, do_unlink=True)

    clay_mat = r4.create_clay_material()
    statue = r4.join_and_finalize([basemesh, crown, beard, robe], clay_mat)
    statue.name = f"treasury_fallen_figure_{variant}"

    room_bvh = r6.load_room_bvh_gltf_space()
    world_mat, metrics = solve_world_pose_intrinsic(statue, room_bvh, target_rot, target_x)

    out_glb = TRIALS_DIR / f"treasury_fallen_figure_{variant}_film.glb"
    file_info = bake_intrinsic_loader_and_export(statue, world_mat, out_glb)
    metrics.update(file_info)
    metrics["variant"] = variant
    print(f"[R8] {variant}: {json.dumps(metrics)}")
    return metrics


def main() -> None:
    TRIALS_DIR.mkdir(parents=True, exist_ok=True)
    results = [
        # Variant A: promoted R6 lowered-shoulder pose with exact Three.js intrinsic XYZ rebake
        build_variant("r8_slump", target_rot=(-0.330, -0.10, 0.480), target_x=9.90),
        # Variant B: independent less-tilted weight-bearing stance (+19.5 deg roll) grounding the lifted foot
        build_variant("r8_grounded", target_rot=(-0.320, -0.09, 0.340), target_x=9.82),
    ]
    out_json = TRIALS_DIR / "r8_film_metrics.json"
    out_json.write_text(json.dumps(results, indent=2), encoding="utf-8")


if __name__ == "__main__":
    main()
