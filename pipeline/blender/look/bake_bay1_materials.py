"""Bake photographed CC0 PBR materials + sculpted high-poly normals/AO/ORM for Bay Left 1.

Uses only the 6 verified CC0 Poly Haven sets logged in ASSETS.md & CREDITS.md:
  - large_sandstone_blocks_01 (floor slabs)
  - old_sandstone_02 (plinth stone, exposed stone under flaked plaster)
  - blue_plaster_weathered (weathered lapis/blue gallery plaster & painted pillar bands)
  - coast_sand_01 (drifted desert sand & dust accumulation)
  - metal_plate_02 (hammered gold & wrought iron micro-normal/roughness)
  - green_metal_rust (patinated bronze torch cup)

Outputs to public/assets/gallery/bay1/maps/:
  - <part>_albedo.png (sRGB 8-bit PNG)
  - <part>_normal.png (Linear tangent-space 8-bit PNG)
  - <part>_orm.png    (Linear 8-bit PNG: R=AO, G=Roughness, B=Metallic)

Run via:
  .tools/blender-4.5.17-linux-x64/blender --background --python pipeline/blender/look/bake_bay1_materials.py
"""
import math
import os
import sys

import bpy
import numpy as np

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "gallery")))
from common import OUT_WORK_DIR, PUBLIC_MAPS_DIR, SOURCES_DIR

PARTS = [
    ("king_left1", 1024),
    ("plinth_left1", 512),
    ("pillar_left2", 1024),
    ("torch_left2", 512),
    ("wall_left_bay1", 1024),
    ("floor_bay1", 1024),
]


def load_cc0_set(asset_id):
    """Load diff (sRGB), nor_gl (Non-Color), rough (Non-Color) images for a Poly Haven set."""
    adir = os.path.join(SOURCES_DIR, asset_id)
    out = {}
    for key, cs in [("diff", "sRGB"), ("nor_gl", "Non-Color"), ("rough", "Non-Color")]:
        p = os.path.join(adir, f"{asset_id}_{key}_1k.png")
        if not os.path.exists(p):
            raise FileNotFoundError(f"Missing CC0 texture: {p}")
        img = bpy.data.images.load(p, check_existing=True)
        img.colorspace_settings.name = cs
        out[key] = img
    return out


def _add_box_tex(nodes, links, img, coord_socket, scale=(1.0, 1.0, 1.0)):
    """Add a world-space box-projected image texture node (zero seams)."""
    mapping = nodes.new("ShaderNodeMapping")
    mapping.inputs["Scale"].default_value = scale
    links.new(coord_socket, mapping.inputs["Vector"])

    tex = nodes.new("ShaderNodeTexImage")
    tex.image = img
    tex.projection = "BOX"
    tex.projection_blend = 0.25
    links.new(mapping.outputs["Vector"], tex.inputs["Vector"])
    return tex


def _make_base_shader(name):
    """Create or replace a node-based Cycles material returning (mat, nodes, links, bsdf, out, tex_coord)."""
    mat = bpy.data.materials.get(name)
    if mat is None:
        mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    tc = nt.nodes.new("ShaderNodeTexCoord")
    return mat, nt.nodes, nt.links, bsdf, out, tc


def _wire_normal(nodes, links, nor_img, coord_socket, scale, strength, bsdf):
    tex_n = _add_box_tex(nodes, links, nor_img, coord_socket, scale)
    nmap = nodes.new("ShaderNodeNormalMap")
    nmap.inputs["Strength"].default_value = strength
    links.new(tex_n.outputs["Color"], nmap.inputs["Color"])
    links.new(nmap.outputs["Normal"], bsdf.inputs["Normal"])
    return nmap


def _mix_rgb(nodes, links, fac_socket_or_val, col_a, col_b, blend="MIX"):
    mix = nodes.new("ShaderNodeMix")
    mix.data_type = "RGBA"
    mix.blend_type = blend
    if isinstance(fac_socket_or_val, (int, float)):
        mix.inputs["Factor"].default_value = float(fac_socket_or_val)
    else:
        links.new(fac_socket_or_val, mix.inputs["Factor"])
    if isinstance(col_a, tuple):
        mix.inputs[6].default_value = col_a
    else:
        links.new(col_a, mix.inputs[6])
    if isinstance(col_b, tuple):
        mix.inputs[7].default_value = col_b
    else:
        links.new(col_b, mix.inputs[7])
    return mix.outputs[2]


