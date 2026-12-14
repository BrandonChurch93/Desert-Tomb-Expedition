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
    add_chiseled_ashlar_block,
    add_cracked_pillar_drum,
    add_fractured_box,
    add_sand_avalanche_mound,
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


def build_falling_blocks(mat_stone, mat_core, mat_star_plaster):
    """Centered unit (~1.1 m) chiseled falling ceiling masonry slab: stratified sandstone ashlar coffer
    with stepped cleavage ledges and deep indigo/gold star-painted plaster face (SR3 12).
    """
    rng = random.Random(9002)
    bm = bmesh.new()

    # Main beveled, spalled sandstone ceiling coffer block with indigo/gold star plaster on underside
    add_chiseled_ashlar_block(
        bm,
        Vector((0.0, 0.0, 0.0)),
        Vector((1.08, 0.94, 0.44)),
        Euler((0.0, 0.0, 0.0), "XYZ"),
        cuts=2,
        bevel_frac=0.09,
        rng=rng,
        chip=0.05,
        spall_corners=2,
        mat_idx=0,
        core_mat_idx=1,
        bottom_mat_idx=2,
    )
    # Stepped upper sandstone backing course sheared off above the ceiling plaster
    add_chiseled_ashlar_block(
        bm,
        Vector((0.18, 0.12, 0.24)),
        Vector((0.62, 0.54, 0.24)),
        Euler((0.08, -0.10, 0.18), "XYZ"),
        cuts=1,
        bevel_frac=0.10,
        rng=rng,
        chip=0.05,
        spall_corners=2,
        mat_idx=0,
        core_mat_idx=1,
    )
    add_chiseled_ashlar_block(
        bm,
        Vector((-0.26, -0.14, 0.20)),
        Vector((0.46, 0.42, 0.22)),
        Euler((-0.06, 0.12, -0.14), "XYZ"),
        cuts=1,
        bevel_frac=0.10,
        rng=rng,
        chip=0.05,
        spall_corners=1,
        mat_idx=1,
        core_mat_idx=1,
    )

    return create_mesh_obj("escape_falling_blocks", bm, [mat_stone, mat_core, mat_star_plaster])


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
        add_chiseled_ashlar_block(
            bm,
            three_to_blender(cx, cy, cz),
            Vector((rx * 1.9, rz * 1.8, ry * 1.6)),
            Euler((rng.uniform(-0.35, 0.35), rng.uniform(-0.35, 0.35), rng.uniform(0, math.tau)), "XYZ"),
            cuts=1,
            bevel_frac=0.10,
            rng=rng,
            chip=0.06,
            spall_corners=2,
            mat_idx=0,
            core_mat_idx=1,
        )

    return create_mesh_obj("escape_broken_pillar_drums", bm, [mat_stone, mat_core])


