"""Build rough-only reduced mesh candidates for the Area 4a Treasury fallen gold figure (Round 5).

Reads the immutable R4 full-detail film GLB (`public/assets/pillars_treasury/treasury_fallen_figure.glb`)
without modifying it, applies feature-preserving vertex-group-weighted Collapse decimation that protects:
  - Face, beard, eyes, and rayed crown
  - Articulated fingers and hands
  - Planted sole / floor contact vertices
  - Upper-back / scapula wall contact pad
  - Sculpted royal pleated drapery wrap and waist sash

Generates three rough-tier trial GLBs sized against the actual loaded Area 4a room rough budget
(`TREASURY_BUDGET.unitMaxTriangles = 35,000`; loaded room without figure = `17,951` tris -> `17,049` tris headroom):
  - `rough_16k` (~15,600 tris -> room ~33,550 tris, ~1,450 tris headroom)
  - `rough_13k` (~13,000 tris -> room ~30,950 tris, ~4,050 tris headroom)
  - `rough_10k` (~9,800 tris  -> room ~27,750 tris, ~7,250 tris headroom)

Runs exact BVH triangle-triangle shell collision & contact checks against production `treasury.glb`
for every candidate and verifies `COLOR_0` vertex color export.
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

REPO_ROOT = Path(__file__).resolve().parents[3]
FILM_GLB = REPO_ROOT / "public" / "assets" / "pillars_treasury" / "treasury_fallen_figure.glb"
ROUGH_GLB_OUT = REPO_ROOT / "public" / "assets" / "pillars_treasury" / "treasury_fallen_figure_rough.glb"
SHELL_GLB = REPO_ROOT / "public" / "assets" / "pillars_treasury" / "treasury.glb"
TRIALS_DIR = REPO_ROOT / "out" / "work" / "treasury_figure_r5" / "trials"

# Exact Three.js world placement from src/world/treasury/fallenFigureAsset.ts
FOOT_PIVOT = (9.76, -3.4629, -41.8606)
ROT_XYZ = (-0.22, -0.12, 0.32)

# Loaded Area 4a room rough triangles without the fallen figure (measured live via treasury-exhibit-check.mjs)
ROOM_BASE_ROUGH_TRIS = 17951
UNIT_ROUGH_MAX_TRIS = 35000

CANDIDATES = [
    ("rough_16k", 15600, 0.70),
    ("rough_13k", 13000, 0.55),
    ("rough_10k", 9800, 0.25),
]

DEFAULT_PROMOTED = "rough_13k"


def sha256_file(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def blender_to_three_vec(v: Vector) -> Vector:
    return Vector((v.x, v.z, -v.y))


def mesh_world_three_verts_tris(obj: bpy.types.Object, extra_three_mat: Matrix | None = None):
    mesh = obj.data
    mesh.calc_loop_triangles()
    mw = obj.matrix_world
    verts = []
    for v in mesh.vertices:
        vb = mw @ v.co
        vt = blender_to_three_vec(vb)
        if extra_three_mat is not None:
            vt = extra_three_mat @ vt
        verts.append(vt)
    tris = [tuple(t.vertices) for t in mesh.loop_triangles]
    return verts, tris


def assign_detail_protection_weights(obj: bpy.types.Object, three_mat: Matrix) -> None:
    """Assign vertex group `protect_detail` (1.0 = preserve, 0.0 = free to decimate).

    Coordinates are in Blender Z-up local space (z in [0.0, 1.60], front = -Y, back = +Y),
    plus exact Three.js world-space checks for planted sole and upper-back wall contact.
    """
    vg = obj.vertex_groups.get("protect_detail") or obj.vertex_groups.new(name="protect_detail")
    mesh = obj.data
    for v in mesh.vertices:
        x, y, z = v.co.x, v.co.y, v.co.z
        vt = three_mat @ blender_to_three_vec(v.co)
        w = 0.05  # default low protection for hidden/rear/smooth areas

        # 1. Exact world-space floor & wall contact vertices (MUST NOT drift!)
        if vt.y <= -3.490 or vt.z <= -42.238:
            w = 1.00

        # 2. Face, beard, eyes, and rayed sun crown
        if z >= 1.36:
            w = max(w, 0.82)  # crown rays & headband silhouette
        elif z >= 1.22 and y < 0.05:
            w = max(w, 0.98)  # face, eyes, nose, lips, false beard

        # 3. Articulated hands and fingers
        if 0.50 <= z <= 0.84 and (abs(x) > 0.135 or y < -0.105):
            w = max(w, 0.96)

        # 4. Planted right sole & feet
        if z <= 0.085:
            w = max(w, 0.96)

        # 5. Crisp hem edge lip (prevents dark hem dent and preserves silhouette)
        if 0.085 < z <= 0.125 and y < 0.08:
            w = max(w, 0.65)

        # 6. Broad 4-tier collar & triple waist sash
        if (1.02 <= z <= 1.24 or 0.74 <= z <= 0.90) and y < 0.04:
            w = max(w, 0.62)

        # 7. Front & side royal pleated skirt wrap
        if 0.125 < z < 0.74 and y < 0.03:
            w = max(w, 0.50)

        vg.add([v.index], w, "REPLACE")


def build_candidate(
    tag: str,
    target_tris: int,
    vg_factor: float,
    shell_bvh: BVHTree,
    three_mat: Matrix,
) -> dict:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(FILM_GLB))
    objs = [o for o in bpy.context.scene.objects if o.type == "MESH"]
    assert len(objs) == 1, f"Expected 1 film figure mesh, got {len(objs)}"
    obj = objs[0]
    obj.name = f"treasury_fallen_figure_{tag}"

    # Apply transforms so local coords match Blender Z-up [0..1.60]
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)

    obj.data.calc_loop_triangles()
    orig_tris = len(obj.data.loop_triangles)
    ratio = max(0.15, min(0.99, target_tris / float(orig_tris)))

    # Weld glTF-split coincident vertices above the hem lip so Collapse decimates smoothly across UV islands
    # while keeping the split-normal hem lip (z <= 0.12) untouched (zero dark hem dent!).
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="DESELECT")
    bpy.ops.object.mode_set(mode="OBJECT")
    for v in obj.data.vertices:
        v.select = v.co.z > 0.12
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.remove_doubles(threshold=0.0001)
    bpy.ops.object.mode_set(mode="OBJECT")

    assign_detail_protection_weights(obj, three_mat)

    mod = obj.modifiers.new(name="RoughDecimate", type="DECIMATE")
    mod.decimate_type = "COLLAPSE"
    mod.ratio = ratio
    mod.use_collapse_triangulate = True
    mod.vertex_group = "protect_detail"
    mod.invert_vertex_group = True
    mod.vertex_group_factor = vg_factor
    mod.delimit = set()

    bpy.ops.object.modifier_apply(modifier=mod.name)

    # Guarantee zero wall/floor drift from edge collapses (preserve exact R4 contact planes!)
    inv_three = three_mat.inverted()
    for v in obj.data.vertices:
        vt = three_mat @ blender_to_three_vec(v.co)
        changed = False
        if vt.y < -3.49992:
            vt.y = -3.49992
            changed = True
        if vt.z < -42.24995:
            vt.z = -42.24995
            changed = True
        if vt.y > -2.35 and vt.z < -42.2297:
            vt.z = -42.2297
            changed = True
        if changed:
            vl = inv_three @ vt
            # Convert Three.js Y-up (x, y, z) back to Blender Z-up (x, -z, y)
            v.co = Vector((vl.x, -vl.z, vl.y))

    # Ensure valid mesh, smooth shading & consistent outward normals
    obj.data.validate(verbose=False)
    for poly in obj.data.polygons:
        poly.use_smooth = True
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.mesh.normals_make_consistent(inside=False)
    bpy.ops.object.mode_set(mode="OBJECT")

    # Export GLB with COLOR_0 preserved
    out_path = TRIALS_DIR / f"treasury_fallen_figure_{tag}.glb"
    out_path.parent.mkdir(parents=True, exist_ok=True)
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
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

    # Exact BVH collision & contact verification in Three.js world space
    verts, tris = mesh_world_three_verts_tris(obj, three_mat)
    fig_bvh = BVHTree.FromPolygons(verts, tris, all_triangles=True)
    overlaps = fig_bvh.overlap(shell_bvh)

    min_y = min(v.y for v in verts)
    min_z = min(v.z for v in verts)
    floor_verts_3mm = sum(1 for v in verts if v.y <= -3.5000 + 0.003)
    wall_verts_3mm = sum(1 for v in verts if v.z <= -42.2500 + 0.003)
    crown_verts = [v for v in verts if v.y > -2.35]
    crown_wall_gap = min(v.z for v in crown_verts) - (-42.2500) if crown_verts else None

    wheel_c = Vector((8.832, -3.0, -41.95))
    wheel_inv = Euler((-0.18, 0.0, 0.0), "XYZ").to_matrix().inverted()
    min_wheel_gap = min(
        math.hypot(math.hypot((wheel_inv @ (v - wheel_c)).x, (wheel_inv @ (v - wheel_c)).y) - 0.455, (wheel_inv @ (v - wheel_c)).z) - 0.045
        for v in verts
    )

    # Check exported glTF attributes
    raw = out_path.read_bytes()
    jlen = int.from_bytes(raw[12:16], "little")
    gltf_json = json.loads(raw[20 : 20 + jlen].decode("utf-8"))
    attrs = list(gltf_json["meshes"][0]["primitives"][0]["attributes"].keys())

    tri_count = len(tris)
    room_total = ROOM_BASE_ROUGH_TRIS + tri_count
    headroom = UNIT_ROUGH_MAX_TRIS - room_total

    return {
        "tag": tag,
        "target_tris": target_tris,
        "orig_film_tris": orig_tris,
        "actual_tris": tri_count,
        "actual_verts": len(verts),
        "reduction_pct": round((1.0 - tri_count / orig_tris) * 100.0, 2),
        "loaded_room_rough_tris": room_total,
        "unit_rough_limit_tris": UNIT_ROUGH_MAX_TRIS,
        "unit_rough_headroom_tris": headroom,
        "within_unit_rough_limit": room_total <= UNIT_ROUGH_MAX_TRIS,
        "glb_path": str(out_path.relative_to(REPO_ROOT)),
        "glb_bytes": out_path.stat().st_size,
        "glb_sha256": sha256_file(out_path),
        "attributes": attrs,
        "shell_tri_overlaps": len(overlaps),
        "floor_gap_m": round(min_y - (-3.5000), 5),
        "floor_contact_verts_le_3mm": floor_verts_3mm,
        "north_wall_gap_m": round(min_z - (-42.2500), 5),
        "wall_contact_verts_le_3mm": wall_verts_3mm,
        "crown_wall_gap_m": round(crown_wall_gap, 5) if crown_wall_gap is not None else None,
        "spoked_wheel_clearance_m": round(min_wheel_gap, 5),
    }


def main() -> None:
    film_sha_before = sha256_file(FILM_GLB)

    # Load production treasury.glb shell once for exact BVH comparison
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(SHELL_GLB))
    shell_objs = [o for o in bpy.context.scene.objects if o.type == "MESH"]
    assert len(shell_objs) == 1
    sv, st = mesh_world_three_verts_tris(shell_objs[0])
    shell_bvh = BVHTree.FromPolygons(sv, st, all_triangles=True)

    rx_m = Matrix.Rotation(ROT_XYZ[0], 4, "X")
    ry_m = Matrix.Rotation(ROT_XYZ[1], 4, "Y")
    rz_m = Matrix.Rotation(ROT_XYZ[2], 4, "Z")
    three_mat = Matrix.Translation(Vector(FOOT_PIVOT)) @ rx_m @ ry_m @ rz_m

    results = []
    for tag, target_tris, vg_factor in CANDIDATES:
        results.append(build_candidate(tag, target_tris, vg_factor, shell_bvh, three_mat))

    # Promote selected rough candidate to public/assets/pillars_treasury/treasury_fallen_figure_rough.glb
    promote_tag = DEFAULT_PROMOTED
    for arg in sys.argv:
        if arg.startswith("--promote="):
            promote_tag = arg.split("=", 1)[1]

    promoted_src = TRIALS_DIR / f"treasury_fallen_figure_{promote_tag}.glb"
    ROUGH_GLB_OUT.write_bytes(promoted_src.read_bytes())

    film_sha_after = sha256_file(FILM_GLB)
    assert film_sha_before == film_sha_after, "Film GLB must remain byte-identical!"

    summary = {
        "film_glb_sha256": film_sha_after,
        "film_glb_bytes": FILM_GLB.stat().st_size,
        "room_base_rough_tris": ROOM_BASE_ROUGH_TRIS,
        "unit_rough_limit_tris": UNIT_ROUGH_MAX_TRIS,
        "promoted_tag": promote_tag,
        "promoted_glb": str(ROUGH_GLB_OUT.relative_to(REPO_ROOT)),
        "promoted_glb_sha256": sha256_file(ROUGH_GLB_OUT),
        "candidates": results,
    }
    report_path = TRIALS_DIR / "rough_candidates_metrics.json"
    report_path.write_text(json.dumps(summary, indent=2) + "\n", encoding="utf-8")
    print("R5_ROUGH_METRICS:", json.dumps(summary, indent=2))


if __name__ == "__main__":
    main()