def _remap_roughness(nodes, links, rough_img, coord_socket, scale, r_min, r_max, bsdf):
    tex_r = _add_box_tex(nodes, links, rough_img, coord_socket, scale)
    mr = nodes.new("ShaderNodeMapRange")
    mr.inputs["From Min"].default_value = 0.0
    mr.inputs["From Max"].default_value = 1.0
    mr.inputs["To Min"].default_value = r_min
    mr.inputs["To Max"].default_value = r_max
    links.new(tex_r.outputs["Color"], mr.inputs["Value"])
    links.new(mr.outputs["Result"], bsdf.inputs["Roughness"])
    return mr.outputs["Result"]


def _add_ao_dirt(nodes, links, base_col_socket, dirt_col=(0.08, 0.055, 0.035, 1.0), strength=0.45, dist=0.28):
    ao = nodes.new("ShaderNodeAmbientOcclusion")
    ao.samples = 8
    ao.inputs["Distance"].default_value = dist
    ramp = nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.25
    ramp.color_ramp.elements[0].color = (strength, strength, strength, 1.0)
    ramp.color_ramp.elements[1].position = 0.85
    ramp.color_ramp.elements[1].color = (0.0, 0.0, 0.0, 1.0)
    links.new(ao.outputs["AO"], ramp.inputs["Fac"])
    return _mix_rgb(nodes, links, ramp.outputs["Color"], base_col_socket, dirt_col)


def _add_floor_dust(nodes, links, base_col_socket, sand_tex_col, z_low=-3.52, z_high=-2.95, max_blend=0.55):
    """Blend photographed coast_sand_01 dust near floor height (y = -3.5 in Three.js -> z = -3.5 in Blender)."""
    geom = nodes.new("ShaderNodeNewGeometry")
    sep = nodes.new("ShaderNodeSeparateXYZ")
    links.new(geom.outputs["Position"], sep.inputs["Vector"])
    mr = nodes.new("ShaderNodeMapRange")
    mr.clamp = True
    mr.inputs["From Min"].default_value = z_low
    mr.inputs["From Max"].default_value = z_high
    mr.inputs["To Min"].default_value = max_blend
    mr.inputs["To Max"].default_value = 0.0
    links.new(sep.outputs["Z"], mr.inputs["Value"])
    return _mix_rgb(nodes, links, mr.outputs["Result"], base_col_socket, sand_tex_col)