def build_doorway_masonry(mat_stone, mat_core):
    """Collapsing Tomb Front doorway masonry pile: 24 chiseled, beveled, stratified sandstone ashlar blocks,
    broken star-frieze stones, and 2 chiseled sandstone court monoliths (SR4 13a — zero icospheres).
    """
    rng = random.Random(9004)
    bm = bmesh.new()

    hc_x, hc_y, hc_z = 0.0, 0.08, 1.65
    hs_x, hs_y, hs_z = 5.8, 2.45, 2.65

    # 24 stacked, tumbled chiseled sandstone ashlar blocks & broken frieze courses choking the doorway
    block_count = 24
    for i in range(block_count):
        tier_frac = i / block_count
        spread_x = (1.0 - tier_frac * 0.58) * (hs_x * 0.42)
        x = hc_x + rng.uniform(-spread_x, spread_x)
        y = hc_y - hs_y * 0.40 + tier_frac * hs_y * 0.84 + rng.uniform(-0.08, 0.08)
        z = hc_z + rng.uniform(-hs_z * 0.36, hs_z * 0.38) * (1.0 - tier_frac * 0.25)

        # Architectural ashlar proportions: elongated wall blocks, heavy lintel wedges, and broken cornice stones
        if i % 5 == 0:
            # Heavy fallen frieze / cornice block with carved relief stars
            bw, bd, bh = rng.uniform(1.15, 1.55), rng.uniform(0.55, 0.72), rng.uniform(0.46, 0.60)
            rot = Euler((rng.uniform(-0.35, 0.35), rng.uniform(-0.35, 0.35), rng.uniform(-0.85, 0.85)), "XYZ")
            pos = three_to_blender(x, y, z)
            add_chiseled_ashlar_block(
                bm, pos, Vector((bw, bd, bh)), rot,
                cuts=2, bevel_frac=0.075, rng=rng, chip=0.05, spall_corners=2,
                mat_idx=0, core_mat_idx=1,
            )
            add_carved_star_frieze(bm, pos, bw * 0.88, bd, bh * 0.90, rot, star_count=3, mat_idx=1)
        else:
            bw = rng.uniform(0.68, 1.28)
            bd = rng.uniform(0.52, 0.92)
            bh = rng.uniform(0.40, 0.72)
            rot = Euler((rng.uniform(-0.48, 0.48), rng.uniform(-0.48, 0.48), rng.uniform(0, math.tau)), "XYZ")
            add_chiseled_ashlar_block(
                bm,
                three_to_blender(x, y, z),
                Vector((bw, bd, bh)),
                rot,
                cuts=1,
                bevel_frac=0.085,
                rng=rng,
                chip=0.055,
                spall_corners=2,
                mat_idx=0 if i % 3 != 0 else 1,
                core_mat_idx=1,
            )

    # Two large chiseled sandstone ashlar monoliths tumbled into the canyon court (world/layout.json Area 9 solids[6..7])
    court_blocks = [
        ((2.2, -0.58, 6.5), (1.85, 1.15, 0.92), Euler((0.12, -0.09, math.radians(24)), "XYZ")),
        ((2.6, -0.78, 9.0), (1.38, 0.92, 0.68), Euler((-0.08, 0.14, math.radians(-16)), "XYZ")),
    ]
    for (bx, by, bz), (sx, sy, sz), rot in court_blocks:
        add_chiseled_ashlar_block(
            bm,
            three_to_blender(bx, by, bz),
            Vector((sx, sy, sz)),
            rot,
            cuts=2,
            bevel_frac=0.08,
            rng=rng,
            chip=0.055,
            spall_corners=2,
            mat_idx=0,
            core_mat_idx=1,
        )

    return create_mesh_obj("escape_doorway_masonry", bm, [mat_stone, mat_core])


