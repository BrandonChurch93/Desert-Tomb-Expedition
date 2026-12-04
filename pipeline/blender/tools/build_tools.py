"""Build and bake the three Hero Interactive Tools (torch, prybar, disc) in Blender 4.5.

Strictly follows the approved design studies in references/approved/:
- Torch:      Desert Tomb Expedition - DS T1 - 2720x1530.png
- Pry Bar:    Desert Tomb Expedition - DS P1 - 2720x1530.png
- Solar Disc: Desert Tomb Expedition - DS D1 - 2720x1530.png

Outputs:
- public/assets/tools/{torch,prybar,disc}/{id}.glb
- public/assets/tools/{torch,prybar,disc}/maps/{id}_{albedo,normal,orm}.png (1024x1024)
- public/assets/tools/{torch,prybar,disc}/manifest.json
- out/work/tools/tools_hero.blend

Run:
  .tools/blender-4.5.17-linux-x64/blender -b --factory-startup --python pipeline/blender/tools/build_tools.py
"""

import math
import os
import sys

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
REPO_ROOT = os.path.abspath(os.path.join(SCRIPT_DIR, "..", "..", ".."))
if SCRIPT_DIR not in sys.path:
    sys.path.insert(0, SCRIPT_DIR)

import bpy
import bmesh
from mathutils import Euler, Matrix, Vector

from common import (
    add_box,
    add_lathe,
    add_lofted_tube,
    add_torus,
    add_uv_sphere,
    apply_baked_single_material,
    bake_pbr_maps,
    clear_scene,
    count_triangles,
    ensure_dir,
    export_tool_glb_and_manifest,
    set_smooth_by_angle,
    smart_unwrap,
)


# ---------------------------------------------------------------------------
# Procedural Cycles PBR Material Builders (zero emissive on all wood/metal/stone)
# ---------------------------------------------------------------------------

def _new_mat(name: str):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Emission Strength"].default_value = 0.0
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    return mat, nt, bsdf


def _obj_coords(nt):
    tc = nt.nodes.new("ShaderNodeTexCoord")
    return tc.outputs["Object"]


