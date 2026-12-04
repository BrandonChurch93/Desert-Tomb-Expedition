"""Build and bake the 6 Hero Escape Sequence & Final Collapse GLBs (Area 9):
  1. fractured_lintels.glb     — Cracked star-frieze sandstone lintels (SR4 13a + Area 4)
  2. falling_blocks.glb        — Two-sided star-ceiling plaster & fractured limestone chunk (SR3 12)
  3. broken_pillar_drums.glb   — Cracked & spalled sandstone column drums + rubble chips (SR3 12 + Area 4)
  4. doorway_masonry.glb       — Collapsing doorway boulder heap + 2 court boulders (SR4 13a)
  5. sand_mounds.glb           — Wind-rippled sand-avalanche cones & doorway drift (SR3 12 + SR4 13a)
  6. doorway_frame.glb         — Fractured dust-choked doorway jambs & cavetto headers (SR3 12 + SR4 13a)

Run:
  .tools/blender-4.5.17-linux-x64/blender -b --python pipeline/blender/escape/build_escape.py
"""

import json
import math
import os
import random
import sys
import bpy
import bmesh
from mathutils import Euler, Vector

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
if SCRIPT_DIR not in sys.path:
    sys.path.insert(0, SCRIPT_DIR)

from common import (
    PUBLIC_ESCAPE_DIR,
    WORK_DIR,
    add_carved_star_frieze,
    add_cracked_pillar_drum,
    add_fractured_box,
    add_sand_avalanche_mound,
    add_sculpted_rock,
    bake_and_export_asset,
    clear_scene,
    make_limestone_material,
    make_sand_avalanche_material,
    make_star_ceiling_plaster_material,
    three_to_blender,
)


def create_mesh_obj(name: str, bm: bmesh.types.BMesh, materials: list):
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    for m in materials:
        obj.data.materials.append(m)
    return obj


def build_fractured_lintels(mat_stone, mat_core):
    rng = random.Random(9001)
    bm = bmesh.new()

    # 1. Left dropped & tilted star-frieze lintel over Tomb Front doorway (SR4 13a)
    c1 = three_to_blender(-0.62, 3.22, 0.38)
    r1 = Euler((0.12, -0.34, 0.08), "XYZ")
    add_fractured_box(bm, c1, Vector((1.42, 0.56, 0.48)), r1, cuts=3, rng=rng, chip=0.08, mat_idx=0)
    add_carved_star_frieze(bm, c1, 1.32, 0.56, 0.46, r1, star_count=4, mat_idx=1)

    # 2. Right tilted star-frieze lintel piece dropping inward (SR4 13a)
    c2 = three_to_blender(0.60, 3.34, 0.42)
    r2 = Euler((-0.09, 0.28, -0.14), "XYZ")
    add_fractured_box(bm, c2, Vector((1.28, 0.54, 0.46)), r2, cuts=3, rng=rng, chip=0.09, mat_idx=0)
    add_carved_star_frieze(bm, c2, 1.18, 0.54, 0.44, r2, star_count=4, mat_idx=1)

    # 3. Cracked upper frieze crown wedge shifted forward (SR4 13a)
    c3 = three_to_blender(-0.18, 3.76, 0.32)
    r3 = Euler((0.08, -0.14, 0.05), "XYZ")
    add_fractured_box(bm, c3, Vector((1.65, 0.48, 0.40)), r3, cuts=3, rng=rng, chip=0.08, mat_idx=0)
    add_carved_star_frieze(bm, c3, 1.52, 0.48, 0.38, r3, star_count=5, mat_idx=1)

    # 4. Fallen Area 4 Hall of Pillars fractured lintel beam off-center (keeps aisle passable)
    c4 = three_to_blender(-2.65, -3.18, -39.5)
    r4 = Euler((0.06, 0.14, 0.42), "XYZ")
    add_fractured_box(bm, c4, Vector((2.15, 0.64, 0.54)), r4, cuts=3, rng=rng, chip=0.07, mat_idx=0)

    return create_mesh_obj("escape_fractured_lintels", bm, [mat_stone, mat_core])