def build_all_materials(cc0):
    """Build photorealistic Cycles materials from the 6 photographed CC0 sets."""
    sandstone = cc0["large_sandstone_blocks_01"]
    old_stone = cc0["old_sandstone_02"]
    plaster = cc0["blue_plaster_weathered"]
    sand = cc0["coast_sand_01"]
    metal = cc0["metal_plate_02"]
    patina = cc0["green_metal_rust"]

    # 1. Hammered ancient gold (King 1 & Pillar shaft) — rich luminous yellow gold (kit/04-LOOK.md)
    for mname, gold_tint, r_lo, r_hi, add_soot in [
        ("king_gold", (0.98, 0.76, 0.22, 1.0), 0.16, 0.34, False),
        ("pillar_gold", (0.95, 0.72, 0.20, 1.0), 0.18, 0.38, True),
    ]:
        _, nodes, links, bsdf, _, tc = _make_base_shader(mname)
        tex_m = _add_box_tex(nodes, links, metal["diff"], tc.outputs["Object"], (1.6, 1.6, 1.6))
        col = _mix_rgb(nodes, links, 0.14, gold_tint, tex_m.outputs["Color"], blend="MULTIPLY")
        col = _add_ao_dirt(nodes, links, col, dirt_col=(0.18, 0.10, 0.025, 1.0), strength=0.42, dist=0.20)
        if add_soot:
            tex_s = _add_box_tex(nodes, links, sand["diff"], tc.outputs["Object"], (1.2, 1.2, 1.2))
            col = _add_floor_dust(nodes, links, col, tex_s.outputs["Color"], -3.52, -3.05, 0.55)
        links.new(col, bsdf.inputs["Base Color"])
        bsdf.inputs["Metallic"].default_value = 0.84
        _remap_roughness(nodes, links, metal["rough"], tc.outputs["Object"], (1.6, 1.6, 1.6), r_lo, r_hi, bsdf)
        _wire_normal(nodes, links, metal["nor_gl"], tc.outputs["Object"], (1.6, 1.6, 1.6), 0.30, bsdf)

    # 2. King 1 inlays (lapis blue, turquoise cabochon, terracotta red, black glass eye/brow inlay)
    for mname, tint, r_lo, r_hi, met in [
        ("king_lapis", (0.06, 0.18, 0.68, 1.0), 0.24, 0.48, 0.08),
        ("king_turquoise", (0.05, 0.62, 0.56, 1.0), 0.18, 0.38, 0.05),
        ("king_terracotta", (0.58, 0.11, 0.06, 1.0), 0.36, 0.62, 0.02),
        ("king_obsidian", (0.015, 0.015, 0.022, 1.0), 0.08, 0.18, 0.05),
    ]:
        _, nodes, links, bsdf, _, tc = _make_base_shader(mname)
        tex_p = _add_box_tex(nodes, links, plaster["diff"], tc.outputs["Object"], (2.5, 2.5, 2.5))
        col = _mix_rgb(nodes, links, 0.22, tint, tex_p.outputs["Color"], blend="MULTIPLY")
        col = _add_ao_dirt(nodes, links, col, dirt_col=(0.02, 0.02, 0.03, 1.0), strength=0.35, dist=0.12)
        links.new(col, bsdf.inputs["Base Color"])
        bsdf.inputs["Metallic"].default_value = met
        _remap_roughness(nodes, links, plaster["rough"], tc.outputs["Object"], (2.5, 2.5, 2.5), r_lo, r_hi, bsdf)
        _wire_normal(nodes, links, plaster["nor_gl"], tc.outputs["Object"], (2.5, 2.5, 2.5), 0.25, bsdf)

    # 3. Plinth weathered grey-buff sandstone + drifted sand collar at floor
    _, nodes, links, bsdf, _, tc = _make_base_shader("plinth_stone")
    tex_st = _add_box_tex(nodes, links, old_stone["diff"], tc.outputs["Object"], (0.9, 0.9, 0.9))
    hsv = nodes.new("ShaderNodeHueSaturation")
    hsv.inputs["Saturation"].default_value = 0.48  # weathered dusty grey-buff as in LOOK & T-D
    hsv.inputs["Value"].default_value = 0.85
    links.new(tex_st.outputs["Color"], hsv.inputs["Color"])
    tex_sd = _add_box_tex(nodes, links, sand["diff"], tc.outputs["Object"], (1.2, 1.2, 1.2))
    col = _add_floor_dust(nodes, links, hsv.outputs["Color"], tex_sd.outputs["Color"], -3.52, -3.10, 0.52)
    col = _add_ao_dirt(nodes, links, col, dirt_col=(0.05, 0.04, 0.03, 1.0), strength=0.45, dist=0.35)
    links.new(col, bsdf.inputs["Base Color"])
    bsdf.inputs["Metallic"].default_value = 0.0
    _remap_roughness(nodes, links, old_stone["rough"], tc.outputs["Object"], (0.9, 0.9, 0.9), 0.72, 0.95, bsdf)
    _wire_normal(nodes, links, old_stone["nor_gl"], tc.outputs["Object"], (0.9, 0.9, 0.9), 0.85, bsdf)

    # 4. Pillar painted architectural bands (lower chevron drum, upper vertical stripes, flared capital)
    # Driven by photographed blue_plaster_weathered flaking & normal/roughness so paint is weathered & ancient
    for mname, mode in [
        ("pillar_lower_chevron", "chevron"),
        ("pillar_upper_stripes", "stripes"),
        ("pillar_capital", "capital"),
    ]:
        _, nodes, links, bsdf, _, tc = _make_base_shader(mname)
        geom = nodes.new("ShaderNodeNewGeometry")
        # Compute local cylindrical angle around pillar axis (-3.95, 77.35)
        vec_sub = nodes.new("ShaderNodeVectorMath")
        vec_sub.operation = "SUBTRACT"
        vec_sub.inputs[1].default_value = (-3.95, 77.35, -3.50)
        links.new(geom.outputs["Position"], vec_sub.inputs[0])
        sep = nodes.new("ShaderNodeSeparateXYZ")
        links.new(vec_sub.outputs["Vector"], sep.inputs["Vector"])

        atan = nodes.new("ShaderNodeMath")
        atan.operation = "ARCTAN2"
        links.new(sep.outputs["Y"], atan.inputs[0])
        links.new(sep.outputs["X"], atan.inputs[1])

        wave = nodes.new("ShaderNodeTexWave")
        wave.wave_type = "BANDS"
        wave.bands_direction = "X"
        wave.wave_profile = "SAW"
        wave.inputs["Distortion"].default_value = 0.35
        wave.inputs["Detail"].default_value = 1.5
        comb = nodes.new("ShaderNodeCombineXYZ")
        if mode == "chevron":
            # Zigzag chevron bands around drum
            tri = nodes.new("ShaderNodeMath")
            tri.operation = "PINGPONG"
            tri.inputs[1].default_value = 0.5
            mul_a = nodes.new("ShaderNodeMath")
            mul_a.operation = "MULTIPLY"
            mul_a.inputs[1].default_value = 2.6
            links.new(atan.outputs["Value"], mul_a.inputs[0])
            links.new(mul_a.outputs["Value"], tri.inputs[0])
            add_z = nodes.new("ShaderNodeMath")
            add_z.operation = "ADD"
            links.new(sep.outputs["Z"], add_z.inputs[0])
            links.new(tri.outputs["Value"], add_z.inputs[1])
            links.new(add_z.outputs["Value"], comb.inputs["X"])
            wave.inputs["Scale"].default_value = 1.35
        elif mode == "stripes":
            # Vertical stripes of lapis, crimson, turquoise, gold
            links.new(atan.outputs["Value"], comb.inputs["X"])
            wave.inputs["Scale"].default_value = 1.9
        else:
            # Capital: bold chevron-lotus petals (Z + pingpong(angle)) matching LOOK's ornate painted bell capital
            tri_c = nodes.new("ShaderNodeMath")
            tri_c.operation = "PINGPONG"
            tri_c.inputs[1].default_value = 0.35
            mul_c = nodes.new("ShaderNodeMath")
            mul_c.operation = "MULTIPLY"
            mul_c.inputs[1].default_value = 2.55
            links.new(atan.outputs["Value"], mul_c.inputs[0])
            links.new(mul_c.outputs["Value"], tri_c.inputs[0])
            add_zc = nodes.new("ShaderNodeMath")
            add_zc.operation = "ADD"
            links.new(sep.outputs["Z"], add_zc.inputs[0])
            links.new(tri_c.outputs["Value"], add_zc.inputs[1])
            links.new(add_zc.outputs["Value"], comb.inputs["X"])
            wave.inputs["Scale"].default_value = 1.65
        links.new(comb.outputs["Vector"], wave.inputs["Vector"])

        ramp = nodes.new("ShaderNodeValToRGB")
        ramp.color_ramp.interpolation = "CONSTANT"
        e0 = ramp.color_ramp.elements[0]
        e0.position = 0.0
        e0.color = (0.06, 0.14, 0.46, 1.0)  # deep lapis blue
        e1 = ramp.color_ramp.elements[1]
        e1.position = 0.26
        e1.color = (0.62, 0.12, 0.06, 1.0)  # terracotta crimson
        e2 = ramp.color_ramp.elements.new(0.52)
        e2.color = (0.08, 0.52, 0.46, 1.0)  # turquoise green-blue
        e3 = ramp.color_ramp.elements.new(0.76)
        e3.color = (0.90, 0.66, 0.20, 1.0)  # ochre gold
        links.new(wave.outputs["Fac"], ramp.inputs["Fac"])

        tex_p = _add_box_tex(nodes, links, plaster["diff"], tc.outputs["Object"], (1.4, 1.4, 1.4))
        col = _mix_rgb(nodes, links, 0.24, ramp.outputs["Color"], tex_p.outputs["Color"], blend="MULTIPLY")
        col = _add_ao_dirt(nodes, links, col, dirt_col=(0.06, 0.04, 0.025, 1.0), strength=0.45, dist=0.24)
        links.new(col, bsdf.inputs["Base Color"])
        bsdf.inputs["Metallic"].default_value = 0.12
        _remap_roughness(nodes, links, plaster["rough"], tc.outputs["Object"], (1.4, 1.4, 1.4), 0.50, 0.86, bsdf)
        _wire_normal(nodes, links, plaster["nor_gl"], tc.outputs["Object"], (1.4, 1.4, 1.4), 0.65, bsdf)

    # 5. Pillar weathered scar (cracked plaster exposing dark stone)
    _, nodes, links, bsdf, _, tc = _make_base_shader("pillar_scar")
    tex_sc = _add_box_tex(nodes, links, old_stone["diff"], tc.outputs["Object"], (1.8, 1.8, 1.8))
    col = _mix_rgb(nodes, links, 0.65, tex_sc.outputs["Color"], (0.07, 0.05, 0.035, 1.0))
    links.new(col, bsdf.inputs["Base Color"])
    bsdf.inputs["Metallic"].default_value = 0.0
    _remap_roughness(nodes, links, old_stone["rough"], tc.outputs["Object"], (1.8, 1.8, 1.8), 0.80, 0.98, bsdf)
    _wire_normal(nodes, links, old_stone["nor_gl"], tc.outputs["Object"], (1.8, 1.8, 1.8), 1.0, bsdf)

    # 6. Wall torch materials (forged wrought iron, patinated bronze cup, glowing ember bed)
    _, nodes, links, bsdf, _, tc = _make_base_shader("torch_iron")
    tex_ir = _add_box_tex(nodes, links, metal["diff"], tc.outputs["Object"], (3.0, 3.0, 3.0))
    col = _mix_rgb(nodes, links, 0.72, tex_ir.outputs["Color"], (0.045, 0.04, 0.038, 1.0))
    links.new(col, bsdf.inputs["Base Color"])
    bsdf.inputs["Metallic"].default_value = 0.85
    _remap_roughness(nodes, links, metal["rough"], tc.outputs["Object"], (3.0, 3.0, 3.0), 0.42, 0.72, bsdf)
    _wire_normal(nodes, links, metal["nor_gl"], tc.outputs["Object"], (3.0, 3.0, 3.0), 0.65, bsdf)

    _, nodes, links, bsdf, _, tc = _make_base_shader("torch_bronze")
    tex_br = _add_box_tex(nodes, links, patina["diff"], tc.outputs["Object"], (2.8, 2.8, 2.8))
    col = _mix_rgb(nodes, links, 0.45, (0.38, 0.24, 0.11, 1.0), tex_br.outputs["Color"])
    links.new(col, bsdf.inputs["Base Color"])
    bsdf.inputs["Metallic"].default_value = 0.78
    _remap_roughness(nodes, links, patina["rough"], tc.outputs["Object"], (2.8, 2.8, 2.8), 0.35, 0.68, bsdf)
    _wire_normal(nodes, links, patina["nor_gl"], tc.outputs["Object"], (2.8, 2.8, 2.8), 0.55, bsdf)

    _, nodes, links, bsdf, _, tc = _make_base_shader("torch_embers")
    tex_em = _add_box_tex(nodes, links, old_stone["diff"], tc.outputs["Object"], (4.0, 4.0, 4.0))
    col = _mix_rgb(nodes, links, 0.65, (0.95, 0.34, 0.05, 1.0), (0.12, 0.04, 0.02, 1.0))
    links.new(col, bsdf.inputs["Base Color"])
    bsdf.inputs["Metallic"].default_value = 0.0
    bsdf.inputs["Roughness"].default_value = 0.90

    # 7. Painted side wall materials (deep royal indigo-lapis plaster, deep crimson dado, gold trim, exposed stone)
    _, nodes, links, bsdf, _, tc = _make_base_shader("wall_blue_plaster")
    tex_wp = _add_box_tex(nodes, links, plaster["diff"], tc.outputs["Object"], (0.65, 0.65, 0.65))
    # Deep royal indigo-blue matching LOOK (never pale plaster)
    col = _mix_rgb(nodes, links, 0.88, tex_wp.outputs["Color"], (0.025, 0.068, 0.24, 1.0), blend="MULTIPLY")
    col = _add_ao_dirt(nodes, links, col, dirt_col=(0.015, 0.015, 0.025, 1.0), strength=0.42, dist=0.35)
    links.new(col, bsdf.inputs["Base Color"])
    bsdf.inputs["Metallic"].default_value = 0.0
    _remap_roughness(nodes, links, plaster["rough"], tc.outputs["Object"], (0.65, 0.65, 0.65), 0.62, 0.90, bsdf)
    _wire_normal(nodes, links, plaster["nor_gl"], tc.outputs["Object"], (0.65, 0.65, 0.65), 0.72, bsdf)

    _, nodes, links, bsdf, _, tc = _make_base_shader("wall_dado_red")
    tex_wd = _add_box_tex(nodes, links, plaster["diff"], tc.outputs["Object"], (0.7, 0.7, 0.7))
    col = _mix_rgb(nodes, links, 0.85, tex_wd.outputs["Color"], (0.34, 0.055, 0.038, 1.0), blend="MULTIPLY")
    tex_sd2 = _add_box_tex(nodes, links, sand["diff"], tc.outputs["Object"], (1.0, 1.0, 1.0))
    col = _add_floor_dust(nodes, links, col, tex_sd2.outputs["Color"], -3.52, -2.95, 0.60)
    links.new(col, bsdf.inputs["Base Color"])
    bsdf.inputs["Metallic"].default_value = 0.0
    _remap_roughness(nodes, links, plaster["rough"], tc.outputs["Object"], (0.7, 0.7, 0.7), 0.68, 0.94, bsdf)
    _wire_normal(nodes, links, plaster["nor_gl"], tc.outputs["Object"], (0.7, 0.7, 0.7), 0.65, bsdf)

    _, nodes, links, bsdf, _, tc = _make_base_shader("wall_trim_gold")
    tex_wt = _add_box_tex(nodes, links, plaster["diff"], tc.outputs["Object"], (1.0, 1.0, 1.0))
    col = _mix_rgb(nodes, links, 0.45, (0.66, 0.46, 0.14, 1.0), tex_wt.outputs["Color"], blend="MULTIPLY")
    links.new(col, bsdf.inputs["Base Color"])
    bsdf.inputs["Metallic"].default_value = 0.42
    _remap_roughness(nodes, links, plaster["rough"], tc.outputs["Object"], (1.0, 1.0, 1.0), 0.40, 0.75, bsdf)
    _wire_normal(nodes, links, plaster["nor_gl"], tc.outputs["Object"], (1.0, 1.0, 1.0), 0.55, bsdf)

    _, nodes, links, bsdf, _, tc = _make_base_shader("wall_exposed_stone")
    tex_ws = _add_box_tex(nodes, links, old_stone["diff"], tc.outputs["Object"], (0.9, 0.9, 0.9))
    links.new(tex_ws.outputs["Color"], bsdf.inputs["Base Color"])
    bsdf.inputs["Metallic"].default_value = 0.0
    _remap_roughness(nodes, links, old_stone["rough"], tc.outputs["Object"], (0.9, 0.9, 0.9), 0.78, 0.96, bsdf)
    _wire_normal(nodes, links, old_stone["nor_gl"], tc.outputs["Object"], (0.9, 0.9, 0.9), 0.90, bsdf)

    # 8. Floor stone slabs (large_sandstone_blocks_01) + drifted desert sand (coast_sand_01)
    _, nodes, links, bsdf, _, tc = _make_base_shader("floor_sandstone")
    tex_fl = _add_box_tex(nodes, links, sandstone["diff"], tc.outputs["Object"], (0.48, 0.48, 0.48))
    hsv_f = nodes.new("ShaderNodeHueSaturation")
    hsv_f.inputs["Saturation"].default_value = 0.95
    hsv_f.inputs["Value"].default_value = 0.92
    links.new(tex_fl.outputs["Color"], hsv_f.inputs["Color"])
    col = _add_ao_dirt(nodes, links, hsv_f.outputs["Color"], dirt_col=(0.08, 0.06, 0.04, 1.0), strength=0.40, dist=0.25)
    links.new(col, bsdf.inputs["Base Color"])
    bsdf.inputs["Metallic"].default_value = 0.0
    _remap_roughness(nodes, links, sandstone["rough"], tc.outputs["Object"], (0.48, 0.48, 0.48), 0.68, 0.92, bsdf)
    _wire_normal(nodes, links, sandstone["nor_gl"], tc.outputs["Object"], (0.48, 0.48, 0.48), 0.85, bsdf)

    _, nodes, links, bsdf, _, tc = _make_base_shader("floor_sand")
    tex_fs = _add_box_tex(nodes, links, sand["diff"], tc.outputs["Object"], (0.85, 0.85, 0.85))
    hsv_s = nodes.new("ShaderNodeHueSaturation")
    hsv_s.inputs["Hue"].default_value = 0.49
    hsv_s.inputs["Saturation"].default_value = 1.15
    hsv_s.inputs["Value"].default_value = 1.02
    links.new(tex_fs.outputs["Color"], hsv_s.inputs["Color"])
    links.new(hsv_s.outputs["Color"], bsdf.inputs["Base Color"])
    bsdf.inputs["Metallic"].default_value = 0.0
    _remap_roughness(nodes, links, sand["rough"], tc.outputs["Object"], (0.85, 0.85, 0.85), 0.80, 0.98, bsdf)
    _wire_normal(nodes, links, sand["nor_gl"], tc.outputs["Object"], (0.85, 0.85, 0.85), 0.70, bsdf)


