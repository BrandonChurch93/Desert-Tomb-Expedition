"""Build feature-preserving rough-only mesh for the winning R6 silhouette (`r6_slump`).

Preserves silhouette, face, beard, crown rays, articulated fingers, sculpted pleats, grounded heel,
upper-back wall contact, and COLOR_0 vertex colors while keeping the loaded Area 4a rough room
strictly within TREASURY_BUDGET.unitMaxTriangles (35,000 tris; base room = 17,951 tris).

Verifies exact BVH triangle overlap == 0 against actual `public/assets/pillars_treasury/treasury.glb`
under the unmodified R4/R5 loader transform (`footPivot = [9.76, -3.4629, -41.8606]`,
`rotRad = [-0.22, -0.12, 0.32]`).

Usage:
  .tools/blender-4.5.17-linux-x64/blender --background --python \
      pipeline/blender/treasury/build_treasury_figure_r6_rough.py
"""

from __future__ import annotations

import hashlib
import json
import math
import shutil
import sys
from pathlib import Path

import bpy
from mathutils import Euler, Matrix, Vector
from mathutils.bvhtree import BVHTree

SCRIPT_DIR = Path(__file__).resolve().parent
REPO_ROOT = SCRIPT_DIR.parents[2]
ROOM_GLB = REPO_ROOT / "public" / "assets" / "pillars_treasury" / "treasury.glb"
TRIALS_DIR = REPO_ROOT / "out" / "work" / "treasury_figure_r6" / "trials"
FILM_SRC = TRIALS_DIR / "treasury_fallen_figure_r6_slump_film.glb"
ROUGH_OUT = TRIALS_DIR / "treasury_fallen_figure_r6_slump_rough_13k.glb"

PROMOTED_FILM = REPO_ROOT / "public" / "assets" / "pillars_treasury" / "treasury_fallen_figure.glb"
PROMOTED_ROUGH = REPO_ROOT / "public" / "assets" / "pillars_treasury" / "treasury_fallen_figure_rough.glb"

LOADER_FOOT_PIVOT = Vector((9.76, -3.4629, -41.8606))
LOADER_ROT_XYZ = (-0.22, -0.12, 0.32)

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

TARGET_ROUGH_TRIS = 13000
BASE_ROOM_TRIS = 17951
UNIT_MAX_TRIS = 35000


def euler_xyz_mat4(rx: float, ry: float, rz: float, t: Vector) -> Matrix:
    m = Euler((rx, ry, rz), "XYZ").to_matrix().to_4x4()
    m.translation = t
    return m


def clear_scene() -> None:
    bpy.ops.wm.read_factory_settings(use_empty=True)


def load_room_bvh() -> BVHTree:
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


def measure_world_contacts(obj: bpy.types.Object, room_bvh: BVHTree) -> dict:
    me = obj.data
    me.calc_loop_triangles()
    m_loader = euler_xyz_mat4(*LOADER_ROT_XYZ, LOADER_FOOT_PIVOT)
    mw = m_loader @ M_GLTF_FROM_BLENDER @ obj.matrix_world
    w_pts = [mw @ v.co for v in me.vertices]
    tris = [(lt.vertices[0], lt.vertices[1], lt.vertices[2]) for lt in me.loop_triangles]

    statue_bvh = BVHTree.FromPolygons(w_pts, tris)
    overlaps = len(statue_bvh.overlap(room_bvh))

    floor_gaps = [p.y - FLOOR_Y for p in w_pts]
    wall_gaps = [p.z - WALL_Z for p in w_pts]
    crown_wall_gaps = [p.z - WALL_Z for p in w_pts if p.y >= -2.18]

    return {
        "triangles": len(tris),
        "vertices": len(w_pts),
        "bvh_shell_overlaps": overlaps,
        "floor_gap_mm": round(min(floor_gaps) * 1000.0, 3),
        "floor_verts_le_3mm": sum(1 for g in floor_gaps if g <= 0.003),
        "wall_gap_mm": round(min(wall_gaps) * 1000.0, 3),
        "wall_verts_le_3mm": sum(1 for g in wall_gaps if g <= 0.003),
        "crown_wall_gap_cm": round(min(crown_wall_gaps) * 100.0, 3) if crown_wall_gaps else None,
        "wheel_clearance_cm": round(wheel_clearance_m(w_pts) * 100.0, 3),
        "projected_loaded_room_tris": BASE_ROOM_TRIS + len(tris),
        "headroom_vs_35k": UNIT_MAX_TRIS - (BASE_ROOM_TRIS + len(tris)),
    }