def build_falling_blocks(mat_core, mat_star_plaster):
    """Centered unit (~1.0 m) sculpted falling ceiling slab: fractured limestone core + star-painted plaster face (SR3 12)."""
    rng = random.Random(9002)
    bm = bmesh.new()

    # Main fractured slab with indigo/gold star plaster on underside (-Z in Blender) and raw limestone core on broken sides
    add_fractured_box(
        bm,
        Vector((0.0, 0.0, 0.0)),
        Vector((1.05, 0.92, 0.46)),
        Euler((0.0, 0.0, 0.0), "XYZ"),
        cuts=4,
        rng=rng,
        chip=0.07,
        mat_idx=0,
        top_mat_idx=1,
    )
    # Add two jagged limestone cleavage spurs on top/sides for authentic broken-masonry silhouette
    add_sculpted_rock(
        bm,
        Vector((0.26, 0.18, 0.18)),
        Vector((0.36, 0.28, 0.20)),
        Euler((0.3, -0.4, 0.5), "XYZ"),
        subdiv=2,
        rng=rng,
        angularity=0.28,
        mat_idx=0,
    )
    add_sculpted_rock(
        bm,
        Vector((-0.28, -0.14, 0.16)),
        Vector((0.32, 0.26, 0.18)),
        Euler((-0.2, 0.5, -0.3), "XYZ"),
        subdiv=2,
        rng=rng,
        angularity=0.28,
        mat_idx=0,
    )

    return create_mesh_obj("escape_falling_blocks", bm, [mat_core, mat_star_plaster])


def build_broken_pillar_drums(mat_stone, mat_core):
    """Cracked & spalled sandstone column drums + fractured rubble chips in Gallery & Hall of Pillars."""
    rng = random.Random(9003)
    bm = bmesh.new()

    # 1. Gallery left-flank fallen split drum (keeps center aisle wide open!)
    add_cracked_pillar_drum(
        bm,
        three_to_blender(-2.65, -3.12, -92.5),
        radius=0.52,
        height=1.05,
        rot_euler=Euler((math.radians(78), math.radians(14), math.radians(32)), "XYZ"),
        seg=18,
        rings=5,
        rng=rng,
        mat_outer=0,
        mat_core=1,
    )
    # 2. Gallery right-flank cracked drum + broken stone chunks (near SR3 12 right rubble splash)
    add_cracked_pillar_drum(
        bm,
        three_to_blender(2.45, -3.18, -83.8),
        radius=0.48,
        height=0.92,
        rot_euler=Euler((math.radians(66), math.radians(-22), math.radians(-48)), "XYZ"),
        seg=18,
        rings=5,
        rng=rng,
        mat_outer=0,
        mat_core=1,
    )
    # 3. Area 4 Hall of Pillars fallen column drum fragment (exact layout coordinate [2.85, -2.85, -45.2])
    add_cracked_pillar_drum(
        bm,
        three_to_blender(2.85, -2.85, -45.2),
        radius=0.68,
        height=1.35,
        rot_euler=Euler((0.12, math.pi * 0.46, -0.50), "XYZ"),
        seg=18,
        rings=5,
        rng=rng,
        mat_outer=0,
        mat_core=1,
    )
    # 4. Scattered fractured drum chips around Gallery rubble zones
    chips = [
        (-2.10, -3.38, -91.4, (0.28, 0.16, 0.22)),
        (-1.85, -3.40, -93.3, (0.22, 0.14, 0.18)),
        (1.95, -3.36, -84.6, (0.32, 0.18, 0.25)),
        (2.15, -3.38, -82.7, (0.24, 0.15, 0.20)),
        (1.65, -3.40, -96.2, (0.30, 0.16, 0.24)),
    ]
    for cx, cy, cz, (rx, ry, rz) in chips:
        add_sculpted_rock(
            bm,
            three_to_blender(cx, cy, cz),
            Vector((rx, rz, ry)),
            Euler((rng.uniform(-0.5, 0.5), rng.uniform(-0.5, 0.5), rng.uniform(0, math.tau)), "XYZ"),
            subdiv=1,
            rng=rng,
            angularity=0.30,
            mat_idx=1,
        )

    return create_mesh_obj("escape_broken_pillar_drums", bm, [mat_stone, mat_core])