def _rewire_for_emit_channel(mat, channel):
    """Temporarily route Base Color or Metallic to an Emission shader for exact metallic-safe baking."""
    nt = mat.node_tree
    bsdf = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    out = next(n for n in nt.nodes if n.type == "OUTPUT_MATERIAL")
    emit = nt.nodes.new("ShaderNodeEmission")
    emit.name = "__temp_emit__"
    if channel == "BASE_COLOR":
        inp = bsdf.inputs["Base Color"]
        if inp.is_linked:
            nt.links.new(inp.links[0].from_socket, emit.inputs["Color"])
        else:
            emit.inputs["Color"].default_value = inp.default_value
    elif channel == "METALLIC":
        m_val = float(bsdf.inputs["Metallic"].default_value)
        emit.inputs["Color"].default_value = (m_val, m_val, m_val, 1.0)
    nt.links.new(emit.outputs["Emission"], out.inputs["Surface"])


def _restore_bsdf(mat):
    nt = mat.node_tree
    bsdf = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    out = next(n for n in nt.nodes if n.type == "OUTPUT_MATERIAL")
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    temp = nt.nodes.get("__temp_emit__")
    if temp:
        nt.nodes.remove(temp)


def _prepare_bake_target_node(obj, img):
    """Ensure every material on the low-poly target has an active unselected Image Texture node pointing to img."""
    for slot in obj.material_slots:
        mat = slot.material
        if not mat or not mat.use_nodes:
            continue
        nt = mat.node_tree
        node = nt.nodes.get("__bake_target__")
        if node is None:
            node = nt.nodes.new("ShaderNodeTexImage")
            node.name = "__bake_target__"
        node.image = img
        for n in nt.nodes:
            n.select = False
        node.select = True
        nt.nodes.active = node


