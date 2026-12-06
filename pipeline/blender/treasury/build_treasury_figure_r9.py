"""Build Round 9 Treasury Fallen Figure (`r9_collapsed`) — film + protected rough_13k.

One independent anatomical change on top of `r8_grounded`:
- Moves weight through the hips, bent knees, slumped spine, and wall-braced supporting
  shoulder so the figure reads as collapsed under its own weight (following the S05 large
  silhouette) rather than an upright statue tilted rigidly against the north wall.
- Preserves exact Three.js intrinsic XYZ Euler loader bake (0.000 mm live-loader match),
  0 BVH shell overlaps, sole/robe contact, crown-wheel clearance, and protected toes/collar/
  face/wall-bearing rough reduction (~13,000 tris).

Usage:
  .tools/blender-4.5.17-linux-x64/blender --background --python \
      pipeline/blender/treasury/build_treasury_figure_r9.py
"""

from __future__ import annotations

import hashlib
import json
import math
import sys
from pathlib import Path

import bpy
from mathutils import Euler, Matrix, Vector
from mathutils.bvhtree import BVHTree

SCRIPT_DIR = Path(__file__).resolve().parent
REPO_ROOT = SCRIPT_DIR.parents[2]
sys.path.insert(0, str(SCRIPT_DIR))

import build_treasury_figure_r4 as r4  # noqa: E402
import build_treasury_figure_r6 as r6  # noqa: E402
from build_treasury_figure_r8 import (  # noqa: E402
    FLOOR_Y,
    LOADER_FOOT_PIVOT,
    LOADER_ROT_XYZ,
    M_BLENDER_FROM_GLTF,
    M_GLTF_FROM_BLENDER,
    WALL_Z,
    bake_intrinsic_loader_and_export,
    solve_world_pose_intrinsic,
    three_euler_xyz_mat4,
)

TRIALS_DIR = REPO_ROOT / "out/work/treasury_figure_r9/trials"
BASE_ROOM_TRIS = 17951
UNIT_MAX_TRIS = 35000
TARGET_ROUGH_TRIS = 13000


def apply_r9_collapsed_pose(rig: bpy.types.Object) -> None:
    """Apply anatomically coherent weight-collapsed pose through hips, knees, spine, and supporting shoulder."""
    r4.set_active_only(rig)
    bpy.ops.object.mode_set(mode="POSE")
    for pb in rig.pose.bones:
        pb.rotation_mode = "XYZ"
        pb.rotation_euler = Euler((0.0, 0.0, 0.0), "XYZ")

    # 1. Spine slump & lateral weight collapse into the wall-braced supporting (right) shoulder:
    #    Moderate forward curve (+10.5 deg total) keeps the supporting upper back & shoulder pinned
    #    solidly into the north wall while the ribcage and waist settle sideways (-10.5 deg) into the collapse.
    r6.add_world_rot(rig, "spine05", 2.5, -3.0, 2.5)
    r6.add_world_rot(rig, "spine04", 3.0, -3.2, 3.0)
    r6.add_world_rot(rig, "spine03", 2.5, -2.2, 2.0)
    r6.add_world_rot(rig, "spine02", 1.5, -1.3, 1.0)
    r6.add_world_rot(rig, "spine01", 1.0, -0.8, 0.5)

    # 2. Heavy head/neck settle (tired slump, crown tilted cleanly clear of north wall)
    r6.add_world_rot(rig, "neck01", 3.0, -2.0, -2.0)
    r6.add_world_rot(rig, "head", 3.5, -3.0, -3.5)

    # 3. Supporting right shoulder (wheel side) braced under wall load; uphill left shoulder drops softly.
    #    Keep clavicle/upperarm deltas seated cleanly inside the robe sleeve caps (zero sleeve-wing gap)
    #    while elbows hang heavy with gravity.
    r6.add_world_rot(rig, "clavicle.R", -1.2, -2.0, -1.0)
    r6.add_world_rot(rig, "upperarm01.R", 2.5, 4.5, 0.0)
    r6.add_world_rot(rig, "lowerarm01.R", -6.0, 2.5, 0.0)

    r6.add_world_rot(rig, "clavicle.L", 2.0, -2.5, 1.5)
    r6.add_world_rot(rig, "upperarm01.L", 3.5, -4.5, 0.0)
    r6.add_world_rot(rig, "lowerarm01.L", -7.5, -2.5, 0.0)

    # 4. Hips & knees: genuine bilateral knee bend with asymmetric weight transfer so pelvis drops
    #    forward/down and BOTH feet plant solidly on the floor.
    #    Right (downhill/wheel-side) leg: braced weight-bearing bend.
    r6.add_world_rot(rig, "upperleg01.R", -18.0, -2.5, -2.5)
    r6.add_world_rot(rig, "lowerleg01.R", 22.0, 0.0, 0.0)
    r6.add_world_rot(rig, "foot.R", -2.5, -6.5, 0.0)

    #    Left (uphill/chest-side) leg: deeper knee buckle forward, ankle plantarflexed to meet the floor.
    r6.add_world_rot(rig, "upperleg01.L", -23.0, 3.5, 4.5)
    r6.add_world_rot(rig, "lowerleg01.L", 27.0, 0.0, 0.0)
    r6.add_world_rot(rig, "foot.L", 4.5, -3.5, 0.0)

    bpy.context.view_layer.update()
    bpy.ops.object.mode_set(mode="OBJECT")