def build_toppling_column(mat_stone, mat_core):
    """Sculpted 3-drum fractured Egyptian sandstone column & carved broken lintel capital pivoted at [0,0,0]
    (rising +Y in Three.js / +Z in Blender to 3.2 m) so `fallingKingMesh` tilts cleanly across the gallery aisle
    in `S12` with authentic temple architecture instead of a flat stand-in box!
    """
    rng = random.Random(9007)
    bm = bmesh.new()

    # 1. Lower cracked drum seated at base pivot (z = 0.0 .. 1.05)
    add_cracked_pillar_drum(
        bm,
        Vector((0.0, 0.0, 0.52)),
        radius=0.46,
        height=1.04,
        rot_euler=Euler((0.0, 0.0, 0.15), "XYZ"),
        seg=20,
        rings=4,
        rng=rng,
        mat_outer=0,
        mat_core=1,
    )
    # 2. Mid cracked drum slightly shifted at shear seam (z = 1.02 .. 2.04)
    add_cracked_pillar_drum(
        bm,
        Vector((0.04, -0.02, 1.54)),
        radius=0.44,
        height=1.02,
        rot_euler=Euler((0.04, -0.05, 0.72), "XYZ"),
        seg=20,
        rings=4,
        rng=rng,
        mat_outer=0,
        mat_core=1,
    )
    # 3. Upper flared capital drum (z = 2.02 .. 2.74)
    add_cracked_pillar_drum(
        bm,
        Vector((0.07, -0.03, 2.38)),
        radius=0.52,
        height=0.72,
        rot_euler=Euler((-0.03, 0.06, 1.35), "XYZ"),
        seg=20,
        rings=3,
        rng=rng,
        mat_outer=0,
        mat_core=1,
    )
    # 4. Fractured carved sandstone abacus & broken lintel crown slab on top (z = 2.75 .. 3.22)
    abacus_pos = Vector((0.06, 0.0, 2.98))
    abacus_rot = Euler((0.04, -0.06, 0.12), "XYZ")
    add_chiseled_ashlar_block(
        bm,
        abacus_pos,
        Vector((1.22, 0.96, 0.44)),
        abacus_rot,
        cuts=2,
        bevel_frac=0.08,
        rng=rng,
        chip=0.055,
        spall_corners=2,
        mat_idx=0,
        core_mat_idx=1,
    )
    add_carved_star_frieze(bm, abacus_pos, 1.05, 0.96, 0.40, abacus_rot, star_count=3, mat_idx=1)

    return create_mesh_obj("escape_toppling_column", bm, [mat_stone, mat_core])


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
    # Warm golden-ochre Egyptian tomb sandstone matching SR3 12 & SR4 13a/b
    mat_limestone = make_limestone_material(
        "mat_escape_limestone",
        col_dark=(0.24, 0.145, 0.065, 1.0),
        col_light=(0.58, 0.41, 0.21, 1.0),
        rough_base=0.84,
        scale=4.2,
        bump_strength=0.48,
    )
    mat_fracture_core = make_limestone_material(
        "mat_escape_fracture_core",
        col_dark=(0.34, 0.22, 0.11, 1.0),
        col_light=(0.68, 0.51, 0.29, 1.0),
        rough_base=0.88,
        scale=7.5,
        bump_strength=0.55,
    )
    mat_star_plaster = make_star_ceiling_plaster_material("mat_escape_star_plaster")
    mat_sand = make_sand_avalanche_material("mat_escape_sand")

    specs = [
        (
            "fractured_lintels",
            "Fractured golden-ochre sandstone tomb lintels with carved star frieze relief (SR4 13a & Area 4)",
            build_fractured_lintels(mat_limestone, mat_fracture_core),
        ),
        (
            "falling_blocks",
            "Chiseled sandstone ceiling coffer slab with indigo/gold star plaster and stepped cleavage ledges (SR3 12)",
            build_falling_blocks(mat_limestone, mat_fracture_core, mat_star_plaster),
        ),
        (
            "broken_pillar_drums",
            "Cracked and spalled golden sandstone pillar drums with chiseled masonry chips (SR3 12 & Area 4)",
            build_broken_pillar_drums(mat_limestone, mat_fracture_core),
        ),
        (
            "doorway_masonry",
            "Collapsing Tomb Front doorway ashlar masonry pile (24 beveled sandstone blocks & broken friezes) + 2 court monoliths (SR4 13a)",
            build_doorway_masonry(mat_limestone, mat_fracture_core),
        ),
        (
            "sand_mounds",
            "Wind-rippled sand-avalanche floor cones and Tomb Front doorway avalanche drift (SR3 12 & SR4 13a)",
            build_sand_mounds(mat_sand),
        ),
        (
            "doorway_frame",
            "Fractured golden sandstone doorway jambs and split cavetto headers for Gallery exit and Tomb Front",
            build_doorway_frame(mat_limestone, mat_fracture_core),
        ),
        (
            "toppling_column",
            "Sculpted 3-drum fractured sandstone temple column & carved broken lintel capital for S12 aisle collapse",
            build_toppling_column(mat_limestone, mat_fracture_core),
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
