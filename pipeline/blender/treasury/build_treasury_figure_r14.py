"""Build Treasury Fallen Figure R14 — Clean Combined Trial (R13B Head/Neck Pose + R13A Shoulder Seam).

Combines ONLY the two independently verified R13 improvements on top of untouched R12:
  1. R13B head/neck-only pose (`neck01=(-1.0, -2.0, +2.0)`, `head=(-1.5, -3.0, +3.0)`),
     keeping spine, shoulders, engraved 13-ring Usekh collar, rounded sleeve caps,
     broad robe folds, hem, footing, world pitch, and floor/wall contacts unchanged.
  2. R13A isolated left/chest-side shoulder seam repair, computed dynamically from the
     POST-POSE, POST-DECIMATION world-space edge midpoints (`x > 9.55, -2.60 <= y <= -2.28`,
     dihedral angle > 65 deg) rather than assuming vertex indices survived the pose change.

Also verifies:
  - Left & right foot/heel floor contact (no newly floating heel)
  - Supporting shoulder & upper-back wall contact (no newly floating shoulder)
  - Crown top-10 cm wall clearance, spoked-wheel clearance, and 0 room BVH overlaps
  - World-space AABB for player walk path clearance to the chest
"""

from __future__ import annotations

import hashlib
import json
import math
import sys
from pathlib import Path

import bmesh
import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree

REPO_ROOT = Path(__file__).resolve().parents[3]
sys.path.insert(0, str(REPO_ROOT / "pipeline" / "blender" / "treasury"))

import build_treasury_figure_r4 as r4
import build_treasury_figure_r6 as r6
import build_treasury_figure_r12 as r12
import build_treasury_figure_r13 as r13

TRIALS_DIR = REPO_ROOT / "out" / "work" / "treasury_figure_r14" / "trials"
TRIALS_DIR.mkdir(parents=True, exist_ok=True)

FLOOR_Y = r12.FLOOR_Y
WALL_Z = r12.WALL_Z
LOADER_FOOT_PIVOT = r12.LOADER_FOOT_PIVOT
LOADER_ROT_XYZ = r12.LOADER_ROT_XYZ
M_GLTF_FROM_BLENDER = r12.M_GLTF_FROM_BLENDER
TARGET_ROUGH_TRIS = 13000
ROOM_BASE_ROUGH_TRIS = 17951
UNIT_ROUGH_MAX_TRIS = 35000


def contact_and_bounds_check(w_pts: list[Vector]) -> dict:
    """Measure per-foot heel/sole floor gaps, shoulder wall contact, and world AABB."""
    floor_gaps = [p.y - FLOOR_Y for p in w_pts]
    wall_gaps = [p.z - WALL_Z for p in w_pts]

    # Split lower-foot vertices (within 12 cm of floor) into right/wheel-side (x < 9.75)
    # and left/chest-side (x >= 9.75) to confirm neither heel floats.
    low_pts = [p for p in w_pts if p.y - FLOOR_Y <= 0.12]
    r_foot = [p.y - FLOOR_Y for p in low_pts if p.x < 9.75]
    l_foot = [p.y - FLOOR_Y for p in low_pts if p.x >= 9.75]

    # Upper-back / supporting-shoulder band (y in [-2.78, -2.38]) wall gap
    sh_wall = [p.z - WALL_Z for p in w_pts if -2.78 <= p.y <= -2.38]

    top_y = max(p.y for p in w_pts)
    crown_top10 = [p.z - WALL_Z for p in w_pts if p.y > top_y - 0.10]

    return {
        "floor_gap_mm": round(min(floor_gaps) * 1000.0, 3),
        "floor_verts_le_3mm": sum(1 for g in floor_gaps if g <= 0.003),
        "right_foot_gap_mm": round(min(r_foot) * 1000.0, 3) if r_foot else None,
        "left_foot_gap_mm": round(min(l_foot) * 1000.0, 3) if l_foot else None,
        "wall_gap_mm": round(min(wall_gaps) * 1000.0, 3),
        "wall_verts_le_3mm": sum(1 for g in wall_gaps if g <= 0.003),
        "shoulder_band_wall_gap_mm": round(min(sh_wall) * 1000.0, 3) if sh_wall else None,
        "crown_top10cm_wall_gap_cm": round(min(crown_top10) * 100.0, 3),
        "wheel_clearance_cm": round(r6.wheel_clearance_m(w_pts) * 100.0, 3),
        "aabb_min_m": [round(min(p.x for p in w_pts), 4), round(min(p.y for p in w_pts), 4), round(min(p.z for p in w_pts), 4)],
        "aabb_max_m": [round(max(p.x for p in w_pts), 4), round(max(p.y for p in w_pts), 4), round(max(p.z for p in w_pts), 4)],
    }


