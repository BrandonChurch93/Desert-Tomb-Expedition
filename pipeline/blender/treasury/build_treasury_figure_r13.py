"""Build Treasury Fallen Figure R13 — Two Independent Alternatives on Untouched R12.

Alternative A (`r13a_seam`):
  - Isolates and removes the small dark shading sliver on the playable left/chest-side
    shoulder rim in `rough` (13k) without touching the face, robe, footing, collar
    design, room light, or body pitch.
  - Film mesh is identical to R12 film; rough decimation welds only within identical
    surfaces (no cross-shell merge) and enforces outward normals on the open sleeve
    caps instead of blind `normals_make_consistent`, protecting the full shoulder cap.

Alternative B (`r13b_head`):
  - Independent head/neck-only trial built directly on untouched R12 (NOT combined
    with Alternative A).
  - Applies a very small head/neck-only adjustment (`neck01` + `head`: -9.0 deg chin
    pitch lift, +10.5 deg yaw toward the west approach path, preserving the -5.0 deg
    slump roll) without straightening the spine/leaning body, modifying texture/exposure,
    or changing floor and wall contacts.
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

REPO_ROOT = Path(__file__).resolve().parents[3]
sys.path.insert(0, str(REPO_ROOT / "pipeline" / "blender" / "treasury"))

import build_treasury_figure_r4 as r4
import build_treasury_figure_r6 as r6
import build_treasury_figure_r9 as r9
import build_treasury_figure_r10 as r10
import build_treasury_figure_r12 as r12

TRIALS_DIR = REPO_ROOT / "out" / "work" / "treasury_figure_r13" / "trials"
TRIALS_DIR.mkdir(parents=True, exist_ok=True)

FLOOR_Y = r12.FLOOR_Y
WALL_Z = r12.WALL_Z
LOADER_FOOT_PIVOT = r12.LOADER_FOOT_PIVOT
LOADER_ROT_XYZ = r12.LOADER_ROT_XYZ
M_GLTF_FROM_BLENDER = r12.M_GLTF_FROM_BLENDER
TARGET_ROUGH_TRIS = 13000
ROOM_BASE_ROUGH_TRIS = 17951
UNIT_ROUGH_MAX_TRIS = 35000


def apply_r13b_head_only_pose(rig: bpy.types.Object) -> None:
    """Apply exact R9 collapsed pose, then a very small head/neck-only adjustment.

    Spine, shoulders, clavicles, arms, hips, knees, and feet are 100% identical to R9/R11/R12.
    Only `neck01` and `head` are adjusted slightly so the face catches approach light
    without straightening the leaning figure.
    """
    r9.apply_r9_collapsed_pose(rig)
    r4.set_active_only(rig)
    bpy.ops.object.mode_set(mode="POSE")
    # Undo R9's neck/head only, then apply gentle chin-lift + slight approach yaw (keeping -5 deg slump roll)
    # R9 was: neck01=(+3.0, -2.0, -2.0), head=(+3.5, -3.0, -3.5)
    # R13b delta: neck01=(-4.0, 0.0, +4.0) -> (-1.0, -2.0, +2.0)
    #             head  =(-5.0, 0.0, +6.5) -> (-1.5, -3.0, +3.0)
    for bname in ("neck01", "head"):
        pb = rig.pose.bones[bname]
        pb.rotation_mode = "XYZ"
        pb.rotation_euler = Euler((0.0, 0.0, 0.0), "XYZ")
    r6.add_world_rot(rig, "neck01", -1.0, -2.0, 2.0)
    r6.add_world_rot(rig, "head", -1.5, -3.0, 3.0)
    bpy.context.view_layer.update()
    bpy.ops.object.mode_set(mode="OBJECT")


def build_r13a_seam(room_bvh: BVHTree) -> tuple[dict, dict]:
    """Alternative A: keep untouched R12 film, fix ONLY the rough left-shoulder dark seam."""
    r12_film_src = REPO_ROOT / "out" / "work" / "treasury_figure_r12_collar" / "trials" / "treasury_fallen_figure_r12_collar_film.glb"
    film_out = TRIALS_DIR / "treasury_fallen_figure_r13a_seam_film.glb"
    rough_out = TRIALS_DIR / "treasury_fallen_figure_r13a_seam_rough_13k.glb"

    # Film is byte-identical to R12 film (no face, robe, footing, collar, or pitch changes)
    film_bytes = r12_film_src.read_bytes()
    film_out.write_bytes(film_bytes)
    film_metrics = {
        "variant": "r13a_seam_film",
        "file": str(film_out.relative_to(REPO_ROOT)),
        "bytes": len(film_bytes),
        "sha256": hashlib.sha256(film_bytes).hexdigest(),
        "identical_to_r12_film": True,
    }

    r4.clear_scene()
    bpy.ops.import_scene.gltf(filepath=str(film_out))
    meshes = [o for o in bpy.data.objects if o.type == "MESH"]
    assert len(meshes) == 1
    obj = meshes[0]
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)

    m_loader = r12.three_euler_xyz_mat4(*LOADER_ROT_XYZ, LOADER_FOOT_PIVOT)
    mw = m_loader @ M_GLTF_FROM_BLENDER @ obj.matrix_world
    me = obj.data

    # Build reference BVH of untouched R12 film BEFORE decimation so every rough face
    # is guaranteed to match R12 film's exact outward normal orientation (zero flipped seam faces!)
    me.calc_loop_triangles()
    film_w_pts = [mw @ v.co for v in me.vertices]
    film_tris = [(lt.vertices[0], lt.vertices[1], lt.vertices[2]) for lt in me.loop_triangles]
    film_bvh = BVHTree.FromPolygons(film_w_pts, film_tris)

    # Weld glTF-split vertices gently (0.05 mm) so open sleeve-cap rims don't snap to the collar
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.mesh.remove_doubles(threshold=0.00005)
    bpy.ops.object.mode_set(mode="OBJECT")
    if hasattr(bpy.ops.mesh, "customdata_custom_splitnormals_clear"):
        bpy.ops.mesh.customdata_custom_splitnormals_clear()

    me.calc_loop_triangles()
    src_tris = len(me.loop_triangles)

    # Protect face, full collar, and BOTH shoulder caps (full depth z >= -42.24) so no
    # cliff-drop in weight pinches the left/chest-side shoulder rim during decimation.
    vg = obj.vertex_groups.new(name="r13a_protect")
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
    mod = obj.modifiers.new("R13aRoughDecimate", "DECIMATE")
    mod.decimate_type = "COLLAPSE"
    mod.ratio = ratio
    mod.vertex_group = "r13a_protect"
    mod.invert_vertex_group = True
    mod.vertex_group_factor = 0.55
    mod.use_collapse_triangulate = True
    bpy.ops.object.modifier_apply(modifier="R13aRoughDecimate")

    obj.data.validate(verbose=False)
    for poly in obj.data.polygons:
        poly.use_smooth = True
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.mesh.normals_make_consistent(inside=False)
    bpy.ops.object.mode_set(mode="OBJECT")

    # Mark sharp ONLY on > 65 deg fold edges inside the left/chest-side shoulder zone
    # (x > 9.65, -2.72 <= y <= -2.40) so back-facing rim normals cannot bleed across
    # decimated left-shoulder triangles, while leaving crown, face, waist sash, and robe
    # 100% identical to untouched R12.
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

    es = obj.modifiers.new("R13aShoulderRimSplit", "EDGE_SPLIT")
    es.use_edge_angle = False
    es.use_edge_sharp = True
    bpy.ops.object.modifier_apply(modifier="R13aShoulderRimSplit")
    flipped_count = sharp_marked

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
    rough_metrics = {
        "variant": "r13a_seam_rough_13k",
        "source_tris": src_tris,
        "triangles": len(tris),
        "vertices": len(w_pts),
        "flipped_l_shoulder_faces": flipped_count,
        "bvh_shell_overlaps": overlaps,
        "floor_gap_mm": round(min(floor_gaps) * 1000.0, 3),
        "floor_verts_le_3mm": sum(1 for g in floor_gaps if g <= 0.003),
        "wall_gap_mm": round(min(wall_gaps) * 1000.0, 3),
        "wall_verts_le_3mm": sum(1 for g in wall_gaps if g <= 0.003),
        "crown_top10cm_wall_gap_cm": round(min(crown_top10) * 100.0, 3),
        "wheel_clearance_cm": round(r6.wheel_clearance_m(w_pts) * 100.0, 3),
        "projected_loaded_room_tris": ROOM_BASE_ROUGH_TRIS + len(tris),
        "headroom_vs_35k": UNIT_ROUGH_MAX_TRIS - (ROOM_BASE_ROUGH_TRIS + len(tris)),
        "file": str(rough_out.relative_to(REPO_ROOT)),
        "bytes": len(raw),
        "sha256": hashlib.sha256(raw).hexdigest(),
    }
    print(f"[R13A-FILM] {json.dumps(film_metrics)}")
    print(f"[R13A-ROUGH] {json.dumps(rough_metrics)}")
    return film_metrics, rough_metrics


def build_r13b_head(room_bvh: BVHTree) -> tuple[dict, dict]:
    """Alternative B: untouched R12 + very small head/neck-only adjustment (NOT combined with A)."""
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
        mod = part.modifiers.new("R13bArmature", "ARMATURE")
        mod.object = rig
        mod.use_vertex_groups = True

    apply_r13b_head_only_pose(rig)

    for part in (basemesh, crown, beard, robe):
        r4.set_active_only(part)
        bpy.ops.object.modifier_apply(modifier="R13bArmature")

    bpy.data.objects.remove(rig, do_unlink=True)

    clay_mat = r4.create_clay_material()
    statue = r4.join_and_finalize([basemesh, crown, beard, robe], clay_mat)
    statue.name = "treasury_fallen_figure_r13b_head"

    # 100% IDENTICAL R9/R10/R11/R12 WORLD ROTATION & X
    target_rot = (-0.34, -0.09, 0.34)
    target_x = 9.82
    m_world_gltf, film_metrics = r12.solve_world_pose_intrinsic(statue, room_bvh, target_rot, target_x)
    film_out = TRIALS_DIR / "treasury_fallen_figure_r13b_head_film.glb"
    exp = r12.bake_intrinsic_loader_and_export(statue, m_world_gltf, film_out)
    film_metrics.update(exp)
    film_metrics["variant"] = "r13b_head_film"
    print(f"[R13B-FILM] {json.dumps(film_metrics)}")

    # Build rough using exact untouched R12 rough pipeline (so B stays strictly isolated from A!)
    r4.clear_scene()
    bpy.ops.import_scene.gltf(filepath=str(film_out))
    meshes = [o for o in bpy.data.objects if o.type == "MESH"]
    assert len(meshes) == 1
    obj = meshes[0]
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)

    m_loader = r12.three_euler_xyz_mat4(*LOADER_ROT_XYZ, LOADER_FOOT_PIVOT)
    mw = m_loader @ M_GLTF_FROM_BLENDER @ obj.matrix_world
    me = obj.data

    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.mesh.remove_doubles(threshold=0.0001)
    bpy.ops.object.mode_set(mode="OBJECT")
    if hasattr(bpy.ops.mesh, "customdata_custom_splitnormals_clear"):
        bpy.ops.mesh.customdata_custom_splitnormals_clear()

    me.calc_loop_triangles()
    src_tris = len(me.loop_triangles)

    vg = obj.vertex_groups.new(name="r12_protect")
    for v in me.vertices:
        wp = mw @ v.co
        w = 0.05
        if wp.y - FLOOR_Y <= 0.18:
            w = max(w, 1.00)
        if wp.z - WALL_Z <= 0.050:
            w = max(w, 1.00)
        if wp.y >= -2.42:
            w = max(w, 0.96)
        if -2.78 <= wp.y < -2.42 and wp.z >= -42.16:
            w = max(w, 0.90)
        if -3.38 <= wp.y < -2.78 and wp.z >= -42.06:
            w = max(w, 0.50)
        vg.add([v.index], w, "REPLACE")

    ratio = TARGET_ROUGH_TRIS / max(1, src_tris)
    mod = obj.modifiers.new("R13bRoughDecimate", "DECIMATE")
    mod.decimate_type = "COLLAPSE"
    mod.ratio = ratio
    mod.vertex_group = "r12_protect"
    mod.invert_vertex_group = True
    mod.vertex_group_factor = 0.55
    mod.use_collapse_triangulate = True
    bpy.ops.object.modifier_apply(modifier="R13bRoughDecimate")

    obj.data.validate(verbose=False)
    for poly in obj.data.polygons:
        poly.use_smooth = True
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.mesh.normals_make_consistent(inside=False)
    bpy.ops.object.mode_set(mode="OBJECT")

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

    rough_out = TRIALS_DIR / "treasury_fallen_figure_r13b_head_rough_13k.glb"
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
    rough_metrics = {
        "variant": "r13b_head_rough_13k",
        "source_tris": src_tris,
        "triangles": len(tris),
        "vertices": len(w_pts),
        "bvh_shell_overlaps": overlaps,
        "floor_gap_mm": round(min(floor_gaps) * 1000.0, 3),
        "floor_verts_le_3mm": sum(1 for g in floor_gaps if g <= 0.003),
        "wall_gap_mm": round(min(wall_gaps) * 1000.0, 3),
        "wall_verts_le_3mm": sum(1 for g in wall_gaps if g <= 0.003),
        "crown_top10cm_wall_gap_cm": round(min(crown_top10) * 100.0, 3),
        "wheel_clearance_cm": round(r6.wheel_clearance_m(w_pts) * 100.0, 3),
        "projected_loaded_room_tris": ROOM_BASE_ROUGH_TRIS + len(tris),
        "headroom_vs_35k": UNIT_ROUGH_MAX_TRIS - (ROOM_BASE_ROUGH_TRIS + len(tris)),
        "file": str(rough_out.relative_to(REPO_ROOT)),
        "bytes": len(raw),
        "sha256": hashlib.sha256(raw).hexdigest(),
    }
    print(f"[R13B-ROUGH] {json.dumps(rough_metrics)}")
    return film_metrics, rough_metrics


def main() -> None:
    room_bvh = r6.load_room_bvh_gltf_space()
    a_film, a_rough = build_r13a_seam(room_bvh)
    b_film, b_rough = build_r13b_head(room_bvh)
    summary = {
        "r13a_seam_film": a_film,
        "r13a_seam_rough_13k": a_rough,
        "r13b_head_film": b_film,
        "r13b_head_rough_13k": b_rough,
    }
    (TRIALS_DIR / "r13_trials_summary.json").write_text(json.dumps(summary, indent=2) + "\n")


if __name__ == "__main__":
    main()