def build_r9_film(room_bvh: BVHTree) -> dict:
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
        mod = part.modifiers.new("R9Armature", "ARMATURE")
        mod.object = rig
        mod.use_vertex_groups = True

    apply_r9_collapsed_pose(rig)

    for part in (basemesh, crown, beard, robe):
        r4.set_active_only(part)
        bpy.ops.object.modifier_apply(modifier="R9Armature")

    bpy.data.objects.remove(rig, do_unlink=True)

    clay_mat = r4.create_clay_material()
    statue = r4.join_and_finalize([basemesh, crown, beard, robe], clay_mat)
    statue.name = "treasury_fallen_figure_r9_collapsed"

    # S05-matched diagonal (+19.5 deg roll) combined with internal spine/hip/knee collapse;
    # back-pitch (-19.5 deg) anchors supporting right shoulder & upper back solidly against north wall.
    target_rot = (-0.34, -0.09, 0.34)
    target_x = 9.82

    m_world_gltf, metrics = solve_world_pose_intrinsic(statue, room_bvh, target_rot, target_x)
    out_path = TRIALS_DIR / "treasury_fallen_figure_r9_collapsed_film.glb"
    exp = bake_intrinsic_loader_and_export(statue, m_world_gltf, out_path)
    metrics.update(exp)
    metrics["variant"] = "r9_collapsed_film"
    print(f"[R9-FILM] {json.dumps(metrics)}")
    return metrics