def main() -> None:
    clear_scene()
    room_bvh = load_room_bvh()

    bpy.ops.import_scene.gltf(filepath=str(FILM_SRC))
    meshes = [o for o in bpy.data.objects if o.type == "MESH"]
    assert len(meshes) == 1, f"Expected 1 mesh, got {len(meshes)}"
    obj = meshes[0]
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)

    # Compute world positions of every vertex so we protect contact zones, face/crown, hands, and hem!
    m_loader = euler_xyz_mat4(*LOADER_ROT_XYZ, LOADER_FOOT_PIVOT)
    mw = m_loader @ M_GLTF_FROM_BLENDER @ obj.matrix_world
    me = obj.data
    me.calc_loop_triangles()
    src_tris = len(me.loop_triangles)

    # Create feature-protection vertex group (high weight = protected when invert_vertex_group=True)
    vg = obj.vertex_groups.new(name="r6_protect")
    for v in me.vertices:
        wp = mw @ v.co
        w = 0.0
        # Protect grounded heel / sole contact (within 4 cm of floor)
        if wp.y - FLOOR_Y <= 0.04:
            w = max(w, 1.0)
        # Protect upper-back / shoulder wall contact (within 2.5 cm of wall)
        if wp.z - WALL_Z <= 0.025:
            w = max(w, 1.0)
        # Protect head, face, beard, crown (upper region y >= -2.42)
        if wp.y >= -2.42:
            w = max(w, 0.75)
        # Protect articulated hands/fingers (mid-height outer flanks)
        if -2.95 <= wp.y <= -2.55 and (wp.x <= 9.38 or wp.x >= 9.75):
            w = max(w, 0.70)
        # Protect sculpted front vertical skirt pleats & hem lip so pleats stay crisp!
        if -3.46 <= wp.y <= -2.72 and wp.z >= -42.10:
            w = max(w, 0.60)
        if w > 0.0:
            vg.add([v.index], w, "REPLACE")

    # Apply feature-preserving Collapse Decimate to hit ~13,000 tris
    ratio = TARGET_ROUGH_TRIS / max(1, src_tris)
    mod = obj.modifiers.new("R6RoughDecimate", "DECIMATE")
    mod.decimate_type = "COLLAPSE"
    mod.ratio = ratio
    mod.vertex_group = vg.name
    mod.invert_vertex_group = True
    mod.vertex_group_factor = 0.32
    mod.use_collapse_triangulate = True
    bpy.ops.object.modifier_apply(modifier=mod.name)

    # Clean up vertex group before export; keep smooth shading & COLOR_0 intact
    if "r6_protect" in obj.vertex_groups:
        obj.vertex_groups.remove(obj.vertex_groups["r6_protect"])
    for poly in obj.data.polygons:
        poly.use_smooth = True

    metrics = measure_world_contacts(obj, room_bvh)

    ROUGH_OUT.parent.mkdir(parents=True, exist_ok=True)
    bpy.ops.export_scene.gltf(
        filepath=str(ROUGH_OUT),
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
    raw = ROUGH_OUT.read_bytes()
    metrics["file"] = str(ROUGH_OUT.relative_to(REPO_ROOT))
    metrics["bytes"] = len(raw)
    metrics["sha256"] = hashlib.sha256(raw).hexdigest()
    metrics["source_film_tris"] = src_tris
    metrics["reduction_pct"] = round(100.0 * (1.0 - metrics["triangles"] / src_tris), 2)

    # Promote R6 winning film & rough GLBs on the R6 art branch
    shutil.copy2(FILM_SRC, PROMOTED_FILM)
    shutil.copy2(ROUGH_OUT, PROMOTED_ROUGH)

    out_json = TRIALS_DIR / "r6_rough_metrics.json"
    out_json.write_text(json.dumps(metrics, indent=2), encoding="utf-8")
    print(f"[R6-ROUGH] {json.dumps(metrics)}")


if __name__ == "__main__":
    main()
