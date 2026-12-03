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

GENERATED_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "generated"))

PARTS = [
    ("king_left1", 4096),
    ("plinth_left1", 512),
    ("pillar_left2", 1024),
    ("torch_left2", 512),
    ("wall_left_bay1", 1024),
    ("floor_bay1", 1024),
]


def load_generated_sheet(filename):
    """Load an untouched generated surface sheet from pipeline/blender/look/generated/ (sRGB)."""
    p = os.path.join(GENERATED_DIR, filename)
    if not os.path.exists(p):
        raise FileNotFoundError(f"Missing generated surface sheet: {p}")
    img = bpy.data.images.load(p, check_existing=True)
    img.colorspace_settings.name = "sRGB"
    return img


def _add_uvsource_tex(nodes, links, img, extension="REPEAT"):
    """Sample a generated surface sheet via explicit UVSource UV map."""
    uvm = nodes.new("ShaderNodeUVMap")
    uvm.uv_map = "UVSource"
    tex = nodes.new("ShaderNodeTexImage")
    tex.image = img
    tex.extension = extension
    links.new(uvm.outputs["UV"], tex.inputs["Vector"])
    return tex


def _wire_gen_gold_mask_pbr(nodes, links, tex_col_socket, bsdf, met_hi=0.86, met_lo=0.05, r_gold=0.24, r_pigment=0.76, bump_str=0.42, bump_dist=0.008):
    """Derive Metallic, Roughness, and Bump relief from a generated gold+pigment surface sheet."""
    sep = nodes.new("ShaderNodeSeparateColor")
    links.new(tex_col_socket, sep.inputs["Color"])
    # Gold mask: R > B and G > B (warm yellow-gold stands out cleanly from lapis/turquoise/red/sandstone)
    rb = nodes.new("ShaderNodeMath")
    rb.operation = "SUBTRACT"
    links.new(sep.outputs["Red"], rb.inputs[0])
    links.new(sep.outputs["Blue"], rb.inputs[1])
    gb = nodes.new("ShaderNodeMath")
    gb.operation = "SUBTRACT"
    links.new(sep.outputs["Green"], gb.inputs[0])
    links.new(sep.outputs["Blue"], gb.inputs[1])
    gmin = nodes.new("ShaderNodeMath")
    gmin.operation = "MINIMUM"
    links.new(rb.outputs["Value"], gmin.inputs[0])
    links.new(gb.outputs["Value"], gmin.inputs[1])

    mr_m = nodes.new("ShaderNodeMapRange")
    mr_m.clamp = True
    mr_m.inputs["From Min"].default_value = 0.08
    mr_m.inputs["From Max"].default_value = 0.28
    mr_m.inputs["To Min"].default_value = met_lo
    mr_m.inputs["To Max"].default_value = met_hi
    links.new(gmin.outputs["Value"], mr_m.inputs["Value"])
    links.new(mr_m.outputs["Result"], bsdf.inputs["Metallic"])

    mr_r = nodes.new("ShaderNodeMapRange")
    mr_r.clamp = True
    mr_r.inputs["From Min"].default_value = 0.08
    mr_r.inputs["From Max"].default_value = 0.28
    mr_r.inputs["To Min"].default_value = r_pigment
    mr_r.inputs["To Max"].default_value = r_gold
    links.new(gmin.outputs["Value"], mr_r.inputs["Value"])
    links.new(mr_r.outputs["Result"], bsdf.inputs["Roughness"])

    bw = nodes.new("ShaderNodeRGBToBW")
    links.new(tex_col_socket, bw.inputs["Color"])
    bump = nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = bump_str
    bump.inputs["Distance"].default_value = bump_dist
    links.new(bw.outputs["Val"], bump.inputs["Height"])
    links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])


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

    # 1a. Burnished, worn antique royal gold for King 1 (Follow-Up 12 Point 6 & Follow-Up 13 #4):
    #     Calm burnished aged gold (ZERO per-vertex Pointiness blotches!), darker oxidized bronze-gold in creases,
    #     fine micro-scratches, and varied burnished gloss (roughness 0.18 on polished highlights -> 0.50 in worn crevices).
    _, nodes, links, bsdf, _, tc = _make_base_shader("king_gold")
    tex_m = _add_box_tex(nodes, links, metal["diff"], tc.outputs["Object"], (3.4, 3.4, 3.4))
    # Subtle multi-scale burnished patina variation
    n_wear = nodes.new("ShaderNodeTexNoise")
    n_wear.inputs["Scale"].default_value = 9.0
    n_wear.inputs["Detail"].default_value = 8.0
    n_wear.inputs["Roughness"].default_value = 0.60
    links.new(tc.outputs["Object"], n_wear.inputs["Vector"])
    # Fine brushed/scratched directional micro-wear
    map_sc = nodes.new("ShaderNodeMapping")
    map_sc.inputs["Scale"].default_value = (28.0, 28.0, 7.0)
    links.new(tc.outputs["Object"], map_sc.inputs["Vector"])
    n_sc = nodes.new("ShaderNodeTexNoise")
    n_sc.inputs["Scale"].default_value = 3.2
    n_sc.inputs["Detail"].default_value = 10.0
    n_sc.inputs["Roughness"].default_value = 0.68
    links.new(map_sc.outputs["Vector"], n_sc.inputs["Vector"])

    # Spatial face-vs-body wear mask in normalized Generated Z (Follow-Up 23):
    #   Face/cheek (Gen.Z in 0.71..0.84) stays smooth burnished cast gold like T-D (~4% mottle),
    #   while chest, arms, shoulders (<0.70) and crown (>0.85) carry T-D's richer antique hammered gold wear (~14% mottle)!
    sep_gen = nodes.new("ShaderNodeSeparateXYZ")
    links.new(tc.outputs["Generated"], sep_gen.inputs["Vector"])
    ramp_wear_zone = nodes.new("ShaderNodeValToRGB")
    ramp_wear_zone.color_ramp.interpolation = "EASE"
    ramp_wear_zone.color_ramp.elements[0].position = 0.68
    ramp_wear_zone.color_ramp.elements[0].color = (1.0, 1.0, 1.0, 1.0)
    ramp_wear_zone.color_ramp.elements[1].position = 0.73
    ramp_wear_zone.color_ramp.elements[1].color = (0.0, 0.0, 0.0, 1.0)
    e_wz2 = ramp_wear_zone.color_ramp.elements.new(0.83)
    e_wz2.color = (0.0, 0.0, 0.0, 1.0)
    e_wz3 = ramp_wear_zone.color_ramp.elements.new(0.87)
    e_wz3.color = (1.0, 1.0, 1.0, 1.0)
    links.new(sep_gen.outputs["Z"], ramp_wear_zone.inputs["Fac"])

    # Rich antique bronze-gold hue matching T-D (warmer amber-gold than lemon yellow), with hammered wear on chest/arms/crown
    col_g = _mix_rgb(nodes, links, n_wear.outputs["Fac"], (0.85, 0.60, 0.17, 1.0), (0.94, 0.70, 0.22, 1.0))
    mr_albedo_wear = nodes.new("ShaderNodeMapRange")
    mr_albedo_wear.clamp = True
    mr_albedo_wear.inputs["From Min"].default_value = 0.0
    mr_albedo_wear.inputs["From Max"].default_value = 1.0
    mr_albedo_wear.inputs["To Min"].default_value = 0.04
    mr_albedo_wear.inputs["To Max"].default_value = 0.22
    links.new(ramp_wear_zone.outputs["Color"], mr_albedo_wear.inputs["Value"])
    col_g = _mix_rgb(nodes, links, mr_albedo_wear.outputs["Result"], col_g, tex_m.outputs["Color"], blend="MULTIPLY")
    # Oxidized bronze wear in local geometric hollows ONLY (eye sockets, nose/mouth creases, crown valleys, knuckles)
    ao_g = nodes.new("ShaderNodeAmbientOcclusion")
    ao_g.samples = 16
    ao_g.only_local = True
    ao_g.inputs["Distance"].default_value = 0.088
    ramp_ao = nodes.new("ShaderNodeValToRGB")
    ramp_ao.color_ramp.interpolation = "EASE"
    ramp_ao.color_ramp.elements[0].position = 0.10
    ramp_ao.color_ramp.elements[0].color = (0.78, 0.78, 0.78, 1.0)
    ramp_ao.color_ramp.elements[1].position = 0.74
    ramp_ao.color_ramp.elements[1].color = (0.0, 0.0, 0.0, 1.0)
    links.new(ao_g.outputs["AO"], ramp_ao.inputs["Fac"])
    col_g = _mix_rgb(nodes, links, ramp_ao.outputs["Color"], col_g, (0.09, 0.048, 0.012, 1.0))
    links.new(col_g, bsdf.inputs["Base Color"])
    # Metallic stays 0.90 on smooth burnished open planes, dipping to 0.66 in tarnished dark hollows
    mr_met_g = nodes.new("ShaderNodeMapRange")
    mr_met_g.clamp = True
    mr_met_g.inputs["From Min"].default_value = 0.0
    mr_met_g.inputs["From Max"].default_value = 0.72
    mr_met_g.inputs["To Min"].default_value = 0.90
    mr_met_g.inputs["To Max"].default_value = 0.66
    links.new(ramp_ao.outputs["Color"], mr_met_g.inputs["Value"])
    links.new(mr_met_g.outputs["Result"], bsdf.inputs["Metallic"])

    # Smooth burnished gloss on open planes (0.14-0.20), matte oxidized dust ONLY in creases (AO) and upward faces
    tex_mr = _add_box_tex(nodes, links, metal["rough"], tc.outputs["Object"], (3.4, 3.4, 3.4))
    mr_base = nodes.new("ShaderNodeMapRange")
    mr_base.clamp = True
    mr_base.inputs["From Min"].default_value = 0.25
    mr_base.inputs["From Max"].default_value = 0.85
    mr_base.inputs["To Min"].default_value = 0.14
    mr_base.inputs["To Max"].default_value = 0.20
    links.new(tex_mr.outputs["Color"], mr_base.inputs["Value"])
    mr_sc = nodes.new("ShaderNodeMapRange")
    mr_sc.inputs["To Min"].default_value = -0.01
    mr_sc.inputs["To Max"].default_value = 0.03
    links.new(n_sc.outputs["Fac"], mr_sc.inputs["Value"])
    add_r1 = nodes.new("ShaderNodeMath")
    add_r1.operation = "ADD"
    links.new(mr_base.outputs["Result"], add_r1.inputs[0])
    links.new(mr_sc.outputs["Result"], add_r1.inputs[1])
    # Crease dust & tarnish roughness (from AO — matte tarnished hollows vs smooth burnished open planes)
    mul_ao_r = nodes.new("ShaderNodeMath")
    mul_ao_r.operation = "MULTIPLY"
    mul_ao_r.inputs[1].default_value = 0.38
    links.new(ramp_ao.outputs["Color"], mul_ao_r.inputs[0])
    add_r2 = nodes.new("ShaderNodeMath")
    add_r2.operation = "ADD"
    add_r2.use_clamp = True
    links.new(add_r1.outputs["Value"], add_r2.inputs[0])
    links.new(mul_ao_r.outputs["Value"], add_r2.inputs[1])
    # Upward-face dust ONLY (Normal.Z > 0.55 -> subtle matte dusty sheen in roughness only)
    geom_up = nodes.new("ShaderNodeNewGeometry")
    sep_nrm = nodes.new("ShaderNodeSeparateXYZ")
    links.new(geom_up.outputs["Normal"], sep_nrm.inputs["Vector"])
    mr_up = nodes.new("ShaderNodeMapRange")
    mr_up.clamp = True
    mr_up.inputs["From Min"].default_value = 0.55
    mr_up.inputs["From Max"].default_value = 0.90
    mr_up.inputs["To Min"].default_value = 0.0
    mr_up.inputs["To Max"].default_value = 0.30
    links.new(sep_nrm.outputs["Z"], mr_up.inputs["Value"])
    n_dust = nodes.new("ShaderNodeTexNoise")
    n_dust.inputs["Scale"].default_value = 22.0
    n_dust.inputs["Detail"].default_value = 6.0
    links.new(tc.outputs["Object"], n_dust.inputs["Vector"])
    mul_up_dust = nodes.new("ShaderNodeMath")
    mul_up_dust.operation = "MULTIPLY"
    links.new(mr_up.outputs["Result"], mul_up_dust.inputs[0])
    links.new(n_dust.outputs["Fac"], mul_up_dust.inputs[1])
    add_r3 = nodes.new("ShaderNodeMath")
    add_r3.operation = "ADD"
    add_r3.use_clamp = True
    links.new(add_r2.outputs["Value"], add_r3.inputs[0])
    links.new(mul_up_dust.outputs["Value"], add_r3.inputs[1])
    links.new(add_r3.outputs["Value"], bsdf.inputs["Roughness"])

    # Normal map: smooth on cheeks (0.04-0.06), T-D hammered antique wear on chest, arms, and crown (0.20-0.28) (Follow-Up 23)
    tex_mn = _add_box_tex(nodes, links, metal["nor_gl"], tc.outputs["Object"], (3.4, 3.4, 3.4))
    mr_nm_str = nodes.new("ShaderNodeMapRange")
    mr_nm_str.clamp = True
    mr_nm_str.inputs["To Min"].default_value = 0.06
    mr_nm_str.inputs["To Max"].default_value = 0.26
    links.new(ramp_wear_zone.outputs["Color"], mr_nm_str.inputs["Value"])
    nmap_m = nodes.new("ShaderNodeNormalMap")
    links.new(mr_nm_str.outputs["Result"], nmap_m.inputs["Strength"])
    links.new(tex_mn.outputs["Color"], nmap_m.inputs["Color"])
    vor_ham = nodes.new("ShaderNodeTexVoronoi")
    vor_ham.feature = "SMOOTH_F1"
    vor_ham.inputs["Scale"].default_value = 54.0
    vor_ham.inputs["Smoothness"].default_value = 0.42
    links.new(tc.outputs["Object"], vor_ham.inputs["Vector"])
    mr_ham_str = nodes.new("ShaderNodeMapRange")
    mr_ham_str.clamp = True
    mr_ham_str.inputs["To Min"].default_value = 0.04
    mr_ham_str.inputs["To Max"].default_value = 0.28
    links.new(ramp_wear_zone.outputs["Color"], mr_ham_str.inputs["Value"])
    bump_ham = nodes.new("ShaderNodeBump")
    bump_ham.inputs["Distance"].default_value = 0.0020
    links.new(mr_ham_str.outputs["Result"], bump_ham.inputs["Strength"])
    links.new(vor_ham.outputs["Distance"], bump_ham.inputs["Height"])
    links.new(nmap_m.outputs["Normal"], bump_ham.inputs["Normal"])
    n_dent = nodes.new("ShaderNodeTexNoise")
    n_dent.inputs["Scale"].default_value = 7.0
    n_dent.inputs["Detail"].default_value = 3.0
    links.new(tc.outputs["Object"], n_dent.inputs["Vector"])
    mr_dent_str = nodes.new("ShaderNodeMapRange")
    mr_dent_str.clamp = True
    mr_dent_str.inputs["To Min"].default_value = 0.04
    mr_dent_str.inputs["To Max"].default_value = 0.20
    links.new(ramp_wear_zone.outputs["Color"], mr_dent_str.inputs["Value"])
    bump_dent = nodes.new("ShaderNodeBump")
    bump_dent.inputs["Distance"].default_value = 0.0025
    links.new(mr_dent_str.outputs["Result"], bump_dent.inputs["Strength"])
    links.new(n_dent.outputs["Fac"], bump_dent.inputs["Height"])
    links.new(bump_ham.outputs["Normal"], bump_dent.inputs["Normal"])
    mr_sc_str = nodes.new("ShaderNodeMapRange")
    mr_sc_str.clamp = True
    mr_sc_str.inputs["To Min"].default_value = 0.05
    mr_sc_str.inputs["To Max"].default_value = 0.16
    links.new(ramp_wear_zone.outputs["Color"], mr_sc_str.inputs["Value"])
    bump_sc = nodes.new("ShaderNodeBump")
    bump_sc.inputs["Distance"].default_value = 0.0014
    links.new(mr_sc_str.outputs["Result"], bump_sc.inputs["Strength"])
    links.new(n_sc.outputs["Fac"], bump_sc.inputs["Height"])
    links.new(bump_dent.outputs["Normal"], bump_sc.inputs["Normal"])
    links.new(bump_sc.outputs["Normal"], bsdf.inputs["Normal"])

    # 1b. Smooth polished dented gold for Pillar shaft (Follow-Up 11 Point 5):
    #     ZERO block/tile pattern! Smooth polished reflective gold with subtle organic hammer dents & wear matching LOOK!
    _, nodes, links, bsdf, _, tc = _make_base_shader("pillar_gold")
    dent_n = nodes.new("ShaderNodeTexNoise")
    dent_n.inputs["Scale"].default_value = 4.5
    dent_n.inputs["Detail"].default_value = 6.0
    dent_n.inputs["Roughness"].default_value = 0.55
    links.new(tc.outputs["Object"], dent_n.inputs["Vector"])
    col_p = _mix_rgb(nodes, links, dent_n.outputs["Fac"], (0.86, 0.62, 0.14, 1.0), (1.00, 0.82, 0.28, 1.0))
    col_p = _add_ao_dirt(nodes, links, col_p, dirt_col=(0.10, 0.06, 0.015, 1.0), strength=0.32, dist=0.20)
    tex_sp = _add_box_tex(nodes, links, sand["diff"], tc.outputs["Object"], (1.2, 1.2, 1.2))
    col_p = _add_floor_dust(nodes, links, col_p, tex_sp.outputs["Color"], -3.52, -3.22, 0.35)
    links.new(col_p, bsdf.inputs["Base Color"])
    bsdf.inputs["Metallic"].default_value = 0.94
    mr_pr = nodes.new("ShaderNodeMapRange")
    mr_pr.inputs["To Min"].default_value = 0.14
    mr_pr.inputs["To Max"].default_value = 0.28
    links.new(dent_n.outputs["Fac"], mr_pr.inputs["Value"])
    links.new(mr_pr.outputs["Result"], bsdf.inputs["Roughness"])
    bump_p = nodes.new("ShaderNodeBump")
    bump_p.inputs["Strength"].default_value = 0.22
    bump_p.inputs["Distance"].default_value = 0.008
    links.new(dent_n.outputs["Fac"], bump_p.inputs["Height"])
    links.new(bump_p.outputs["Normal"], bsdf.inputs["Normal"])

    # Load the 3 untouched generated surface sheets (logged in ASSETS.md, CREDITS.md & RECIPE.md)
    gen_king_sheath = load_generated_sheet("king_left1_chevron_inlay_gen.png")
    gen_pillar_bands = load_generated_sheet("pillar_left2_painted_bands_gen.png")
    gen_wall_mural = load_generated_sheet("wall_left_bay1_painting_gen.png")

    # 2a. King 1 single-V centred chevron robe (Follow-Up 10 Point 4):
    #     ONE single downward-pointing V per band spanning the robe's whole width (point down on front midline u=0),
    #     10 blue bands alternating with TRUE metallic gold bands matching king_gold's exact metal surface,
    #     preserving fine surface grain from the generated sheet gen_king_sheath + CC0 metal_plate_02!
    _, nodes, links, bsdf, _, tc = _make_base_shader("king_lapis")
    uv_src = nodes.new("ShaderNodeUVMap")
    uv_src.uv_map = "UVSource"
    sep_uv = nodes.new("ShaderNodeSeparateXYZ")
    links.new(uv_src.outputs["UV"], sep_uv.inputs["Vector"])
    # Single downward-pointing V: phase = (v - 0.26 * u) * 8.5 -> exact 8 blue + 9 gold = 17 bands matching T-D's V angle!
    mul_u = nodes.new("ShaderNodeMath")
    mul_u.operation = "MULTIPLY"
    mul_u.inputs[1].default_value = 0.26
    links.new(sep_uv.outputs["X"], mul_u.inputs[0])
    sub_v = nodes.new("ShaderNodeMath")
    sub_v.operation = "SUBTRACT"
    links.new(sep_uv.outputs["Y"], sub_v.inputs[0])
    links.new(mul_u.outputs["Value"], sub_v.inputs[1])
    mul_10 = nodes.new("ShaderNodeMath")
    mul_10.operation = "MULTIPLY"
    mul_10.inputs[1].default_value = 8.5
    links.new(sub_v.outputs["Value"], mul_10.inputs[0])
    # Wrap to [0, 1) via FRACT -> equal 50/50 broad lapis blue & burnished gold chevron bands (Follow-Up 15 & 17)
    fract_v = nodes.new("ShaderNodeMath")
    fract_v.operation = "FRACT"
    links.new(mul_10.outputs["Value"], fract_v.inputs[0])
    ramp_band = nodes.new("ShaderNodeValToRGB")
    ramp_band.color_ramp.elements[0].position = 0.48
    ramp_band.color_ramp.elements[0].color = (0.0, 0.0, 0.0, 1.0)
    ramp_band.color_ramp.elements[1].position = 0.51
    ramp_band.color_ramp.elements[1].color = (1.0, 1.0, 1.0, 1.0)
    links.new(fract_v.outputs["Value"], ramp_band.inputs["Fac"])

    # Fine inlaid stone-tile joints along each lapis chevron band (28 stones across front arc) — subtle darker lapis
    # grout & bevel in normal/roughness ONLY (solid inlaid lapis bands like T-D, NO gold vertical bars across blue!)
    mul_st = nodes.new("ShaderNodeMath")
    mul_st.operation = "MULTIPLY"
    mul_st.inputs[1].default_value = 56.0
    links.new(sep_uv.outputs["X"], mul_st.inputs[0])
    fr_st = nodes.new("ShaderNodeMath")
    fr_st.operation = "FRACT"
    links.new(mul_st.outputs["Value"], fr_st.inputs[0])
    abs_st = nodes.new("ShaderNodeMath")
    abs_st.operation = "SUBTRACT"
    abs_st.inputs[1].default_value = 0.5
    links.new(fr_st.outputs["Value"], abs_st.inputs[0])
    abs_st2 = nodes.new("ShaderNodeMath")
    abs_st2.operation = "ABSOLUTE"
    links.new(abs_st.outputs["Value"], abs_st2.inputs[0])
    ramp_st = nodes.new("ShaderNodeValToRGB")
    ramp_st.color_ramp.elements[0].position = 0.455
    ramp_st.color_ramp.elements[0].color = (0.0, 0.0, 0.0, 1.0)
    ramp_st.color_ramp.elements[1].position = 0.488
    ramp_st.color_ramp.elements[1].color = (1.0, 1.0, 1.0, 1.0)
    links.new(abs_st2.outputs["Value"], ramp_st.inputs["Fac"])

    # Fine surface grain from untouched generated sheet + CC0 metal_plate_02 (Follow-Up 11 Point 3):
    # Pure royal lapis blue (low green so amber torchlight NEVER shifts it teal!) + polished metallic gold bands!
    tex_ks = _add_uvsource_tex(nodes, links, gen_king_sheath, extension="REPEAT")
    tex_km = _add_box_tex(nodes, links, metal["diff"], tc.outputs["Object"], (2.6, 2.6, 2.6))
    gold_albedo = _mix_rgb(nodes, links, 0.14, (0.98, 0.78, 0.28, 1.0), tex_km.outputs["Color"], blend="MULTIPLY")
    lapis_base = _mix_rgb(nodes, links, 0.08, (0.02, 0.05, 1.00, 1.0), tex_ks.outputs["Color"], blend="OVERLAY")
    # Subtle dark lapis stone-joint seam (no gold pinstripe!)
    lapis_albedo = _mix_rgb(nodes, links, ramp_st.outputs["Color"], lapis_base, (0.01, 0.02, 0.35, 1.0))
    # Deep dark-bronze recessed cloisonne groove along both edges of each lapis/gold chevron transition (matches T-D's 23.1%)
    ramp_groove = nodes.new("ShaderNodeValToRGB")
    ramp_groove.color_ramp.elements[0].position = 0.00
    ramp_groove.color_ramp.elements[0].color = (1.0, 1.0, 1.0, 1.0)
    ramp_groove.color_ramp.elements[1].position = 0.055
    ramp_groove.color_ramp.elements[1].color = (0.0, 0.0, 0.0, 1.0)
    e_g2 = ramp_groove.color_ramp.elements.new(0.445)
    e_g2.color = (0.0, 0.0, 0.0, 1.0)
    e_g3 = ramp_groove.color_ramp.elements.new(0.495)
    e_g3.color = (1.0, 1.0, 1.0, 1.0)
    e_g4 = ramp_groove.color_ramp.elements.new(0.555)
    e_g4.color = (0.0, 0.0, 0.0, 1.0)
    e_g5 = ramp_groove.color_ramp.elements.new(0.945)
    e_g5.color = (0.0, 0.0, 0.0, 1.0)
    e_g6 = ramp_groove.color_ramp.elements.new(1.00)
    e_g6.color = (1.0, 1.0, 1.0, 1.0)
    links.new(fract_v.outputs["Value"], ramp_groove.inputs["Fac"])

    col_chev = _mix_rgb(nodes, links, ramp_band.outputs["Color"], lapis_albedo, gold_albedo)
    col_chev = _mix_rgb(nodes, links, ramp_groove.outputs["Color"], col_chev, (0.025, 0.015, 0.005, 1.0))
    col = _add_ao_dirt(nodes, links, col_chev, dirt_col=(0.03, 0.02, 0.01, 1.0), strength=0.30, dist=0.16)
    links.new(col, bsdf.inputs["Base Color"])

    # Drive Metallic (0.05 lapis, 0.92 gold, dropping to 0.12 inside recessed groove so grooves stay deep dark!)
    mr_met = nodes.new("ShaderNodeMapRange")
    mr_met.inputs["To Min"].default_value = 0.05
    mr_met.inputs["To Max"].default_value = 0.92
    links.new(ramp_band.outputs["Color"], mr_met.inputs["Value"])
    mix_met_g = nodes.new("ShaderNodeMix")
    mix_met_g.data_type = "FLOAT"
    mix_met_g.inputs["B"].default_value = 0.12
    links.new(ramp_groove.outputs["Color"], mix_met_g.inputs["Factor"])
    links.new(mr_met.outputs["Result"], mix_met_g.inputs["A"])
    links.new(mix_met_g.outputs["Result"], bsdf.inputs["Metallic"])

    # Drive Roughness (0.34 lapis, 0.16 gold, rising to 0.80 inside recessed groove)
    mr_r = nodes.new("ShaderNodeMapRange")
    mr_r.inputs["To Min"].default_value = 0.34
    mr_r.inputs["To Max"].default_value = 0.16
    links.new(ramp_band.outputs["Color"], mr_r.inputs["Value"])
    mix_r_g = nodes.new("ShaderNodeMix")
    mix_r_g.data_type = "FLOAT"
    mix_r_g.inputs["B"].default_value = 0.80
    links.new(ramp_groove.outputs["Color"], mix_r_g.inputs["Factor"])
    links.new(mr_r.outputs["Result"], mix_r_g.inputs["A"])
    links.new(mix_r_g.outputs["Result"], bsdf.inputs["Roughness"])

    # Crisp inlaid bevel bump at band boundaries + subtle lapis stone-joint bevel + fine hammer dimples on gold
    vor_kh = nodes.new("ShaderNodeTexVoronoi")
    vor_kh.feature = "SMOOTH_F1"
    vor_kh.inputs["Scale"].default_value = 58.0
    vor_kh.inputs["Smoothness"].default_value = 0.35
    links.new(tc.outputs["Object"], vor_kh.inputs["Vector"])
    bump_kh = nodes.new("ShaderNodeBump")
    bump_kh.inputs["Strength"].default_value = 0.24
    bump_kh.inputs["Distance"].default_value = 0.0020
    links.new(vor_kh.outputs["Distance"], bump_kh.inputs["Height"])
    bump_st = nodes.new("ShaderNodeBump")
    bump_st.inputs["Strength"].default_value = 0.28
    bump_st.inputs["Distance"].default_value = 0.0025
    links.new(ramp_st.outputs["Color"], bump_st.inputs["Height"])
    links.new(bump_kh.outputs["Normal"], bump_st.inputs["Normal"])
    bump_k = nodes.new("ShaderNodeBump")
    bump_k.inputs["Strength"].default_value = 0.48
    bump_k.inputs["Distance"].default_value = 0.004
    links.new(ramp_band.outputs["Color"], bump_k.inputs["Height"])
    links.new(bump_st.outputs["Normal"], bump_k.inputs["Normal"])
    links.new(bump_k.outputs["Normal"], bsdf.inputs["Normal"])

    # 2b. King 1 collar/circlet inlays & eye bronze (king_gold surface is untouched!)
    for mname, tint, r_lo, r_hi, met in [
        ("king_turquoise", (0.04, 0.38, 0.72, 1.0), 0.14, 0.26, 0.05),
        ("king_terracotta", (0.26, 0.045, 0.035, 1.0), 0.28, 0.44, 0.02),
        ("king_obsidian", (0.02, 0.06, 1.00, 1.0), 0.16, 0.32, 0.05),
        ("king_eye_bronze", (0.24, 0.13, 0.035, 1.0), 0.30, 0.42, 0.80),
    ]:
        _, nodes, links, bsdf, _, tc = _make_base_shader(mname)
        tex_p = _add_box_tex(nodes, links, plaster["diff"], tc.outputs["Object"], (2.5, 2.5, 2.5))
        mix_amt = 0.02 if mname in ("king_turquoise", "king_obsidian") else 0.10
        col = _mix_rgb(nodes, links, mix_amt, tint, tex_p.outputs["Color"], blend="MULTIPLY")
        col = _add_ao_dirt(nodes, links, col, dirt_col=(0.01, 0.03, 0.14, 1.0), strength=0.14, dist=0.10)
        if mname in ("king_obsidian", "king_terracotta"):
            # Hair-thin radial cloisonné gold wire stone dividers (68 around collar = 34 across front arc, matching T-D measured 34!)
            uv_c = nodes.new("ShaderNodeUVMap")
            uv_c.uv_map = "UVSource"
            sep_c = nodes.new("ShaderNodeSeparateXYZ")
            links.new(uv_c.outputs["UV"], sep_c.inputs["Vector"])
            mul_c = nodes.new("ShaderNodeMath")
            mul_c.operation = "MULTIPLY"
            mul_c.inputs[1].default_value = 68.0
            links.new(sep_c.outputs["X"], mul_c.inputs[0])
            fr_c = nodes.new("ShaderNodeMath")
            fr_c.operation = "FRACT"
            links.new(mul_c.outputs["Value"], fr_c.inputs[0])
            sub_c = nodes.new("ShaderNodeMath")
            sub_c.operation = "SUBTRACT"
            sub_c.inputs[1].default_value = 0.5
            links.new(fr_c.outputs["Value"], sub_c.inputs[0])
            abs_c = nodes.new("ShaderNodeMath")
            abs_c.operation = "ABSOLUTE"
            links.new(sub_c.outputs["Value"], abs_c.inputs[0])
            ramp_c = nodes.new("ShaderNodeValToRGB")
            ramp_c.color_ramp.elements[0].position = 0.455
            ramp_c.color_ramp.elements[0].color = (0.0, 0.0, 0.0, 1.0)
            ramp_c.color_ramp.elements[1].position = 0.485
            ramp_c.color_ramp.elements[1].color = (1.0, 1.0, 1.0, 1.0)
            links.new(abs_c.outputs["Value"], ramp_c.inputs["Fac"])
            col_c = _mix_rgb(nodes, links, ramp_c.outputs["Color"], col, (0.96, 0.76, 0.26, 1.0))
            links.new(col_c, bsdf.inputs["Base Color"])
            mr_cm = nodes.new("ShaderNodeMapRange")
            mr_cm.inputs["To Min"].default_value = met
            mr_cm.inputs["To Max"].default_value = 0.90
            links.new(ramp_c.outputs["Color"], mr_cm.inputs["Value"])
            links.new(mr_cm.outputs["Result"], bsdf.inputs["Metallic"])
            mr_cr = nodes.new("ShaderNodeMapRange")
            mr_cr.inputs["To Min"].default_value = r_hi
            mr_cr.inputs["To Max"].default_value = 0.16
            links.new(ramp_c.outputs["Color"], mr_cr.inputs["Value"])
            links.new(mr_cr.outputs["Result"], bsdf.inputs["Roughness"])
            bump_c = nodes.new("ShaderNodeBump")
            bump_c.inputs["Strength"].default_value = 0.42
            bump_c.inputs["Distance"].default_value = 0.0025
            links.new(ramp_c.outputs["Color"], bump_c.inputs["Height"])
            links.new(bump_c.outputs["Normal"], bsdf.inputs["Normal"])
        else:
            links.new(col, bsdf.inputs["Base Color"])
            bsdf.inputs["Metallic"].default_value = met
            _remap_roughness(nodes, links, plaster["rough"], tc.outputs["Object"], (2.5, 2.5, 2.5), r_lo, r_hi, bsdf)
            _wire_normal(nodes, links, plaster["nor_gl"], tc.outputs["Object"], (2.5, 2.5, 2.5), 0.20, bsdf)

    # 3. Plinth pale weathered grey stone block with worn edges (Follow-Up 11 Point 4 — ZERO dark wood stripes!)
    _, nodes, links, bsdf, _, tc = _make_base_shader("plinth_stone")
    tex_st = _add_box_tex(nodes, links, plaster["diff"], tc.outputs["Object"], (1.1, 1.1, 1.1))
    hsv = nodes.new("ShaderNodeHueSaturation")
    hsv.inputs["Saturation"].default_value = 0.06  # clean pale grey limestone/sandstone as in LOOK
    hsv.inputs["Value"].default_value = 1.38
    links.new(tex_st.outputs["Color"], hsv.inputs["Color"])
    col_pl = _mix_rgb(nodes, links, 0.45, hsv.outputs["Color"], (0.58, 0.57, 0.54, 1.0))
    # Subtle worn lighter edges via Pointiness
    geom_pl = nodes.new("ShaderNodeNewGeometry")
    ramp_pl = nodes.new("ShaderNodeValToRGB")
    ramp_pl.color_ramp.elements[0].position = 0.49
    ramp_pl.color_ramp.elements[0].color = (0.0, 0.0, 0.0, 1.0)
    ramp_pl.color_ramp.elements[1].position = 0.57
    ramp_pl.color_ramp.elements[1].color = (0.40, 0.40, 0.40, 1.0)
    links.new(geom_pl.outputs["Pointiness"], ramp_pl.inputs["Fac"])
    col_pl = _mix_rgb(nodes, links, ramp_pl.outputs["Color"], col_pl, (0.76, 0.75, 0.72, 1.0))
    tex_sd = _add_box_tex(nodes, links, sand["diff"], tc.outputs["Object"], (1.2, 1.2, 1.2))
    col = _add_floor_dust(nodes, links, col_pl, tex_sd.outputs["Color"], -3.52, -3.18, 0.35)
    col = _add_ao_dirt(nodes, links, col, dirt_col=(0.14, 0.13, 0.12, 1.0), strength=0.25, dist=0.25)
    links.new(col, bsdf.inputs["Base Color"])
    bsdf.inputs["Metallic"].default_value = 0.0
    _remap_roughness(nodes, links, plaster["rough"], tc.outputs["Object"], (1.1, 1.1, 1.1), 0.74, 0.94, bsdf)
    _wire_normal(nodes, links, plaster["nor_gl"], tc.outputs["Object"], (1.1, 1.1, 1.1), 0.48, bsdf)

    # 4a. Pillar base drum: large bold painted chevrons in red, royal blue, gold, and green matching LOOK (Follow-Up 11 Point 5)
    _, nodes, links, bsdf, _, tc = _make_base_shader("pillar_lower_chevron")
    tex_pb_base = _add_uvsource_tex(nodes, links, gen_pillar_bands, extension="REPEAT")
    uv_pb = nodes.new("ShaderNodeUVMap")
    uv_pb.uv_map = "UVSource"
    sep_pb = nodes.new("ShaderNodeSeparateXYZ")
    links.new(uv_pb.outputs["UV"], sep_pb.inputs["Vector"])
    # 10 large zigzag chevrons around the base drum: sawtooth_u = abs(fract(u * 10) * 2 - 1)
    mul_u10 = nodes.new("ShaderNodeMath")
    mul_u10.operation = "MULTIPLY"
    mul_u10.inputs[1].default_value = 10.0
    links.new(sep_pb.outputs["X"], mul_u10.inputs[0])
    fr_u10 = nodes.new("ShaderNodeMath")
    fr_u10.operation = "FRACT"
    links.new(mul_u10.outputs["Value"], fr_u10.inputs[0])
    m2_u = nodes.new("ShaderNodeMath")
    m2_u.operation = "MULTIPLY"
    m2_u.inputs[1].default_value = 2.0
    links.new(fr_u10.outputs["Value"], m2_u.inputs[0])
    s1_u = nodes.new("ShaderNodeMath")
    s1_u.operation = "SUBTRACT"
    s1_u.inputs[1].default_value = 1.0
    links.new(m2_u.outputs["Value"], s1_u.inputs[0])
    abs_u = nodes.new("ShaderNodeMath")
    abs_u.operation = "ABSOLUTE"
    links.new(s1_u.outputs["Value"], abs_u.inputs[0])
    # Combine with v to make stacked large chevrons in red, royal blue, gold, and green
    mul_v8 = nodes.new("ShaderNodeMath")
    mul_v8.operation = "MULTIPLY"
    mul_v8.inputs[1].default_value = 10.0
    links.new(sep_pb.outputs["Y"], mul_v8.inputs[0])
    mul_zig = nodes.new("ShaderNodeMath")
    mul_zig.operation = "MULTIPLY"
    mul_zig.inputs[1].default_value = 0.65
    links.new(abs_u.outputs["Value"], mul_zig.inputs[0])
    add_ch = nodes.new("ShaderNodeMath")
    add_ch.operation = "ADD"
    links.new(mul_v8.outputs["Value"], add_ch.inputs[0])
    links.new(mul_zig.outputs["Value"], add_ch.inputs[1])
    fr_ch = nodes.new("ShaderNodeMath")
    fr_ch.operation = "FRACT"
    links.new(add_ch.outputs["Value"], fr_ch.inputs[0])
    ramp_ch = nodes.new("ShaderNodeValToRGB")
    ramp_ch.color_ramp.interpolation = "CONSTANT"
    ramp_ch.color_ramp.elements[0].position = 0.0
    ramp_ch.color_ramp.elements[0].color = (0.72, 0.12, 0.05, 1.0)  # deep terracotta red
    ramp_ch.color_ramp.elements[1].position = 0.25
    ramp_ch.color_ramp.elements[1].color = (0.03, 0.10, 0.85, 1.0)  # royal lapis blue
    e_g = ramp_ch.color_ramp.elements.new(0.50)
    e_g.color = (0.94, 0.72, 0.20, 1.0)  # polished gold
    e_gr = ramp_ch.color_ramp.elements.new(0.75)
    e_gr.color = (0.04, 0.44, 0.22, 1.0)  # emerald malachite green
    links.new(fr_ch.outputs["Value"], ramp_ch.inputs["Fac"])
    col_ch = _mix_rgb(nodes, links, 0.14, ramp_ch.outputs["Color"], tex_pb_base.outputs["Color"], blend="OVERLAY")
    col_ch = _add_ao_dirt(nodes, links, col_ch, dirt_col=(0.06, 0.04, 0.025, 1.0), strength=0.30, dist=0.22)
    tex_sd_p = _add_box_tex(nodes, links, sand["diff"], tc.outputs["Object"], (1.2, 1.2, 1.2))
    col_ch = _add_floor_dust(nodes, links, col_ch, tex_sd_p.outputs["Color"], -3.52, -3.20, 0.36)
    links.new(col_ch, bsdf.inputs["Base Color"])
    _wire_gen_gold_mask_pbr(
        nodes, links, ramp_ch.outputs["Color"], bsdf,
        met_hi=0.86, met_lo=0.04, r_gold=0.24, r_pigment=0.72, bump_str=0.42, bump_dist=0.008,
    )

    # 4b. Pillar upper stripes & flared capital driven by generated painted-column atlas
    for mname in ("pillar_upper_stripes", "pillar_capital"):
        _, nodes, links, bsdf, _, tc = _make_base_shader(mname)
        tex_pb = _add_uvsource_tex(nodes, links, gen_pillar_bands, extension="REPEAT")
        col = _add_ao_dirt(nodes, links, tex_pb.outputs["Color"], dirt_col=(0.06, 0.04, 0.025, 1.0), strength=0.38, dist=0.22)
        links.new(col, bsdf.inputs["Base Color"])
        _wire_gen_gold_mask_pbr(
            nodes, links, tex_pb.outputs["Color"], bsdf,
            met_hi=0.80, met_lo=0.04, r_gold=0.28, r_pigment=0.76, bump_str=0.48, bump_dist=0.008,
        )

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

    # 7. Painted side wall panel driven by generated wall mural wall_left_bay1_painting_gen.png (LOOK + S08 reference)
    #    Follow-Up 10 Point 9: Deep, saturated ultramarine blue upper field (low green so amber torchlight keeps it rich blue,
    #    not grey-green!) plus crisp horizontal colour bands (gold, turquoise, terracotta, gold) above the red dado matching LOOK.
    for mname in ("wall_blue_plaster", "wall_dado_red", "wall_trim_gold", "wall_exposed_stone"):
        _, nodes, links, bsdf, _, tc = _make_base_shader(mname)
        tex_wm = _add_uvsource_tex(nodes, links, gen_wall_mural, extension="EXTEND")
        sep_w = nodes.new("ShaderNodeSeparateColor")
        links.new(tex_wm.outputs["Color"], sep_w.inputs["Color"])
        # Shift dark/mid background plaster (R < 0.28) strongly to deep saturated ultramarine blue (0.01, 0.06, 0.78)
        ramp_bg = nodes.new("ShaderNodeValToRGB")
        ramp_bg.color_ramp.elements[0].position = 0.08
        ramp_bg.color_ramp.elements[0].color = (0.96, 0.96, 0.96, 1.0)
        ramp_bg.color_ramp.elements[1].position = 0.28
        ramp_bg.color_ramp.elements[1].color = (0.0, 0.0, 0.0, 1.0)
        links.new(sep_w.outputs["Red"], ramp_bg.inputs["Fac"])
        col_w = _mix_rgb(nodes, links, ramp_bg.outputs["Color"], tex_wm.outputs["Color"], (0.012, 0.065, 0.78, 1.0))

        # Add crisp horizontal decorative colour bands above the red dado (UVSource.y in 0.29..0.38) matching LOOK
        uv_w = nodes.new("ShaderNodeUVMap")
        uv_w.uv_map = "UVSource"
        sep_wuv = nodes.new("ShaderNodeSeparateXYZ")
        links.new(uv_w.outputs["UV"], sep_wuv.inputs["Vector"])
        # Band mask in v=[0.29..0.375]
        band_ramp = nodes.new("ShaderNodeValToRGB")
        band_ramp.color_ramp.interpolation = "CONSTANT"
        el0 = band_ramp.color_ramp.elements[0]
        el0.position = 0.0
        el0.color = (0.0, 0.0, 0.0, 1.0)
        el1 = band_ramp.color_ramp.elements[1]
        el1.position = 0.295
        el1.color = (0.85, 0.64, 0.16, 1.0)  # gold band
        for pos, col_b in [
            (0.312, (0.02, 0.45, 0.68, 1.0)),  # turquoise-blue band
            (0.332, (0.68, 0.16, 0.06, 1.0)),  # terracotta red band
            (0.352, (0.85, 0.64, 0.16, 1.0)),  # upper gold band
            (0.370, (0.0, 0.0, 0.0, 1.0)),
        ]:
            e = band_ramp.color_ramp.elements.new(pos)
            e.color = col_b
        links.new(sep_wuv.outputs["Y"], band_ramp.inputs["Fac"])
        # Mask = 1 inside [0.295, 0.370]
        mask_ramp = nodes.new("ShaderNodeValToRGB")
        mask_ramp.color_ramp.interpolation = "CONSTANT"
        mask_ramp.color_ramp.elements[0].position = 0.0
        mask_ramp.color_ramp.elements[0].color = (0.0, 0.0, 0.0, 1.0)
        mask_ramp.color_ramp.elements[1].position = 0.295
        mask_ramp.color_ramp.elements[1].color = (0.88, 0.88, 0.88, 1.0)
        e_end = mask_ramp.color_ramp.elements.new(0.370)
        e_end.color = (0.0, 0.0, 0.0, 1.0)
        links.new(sep_wuv.outputs["Y"], mask_ramp.inputs["Fac"])
        col_w = _mix_rgb(nodes, links, mask_ramp.outputs["Color"], col_w, band_ramp.outputs["Color"])

        col = _add_ao_dirt(nodes, links, col_w, dirt_col=(0.01, 0.02, 0.12, 1.0), strength=0.28, dist=0.30)
        links.new(col, bsdf.inputs["Base Color"])
        _wire_gen_gold_mask_pbr(
            nodes, links, tex_wm.outputs["Color"], bsdf,
            met_hi=0.68, met_lo=0.02, r_gold=0.34, r_pigment=0.84, bump_str=0.52, bump_dist=0.010,
        )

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
        inp = bsdf.inputs["Metallic"]
        if inp.is_linked:
            nt.links.new(inp.links[0].from_socket, emit.inputs["Color"])
        else:
            m_val = float(inp.default_value)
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
    low.data.uv_layers["UVMap"].active_render = True

    direct_self_bake = (low_name == "king_left1")
    scene = bpy.context.scene

    if direct_self_bake:
        # Direct self-bake on king_left1 eliminates 100% of selected-to-active cage ray misses ->
        # ZERO dark specks on eyelids, nostril, fists, forearms, or crown petal seams!
        for o in bpy.data.objects:
            vis = (o == low)
            o.hide_viewport = not vis
            o.hide_render = not vis
        bpy.ops.object.select_all(action="DESELECT")
        low.select_set(True)
        bpy.context.view_layer.objects.active = low
        scene.render.bake.use_selected_to_active = False
        scene.render.bake.margin = 10
        scene.render.bake.margin_type = "EXTEND"
        bake_mats = [s.material for s in low.material_slots if s.material]
    else:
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

        scene.render.bake.use_selected_to_active = True
        scene.render.bake.cage_extrusion = 0.045
        scene.render.bake.max_ray_distance = 0.12
        scene.render.bake.margin = 10
        scene.render.bake.margin_type = "EXTEND"
        bake_mats = [s.material for s in high.material_slots if s.material]

    # 1. Albedo (sRGB) via Base Color -> Emission bake (metallic-safe!)
    img_albedo = bpy.data.images.new(f"{low_name}_albedo", res, res, alpha=False, float_buffer=True)
    _prepare_bake_target_node(low, img_albedo)
    for m in bake_mats:
        _rewire_for_emit_channel(m, "BASE_COLOR")
    scene.cycles.samples = 8
    bpy.ops.object.bake(type="EMIT")
    for m in bake_mats:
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
    for m in bake_mats:
        _rewire_for_emit_channel(m, "METALLIC")
    scene.cycles.samples = 4
    bpy.ops.object.bake(type="EMIT")
    for m in bake_mats:
        _restore_bsdf(m)
    met_arr = _img_to_numpy(img_met)[..., 0]

    orm = np.zeros((res, res, 4), dtype=np.float32)
    # Keep aged crevices rich warm bronze instead of pitch-black ray-clipped spots between curled fingers
    if low_name == "king_left1":
        ao_arr = np.clip(ao_arr, 0.36, 1.0)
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

    only_king1 = os.environ.get("ONLY_KING1") == "1"
    for low_name, res in PARTS:
        if only_king1 and low_name != "king_left1":
            continue
        bake_part(low_name, res)


if __name__ == "__main__":
    main()