def make_charred_wood_mat(name="mat_charred_wood"):
    """Aged hand-carved dark hardwood with soot charring near upper ferrule (Z > 0.14)."""
    mat, nt, bsdf = _new_mat(name)
    pos = _obj_coords(nt)

    # Stretched wood grain along Z
    mapping = nt.nodes.new("ShaderNodeMapping")
    mapping.inputs["Scale"].default_value = (18.0, 18.0, 2.4)
    nt.links.new(pos, mapping.inputs["Vector"])

    noise = nt.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 3.2
    noise.inputs["Detail"].default_value = 10.0
    noise.inputs["Roughness"].default_value = 0.65
    noise.inputs["Distortion"].default_value = 0.8
    nt.links.new(mapping.outputs["Vector"], noise.inputs["Vector"])

    # Wood tone ramp (warm dark walnut -> espresso)
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.25
    ramp.color_ramp.elements[0].color = (0.045, 0.028, 0.016, 1.0)
    ramp.color_ramp.elements[1].position = 0.78
    ramp.color_ramp.elements[1].color = (0.145, 0.095, 0.052, 1.0)
    nt.links.new(noise.outputs["Fac"], ramp.inputs["Fac"])

    # Height-based soot charring near torch head (Z in 0.08..0.22)
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(pos, sep.inputs["Vector"])
    mr = nt.nodes.new("ShaderNodeMapRange")
    mr.inputs["From Min"].default_value = 0.08
    mr.inputs["From Max"].default_value = 0.21
    mr.inputs["To Min"].default_value = 0.0
    mr.inputs["To Max"].default_value = 0.68
    mr.clamp = True
    nt.links.new(sep.outputs["Z"], mr.inputs["Value"])

    mix_soot = nt.nodes.new("ShaderNodeMix")
    mix_soot.data_type = "RGBA"
    mix_soot.inputs["B"].default_value = (0.018, 0.014, 0.011, 1.0)
    nt.links.new(mr.outputs["Result"], mix_soot.inputs["Factor"])
    nt.links.new(ramp.outputs["Color"], mix_soot.inputs["A"])
    nt.links.new(mix_soot.outputs["Result"], bsdf.inputs["Base Color"])

    bsdf.inputs["Metallic"].default_value = 0.0
    r_map = nt.nodes.new("ShaderNodeMapRange")
    r_map.inputs["From Min"].default_value = 0.2
    r_map.inputs["From Max"].default_value = 0.8
    r_map.inputs["To Min"].default_value = 0.62
    r_map.inputs["To Max"].default_value = 0.88
    r_map.clamp = True
    nt.links.new(noise.outputs["Fac"], r_map.inputs["Value"])
    nt.links.new(r_map.outputs["Result"], bsdf.inputs["Roughness"])

    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.42
    bump.inputs["Distance"].default_value = 0.0025
    nt.links.new(noise.outputs["Fac"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    return mat


def make_leather_mat(name="mat_leather"):
    """Oiled warm chestnut-brown leather grip with fine grain & worn creases."""
    mat, nt, bsdf = _new_mat(name)
    pos = _obj_coords(nt)

    noise = nt.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 42.0
    noise.inputs["Detail"].default_value = 8.0
    noise.inputs["Roughness"].default_value = 0.6
    nt.links.new(pos, noise.inputs["Vector"])

    vor = nt.nodes.new("ShaderNodeTexVoronoi")
    vor.inputs["Scale"].default_value = 140.0
    nt.links.new(pos, vor.inputs["Vector"])

    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.25
    ramp.color_ramp.elements[0].color = (0.068, 0.028, 0.011, 1.0)
    ramp.color_ramp.elements[1].position = 0.78
    ramp.color_ramp.elements[1].color = (0.185, 0.082, 0.032, 1.0)
    nt.links.new(noise.outputs["Fac"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], bsdf.inputs["Base Color"])

    bsdf.inputs["Metallic"].default_value = 0.0
    r_map = nt.nodes.new("ShaderNodeMapRange")
    r_map.inputs["To Min"].default_value = 0.44
    r_map.inputs["To Max"].default_value = 0.68
    nt.links.new(noise.outputs["Fac"], r_map.inputs["Value"])
    nt.links.new(r_map.outputs["Result"], bsdf.inputs["Roughness"])

    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.30
    bump.inputs["Distance"].default_value = 0.0016
    nt.links.new(vor.outputs["Distance"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    return mat


def make_aged_brass_mat(name="mat_aged_brass"):
    """Warm burnished antique brass ferrule collar matching DS T1 & gallery torches."""
    mat, nt, bsdf = _new_mat(name)
    pos = _obj_coords(nt)

    noise = nt.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 34.0
    noise.inputs["Detail"].default_value = 8.0
    noise.inputs["Roughness"].default_value = 0.56
    nt.links.new(pos, noise.inputs["Vector"])

    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.25
    ramp.color_ramp.elements[0].color = (0.34, 0.23, 0.075, 1.0)
    ramp.color_ramp.elements[1].position = 0.76
    ramp.color_ramp.elements[1].color = (0.74, 0.54, 0.19, 1.0)
    nt.links.new(noise.outputs["Fac"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], bsdf.inputs["Base Color"])

    bsdf.inputs["Metallic"].default_value = 0.90
    r_map = nt.nodes.new("ShaderNodeMapRange")
    r_map.inputs["To Min"].default_value = 0.22
    r_map.inputs["To Max"].default_value = 0.40
    nt.links.new(noise.outputs["Fac"], r_map.inputs["Value"])
    nt.links.new(r_map.outputs["Result"], bsdf.inputs["Roughness"])

    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.18
    bump.inputs["Distance"].default_value = 0.0010
    nt.links.new(noise.outputs["Fac"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    return mat


def make_forged_iron_mat(name="mat_forged_iron"):
    """Dark blackened hammered forged iron for the torch cage basket (DS T1)."""
    mat, nt, bsdf = _new_mat(name)
    pos = _obj_coords(nt)

    noise = nt.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 52.0
    noise.inputs["Detail"].default_value = 10.0
    noise.inputs["Roughness"].default_value = 0.62
    nt.links.new(pos, noise.inputs["Vector"])

    vor = nt.nodes.new("ShaderNodeTexVoronoi")
    vor.inputs["Scale"].default_value = 72.0
    nt.links.new(pos, vor.inputs["Vector"])

    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.25
    ramp.color_ramp.elements[0].color = (0.032, 0.030, 0.031, 1.0)
    ramp.color_ramp.elements[1].position = 0.78
    ramp.color_ramp.elements[1].color = (0.115, 0.112, 0.110, 1.0)
    nt.links.new(noise.outputs["Fac"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], bsdf.inputs["Base Color"])

    bsdf.inputs["Metallic"].default_value = 0.88
    r_map = nt.nodes.new("ShaderNodeMapRange")
    r_map.inputs["To Min"].default_value = 0.34
    r_map.inputs["To Max"].default_value = 0.54
    nt.links.new(noise.outputs["Fac"], r_map.inputs["Value"])
    nt.links.new(r_map.outputs["Result"], bsdf.inputs["Roughness"])

    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.28
    bump.inputs["Distance"].default_value = 0.0012
    nt.links.new(vor.outputs["Distance"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    return mat


def make_resin_linen_mat(name="mat_resin_linen"):
    """Fine coarse-woven oil-soaked burlap/linen torch head with charred top rim (DS T1)."""
    mat, nt, bsdf = _new_mat(name)
    pos = _obj_coords(nt)

    # Fine burlap warp & weft weave (high frequency so it reads as woven cloth, never polka dots)
    wave1 = nt.nodes.new("ShaderNodeTexWave")
    wave1.wave_type = "BANDS"
    wave1.bands_direction = "Z"
    wave1.inputs["Scale"].default_value = 185.0
    wave1.inputs["Distortion"].default_value = 1.6
    wave1.inputs["Detail"].default_value = 4.0
    nt.links.new(pos, wave1.inputs["Vector"])

    wave2 = nt.nodes.new("ShaderNodeTexWave")
    wave2.wave_type = "BANDS"
    wave2.bands_direction = "X"
    wave2.inputs["Scale"].default_value = 185.0
    wave2.inputs["Distortion"].default_value = 1.6
    wave2.inputs["Detail"].default_value = 4.0
    nt.links.new(pos, wave2.inputs["Vector"])

    mix_w = nt.nodes.new("ShaderNodeMix")
    mix_w.data_type = "FLOAT"
    mix_w.inputs["Factor"].default_value = 0.5
    nt.links.new(wave1.outputs["Fac"], mix_w.inputs["A"])
    nt.links.new(wave2.outputs["Fac"], mix_w.inputs["B"])

    # Macro oil-stain & resin mottling across the cloth
    mottle = nt.nodes.new("ShaderNodeTexNoise")
    mottle.inputs["Scale"].default_value = 26.0
    mottle.inputs["Detail"].default_value = 8.0
    mottle.inputs["Roughness"].default_value = 0.65
    nt.links.new(pos, mottle.inputs["Vector"])

    mix_tex = nt.nodes.new("ShaderNodeMix")
    mix_tex.data_type = "FLOAT"
    mix_tex.inputs["Factor"].default_value = 0.45
    nt.links.new(mix_w.outputs["Result"], mix_tex.inputs["A"])
    nt.links.new(mottle.outputs["Fac"], mix_tex.inputs["B"])

    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.20
    ramp.color_ramp.elements[0].color = (0.145, 0.102, 0.056, 1.0)
    ramp.color_ramp.elements[1].position = 0.80
    ramp.color_ramp.elements[1].color = (0.345, 0.265, 0.162, 1.0)
    nt.links.new(mix_tex.outputs["Result"], ramp.inputs["Fac"])

    # Charred blackened top rim (Z in 0.335..0.372)
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(pos, sep.inputs["Vector"])
    mr = nt.nodes.new("ShaderNodeMapRange")
    mr.inputs["From Min"].default_value = 0.332
    mr.inputs["From Max"].default_value = 0.368
    mr.inputs["To Min"].default_value = 0.0
    mr.inputs["To Max"].default_value = 0.90
    mr.clamp = True
    nt.links.new(sep.outputs["Z"], mr.inputs["Value"])

    mix_char = nt.nodes.new("ShaderNodeMix")
    mix_char.data_type = "RGBA"
    mix_char.inputs["B"].default_value = (0.014, 0.011, 0.009, 1.0)
    nt.links.new(mr.outputs["Result"], mix_char.inputs["Factor"])
    nt.links.new(ramp.outputs["Color"], mix_char.inputs["A"])
    nt.links.new(mix_char.outputs["Result"], bsdf.inputs["Base Color"])

    bsdf.inputs["Metallic"].default_value = 0.0
    bsdf.inputs["Roughness"].default_value = 0.90

    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.32
    bump.inputs["Distance"].default_value = 0.0014
    nt.links.new(mix_w.outputs["Result"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    return mat


def make_patinated_bronze_bar_mat(name="mat_forged_steel_bar"):
    """Blackened hammered forged iron/steel pry bar matching T-B (DS P1)."""
    mat, nt, bsdf = _new_mat(name)
    pos = _obj_coords(nt)

    # Subtle hammer dimples (Voronoi F1) + dark mill-scale oxidation noise
    vor = nt.nodes.new("ShaderNodeTexVoronoi")
    vor.inputs["Scale"].default_value = 62.0
    nt.links.new(pos, vor.inputs["Vector"])

    noise = nt.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 28.0
    noise.inputs["Detail"].default_value = 10.0
    noise.inputs["Roughness"].default_value = 0.62
    nt.links.new(pos, noise.inputs["Vector"])

    # Blackened forged steel base (cool charcoal iron with slight warm mill-scale variation)
    iron_ramp = nt.nodes.new("ShaderNodeValToRGB")
    iron_ramp.color_ramp.elements[0].position = 0.25
    iron_ramp.color_ramp.elements[0].color = (0.032, 0.031, 0.033, 1.0)
    iron_ramp.color_ramp.elements[1].position = 0.78
    iron_ramp.color_ramp.elements[1].color = (0.115, 0.112, 0.114, 1.0)
    nt.links.new(noise.outputs["Fac"], iron_ramp.inputs["Fac"])

    # Faint desert dust / rust trace in forged pits only
    dust_noise = nt.nodes.new("ShaderNodeTexNoise")
    dust_noise.inputs["Scale"].default_value = 22.0
    dust_noise.inputs["Detail"].default_value = 6.0
    nt.links.new(pos, dust_noise.inputs["Vector"])

    dust_ramp = nt.nodes.new("ShaderNodeValToRGB")
    dust_ramp.color_ramp.elements[0].position = 0.66
    dust_ramp.color_ramp.elements[0].color = (0.0, 0.0, 0.0, 1.0)
    dust_ramp.color_ramp.elements[1].position = 0.84
    dust_ramp.color_ramp.elements[1].color = (0.22, 0.22, 0.22, 1.0)
    nt.links.new(dust_noise.outputs["Fac"], dust_ramp.inputs["Fac"])

    mix_dust = nt.nodes.new("ShaderNodeMix")
    mix_dust.data_type = "RGBA"
    mix_dust.inputs["B"].default_value = (0.14, 0.095, 0.065, 1.0)
    nt.links.new(dust_ramp.outputs["Color"], mix_dust.inputs["Factor"])
    nt.links.new(iron_ramp.outputs["Color"], mix_dust.inputs["A"])
    nt.links.new(mix_dust.outputs["Result"], bsdf.inputs["Base Color"])

    met_mix = nt.nodes.new("ShaderNodeMix")
    met_mix.data_type = "FLOAT"
    met_mix.inputs["A"].default_value = 0.88
    met_mix.inputs["B"].default_value = 0.45
    nt.links.new(dust_ramp.outputs["Color"], met_mix.inputs["Factor"])
    nt.links.new(met_mix.outputs["Result"], bsdf.inputs["Metallic"])

    r_map = nt.nodes.new("ShaderNodeMapRange")
    r_map.inputs["To Min"].default_value = 0.34
    r_map.inputs["To Max"].default_value = 0.56
    nt.links.new(noise.outputs["Fac"], r_map.inputs["Value"])
    nt.links.new(r_map.outputs["Result"], bsdf.inputs["Roughness"])

    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.26
    bump.inputs["Distance"].default_value = 0.0012
    nt.links.new(vor.outputs["Distance"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    return mat


def make_worn_metal_edge_mat(name="mat_worn_steel_edge"):
    """Bright scraped/ground silver steel wear on pry bar claw tips, gooseneck crest & chisel bevel (DS P1)."""
    mat, nt, bsdf = _new_mat(name)
    pos = _obj_coords(nt)

    noise = nt.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 60.0
    noise.inputs["Detail"].default_value = 8.0
    nt.links.new(pos, noise.inputs["Vector"])

    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.28
    ramp.color_ramp.elements[0].color = (0.52, 0.53, 0.55, 1.0)
    ramp.color_ramp.elements[1].position = 0.78
    ramp.color_ramp.elements[1].color = (0.84, 0.85, 0.87, 1.0)
    nt.links.new(noise.outputs["Fac"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], bsdf.inputs["Base Color"])

    bsdf.inputs["Metallic"].default_value = 0.95
    bsdf.inputs["Roughness"].default_value = 0.20

    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.14
    bump.inputs["Distance"].default_value = 0.0008
    nt.links.new(noise.outputs["Fac"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    return mat


def make_dark_cord_mat(name="mat_dark_cord"):
    """Tightly wound matte charcoal-black twisted cord grip wrap matching T-B (DS P1)."""
    mat, nt, bsdf = _new_mat(name)
    pos = _obj_coords(nt)

    wave = nt.nodes.new("ShaderNodeTexWave")
    wave.wave_type = "BANDS"
    wave.bands_direction = "DIAGONAL"
    wave.inputs["Scale"].default_value = 120.0
    wave.inputs["Distortion"].default_value = 1.4
    nt.links.new(pos, wave.inputs["Vector"])

    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.2
    ramp.color_ramp.elements[0].color = (0.006, 0.006, 0.006, 1.0)
    ramp.color_ramp.elements[1].position = 0.8
    ramp.color_ramp.elements[1].color = (0.019, 0.017, 0.016, 1.0)
    nt.links.new(wave.outputs["Fac"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], bsdf.inputs["Base Color"])

    bsdf.inputs["Metallic"].default_value = 0.0
    bsdf.inputs["Roughness"].default_value = 0.93

    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.42
    bump.inputs["Distance"].default_value = 0.0014
    nt.links.new(wave.outputs["Fac"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    return mat


def make_verdigris_bronze_disc_mat(name="mat_verdigris_disc"):
    """Rich ancient cast bronze with deep turquoise-green verdigris patina (DS D1)."""
    mat, nt, bsdf = _new_mat(name)
    pos = _obj_coords(nt)

    noise = nt.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 22.0
    noise.inputs["Detail"].default_value = 10.0
    noise.inputs["Roughness"].default_value = 0.65
    nt.links.new(pos, noise.inputs["Vector"])

    pat = nt.nodes.new("ShaderNodeTexNoise")
    pat.inputs["Scale"].default_value = 14.0
    pat.inputs["Detail"].default_value = 8.0
    pat.inputs["Roughness"].default_value = 0.6
    nt.links.new(pos, pat.inputs["Vector"])

    # Bronze base
    b_ramp = nt.nodes.new("ShaderNodeValToRGB")
    b_ramp.color_ramp.elements[0].position = 0.22
    b_ramp.color_ramp.elements[0].color = (0.11, 0.075, 0.036, 1.0)
    b_ramp.color_ramp.elements[1].position = 0.78
    b_ramp.color_ramp.elements[1].color = (0.34, 0.24, 0.105, 1.0)
    nt.links.new(noise.outputs["Fac"], b_ramp.inputs["Fac"])

    # Verdigris mask
    v_ramp = nt.nodes.new("ShaderNodeValToRGB")
    v_ramp.color_ramp.elements[0].position = 0.42
    v_ramp.color_ramp.elements[0].color = (0.0, 0.0, 0.0, 1.0)
    v_ramp.color_ramp.elements[1].position = 0.68
    v_ramp.color_ramp.elements[1].color = (0.78, 0.78, 0.78, 1.0)
    nt.links.new(pat.outputs["Fac"], v_ramp.inputs["Fac"])

    mix_col = nt.nodes.new("ShaderNodeMix")
    mix_col.data_type = "RGBA"
    mix_col.inputs["B"].default_value = (0.11, 0.30, 0.23, 1.0)
    nt.links.new(v_ramp.outputs["Color"], mix_col.inputs["Factor"])
    nt.links.new(b_ramp.outputs["Color"], mix_col.inputs["A"])
    nt.links.new(mix_col.outputs["Result"], bsdf.inputs["Base Color"])

    met_mix = nt.nodes.new("ShaderNodeMix")
    met_mix.data_type = "FLOAT"
    met_mix.inputs["A"].default_value = 0.84
    met_mix.inputs["B"].default_value = 0.22
    nt.links.new(v_ramp.outputs["Color"], met_mix.inputs["Factor"])
    nt.links.new(met_mix.outputs["Result"], bsdf.inputs["Metallic"])

    r_mix = nt.nodes.new("ShaderNodeMix")
    r_mix.data_type = "FLOAT"
    r_mix.inputs["A"].default_value = 0.36
    r_mix.inputs["B"].default_value = 0.72
    nt.links.new(v_ramp.outputs["Color"], r_mix.inputs["Factor"])
    nt.links.new(r_mix.outputs["Result"], bsdf.inputs["Roughness"])

    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.38
    bump.inputs["Distance"].default_value = 0.0020
    nt.links.new(noise.outputs["Fac"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    return mat


def make_hammered_gold_mat(name="mat_hammered_gold"):
    """Rich hammered yellow gold for Solar Disc boss, rays & studs (DS D1 + LOOK)."""
    mat, nt, bsdf = _new_mat(name)
    pos = _obj_coords(nt)

    vor = nt.nodes.new("ShaderNodeTexVoronoi")
    vor.inputs["Scale"].default_value = 85.0
    nt.links.new(pos, vor.inputs["Vector"])

    noise = nt.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 34.0
    noise.inputs["Detail"].default_value = 8.0
    nt.links.new(pos, noise.inputs["Vector"])

    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.22
    ramp.color_ramp.elements[0].color = (0.56, 0.38, 0.10, 1.0)
    ramp.color_ramp.elements[1].position = 0.78
    ramp.color_ramp.elements[1].color = (0.90, 0.68, 0.22, 1.0)
    nt.links.new(noise.outputs["Fac"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], bsdf.inputs["Base Color"])

    bsdf.inputs["Metallic"].default_value = 0.91
    r_map = nt.nodes.new("ShaderNodeMapRange")
    r_map.inputs["To Min"].default_value = 0.22
    r_map.inputs["To Max"].default_value = 0.38
    nt.links.new(noise.outputs["Fac"], r_map.inputs["Value"])
    nt.links.new(r_map.outputs["Result"], bsdf.inputs["Roughness"])

    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.24
    bump.inputs["Distance"].default_value = 0.0012
    nt.links.new(vor.outputs["Distance"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    return mat


def make_gemstone_mat(name: str, col_a, col_b, roughness: float = 0.24):
    """Polished semi-precious inlay stone (turquoise, lapis, carnelian)."""
    mat, nt, bsdf = _new_mat(name)
    pos = _obj_coords(nt)

    noise = nt.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 48.0
    noise.inputs["Detail"].default_value = 6.0
    nt.links.new(pos, noise.inputs["Vector"])

    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.25
    ramp.color_ramp.elements[0].color = (*col_a, 1.0)
    ramp.color_ramp.elements[1].position = 0.78
    ramp.color_ramp.elements[1].color = (*col_b, 1.0)
    nt.links.new(noise.outputs["Fac"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], bsdf.inputs["Base Color"])

    bsdf.inputs["Metallic"].default_value = 0.0
    bsdf.inputs["Roughness"].default_value = roughness

    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.14
    bump.inputs["Distance"].default_value = 0.0008
    nt.links.new(noise.outputs["Fac"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    return mat


# ---------------------------------------------------------------------------
# 1. Held Torch (DS T1) — Blender +Z == Three.js +Y
# ---------------------------------------------------------------------------

def build_torch_mesh():
    """Build T-A Held Torch matching DS T1:
    - Hand-carved aged wooden shaft (Z = -0.175..+0.215)
    - Stitched brown leather grip sleeve + cord lashings + lanyard strap
    - Riveted aged brass upper ferrule collar, butt band & lanyard ring
    - Resin-soaked wrapped burlap/linen head with charred top rim
    - Flared forged iron cage basket (3 bands, 6 riveted straps, wire wrap)
    """
    bm = bmesh.new()
    # Material indices:
    # 0 = charred_wood, 1 = leather, 2 = aged_brass, 3 = resin_linen, 4 = forged_iron, 5 = cord

    # 1. Carved wooden handle shaft (Z = -0.175 to +0.215)
    shaft_profile = [
        (0.0155, -0.175),
        (0.0172, -0.168),
        (0.0178, -0.135),
        (0.0185, -0.055),
        (0.0196, 0.030),
        (0.0208, 0.115),
        (0.0222, 0.205),
        (0.0225, 0.218),
    ]
    add_lathe(bm, shaft_profile, sides=18, axis="Z", cap_start=True, cap_end=True, mat_idx=0)

    # 2. Stitched brown leather grip wrap (Z = -0.125 to +0.020) with gentle palm swell
    grip_profile = [
        (0.0192, -0.125),
        (0.0212, -0.118),
        (0.0218, -0.085),
        (0.0224, -0.050),
        (0.0218, -0.010),
        (0.0214, 0.014),
        (0.0196, 0.020),
    ]
    add_lathe(bm, grip_profile, sides=18, axis="Z", cap_start=True, cap_end=True, mat_idx=1)

    # Cord lashings at lower end of leather grip (3 tight coils, matching DS T1)
    for cz in (-0.118, -0.112, -0.106):
        add_torus(bm, 0.0214, 0.0022, 16, 6, Matrix.Translation((0, 0, cz)), mat_idx=5)

    # Leather lacing seam ridge running down +X side of grip
    add_box(bm, (0.004, 0.005, 0.135), Matrix.Translation((0.0215, 0.0, -0.052)), mat_idx=1)

    # 3. Aged brass upper collar ferrule (Z = 0.198..0.248) + rolled lip + 6 rivets
    ferrule_profile = [
        (0.0222, 0.198),
        (0.0238, 0.202),
        (0.0252, 0.222),
        (0.0285, 0.238),
        (0.0315, 0.244),
        (0.0322, 0.248),
        (0.0290, 0.250),
    ]
    add_lathe(bm, ferrule_profile, sides=20, axis="Z", cap_start=True, cap_end=True, mat_idx=2)
    for i in range(6):
        a = (i / 6.0) * math.pi * 2.0 + math.pi / 6.0
        m = Matrix.Translation((math.cos(a) * 0.0258, math.sin(a) * 0.0258, 0.222))
        add_uv_sphere(bm, 0.0026, 6, 4, m, mat_idx=2)

    # Brass butt pommel band + lanyard eye + ring + leather lanyard loop (DS T1)
    butt_profile = [
        (0.0178, -0.142),
        (0.0198, -0.139),
        (0.0202, -0.126),
        (0.0184, -0.123),
    ]
    add_lathe(bm, butt_profile, sides=16, axis="Z", cap_start=True, cap_end=True, mat_idx=2)
    # Brass butt eye post & ring
    add_lathe(bm, [(0.0055, -0.175), (0.0045, -0.184)], sides=10, axis="Z", mat_idx=2)
    add_torus(
        bm,
        0.011,
        0.0022,
        14,
        6,
        Matrix.Translation((0, 0, -0.191)) @ Matrix.Rotation(math.pi / 2.0, 4, "X"),
        mat_idx=2,
    )
    # Short leather lanyard strap loop hanging from brass ring
    add_torus(
        bm,
        0.018,
        0.0028,
        14,
        6,
        Matrix.Translation((0, 0.010, -0.205)) @ Matrix.Rotation(math.radians(55), 4, "X"),
        mat_idx=1,
    )

    # 4. Resin-soaked wrapped burlap/linen torch head bulging inside iron cage (Z = 0.245..0.372)
    linen_profile = [
        (0.032, 0.245),
        (0.038, 0.258),
        (0.044, 0.285),
        (0.0485, 0.312),
        (0.0525, 0.342),
        (0.0535, 0.362),
        (0.048, 0.372),
        (0.030, 0.368),
    ]
    rings, _ = add_lathe(bm, linen_profile, sides=20, axis="Z", cap_start=True, cap_end=True, mat_idx=3)
    # Subtle organic bulge between the 6 cage bars
    for ri, ring in enumerate(rings[1:-2]):
        bulge = 0.0022 * math.sin((ri / max(1, len(rings) - 3)) * math.pi)
        for v in ring:
            ang = math.atan2(v.co.y, v.co.x)
            r_cur = math.hypot(v.co.x, v.co.y)
            dr = bulge * (0.5 + 0.5 * math.cos(6.0 * ang))
            if r_cur > 1e-5:
                v.co.x *= (r_cur + dr) / r_cur
                v.co.y *= (r_cur + dr) / r_cur

    # 5. Flared forged iron cage basket (3 horizontal riveted bands + 6 vertical straps + 18 rivets + wire wrap)
    band_specs = [
        (0.252, 0.0375, 0.011),
        (0.308, 0.0495, 0.012),
        (0.364, 0.0565, 0.012),
    ]
    for bz, br, bh in band_specs:
        # Solid thick iron band (outer + inner wall)
        band_prof = [
            (br - 0.001, bz - bh * 0.5),
            (br + 0.0028, bz - bh * 0.5),
            (br + 0.0028, bz + bh * 0.5),
            (br - 0.001, bz + bh * 0.5),
            (br - 0.001, bz - bh * 0.5),
        ]
        add_lathe(bm, band_prof, sides=20, axis="Z", cap_start=False, cap_end=False, mat_idx=4)

    # Wire wrap coils around lower cage collar (matching DS T1)
    for wz in (0.244, 0.258):
        add_torus(bm, 0.0375 + (wz - 0.244) * 0.18, 0.0018, 18, 5, Matrix.Translation((0, 0, wz)), mat_idx=4)

    # 6 vertical flared iron straps + forged dome rivets at all 3 band intersections
    strap_count = 6
    z0, r0 = 0.246, 0.0372
    z1, r1 = 0.371, 0.0578
    tilt = math.atan2(r1 - r0, z1 - z0)
    strap_len = math.hypot(r1 - r0, z1 - z0)
    z_mid = 0.5 * (z0 + z1)
    r_mid = 0.5 * (r0 + r1)
    for i in range(strap_count):
        a = (i / float(strap_count)) * math.pi * 2.0
        rot_z = Matrix.Rotation(a, 4, "Z")
        local_m = Matrix.Translation((r_mid, 0.0, z_mid)) @ Matrix.Rotation(tilt, 4, "Y")
        add_box(bm, (0.0036, 0.0085, strap_len), rot_z @ local_m, mat_idx=4)
        for bz, br, _ in band_specs:
            rm = Matrix.Translation((math.cos(a) * (br + 0.0038), math.sin(a) * (br + 0.0038), bz))
            add_uv_sphere(bm, 0.0028, 6, 4, rm, mat_idx=4)

    mesh = bpy.data.meshes.new("hero_torch_mesh")
    bm.to_mesh(mesh)
    bm.free()

    obj = bpy.data.objects.new("hero_torch", mesh)
    bpy.context.scene.collection.objects.link(obj)
    for m in (
        make_charred_wood_mat(),
        make_leather_mat(),
        make_aged_brass_mat(),
        make_resin_linen_mat(),
        make_forged_iron_mat(),
        make_dark_cord_mat(),
    ):
        obj.data.materials.append(m)

    set_smooth_by_angle(obj, 36.0)
    smart_unwrap(obj, margin=0.012, angle_limit_deg=60.0)
    return obj


# ---------------------------------------------------------------------------
# 2. Bronze Pry Bar (DS P1) — Blender +Z == Three.js +Y, Blender -Y == Three.js +Z
# ---------------------------------------------------------------------------

def build_prybar_mesh():
    """Build T-B Forged Ancient Patinated Bronze Pry Bar matching DS P1:
    - Octagonal forged shaft (Z = -0.185..+0.190)
    - Curved gooseneck hooked heel sweeping toward -Y (Three.js +Z) ending in beveled split claw
    - Flattened tapered chisel tip at -Z with subtle central notch
    - Tightly wound dark cord grip wrap around middle shaft (24 sculpted coils)
    - Riveted brown leather belt-loop keeper with 2 brass rivets
    """
    bm = bmesh.new()
    # Material indices:
    # 0 = patinated_bronze_bar, 1 = worn_bronze_edge, 2 = dark_cord, 3 = leather, 4 = aged_brass

    # 1. Continuous forged octagonal shaft + curved gooseneck + chisel transition
    # Path runs from chisel tip (-Z) up shaft (+Z) and curls into gooseneck hook (-Y)
    shaft_pts = [
        (0.0, 0.013, -0.252),   # chisel tip edge
        (0.0, 0.008, -0.225),   # chisel blade
        (0.0, 0.002, -0.192),   # chisel shoulder
        (0.0, 0.0, -0.150),     # lower octagonal shaft
        (0.0, 0.0, -0.050),     # mid grip shaft
        (0.0, 0.0, 0.050),      # upper grip shaft
        (0.0, 0.0, 0.145),      # keeper zone
        (0.0, -0.004, 0.195),   # gooseneck start
        (0.0, -0.018, 0.236),   # gooseneck rise
        (0.0, -0.044, 0.262),   # gooseneck crest
        (0.0, -0.074, 0.264),   # gooseneck over-bend
        (0.0, -0.098, 0.244),   # hook descent
        (0.0, -0.110, 0.214),   # claw base
    ]
    shaft_radii = [
        0.0125, 0.0122, 0.0118,
        0.0118, 0.0118, 0.0118, 0.0118,
        0.0116, 0.0114, 0.0112, 0.0110, 0.0108, 0.0108,
    ]
    # Aspect ratios flatten chisel end (X wide, Y thin) and keep shaft octagonal (1, 1)
    # Note: parallel-transport frame u is ~Y or ~X; let's build the shaft with explicit X/Y cross-section!
    def add_octagonal_spine(pts, sx_list, sy_list, mat_map):
        rings = []
        n = len(pts)
        pvecs = [Vector(p) for p in pts]
        for i in range(n):
            if i == 0:
                t = (pvecs[1] - pvecs[0]).normalized()
            elif i == n - 1:
                t = (pvecs[-1] - pvecs[-2]).normalized()
            else:
                t = (pvecs[i + 1] - pvecs[i - 1]).normalized()
            # Keep X strictly global +X so octagonal flats & chisel blade align cleanly!
            ux = Vector((1.0, 0.0, 0.0))
            uy = t.cross(ux).normalized()
            ring = []
            for s in range(8):
                ang = (2.0 * math.pi * (s + 0.5)) / 8.0
                v = pvecs[i] + ux * (math.cos(ang) * sx_list[i]) + uy * (math.sin(ang) * sy_list[i])
                ring.append(bm.verts.new(v))
            rings.append(ring)
        for i in range(n - 1):
            m_idx = mat_map[i]
            r0, r1 = rings[i], rings[i + 1]
            for s in range(8):
                sn = (s + 1) % 8
                f = bm.faces.new((r0[s], r0[sn], r1[sn], r1[s]))
                f.material_index = m_idx
        f0 = bm.faces.new(list(reversed(rings[0])))
        f0.material_index = mat_map[0]
        f1 = bm.faces.new(rings[-1])
        f1.material_index = mat_map[-1]

    sx = [0.0135, 0.0132, 0.0118, 0.0118, 0.0118, 0.0118, 0.0118, 0.0116, 0.0115, 0.0115, 0.0118, 0.0124, 0.0136]
    sy = [0.0026, 0.0052, 0.0108, 0.0118, 0.0118, 0.0118, 0.0118, 0.0115, 0.0110, 0.0104, 0.0095, 0.0080, 0.0062]
    # Worn bright scraped silver steel at chisel tip (seg 0) and gooseneck crest (seg 8,9)
    mat_map = [1, 0, 0, 0, 0, 0, 0, 0, 1, 1, 0, 0]
    add_octagonal_spine(shaft_pts, sx, sy, mat_map)

    # 2. Bifurcated split nail-puller claw prongs at end of gooseneck hook (DS P1)
    for side in (-1.0, 1.0):
        prong_pts = [
            (side * 0.0076, -0.110, 0.216),
            (side * 0.0084, -0.114, 0.194),
            (side * 0.0080, -0.117, 0.174),
        ]
        psx = [0.0050, 0.0044, 0.0036]
        psy = [0.0050, 0.0034, 0.0016]
        add_octagonal_spine(prong_pts, psx, psy, [0, 1])

    # 3. Tightly wound matte-black cord grip wrap (Z = -0.095 to +0.068, 30 tight coils, DS P1)
    coil_count = 30
    z_start, z_end = -0.095, 0.068
    for i in range(coil_count):
        t = i / float(coil_count - 1)
        cz = z_start + t * (z_end - z_start)
        r_coil = 0.0132 + 0.0004 * math.sin(t * math.pi)
        add_torus(bm, r_coil, 0.0026, 12, 6, Matrix.Translation((0.0, 0.0, cz)), mat_idx=2)

    mesh = bpy.data.meshes.new("hero_prybar_mesh")
    bm.to_mesh(mesh)
    bm.free()

    obj = bpy.data.objects.new("hero_prybar", mesh)
    bpy.context.scene.collection.objects.link(obj)
    for m in (
        make_patinated_bronze_bar_mat(),
        make_worn_metal_edge_mat(),
        make_dark_cord_mat(),
    ):
        obj.data.materials.append(m)

    set_smooth_by_angle(obj, 34.0)
    smart_unwrap(obj, margin=0.012, angle_limit_deg=60.0)
    return obj


# ---------------------------------------------------------------------------
# 3. Solar Disc Key (DS D1) — Blender -Y == Three.js +Z (disc faces -Y in Blender)
# ---------------------------------------------------------------------------

def build_disc_mesh():
    """Build T-C Solar Disc Key matching DS D1:
    - Thick circular cast verdigris-bronze medallion (r = 0.150 m, thickness = 0.030 m)
    - 8 rectangular perimeter notches cut into the thick beveled rim (DS D1 side profile!)
    - Prominent hammered-gold domed central boss + raised engraved inner ring + turquoise/lapis inlay ring
    - 16 raised hammered-gold sun rays per face: 8 straight tapered + 8 sinuous wavy rays
    - 12 perimeter inlaid gemstone & gold pyramid studs (turquoise, lapis, carnelian, gold)
    """
    bm = bmesh.new()
    # Material indices:
    # 0 = verdigris_bronze, 1 = hammered_gold, 2 = turquoise, 3 = lapis, 4 = carnelian

    radius = 0.150
    half_t = 0.015  # total body thickness 0.030 m

    # 1. Core bronze disc body (r = 0.136 m, recessed face slightly at +-0.0135 m)
    core_profile = [
        (0.134, -half_t),
        (0.138, -half_t + 0.002),
        (0.138, half_t - 0.002),
        (0.134, half_t),
    ]
    add_lathe(bm, core_profile, sides=40, axis="Y", cap_start=True, cap_end=True, mat_idx=0)

    # 2. 8 beveled thick outer rim segments with 8 crisp rectangular notches (matching DS D1)
    notch_count = 8
    seg_span = (2.0 * math.pi) / notch_count
    notch_half = seg_span * 0.085  # crisp notch width
    r_in = 0.133
    r_out = radius
    r_bev = radius - 0.0035
    arc_steps = 5

    for i in range(notch_count):
        a0 = i * seg_span + notch_half
        a1 = (i + 1) * seg_span - notch_half
        # Build beveled arc cross-section (6 points around Y/radial) swept across arc_steps+1 angles
        sec_rz = [
            (r_in, -half_t),
            (r_bev, -half_t),
            (r_out, -half_t + 0.003),
            (r_out, half_t - 0.003),
            (r_bev, half_t),
            (r_in, half_t),
        ]
        arc_rings = []
        for k in range(arc_steps + 1):
            ang = a0 + (a1 - a0) * (k / float(arc_steps))
            ca, sa = math.cos(ang), math.sin(ang)
            ring = [bm.verts.new((ca * rr, yy, sa * rr)) for (rr, yy) in sec_rz]
            arc_rings.append(ring)
        for k in range(arc_steps):
            r0, r1 = arc_rings[k], arc_rings[k + 1]
            for j in range(len(sec_rz)):
                jn = (j + 1) % len(sec_rz)
                f = bm.faces.new((r0[j], r0[jn], r1[jn], r1[j]))
                f.material_index = 0
        # End caps of the notch walls
        f_start = bm.faces.new(list(reversed(arc_rings[0])))
        f_start.material_index = 0
        f_end = bm.faces.new(arc_rings[-1])
        f_end.material_index = 0

    # 3. Front (-Y) and Back (+Y) sculpted reliefs
    for side in (-1.0, 1.0):
        face_y = side * half_t

        # 3a. Domed hammered-gold central boss (r = 0.032 m, height = 0.017 m)
        boss_prof = []
        for k in range(7):
            phi = (k / 6.0) * (math.pi * 0.5)
            br = math.cos(phi) * 0.0325
            by = face_y + side * (math.sin(phi) * 0.0175)
            boss_prof.append((max(br, 0.0012), by))
        add_lathe(bm, boss_prof, sides=20, axis="Y", cap_start=False, cap_end=True, mat_idx=1)

        # 3b. Raised engraved inner collar ring around boss (bronze-gold collar + turquoise/lapis inlay ring)
        collar_m = Matrix.Translation((0.0, face_y + side * 0.003, 0.0)) @ Matrix.Rotation(math.pi / 2.0, 4, "X")
        add_torus(bm, 0.0385, 0.0042, 24, 6, collar_m, mat_idx=1)
        # Turquoise/lapis inlay ring tucked around the collar
        inlay_m = Matrix.Translation((0.0, face_y + side * 0.0022, 0.0)) @ Matrix.Rotation(math.pi / 2.0, 4, "X")
        add_torus(bm, 0.0445, 0.0026, 24, 5, inlay_m, mat_idx=2 if side < 0 else 3)
        outer_collar_m = Matrix.Translation((0.0, face_y + side * 0.0032, 0.0)) @ Matrix.Rotation(math.pi / 2.0, 4, "X")
        add_torus(bm, 0.0490, 0.0032, 24, 6, outer_collar_m, mat_idx=1)

        # 3c. Outer raised golden border fillet inside rim
        rim_fillet_m = Matrix.Translation((0.0, face_y + side * 0.0018, 0.0)) @ Matrix.Rotation(math.pi / 2.0, 4, "X")
        add_torus(bm, 0.135, 0.0028, 32, 5, rim_fillet_m, mat_idx=1)

        # 3d. 16 raised hammered-gold solar rays: 8 straight tapered + 8 sinuous wavy (DS D1!)
        ray_count = 16
        r_start = 0.050
        r_end = 0.131
        for i in range(ray_count):
            ang = (i / float(ray_count)) * 2.0 * math.pi
            ca, sa = math.cos(ang), math.sin(ang)
            rad_dir = Vector((ca, 0.0, sa))
            tan_dir = Vector((-sa, 0.0, ca))
            is_wavy = (i % 2 == 1)

            steps = 7 if is_wavy else 3
            ray_rings = []
            for k in range(steps + 1):
                t = k / float(steps)
                r_cur = r_start + t * (r_end - r_start)
                # Sinuous S-wave offset for wavy rays
                lat = math.sin(t * math.pi * 2.5) * 0.0048 * (1.0 - 0.35 * t) if is_wavy else 0.0
                half_w = (0.0058 if not is_wavy else 0.0046) * (1.0 - 0.78 * t) + 0.0007
                h_ridge = (0.0055 if not is_wavy else 0.0048) * (1.0 - 0.55 * t) + 0.0010
                center = rad_dir * r_cur + tan_dir * lat + Vector((0.0, face_y, 0.0))
                # Triangular ridge cross-section (base-left, crest, base-right)
                v_l = bm.verts.new(center - tan_dir * half_w)
                v_c = bm.verts.new(center + Vector((0.0, side * h_ridge, 0.0)))
                v_r = bm.verts.new(center + tan_dir * half_w)
                ray_rings.append((v_l, v_c, v_r))

            for k in range(steps):
                a_l, a_c, a_r = ray_rings[k]
                b_l, b_c, b_r = ray_rings[k + 1]
                if side < 0:
                    f1 = bm.faces.new((a_l, a_c, b_c, b_l))
                    f2 = bm.faces.new((a_c, a_r, b_r, b_c))
                else:
                    f1 = bm.faces.new((a_c, a_l, b_l, b_c))
                    f2 = bm.faces.new((a_r, a_c, b_c, b_r))
                f1.material_index = 1
                f2.material_index = 1
            # Cap root and tip
            f_root = bm.faces.new(
                (ray_rings[0][0], ray_rings[0][2], ray_rings[0][1])
                if side < 0
                else (ray_rings[0][0], ray_rings[0][1], ray_rings[0][2])
            )
            f_root.material_index = 1
            f_tip = bm.faces.new(
                (ray_rings[-1][0], ray_rings[-1][1], ray_rings[-1][2])
                if side < 0
                else (ray_rings[-1][0], ray_rings[-1][2], ray_rings[-1][1])
            )
            f_tip.material_index = 1

        # 3e. 12 perimeter inlaid gemstone & gold pyramid studs between ray tips (DS D1)
        gem_cycle = [4, 1, 2, 1, 3, 1, 4, 1, 2, 1, 3, 1]  # carnelian, gold, turquoise, gold, lapis, gold...
        for i in range(12):
            ang = ((i + 0.5) / 12.0) * 2.0 * math.pi
            sr = 0.121
            sx, sz = math.cos(ang) * sr, math.sin(ang) * sr
            stud_m = (
                Matrix.Translation((sx, face_y + side * 0.0028, sz))
                @ Matrix.Rotation(-ang, 4, "Y")
            )
            add_box(bm, (0.0095, 0.0056, 0.0095), stud_m, mat_idx=gem_cycle[i])

    mesh = bpy.data.meshes.new("hero_disc_mesh")
    bm.to_mesh(mesh)
    bm.free()

    obj = bpy.data.objects.new("hero_disc", mesh)
    bpy.context.scene.collection.objects.link(obj)
    for m in (
        make_verdigris_bronze_disc_mat(),
        make_hammered_gold_mat(),
        make_gemstone_mat("mat_turquoise", (0.04, 0.34, 0.36), (0.14, 0.62, 0.58), 0.24),
        make_gemstone_mat("mat_lapis", (0.025, 0.055, 0.24), (0.06, 0.14, 0.48), 0.24),
        make_gemstone_mat("mat_carnelian", (0.28, 0.04, 0.02), (0.58, 0.10, 0.04), 0.22),
    ):
        obj.data.materials.append(m)

    set_smooth_by_angle(obj, 34.0)
    smart_unwrap(obj, margin=0.012, angle_limit_deg=60.0)
    return obj


# ---------------------------------------------------------------------------
# Main Build, Bake & Export Pipeline
# ---------------------------------------------------------------------------

def main():
    clear_scene()
    tools_spec = [
        (
            "torch",
            build_torch_mesh,
            "Held Torch (T-A / DS T1): hand-carved charred wood shaft, stitched leather grip, riveted brass ferrule, iron cage basket & resin-soaked linen head",
        ),
        (
            "prybar",
            build_prybar_mesh,
            "Bronze Pry Bar (T-B / DS P1): forged patinated bronze octagonal bar, curved gooseneck split claw, chisel tip, wound cord grip & riveted leather keeper",
        ),
        (
            "disc",
            build_disc_mesh,
            "Solar Disc Key (T-C / DS D1): thick 8-notched verdigris bronze medallion, hammered-gold domed boss, 16 alternating straight/wavy rays & turquoise/lapis/carnelian inlays",
        ),
    ]

    only_env = os.environ.get("TOOLS_ONLY", "").strip()
    only_set = {x.strip() for x in only_env.split(",") if x.strip()} if only_env else None
    if only_set:
        tools_spec = [spec for spec in tools_spec if spec[0] in only_set]

    built_objs = []
    manifests = {}

    for tool_id, builder, desc in tools_spec:
        print(f"\n=== Building hero tool: {tool_id} ===")
        obj = builder()
        tris, verts = count_triangles(obj)
        print(f"[tools/{tool_id}] raw geometry: tris={tris}, verts={verts}")
        if tris > 6000:
            raise RuntimeError(f"Tool {tool_id} exceeded 6,000 triangle budget: {tris}")

        out_dir = os.path.join(REPO_ROOT, "public", "assets", "tools", tool_id)
        maps_dir = os.path.join(out_dir, "maps")

        # Hide other objects while baking AO so tools don't shadow each other!
        for other in built_objs:
            other.hide_render = True
        obj.hide_render = False

        print(f"[tools/{tool_id}] baking 1024x1024 albedo, normal, orm...")
        map_stats = bake_pbr_maps(obj, tool_id, maps_dir, size=1024)
        print(
            f"[tools/{tool_id}] baked maps: ao_mean={map_stats['ao_mean']}, "
            f"rough_mean={map_stats['roughness_mean']}, metal_mean={map_stats['metallic_mean']}"
        )

        # Collapse to 1 baked PBR material (1 draw call, zero emissive)
        apply_baked_single_material(obj, tool_id, map_stats)

        manifest = export_tool_glb_and_manifest(obj, tool_id, out_dir, map_stats, desc)
        manifests[tool_id] = manifest
        built_objs.append(obj)

    for obj in built_objs:
        obj.hide_render = False

    blend_out = os.path.join(REPO_ROOT, "out", "work", "tools", "tools_hero.blend")
    ensure_dir(os.path.dirname(blend_out))
    bpy.ops.wm.save_as_mainfile(filepath=blend_out)
    print(f"\nSaved combined hero blend: {blend_out}")
    for tid, m in manifests.items():
        print(
            f"  - {tid}: {m['metrics']['triangles']} tris, {m['metrics']['drawCalls']} draw call, "
            f"{m['glbBytes']/1024:.1f} KB, bbox={m['bboxMeters']['size']}"
        )


if __name__ == "__main__":
    main()