def build_doorway_masonry(mat_stone, mat_core):
    """Collapsing Tomb Front doorway boulder heap (~22 sculpted blocks) + 2 court boulders (SR4 13a)."""
    rng = random.Random(9004)
    bm = bmesh.new()

    hc_x, hc_y, hc_z = 0.0, 0.05, 1.65
    hs_x, hs_y, hs_z = 6.0, 2.5, 2.7

    # 22 stacked chiseled limestone blocks choking the doorway opening
    block_count = 22
    for i in range(block_count):
        tier_frac = i / block_count
        spread_x = (1.0 - tier_frac * 0.60) * (hs_x * 0.42)
        x = hc_x + rng.uniform(-spread_x, spread_x)
        y = hc_y - hs_y * 0.42 + tier_frac * hs_y * 0.86 + rng.uniform(-0.10, 0.10)
        z = hc_z + rng.uniform(-hs_z * 0.36, hs_z * 0.38) * (1.0 - tier_frac * 0.28)
        rad = rng.uniform(0.40, 0.78)
        # Mix chiseled ashlar blocks & fractured boulders
        if i % 3 == 0:
            add_fractured_box(
                bm,
                three_to_blender(x, y, z),
                Vector((rad * 1.65, rad * 1.15, rad * 0.92)),
                Euler((rng.uniform(-0.45, 0.45), rng.uniform(-0.45, 0.45), rng.uniform(0, math.tau)), "XYZ"),
                cuts=2,
                rng=rng,
                chip=0.10,
                mat_idx=0,
            )
        else:
            add_sculpted_rock(
                bm,
                three_to_blender(x, y, z),
                Vector((rad * rng.uniform(0.85, 1.25), rad * rng.uniform(0.85, 1.20), rad * rng.uniform(0.70, 1.05))),
                Euler((rng.uniform(-0.5, 0.5), rng.uniform(-0.5, 0.5), rng.uniform(0, math.tau)), "XYZ"),
                subdiv=2,
                rng=rng,
                angularity=0.26,
                mat_idx=0 if i % 2 == 0 else 1,
            )

    # Two large sculpted court boulders from world/layout.json Area 9 solids[6..7]
    court_boulders = [
        ((2.2, -0.6, 6.5), (1.30, 0.80, 0.60), math.radians(20)),
        ((2.6, -0.8, 9.0), (1.00, 0.60, 0.42), 0.0),
    ]
    for (bx, by, bz), (rx, ry, rz), turn_z in court_boulders:
        add_sculpted_rock(
            bm,
            three_to_blender(bx, by, bz),
            Vector((rx, ry, rz)),
            Euler((0.08, 0.05, turn_z), "XYZ"),
            subdiv=2,
            rng=rng,
            angularity=0.25,
            mat_idx=0,
        )

    return create_mesh_obj("escape_doorway_masonry", bm, [mat_stone, mat_core])