def build_r14_film(room_bvh: BVHTree) -> dict:
    r4.clear_scene()
    basemesh, rig, lm = r6.build_rigged_r4_base()

    crown = r4.build_hand_forged_sun_crown(basemesh, lm)
    beard = r4.build_royal_false_beard(basemesh, lm)
    robe = r12.build_r10_cloth_robe(basemesh, lm)

    r6.bind_rigid_to_bone(crown, "head")
    r6.bind_rigid_to_bone(beard, "head")
    r6.transfer_body_weights_to_robe(robe, basemesh)
    r4.cull_hidden_under_robe_faces(basemesh, lm)

    for part in (basemesh, crown, beard, robe):
        mod = part.modifiers.new("R14Armature", "ARMATURE")
        mod.object = rig
        mod.use_vertex_groups = True

    # R13B head/neck-only adjustment on untouched R9/R11/R12 body pose
    r13.apply_r13b_head_only_pose(rig)

    for part in (basemesh, crown, beard, robe):
        r4.set_active_only(part)
        bpy.ops.object.modifier_apply(modifier="R14Armature")

    bpy.data.objects.remove(rig, do_unlink=True)

    clay_mat = r4.create_clay_material()
    statue = r4.join_and_finalize([basemesh, crown, beard, robe], clay_mat)
    statue.name = "treasury_fallen_figure_r14_combined"

    target_rot = (-0.34, -0.09, 0.34)
    target_x = 9.82
    m_world_gltf, metrics = r12.solve_world_pose_intrinsic(statue, room_bvh, target_rot, target_x)
    film_out = TRIALS_DIR / "treasury_fallen_figure_r14_film.glb"
    exp = r12.bake_intrinsic_loader_and_export(statue, m_world_gltf, film_out)
    metrics.update(exp)

    # Re-verify contact & per-foot/shoulder bounds from exported film mesh
    m_loader = r12.three_euler_xyz_mat4(*LOADER_ROT_XYZ, LOADER_FOOT_PIVOT)
    mw = m_loader @ M_GLTF_FROM_BLENDER @ statue.matrix_world
    w_pts = [mw @ v.co for v in statue.data.vertices]
    metrics.update(contact_and_bounds_check(w_pts))
    metrics["variant"] = "r14_combined_film"
    print(f"[R14-FILM] {json.dumps(metrics)}")
    return metrics


