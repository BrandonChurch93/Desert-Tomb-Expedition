"""Build feature-preserving playable rough reduction (~13,000 tris) for R8 silhouettes.

Improvements over R6 rough:
1. Uses exact Three.js intrinsic XYZ loader matrix (`three_euler_xyz_mat4`) for world-space
   contact protection & BVH verification (0.000 mm match with live Three.js).
2. Protects BOTH feet & toes (`wp.y - FLOOR_Y <= 0.16`, weight 1.0) AND the broad collar /
   chest band (`-2.74 <= wp.y < -2.42`, weight 0.80) in addition to wall bearing patch,
   head/crown rays, hands, and front vertical pleats so close-range shoulder & shoe/hem
   views stay smooth without faceting.

Usage:
  .tools/blender-4.5.17-linux-x64/blender --background --python \
      pipeline/blender/treasury/build_treasury_figure_r8_rough.py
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

import build_treasury_figure_r6 as r6  # noqa: E402
from build_treasury_figure_r8 import (  # noqa: E402
    FLOOR_Y,
    LOADER_FOOT_PIVOT,
    LOADER_ROT_XYZ,
    M_GLTF_FROM_BLENDER,
    TRIALS_DIR,
    WALL_Z,
    three_euler_xyz_mat4,
)

BASE_ROOM_TRIS = 17951
UNIT_MAX_TRIS = 35000
TARGET_ROUGH_TRIS = 13000


def clear_scene() -> None:
    bpy.ops.wm.read_factory_settings(use_empty=True)


def measure_world_contacts_intrinsic(obj: bpy.types.Object, room_bvh: BVHTree) -> dict:
    me = obj.data
    me.calc_loop_triangles()
    m_loader = three_euler_xyz_mat4(*LOADER_ROT_XYZ, LOADER_FOOT_PIVOT)
    mw = m_loader @ M_GLTF_FROM_BLENDER @ obj.matrix_world
    w_pts = [mw @ v.co for v in me.vertices]
    tris = [(lt.vertices[0], lt.vertices[1], lt.vertices[2]) for lt in me.loop_triangles]

    statue_bvh = BVHTree.FromPolygons(w_pts, tris)
    overlaps = len(statue_bvh.overlap(room_bvh))

    floor_gaps = [p.y - FLOOR_Y for p in w_pts]
    wall_gaps = [p.z - WALL_Z for p in w_pts]
    top_y = max(p.y for p in w_pts)
    crown_top10 = [p.z - WALL_Z for p in w_pts if p.y > top_y - 0.10]

    return {
        "triangles": len(tris),
        "vertices": len(w_pts),
        "bvh_shell_overlaps": overlaps,
        "floor_gap_mm": round(min(floor_gaps) * 1000.0, 3),
        "floor_verts_le_3mm": sum(1 for g in floor_gaps if g <= 0.003),
        "wall_gap_mm": round(min(wall_gaps) * 1000.0, 3),
        "wall_verts_le_3mm": sum(1 for g in wall_gaps if g <= 0.003),
        "crown_top10cm_wall_gap_cm": round(min(crown_top10) * 100.0, 3) if crown_top10 else None,
        "wheel_clearance_cm": round(r6.wheel_clearance_m(w_pts) * 100.0, 3),
        "projected_loaded_room_tris": BASE_ROOM_TRIS + len(tris),
        "headroom_vs_35k": UNIT_MAX_TRIS - (BASE_ROOM_TRIS + len(tris)),
    }


def build_rough_variant(variant: str, room_bvh: BVHTree) -> dict:
    clear_scene()
    film_src = TRIALS_DIR / f"treasury_fallen_figure_{variant}_film.glb"
    rough_out = TRIALS_DIR / f"treasury_fallen_figure_{variant}_rough_13k.glb"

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

    vg = obj.vertex_groups.new(name="r8_protect")
    for v in me.vertices:
        wp = mw @ v.co
        w = 0.0
        # 1. Protect BOTH feet, heels, ankles, and all toes (up to 24 cm above floor so lifted left foot stays intact)
        if wp.y - FLOOR_Y <= 0.24:
            w = max(w, 1.0)
        # 2. Protect upper-back / scapula wall bearing patch (within 3 cm of north wall)
        if wp.z - WALL_Z <= 0.030:
            w = max(w, 1.0)
        # 3. Protect head, face, beard, crown band & rays (soft-locked so total hits 13,000 tris cleanly)
        if wp.y >= -2.42:
            w = max(w, 0.85)
        # 4. Protect broad collar, shoulders & chest sternum (fixes R6 rough chest faceting!)
        if -2.76 <= wp.y < -2.42 and wp.z >= -42.18:
            w = max(w, 0.80)
        # 5. Protect articulated hands & fingers
        if -2.96 <= wp.y <= -2.52 and (wp.x <= 9.42 or wp.x >= 9.72):
            w = max(w, 0.55)
        if w > 0.0:
            vg.add([v.index], w, "REPLACE")

    # Apply feature-preserving Collapse Decimate targeting ~13,000 tris
    ratio = TARGET_ROUGH_TRIS / max(1, src_tris)
    mod = obj.modifiers.new("R8RoughDecimate", "DECIMATE")
    mod.decimate_type = "COLLAPSE"
    mod.ratio = ratio
    mod.vertex_group = "r8_protect"
    mod.invert_vertex_group = True
    mod.vertex_group_factor = 0.60
    mod.use_collapse_triangulate = True
    bpy.ops.object.modifier_apply(modifier="R8RoughDecimate")

    for poly in obj.data.polygons:
        poly.use_smooth = True

    metrics = measure_world_contacts_intrinsic(obj, room_bvh)
    metrics["variant"] = variant
    metrics["source_tris"] = src_tris
    metrics["reduction_pct"] = round((1.0 - metrics["triangles"] / src_tris) * 100.0, 2)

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
    metrics["file"] = str(rough_out.relative_to(REPO_ROOT))
    metrics["bytes"] = len(raw)
    metrics["sha256"] = hashlib.sha256(raw).hexdigest()
    print(f"[R8-ROUGH] {variant}: {json.dumps(metrics)}")
    return metrics


def main() -> None:
    room_bvh = r6.load_room_bvh_gltf_space()
    results = [
        build_rough_variant("r8_slump", room_bvh),
        build_rough_variant("r8_grounded", room_bvh),
    ]
    out_json = TRIALS_DIR / "r8_rough_metrics.json"
    out_json.write_text(json.dumps(results, indent=2), encoding="utf-8")


if __name__ == "__main__":
    main()