def _img_to_numpy(img):
    w, h = img.size
    arr = np.empty(w * h * 4, dtype=np.float32)
    img.pixels.foreach_get(arr)
    return arr.reshape((h, w, 4))


def _save_png(img, filepath, colorspace="sRGB"):
    scene = bpy.context.scene
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGB"
    scene.render.image_settings.color_depth = "8"
    scene.render.image_settings.compression = 15
    scene.view_settings.view_transform = "Standard"
    scene.view_settings.look = "None"
    img.colorspace_settings.name = colorspace
    img.filepath_raw = filepath
    img.file_format = "PNG"
    img.save_render(filepath=filepath, scene=scene) if colorspace == "sRGB" else img.save()


def bake_part(low_name, res):
    """Bake albedo (sRGB), normal (Linear), and packed ORM (Linear) from <low_name>_high -> <low_name>."""
    low = bpy.data.objects[low_name]
    high = bpy.data.objects[f"{low_name}_high"]

    # Ensure primary UVMap is active on low
    low.data.uv_layers.active = low.data.uv_layers["UVMap"]

    # Give low its own lightweight placeholder bake-target material so we never disturb high's shaders
    bake_mat = bpy.data.materials.new(name=f"__bake_mat_{low_name}__")
    bake_mat.use_nodes = True
    low.data.materials.clear()
    low.data.materials.append(bake_mat)

    # Make only low and high visible for clean selected-to-active raycasts
    for o in bpy.data.objects:
        vis = o in (low, high)
        o.hide_viewport = not vis
        o.hide_render = not vis

    bpy.ops.object.select_all(action="DESELECT")
    high.select_set(True)
    low.select_set(True)
    bpy.context.view_layer.objects.active = low

    scene = bpy.context.scene
    scene.render.bake.use_selected_to_active = True
    scene.render.bake.cage_extrusion = 0.045
    scene.render.bake.max_ray_distance = 0.12
    scene.render.bake.margin = 10
    scene.render.bake.margin_type = "EXTEND"

    high_mats = [s.material for s in high.material_slots if s.material]

    # 1. Albedo (sRGB) via Base Color -> Emission bake (metallic-safe!)
    img_albedo = bpy.data.images.new(f"{low_name}_albedo", res, res, alpha=False, float_buffer=True)
    _prepare_bake_target_node(low, img_albedo)
    for m in high_mats:
        _rewire_for_emit_channel(m, "BASE_COLOR")
    scene.cycles.samples = 8
    bpy.ops.object.bake(type="EMIT")
    for m in high_mats:
        _restore_bsdf(m)
    albedo_path = os.path.join(PUBLIC_MAPS_DIR, f"{low_name}_albedo.png")
    img_albedo.filepath_raw = albedo_path
    img_albedo.file_format = "PNG"
    # Convert linear float -> sRGB uint8 via save_render with Standard view transform
    scene.view_settings.view_transform = "Standard"
    scene.view_settings.look = "None"
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGB"
    scene.render.image_settings.color_depth = "8"
    img_albedo.save_render(filepath=albedo_path, scene=scene)

    # 2. Normal (Tangent space, Linear)
    img_norm = bpy.data.images.new(f"{low_name}_normal", res, res, alpha=False, float_buffer=False)
    img_norm.colorspace_settings.name = "Non-Color"
    _prepare_bake_target_node(low, img_norm)
    scene.cycles.samples = 8
    bpy.ops.object.bake(type="NORMAL", normal_space="TANGENT")
    norm_path = os.path.join(PUBLIC_MAPS_DIR, f"{low_name}_normal.png")
    img_norm.filepath_raw = norm_path
    img_norm.file_format = "PNG"
    img_norm.save()

    # 3. AO (R), Roughness (G), Metallic (B) -> packed linear ORM PNG
    img_ao = bpy.data.images.new(f"{low_name}_ao", res, res, alpha=False, float_buffer=True)
    _prepare_bake_target_node(low, img_ao)
    scene.cycles.samples = 16
    bpy.ops.object.bake(type="AO")
    ao_arr = _img_to_numpy(img_ao)[..., 0]

    img_rough = bpy.data.images.new(f"{low_name}_rough", res, res, alpha=False, float_buffer=True)
    _prepare_bake_target_node(low, img_rough)
    scene.cycles.samples = 8
    bpy.ops.object.bake(type="ROUGHNESS")
    rough_arr = _img_to_numpy(img_rough)[..., 0]

    img_met = bpy.data.images.new(f"{low_name}_met", res, res, alpha=False, float_buffer=True)
    _prepare_bake_target_node(low, img_met)
    for m in high_mats:
        _rewire_for_emit_channel(m, "METALLIC")
    scene.cycles.samples = 4
    bpy.ops.object.bake(type="EMIT")
    for m in high_mats:
        _restore_bsdf(m)
    met_arr = _img_to_numpy(img_met)[..., 0]

    orm = np.zeros((res, res, 4), dtype=np.float32)
    orm[..., 0] = np.clip(ao_arr, 0.0, 1.0)
    orm[..., 1] = np.clip(rough_arr, 0.0, 1.0)
    orm[..., 2] = np.clip(met_arr, 0.0, 1.0)
    orm[..., 3] = 1.0

    img_orm = bpy.data.images.new(f"{low_name}_orm", res, res, alpha=False, float_buffer=False)
    img_orm.colorspace_settings.name = "Non-Color"
    img_orm.pixels.foreach_set(orm.ravel())
    orm_path = os.path.join(PUBLIC_MAPS_DIR, f"{low_name}_orm.png")
    img_orm.filepath_raw = orm_path
    img_orm.file_format = "PNG"
    img_orm.save()

    print(
        f"Baked {low_name} ({res}x{res}): "
        f"albedo={os.path.getsize(albedo_path)/1024:.1f}KB, "
        f"normal={os.path.getsize(norm_path)/1024:.1f}KB, "
        f"orm={os.path.getsize(orm_path)/1024:.1f}KB"
    )


def main():
    blend_path = os.path.join(OUT_WORK_DIR, "bay1_scene.blend")
    bpy.ops.wm.open_mainfile(filepath=blend_path)
    os.makedirs(PUBLIC_MAPS_DIR, exist_ok=True)

    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.use_denoising = False
    scene.cycles.use_adaptive_sampling = False
    scene.cycles.max_bounces = 2
    scene.cycles.diffuse_bounces = 2

    cc0 = {
        aid: load_cc0_set(aid)
        for aid in (
            "large_sandstone_blocks_01",
            "old_sandstone_02",
            "blue_plaster_weathered",
            "coast_sand_01",
            "metal_plate_02",
            "green_metal_rust",
        )
    }
    build_all_materials(cc0)

    # Save materials back into bay1_scene.blend so lightmap baking can reuse the calibrated diffuse albedos
    bpy.ops.wm.save_as_mainfile(filepath=blend_path)

    for low_name, res in PARTS:
        bake_part(low_name, res)


if __name__ == "__main__":
    main()