def build_sand_mounds(mat_sand):
    """Wind-rippled desert sand-avalanche cones (Gallery floor S12) + Tomb Front spilling drift (SR4 13a)."""
    rng = random.Random(9005)
    bm = bmesh.new()

    # 3 Gallery floor sand cones from world/layout.json Area 9 solids[2..4] (bases resting on y = -3.5)
    cones = [
        ((-1.6, -3.5, -95.0), 1.05, 1.05, 0.72),
        ((0.2, -3.5, -90.0), 0.78, 0.78, 0.52),
        ((1.2, -3.5, -86.0), 0.55, 0.55, 0.36),
    ]
    for (cx, cy, cz), rx, ry, h in cones:
        add_sand_avalanche_mound(bm, three_to_blender(cx, cy, cz), rx, ry, h, rings=7, seg=22, rng=rng, mat_idx=0)

    # Spilling doorway sand-avalanche drift at Tomb Front (SR4 13a)
    add_sand_avalanche_mound(
        bm,
        three_to_blender(0.0, -0.82, 2.35),
        rx=3.20,
        ry=2.15,
        height=1.18,
        rings=8,
        seg=26,
        rng=rng,
        mat_idx=0,
    )

    return create_mesh_obj("escape_sand_mounds", bm, [mat_sand])


def build_doorway_frame(mat_stone, mat_core):
    """Fractured dust-choked sandstone doorway jambs & cracked cavetto headers for Gallery exit (SR3 12) & Tomb Front (SR4 13a)."""
    rng = random.Random(9006)
    bm = bmesh.new()

    def add_portal_frame(cx: float, floor_y: float, cz: float, open_w: float, open_h: float, jamb_w: float, depth: float):
        # Left & right battered/fractured jamb courses (stacked 4 courses each)
        courses = 4
        course_h = open_h / courses
        for side in (-1.0, 1.0):
            for ic in range(courses):
                jx = cx + side * (open_w * 0.5 + jamb_w * 0.5)
                jy = floor_y + (ic + 0.5) * course_h
                add_fractured_box(
                    bm,
                    three_to_blender(jx, jy, cz),
                    Vector((jamb_w, depth, course_h * 0.98)),
                    Euler((rng.uniform(-0.02, 0.02), rng.uniform(-0.02, 0.02), rng.uniform(-0.03, 0.03)), "XYZ"),
                    cuts=2,
                    rng=rng,
                    chip=0.06,
                    mat_idx=0,
                )
        # Split cavetto-cornice header beam spanning top of doorway
        total_w = open_w + jamb_w * 2.0 + 0.35
        hy = floor_y + open_h + 0.34
        add_fractured_box(
            bm,
            three_to_blender(cx - total_w * 0.24, hy, cz),
            Vector((total_w * 0.52, depth * 1.15, 0.64)),
            Euler((0.03, -0.04, 0.01), "XYZ"),
            cuts=2,
            rng=rng,
            chip=0.07,
            mat_idx=0,
        )
        add_fractured_box(
            bm,
            three_to_blender(cx + total_w * 0.24, hy + 0.03, cz),
            Vector((total_w * 0.52, depth * 1.15, 0.64)),
            Euler((-0.02, 0.05, -0.01), "XYZ"),
            cuts=2,
            rng=rng,
            chip=0.07,
            mat_idx=0,
        )

    # 1. Gallery exit doorway frame (Area 7 -> Area 6 threshold, z = -70.6, floor y = -3.5, matches SR3 12!)
    add_portal_frame(cx=0.0, floor_y=-3.5, cz=-70.55, open_w=2.90, open_h=3.45, jamb_w=0.58, depth=0.68)

    # 2. Tomb Front exterior doorway frame (Area 2 threshold, z = 0.25, floor y = 0.0, matches SR4 13a!)
    add_portal_frame(cx=0.0, floor_y=-0.10, cz=0.25, open_w=2.85, open_h=3.40, jamb_w=0.62, depth=0.72)

    return create_mesh_obj("escape_doorway_frame", bm, [mat_stone, mat_core])