def build_r9_rough(room_bvh: BVHTree) -> dict:
    r4.clear_scene()
    film_src = TRIALS_DIR / "treasury_fallen_figure_r9_collapsed_film.glb"
    rough_out = TRIALS_DIR / "treasury_fallen_figure_r9_collapsed_rough_13k.glb"

    bpy.ops.import_scene.gltf(filepath=str(film_src))
    meshes = [o for o in bpy.data.objects if o.type == "MESH"]
    assert len(meshes) == 1, f"Expected 1 mesh, got {len(meshes)}"
    obj = meshes[0]
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)

    m_loader = three_euler_xyz_mat4(*LOADER_ROT_XYZ, LOADER_FOOT_PIVOT)
    mw = m_loader @ M_GLTF_FROM_BLENDER @ obj.matrix_world
    me = obj.data
    me.calc_loop_triangles()
    src_tris = len(me.loop_triangles)

    vg = obj.vertex_groups.new(name="r9_protect")
    for v in me.vertices:
        wp = mw @ v.co
        w = 0.0
        # 1. Hard-lock BOTH feet & all toes (up to 24 cm above floor)
        if wp.y - FLOOR_Y <= 0.24:
            w = max(w, 1.0)
        # 2. Hard-lock upper-back / supporting-shoulder wall bearing patch (within 8 cm of north wall)
        if wp.z - WALL_Z <= 0.080:
            w = max(w, 1.0)
        # 3. Soft-protect head, face, beard, crown rays (y >= -2.48 since collapsed stance sits lower!)
        if wp.y >= -2.48:
            w = max(w, 0.85)
        # 4. Soft-protect broad collar, shoulders & chest sternum
        if -2.82 <= wp.y < -2.48 and wp.z >= -42.18:
            w = max(w, 0.80)
        if w > 0.0:
            vg.add([v.index], w, "REPLACE")

    ratio = TARGET_ROUGH_TRIS / max(1, src_tris)
    mod = obj.modifiers.new("R9RoughDecimate", "DECIMATE")
    mod.decimate_type = "COLLAPSE"
    mod.ratio = ratio
    mod.vertex_group = "r9_protect"
    mod.invert_vertex_group = True
    mod.vertex_group_factor = 0.35
    mod.use_collapse_triangulate = True
    bpy.ops.object.modifier_apply(modifier="R9RoughDecimate")

    for poly in obj.data.polygons:
        poly.use_smooth = True

    me = obj.data
    me.calc_loop_triangles()
    w_pts = [mw @ v.co for v in me.vertices]
    tris = [(lt.vertices[0], lt.vertices[1], lt.vertices[2]) for lt in me.loop_triangles]
    statue_bvh = BVHTree.FromPolygons(w_pts, tris)
    overlaps = len(statue_bvh.overlap(room_bvh))

    floor_gaps = [p.y - FLOOR_Y for p in w_pts]
    wall_gaps = [p.z - WALL_Z for p in w_pts]
    top_y = max(p.y for p in w_pts)
    crown_top10 = [p.z - WALL_Z for p in w_pts if p.y > top_y - 0.10]

    bpy.ops.export_scene.gltf(
        filepath=str(rough_out),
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
    raw = rough_out.read_bytes()
    metrics = {
        "variant": "r9_collapsed_rough_13k",
        "source_tris": src_tris,
        "triangles": len(tris),
        "vertices": len(w_pts),
        "reduction_pct": round((1.0 - len(tris) / src_tris) * 100.0, 2),
        "bvh_shell_overlaps": overlaps,
        "floor_gap_mm": round(min(floor_gaps) * 1000.0, 3),
        "floor_verts_le_3mm": sum(1 for g in floor_gaps if g <= 0.003),
        "wall_gap_mm": round(min(wall_gaps) * 1000.0, 3),
        "wall_verts_le_3mm": sum(1 for g in wall_gaps if g <= 0.003),
        "crown_top10cm_wall_gap_cm": round(min(crown_top10) * 100.0, 3) if crown_top10 else None,
        "wheel_clearance_cm": round(r6.wheel_clearance_m(w_pts) * 100.0, 3),
        "projected_loaded_room_tris": BASE_ROOM_TRIS + len(tris),
        "headroom_vs_35k": UNIT_MAX_TRIS - (BASE_ROOM_TRIS + len(tris)),
        "file": str(rough_out.relative_to(REPO_ROOT)),
        "bytes": len(raw),
        "sha256": hashlib.sha256(raw).hexdigest(),
    }
    print(f"[R9-ROUGH] {json.dumps(metrics)}")
    return metrics


def main() -> None:
    TRIALS_DIR.mkdir(parents=True, exist_ok=True)
    room_bvh = r6.load_room_bvh_gltf_space()
    film = build_r9_film(room_bvh)
    rough = build_r9_rough(room_bvh)
    (TRIALS_DIR / "r9_build_metrics.json").write_text(
        json.dumps({"film": film, "rough": rough}, indent=2), encoding="utf-8"
    )


if __name__ == "__main__":
    main()