def build_r14_rough(room_bvh: BVHTree) -> dict:
    film_src = TRIALS_DIR / "treasury_fallen_figure_r14_film.glb"
    rough_out = TRIALS_DIR / "treasury_fallen_figure_r14_rough_13k.glb"

    r4.clear_scene()
    bpy.ops.import_scene.gltf(filepath=str(film_src))
    meshes = [o for o in bpy.data.objects if o.type == "MESH"]
    assert len(meshes) == 1
    obj = meshes[0]
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)

    m_loader = r12.three_euler_xyz_mat4(*LOADER_ROT_XYZ, LOADER_FOOT_PIVOT)
    mw = m_loader @ M_GLTF_FROM_BLENDER @ obj.matrix_world
    me = obj.data

    # Weld glTF-split vertices gently (0.05 mm) & clear imported custom split normals
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.mesh.remove_doubles(threshold=0.00005)
    bpy.ops.object.mode_set(mode="OBJECT")
    if hasattr(bpy.ops.mesh, "customdata_custom_splitnormals_clear"):
        bpy.ops.mesh.customdata_custom_splitnormals_clear()

    me.calc_loop_triangles()
    src_tris = len(me.loop_triangles)

    # R13A full-depth shoulder/collar protection + face/foot/wall locks
    vg = obj.vertex_groups.new(name="r14_protect")
    for v in me.vertices:
        wp = mw @ v.co
        w = 0.05
        if wp.y - FLOOR_Y <= 0.18:
            w = max(w, 1.00)
        if wp.z - WALL_Z <= 0.050:
            w = max(w, 1.00)
        if wp.y >= -2.42:
            w = max(w, 0.96)
        if -2.78 <= wp.y < -2.42 and wp.z >= -42.24:
            w = max(w, 0.94)
        if -3.38 <= wp.y < -2.78 and wp.z >= -42.06:
            w = max(w, 0.50)
        vg.add([v.index], w, "REPLACE")

    ratio = TARGET_ROUGH_TRIS / max(1, src_tris)
    mod = obj.modifiers.new("R14RoughDecimate", "DECIMATE")
    mod.decimate_type = "COLLAPSE"
    mod.ratio = ratio
    mod.vertex_group = "r14_protect"
    mod.invert_vertex_group = True
    mod.vertex_group_factor = 0.55
    mod.use_collapse_triangulate = True
    bpy.ops.object.modifier_apply(modifier="R14RoughDecimate")

    obj.data.validate(verbose=False)
    for poly in obj.data.polygons:
        poly.use_smooth = True
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.mesh.normals_make_consistent(inside=False)
    bpy.ops.object.mode_set(mode="OBJECT")

    # Apply R13A isolated shoulder-seam sharp-edge split dynamically on the POST-POSE,
    # POST-DECIMATION left/chest-side shoulder rim (never assuming prior vertex indices!)
    bm = bmesh.new()
    bm.from_mesh(obj.data)
    bm.edges.ensure_lookup_table()
    sharp_marked = 0
    for e in bm.edges:
        if len(e.link_faces) == 2:
            ec = mw @ ((e.verts[0].co + e.verts[1].co) * 0.5)
            if ec.x > 9.55 and -2.60 <= ec.y <= -2.28:
                ang = e.calc_face_angle(0.0)
                if ang > math.radians(65.0):
                    e.smooth = False
                    sharp_marked += 1
    bm.to_mesh(obj.data)
    bm.free()

    es = obj.modifiers.new("R14ShoulderRimSplit", "EDGE_SPLIT")
    es.use_edge_angle = False
    es.use_edge_sharp = True
    bpy.ops.object.modifier_apply(modifier="R14ShoulderRimSplit")

    me = obj.data
    me.calc_loop_triangles()
    w_pts = [mw @ v.co for v in me.vertices]
    tris = [(lt.vertices[0], lt.vertices[1], lt.vertices[2]) for lt in me.loop_triangles]
    statue_bvh = BVHTree.FromPolygons(w_pts, tris)
    overlaps = len(statue_bvh.overlap(room_bvh))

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
        "variant": "r14_combined_rough_13k",
        "source_tris": src_tris,
        "triangles": len(tris),
        "vertices": len(w_pts),
        "sharp_shoulder_edges_split": sharp_marked,
        "bvh_shell_overlaps": overlaps,
        "projected_loaded_room_tris": ROOM_BASE_ROUGH_TRIS + len(tris),
        "headroom_vs_35k": UNIT_ROUGH_MAX_TRIS - (ROOM_BASE_ROUGH_TRIS + len(tris)),
        "file": str(rough_out.relative_to(REPO_ROOT)),
        "bytes": len(raw),
        "sha256": hashlib.sha256(raw).hexdigest(),
    }
    metrics.update(contact_and_bounds_check(w_pts))
    print(f"[R14-ROUGH] {json.dumps(metrics)}")
    return metrics


def main() -> None:
    room_bvh = r6.load_room_bvh_gltf_space()
    film = build_r14_film(room_bvh)
    rough = build_r14_rough(room_bvh)
    (TRIALS_DIR / "r14_build_metrics.json").write_text(
        json.dumps({"film": film, "rough": rough}, indent=2) + "\n", encoding="utf-8"
    )


if __name__ == "__main__":
    main()