def main():
    clear_scene()
    os.makedirs(PUBLIC_ESCAPE_DIR, exist_ok=True)
    os.makedirs(WORK_DIR, exist_ok=True)

    # Shared procedural Cycles materials (strictly zero emissive on matte stone/sand)
    mat_limestone = make_limestone_material(
        "mat_escape_limestone",
        col_dark=(0.13, 0.088, 0.052, 1.0),
        col_light=(0.36, 0.26, 0.16, 1.0),
        rough_base=0.84,
        scale=4.2,
        bump_strength=0.48,
    )
    mat_fracture_core = make_limestone_material(
        "mat_escape_fracture_core",
        col_dark=(0.22, 0.16, 0.10, 1.0),
        col_light=(0.48, 0.37, 0.24, 1.0),
        rough_base=0.88,
        scale=7.5,
        bump_strength=0.55,
    )
    mat_star_plaster = make_star_ceiling_plaster_material("mat_escape_star_plaster")
    mat_sand = make_sand_avalanche_material("mat_escape_sand")

    specs = [
        (
            "fractured_lintels",
            "Fractured sandstone tomb lintels with carved star frieze relief (SR4 13a & Area 4)",
            build_fractured_lintels(mat_limestone, mat_fracture_core),
        ),
        (
            "falling_blocks",
            "Two-sided falling ceiling slab with indigo/gold star plaster and fractured limestone core (SR3 12)",
            build_falling_blocks(mat_fracture_core, mat_star_plaster),
        ),
        (
            "broken_pillar_drums",
            "Cracked and spalled sandstone pillar drums with scattered rubble chips (SR3 12 & Area 4)",
            build_broken_pillar_drums(mat_limestone, mat_fracture_core),
        ),
        (
            "doorway_masonry",
            "Collapsing Tomb Front doorway boulder heap (~22 sculpted blocks) and 2 court boulders (SR4 13a)",
            build_doorway_masonry(mat_limestone, mat_fracture_core),
        ),
        (
            "sand_mounds",
            "Wind-rippled sand-avalanche floor cones and Tomb Front doorway avalanche drift (SR3 12 & SR4 13a)",
            build_sand_mounds(mat_sand),
        ),
        (
            "doorway_frame",
            "Fractured sandstone doorway jambs and split cavetto headers for Gallery exit and Tomb Front",
            build_doorway_frame(mat_limestone, mat_fracture_core),
        ),
    ]

    entries = []
    total_tris = 0
    total_draw_calls = 0
    total_glb_bytes = 0
    total_tex_bytes = 0

    for asset_id, desc, obj in specs:
        entry = bake_and_export_asset(obj, asset_id, desc, res=1024)
        entries.append(entry)
        total_tris += entry["metrics"]["triangles"]
        total_draw_calls += entry["metrics"]["drawCalls"]
        total_glb_bytes += entry["glbBytes"]
        total_tex_bytes += entry["maps"]["bytes"]

    manifest = {
        "unit": "escape",
        "areaId": "9",
        "builtBy": "blender",
        "blenderVersion": bpy.app.version_string,
        "totals": {
            "assets": len(entries),
            "triangles": total_tris,
            "drawCalls": total_draw_calls,
            "glbMb": round(total_glb_bytes / (1024 * 1024), 3),
            "textureMb": round(total_tex_bytes / (1024 * 1024), 3),
            "emissive": False,
        },
        "assets": entries,
    }
    manifest_path = os.path.join(PUBLIC_ESCAPE_DIR, "manifest.json")
    with open(manifest_path, "w", encoding="utf-8") as f:
        json.dump(manifest, f, indent=2)
    print(
        f"[escape] manifest written: {manifest_path} | "
        f"totals: {total_tris} tris, {total_draw_calls} draw calls, "
        f"glb={manifest['totals']['glbMb']} MB, tex={manifest['totals']['textureMb']} MB"
    )

    blend_path = os.path.join(WORK_DIR, "escape_hero.blend")
    bpy.ops.wm.save_as_mainfile(filepath=blend_path)
    print(f"[escape] saved blend: {blend_path}")


if __name__ == "__main__":
    main()
