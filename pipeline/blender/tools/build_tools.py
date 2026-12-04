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
    """Dark, charred, cracked hand-carved hardwood shaft matching T-A (DS T1)."""
    mat, nt, bsdf = _new_mat(name)
    pos = _obj_coords(nt)

    # Fine longitudinal wood grain stretched along Z
    mapping = nt.nodes.new("ShaderNodeMapping")
    mapping.inputs["Scale"].default_value = (24.0, 24.0, 2.0)
    nt.links.new(pos, mapping.inputs["Vector"])

    noise = nt.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 3.8
    noise.inputs["Detail"].default_value = 12.0
    noise.inputs["Roughness"].default_value = 0.72
    noise.inputs["Distortion"].default_value = 0.95
    nt.links.new(mapping.outputs["Vector"], noise.inputs["Vector"])

    # Deep longitudinal drying cracks (Voronoi Distance-to-Edge stretched along Z)
    crack_map = nt.nodes.new("ShaderNodeMapping")
    crack_map.inputs["Scale"].default_value = (18.0, 18.0, 1.4)
    nt.links.new(pos, crack_map.inputs["Vector"])

    cracks = nt.nodes.new("ShaderNodeTexVoronoi")
    cracks.feature = "DISTANCE_TO_EDGE"
    cracks.inputs["Scale"].default_value = 3.2
    nt.links.new(crack_map.outputs["Vector"], cracks.inputs["Vector"])

    crack_ramp = nt.nodes.new("ShaderNodeValToRGB")
    crack_ramp.color_ramp.elements[0].position = 0.0
    crack_ramp.color_ramp.elements[0].color = (0.0, 0.0, 0.0, 1.0)
    crack_ramp.color_ramp.elements[1].position = 0.09
    crack_ramp.color_ramp.elements[1].color = (1.0, 1.0, 1.0, 1.0)
    nt.links.new(cracks.outputs["Distance"], crack_ramp.inputs["Fac"])

    # Dark charred hardwood: nearly black with worn brown places along grain (T-A)
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.25
    ramp.color_ramp.elements[0].color = (0.004, 0.003, 0.0025, 1.0)
    ramp.color_ramp.elements[1].position = 0.82
    ramp.color_ramp.elements[1].color = (0.032, 0.019, 0.010, 1.0)
    nt.links.new(noise.outputs["Fac"], ramp.inputs["Fac"])

    # Darken cracks into deep charcoal fissures
    mix_crack = nt.nodes.new("ShaderNodeMix")
    mix_crack.data_type = "RGBA"
    mix_crack.inputs["A"].default_value = (0.006, 0.005, 0.004, 1.0)
    nt.links.new(crack_ramp.outputs["Color"], mix_crack.inputs["Factor"])
    nt.links.new(ramp.outputs["Color"], mix_crack.inputs["B"])

    # Heavy soot charring across upper shaft approaching brass ferrule (Z in 0.04..0.155)
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(pos, sep.inputs["Vector"])
    mr = nt.nodes.new("ShaderNodeMapRange")
    mr.inputs["From Min"].default_value = 0.04
    mr.inputs["From Max"].default_value = 0.155
    mr.inputs["To Min"].default_value = 0.15
    mr.inputs["To Max"].default_value = 0.86
    mr.clamp = True
    nt.links.new(sep.outputs["Z"], mr.inputs["Value"])

    mix_soot = nt.nodes.new("ShaderNodeMix")
    mix_soot.data_type = "RGBA"
    mix_soot.inputs["B"].default_value = (0.009, 0.007, 0.006, 1.0)
    nt.links.new(mr.outputs["Result"], mix_soot.inputs["Factor"])
    nt.links.new(mix_crack.outputs["Result"], mix_soot.inputs["A"])
    nt.links.new(mix_soot.outputs["Result"], bsdf.inputs["Base Color"])

    bsdf.inputs["Metallic"].default_value = 0.0
    r_map = nt.nodes.new("ShaderNodeMapRange")
    r_map.inputs["From Min"].default_value = 0.2
    r_map.inputs["From Max"].default_value = 0.8
    r_map.inputs["To Min"].default_value = 0.68
    r_map.inputs["To Max"].default_value = 0.94
    r_map.clamp = True
    nt.links.new(noise.outputs["Fac"], r_map.inputs["Value"])
    nt.links.new(r_map.outputs["Result"], bsdf.inputs["Roughness"])

    # Combine wood grain + deep drying cracks into bump height
    bump_mix = nt.nodes.new("ShaderNodeMix")
    bump_mix.data_type = "FLOAT"
    bump_mix.inputs["Factor"].default_value = 0.55
    nt.links.new(noise.outputs["Fac"], bump_mix.inputs["A"])
    nt.links.new(crack_ramp.outputs["Color"], bump_mix.inputs["B"])

    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.68
    bump.inputs["Distance"].default_value = 0.0032
    nt.links.new(bump_mix.outputs["Result"], bump.inputs["Height"])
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
    ramp.color_ramp.elements[0].color = (0.020, 0.010, 0.005, 1.0)
    ramp.color_ramp.elements[1].position = 0.78
    ramp.color_ramp.elements[1].color = (0.056, 0.026, 0.011, 1.0)
    nt.links.new(noise.outputs["Fac"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], bsdf.inputs["Base Color"])

    bsdf.inputs["Metallic"].default_value = 0.0
    r_map = nt.nodes.new("ShaderNodeMapRange")
    r_map.inputs["To Min"].default_value = 0.42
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
    ramp.color_ramp.elements[0].color = (0.11, 0.088, 0.036, 1.0)
    ramp.color_ramp.elements[1].position = 0.76
    ramp.color_ramp.elements[1].color = (0.24, 0.19, 0.082, 1.0)
    nt.links.new(noise.outputs["Fac"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], bsdf.inputs["Base Color"])

    bsdf.inputs["Metallic"].default_value = 0.90
    r_map = nt.nodes.new("ShaderNodeMapRange")
    r_map.inputs["To Min"].default_value = 0.34
    r_map.inputs["To Max"].default_value = 0.52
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
    ramp.color_ramp.elements[0].color = (0.007, 0.007, 0.008, 1.0)
    ramp.color_ramp.elements[1].position = 0.78
    ramp.color_ramp.elements[1].color = (0.026, 0.025, 0.026, 1.0)
    nt.links.new(noise.outputs["Fac"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], bsdf.inputs["Base Color"])

    bsdf.inputs["Metallic"].default_value = 0.90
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

    # Coarse, broken, uneven dirty olive-brown cloth (zero clean basket/lampshade grid!)
    wave1 = nt.nodes.new("ShaderNodeTexWave")
    wave1.wave_type = "BANDS"
    wave1.bands_direction = "Z"
    wave1.inputs["Scale"].default_value = 44.0
    wave1.inputs["Distortion"].default_value = 14.5
    wave1.inputs["Detail"].default_value = 10.0
    nt.links.new(pos, wave1.inputs["Vector"])

    wave2 = nt.nodes.new("ShaderNodeTexWave")
    wave2.wave_type = "BANDS"
    wave2.bands_direction = "X"
    wave2.inputs["Scale"].default_value = 40.0
    wave2.inputs["Distortion"].default_value = 15.0
    wave2.inputs["Detail"].default_value = 10.0
    nt.links.new(pos, wave2.inputs["Vector"])

    mix_w = nt.nodes.new("ShaderNodeMix")
    mix_w.data_type = "FLOAT"
    mix_w.inputs["Factor"].default_value = 0.5
    nt.links.new(wave1.outputs["Fac"], mix_w.inputs["A"])
    nt.links.new(wave2.outputs["Fac"], mix_w.inputs["B"])

    # Heavy dirty oil-stain, soot & resin mottling across the cloth
    mottle = nt.nodes.new("ShaderNodeTexNoise")
    mottle.inputs["Scale"].default_value = 28.0
    mottle.inputs["Detail"].default_value = 12.0
    mottle.inputs["Roughness"].default_value = 0.82
    nt.links.new(pos, mottle.inputs["Vector"])

    mix_tex = nt.nodes.new("ShaderNodeMix")
    mix_tex.data_type = "FLOAT"
    mix_tex.inputs["Factor"].default_value = 0.78
    nt.links.new(mix_w.outputs["Result"], mix_tex.inputs["A"])
    nt.links.new(mottle.outputs["Fac"], mix_tex.inputs["B"])

    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.24
    ramp.color_ramp.elements[0].color = (0.006, 0.006, 0.003, 1.0)
    ramp.color_ramp.elements[1].position = 0.82
    ramp.color_ramp.elements[1].color = (0.024, 0.021, 0.010, 1.0)
    nt.links.new(mix_tex.outputs["Result"], ramp.inputs["Fac"])

    # Heavy soot charring across upper half of cloth bundle where fire licks it (Z in 0.205..0.275)
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(pos, sep.inputs["Vector"])
    mr = nt.nodes.new("ShaderNodeMapRange")
    mr.inputs["From Min"].default_value = 0.200
    mr.inputs["From Max"].default_value = 0.270
    mr.inputs["To Min"].default_value = 0.25
    mr.inputs["To Max"].default_value = 0.98
    mr.clamp = True
    nt.links.new(sep.outputs["Z"], mr.inputs["Value"])

    mix_char = nt.nodes.new("ShaderNodeMix")
    mix_char.data_type = "RGBA"
    mix_char.inputs["B"].default_value = (0.002, 0.002, 0.0015, 1.0)
    nt.links.new(mr.outputs["Result"], mix_char.inputs["Factor"])
    nt.links.new(ramp.outputs["Color"], mix_char.inputs["A"])
    nt.links.new(mix_char.outputs["Result"], bsdf.inputs["Base Color"])

    bsdf.inputs["Metallic"].default_value = 0.0
    bsdf.inputs["Roughness"].default_value = 0.96

    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.65
    bump.inputs["Distance"].default_value = 0.0028
    nt.links.new(mix_tex.outputs["Result"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    return mat


def make_patinated_bronze_bar_mat(name="mat_forged_steel_bar"):
    """Forged octagonal steel pry bar with visible hammer dimples & specular facets matching T-B (DS P1)."""
    mat, nt, bsdf = _new_mat(name)
    pos = _obj_coords(nt)

    # Hammer-mark dimples (Voronoi F1) + forged mill-scale oxidation noise
    vor = nt.nodes.new("ShaderNodeTexVoronoi")
    vor.inputs["Scale"].default_value = 54.0
    nt.links.new(pos, vor.inputs["Vector"])

    noise = nt.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 26.0
    noise.inputs["Detail"].default_value = 10.0
    noise.inputs["Roughness"].default_value = 0.60
    nt.links.new(pos, noise.inputs["Vector"])

    # Dark nearly-black forged iron with rust-brown wear in crevices (never pale grey-tan!)
    iron_ramp = nt.nodes.new("ShaderNodeValToRGB")
    iron_ramp.color_ramp.elements[0].position = 0.22
    iron_ramp.color_ramp.elements[0].color = (0.011, 0.010, 0.010, 1.0)
    iron_ramp.color_ramp.elements[1].position = 0.78
    iron_ramp.color_ramp.elements[1].color = (0.044, 0.034, 0.025, 1.0)
    nt.links.new(noise.outputs["Fac"], iron_ramp.inputs["Fac"])

    # Faint desert dust / rust trace in forged pits only
    dust_noise = nt.nodes.new("ShaderNodeTexNoise")
    dust_noise.inputs["Scale"].default_value = 22.0
    dust_noise.inputs["Detail"].default_value = 6.0
    nt.links.new(pos, dust_noise.inputs["Vector"])

    dust_ramp = nt.nodes.new("ShaderNodeValToRGB")
    dust_ramp.color_ramp.elements[0].position = 0.68
    dust_ramp.color_ramp.elements[0].color = (0.0, 0.0, 0.0, 1.0)
    dust_ramp.color_ramp.elements[1].position = 0.86
    dust_ramp.color_ramp.elements[1].color = (0.20, 0.20, 0.20, 1.0)
    nt.links.new(dust_noise.outputs["Fac"], dust_ramp.inputs["Fac"])

    mix_dust = nt.nodes.new("ShaderNodeMix")
    mix_dust.data_type = "RGBA"
    mix_dust.inputs["B"].default_value = (0.18, 0.125, 0.082, 1.0)
    nt.links.new(dust_ramp.outputs["Color"], mix_dust.inputs["Factor"])
    nt.links.new(iron_ramp.outputs["Color"], mix_dust.inputs["A"])
    nt.links.new(mix_dust.outputs["Result"], bsdf.inputs["Base Color"])

    met_mix = nt.nodes.new("ShaderNodeMix")
    met_mix.data_type = "FLOAT"
    met_mix.inputs["A"].default_value = 0.90
    met_mix.inputs["B"].default_value = 0.45
    nt.links.new(dust_ramp.outputs["Color"], met_mix.inputs["Factor"])
    nt.links.new(met_mix.outputs["Result"], bsdf.inputs["Metallic"])

    r_map = nt.nodes.new("ShaderNodeMapRange")
    r_map.inputs["To Min"].default_value = 0.24
    r_map.inputs["To Max"].default_value = 0.44
    nt.links.new(noise.outputs["Fac"], r_map.inputs["Value"])
    nt.links.new(r_map.outputs["Result"], bsdf.inputs["Roughness"])

    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.48
    bump.inputs["Distance"].default_value = 0.0018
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
    ramp.color_ramp.elements[0].color = (0.002, 0.002, 0.002, 1.0)
    ramp.color_ramp.elements[1].position = 0.8
    ramp.color_ramp.elements[1].color = (0.007, 0.006, 0.006, 1.0)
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
    """Build T-A Held Torch matching DS T1 proportions & adult-hand scale:
    - Compact stout body L = 0.420 m (Z = -0.140..+0.280) + brass ring & leather thong
    - Slim grip Ø ~3.16 cm (R=0.0158 m) & charred wood shaft Ø ~2.95 cm (R=0.0148 m) so an adult hand wraps fully round
    - Head length 26.2% of body (Z = +0.170..+0.280), head-to-shaft width ~2.18x (~6.4 cm dia), tapering cleanly to brass collar
    - Open charred hollow burning top (NO flat lid / NO glowing disc)
    - 6 broad nearly-black forged iron straps, 3 forged bands, dome rivets & twisted wire over bulging rough olive-brown cloth
    """
    bm = bmesh.new()
    # Material indices:
    # 0 = charred_wood, 1 = leather, 2 = aged_brass, 3 = resin_linen, 4 = forged_iron, 5 = cord

    # 1. Slim dark charred wooden shaft (Z = -0.140 to +0.148, Ø ~2.9 cm)
    shaft_profile = [
        (0.0124, -0.140),
        (0.0138, -0.133),
        (0.0142, -0.100),
        (0.0144, -0.040),
        (0.0146, 0.028),
        (0.0148, 0.088),
        (0.0152, 0.140),
        (0.0154, 0.148),
    ]
    add_lathe(bm, shaft_profile, sides=20, axis="Z", cap_start=True, cap_end=True, mat_idx=0)

    # 2. Stitched brown leather grip sleeve (Z = -0.068 to +0.048, Ø ~3.16 cm) — shows clearly above & below closed fist
    grip_profile = [
        (0.0146, -0.068),
        (0.0156, -0.062),
        (0.0158, -0.025),
        (0.0159, 0.010),
        (0.0156, 0.040),
        (0.0147, 0.048),
    ]
    add_lathe(bm, grip_profile, sides=20, axis="Z", cap_start=True, cap_end=True, mat_idx=1)

    # Raised leather lacing seam & cross-stitching ridge along +X side of grip
    add_box(bm, (0.0028, 0.0040, 0.110), Matrix.Translation((0.0158, 0.0, -0.010)), mat_idx=1)
    for si in range(10):
        sz = -0.060 + si * 0.0112
        rot_st = Matrix.Rotation(math.radians(32 if si % 2 == 0 else -32), 4, "X")
        add_box(bm, (0.0020, 0.0068, 0.0014), Matrix.Translation((0.0170, 0.0, sz)) @ rot_st, mat_idx=5)

    # Cord binding at lower end of leather grip (4 tight coils, Z = -0.082..-0.068)
    for cz in (-0.081, -0.0768, -0.0725, -0.0682):
        add_torus(bm, 0.0154, 0.0018, 18, 6, Matrix.Translation((0, 0, cz)), mat_idx=5)

    # 3. Dull aged brass upper collar ferrule (Z = 0.140..0.174) + rolled lip + 6 rivets
    ferrule_profile = [
        (0.0152, 0.140),
        (0.0164, 0.143),
        (0.0176, 0.156),
        (0.0196, 0.168),
        (0.0212, 0.172),
        (0.0215, 0.175),
        (0.0192, 0.177),
    ]
    add_lathe(bm, ferrule_profile, sides=20, axis="Z", cap_start=True, cap_end=True, mat_idx=2)
    for i in range(6):
        a = (i / 6.0) * math.pi * 2.0 + math.pi / 6.0
        m = Matrix.Translation((math.cos(a) * 0.0182, math.sin(a) * 0.0182, 0.156))
        add_uv_sphere(bm, 0.0018, 6, 4, m, mat_idx=2)

    # Brass butt end band (Z = -0.097..-0.082) + 6 rivets + eye post + ring + leather thong
    butt_profile = [
        (0.0142, -0.097),
        (0.0155, -0.094),
        (0.0156, -0.084),
        (0.0145, -0.081),
    ]
    add_lathe(bm, butt_profile, sides=18, axis="Z", cap_start=True, cap_end=True, mat_idx=2)
    for i in range(6):
        a = (i / 6.0) * math.pi * 2.0
        m = Matrix.Translation((math.cos(a) * 0.0158, math.sin(a) * 0.0158, -0.089))
        add_uv_sphere(bm, 0.0014, 6, 4, m, mat_idx=2)
    # Brass butt eye post & ring
    add_lathe(bm, [(0.0046, -0.140), (0.0036, -0.149)], sides=10, axis="Z", mat_idx=2)
    add_torus(
        bm,
        0.0092,
        0.0019,
        16,
        6,
        Matrix.Translation((0, 0, -0.156)) @ Matrix.Rotation(math.pi / 2.0, 4, "X"),
        mat_idx=2,
    )
    # Hanging leather thong strap loop from brass ring (DS T1)
    add_torus(
        bm,
        0.016,
        0.0024,
        16,
        6,
        Matrix.Translation((0, 0.010, -0.171)) @ Matrix.Rotation(math.radians(52), 4, "X"),
        mat_idx=1,
    )

    # 4. Rough bulging olive-brown scorched cloth bundle narrowing toward shaft with OPEN charred crater top
    linen_profile = [
        (0.0205, 0.170),
        (0.0258, 0.184),
        (0.0296, 0.204),
        (0.0318, 0.228),
        (0.0322, 0.252),
        (0.0308, 0.272),
        (0.0278, 0.280),
        (0.0225, 0.276),
        (0.0165, 0.256),  # recessed charred burning hollow (no flat lid!)
        (0.0080, 0.246),
    ]
    rings, _ = add_lathe(bm, linen_profile, sides=24, axis="Z", cap_start=True, cap_end=True, mat_idx=3)
    # Strong organic pillowed cloth bulge between the 6 broad iron straps + uneven stuffed folds & ragged burning rim
    for ri, ring in enumerate(rings[1:-2]):
        t_h = min(1.0, ri / max(1, len(rings) - 5))
        bulge = 0.0042 * math.sin(t_h * math.pi)
        for v in ring:
            ang = math.atan2(v.co.y, v.co.x)
            r_cur = math.hypot(v.co.x, v.co.y)
            dr = bulge * (0.5 - 0.5 * math.cos(6.0 * ang)) + 0.0016 * math.sin(3.0 * ang + ri * 1.4) + 0.0009 * math.cos(5.0 * ang - ri * 0.9)
            if r_cur > 1e-5:
                v.co.x *= (r_cur + dr) / r_cur
                v.co.y *= (r_cur + dr) / r_cur
            if ri >= len(rings) - 5:
                v.co.z += 0.0032 * math.sin(4.0 * ang + 0.7) + 0.0018 * math.cos(7.0 * ang)

    # 5. Broad nearly-black hand-forged iron cage (3 riveted bands + 6 broad vertical straps + 18 rivets + twisted wire)
    band_specs = [
        (0.184, 0.0268, 0.0098),
        (0.228, 0.0324, 0.0105),
        (0.270, 0.0314, 0.0105),
    ]
    for bz, br, bh in band_specs:
        band_prof = [
            (br - 0.0010, bz - bh * 0.5),
            (br + 0.0024, bz - bh * 0.5),
            (br + 0.0024, bz + bh * 0.5),
            (br - 0.0010, bz + bh * 0.5),
            (br - 0.0010, bz - bh * 0.5),
        ]
        add_lathe(bm, band_prof, sides=22, axis="Z", cap_start=False, cap_end=False, mat_idx=4)

    # Twisted hand-wrapped iron binding wire coils around bulging cloth (DS T1)
    for wz, wr, tilt_deg in (
        (0.175, 0.0245, 3.5),
        (0.180, 0.0262, -3.0),
        (0.206, 0.0314, 6.0),
        (0.250, 0.0332, -5.0),
    ):
        wm = Matrix.Translation((0, 0, wz)) @ Matrix.Rotation(math.radians(tilt_deg), 4, "X")
        add_torus(bm, wr, 0.0011, 20, 5, wm, mat_idx=4)

    # 6 broad vertical forged iron straps + forged dome rivets at all 3 band intersections
    strap_count = 6
    z0, r0 = 0.174, 0.0248
    z1, r1 = 0.278, 0.0318
    tilt = math.atan2(r1 - r0, z1 - z0)
    strap_len = math.hypot(r1 - r0, z1 - z0)
    z_mid = 0.5 * (z0 + z1)
    r_mid = 0.5 * (r0 + r1)
    for i in range(strap_count):
        a = (i / float(strap_count)) * math.pi * 2.0
        rot_z = Matrix.Rotation(a, 4, "Z")
        local_m = Matrix.Translation((r_mid, 0.0, z_mid)) @ Matrix.Rotation(tilt, 4, "Y")
        add_box(bm, (0.0028, 0.0086, strap_len), rot_z @ local_m, mat_idx=4)
        for bz, br, _ in band_specs:
            rm = Matrix.Translation((math.cos(a) * (br + 0.0030), math.sin(a) * (br + 0.0030), bz))
            add_uv_sphere(bm, 0.0022, 6, 4, rm, mat_idx=4)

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
    """Build T-B Slim Forged Octagonal Iron Pry Bar matching DS P1 measured proportions & adult-hand scale:
    - Total length L = 0.480 m (Z = -0.240..+0.240)
    - Slim octagonal iron shaft Ø ~1.52 cm (3.16% of length, matching T-B's 3.13%)
    - Smooth 24-segment gooseneck hook with reach 7.9 cm (16.5% of length, matching T-B's 16.5%) & split V-claw
    - Brown leather belt-loop keeper strap with 2 brass rivets right below the hook (Z = +0.095..+0.125)
    - Slim matte-black cord grip wrap (Ø ~2.24 cm, 38 tight coils) so right hand closes fully round it
    - Flattened beveled chisel end at -Z
    """
    bm = bmesh.new()
    # Material indices:
    # 0 = dark_forged_iron_bar, 1 = worn_steel_edge, 2 = dark_cord, 3 = leather, 4 = aged_brass

    # 1. Continuous slim octagonal shaft + smooth 24-segment gooseneck hook + flattened chisel
    # Straight shaft & chisel section (Z = -0.240 .. +0.165)
    shaft_pts = [
        (0.0, 0.009, -0.240),   # chisel tip edge
        (0.0, 0.005, -0.214),   # chisel blade
        (0.0, 0.001, -0.184),   # chisel shoulder
        (0.0, 0.0, -0.145),     # lower octagonal shaft
        (0.0, 0.0, -0.050),     # mid grip shaft
        (0.0, 0.0, 0.050),      # upper grip shaft
        (0.0, 0.0, 0.130),      # leather strap zone
        (0.0, 0.0, 0.168),      # gooseneck start
    ]
    sx = [0.0108, 0.0104, 0.0080, 0.0076, 0.0076, 0.0076, 0.0076, 0.0076]
    sy = [0.0018, 0.0040, 0.0074, 0.0076, 0.0076, 0.0076, 0.0076, 0.0076]
    mat_map = [1, 1, 0, 0, 0, 0, 0]

    # Smooth 24-segment circular/elliptical gooseneck arc from (0, 0, 0.168) -> crest (0, -0.036, 0.240) -> claw base (0, -0.072, 0.186)
    n_arc = 24
    arc_cy = -0.036
    arc_cz = 0.194
    arc_ry = 0.036
    arc_rz = 0.046
    for i in range(1, n_arc + 1):
        t = i / float(n_arc)
        # Angle from 0 (at shaft y=0, z=0.194) over pi/2 (crest y=-0.036, z=0.240) to 1.05*pi (y=-0.072, z=0.186)
        ang = t * (math.pi * 1.06)
        py = arc_cy + math.cos(ang) * arc_ry
        pz = arc_cz + math.sin(ang) * arc_rz
        shaft_pts.append((0.0, py, pz))
        # Taper thickness smoothly toward the flattened split claw base
        sx.append(0.0076 + 0.0022 * (t ** 1.4))
        sy.append(0.0076 - 0.0038 * (t ** 1.3))
        # Bright scraped steel highlights along outer gooseneck crest & shoulder
        mat_map.append(1 if (0.28 <= t <= 0.62) else 0)

    def add_octagonal_spine(pts, sx_list, sy_list, m_list):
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
            ux = Vector((1.0, 0.0, 0.0))
            uy = t.cross(ux).normalized()
            ring = []
            for s in range(8):
                ang = (2.0 * math.pi * (s + 0.5)) / 8.0
                v = pvecs[i] + ux * (math.cos(ang) * sx_list[i]) + uy * (math.sin(ang) * sy_list[i])
                ring.append(bm.verts.new(v))
            rings.append(ring)
        for i in range(n - 1):
            m_idx = m_list[min(i, len(m_list) - 1)]
            r0, r1 = rings[i], rings[i + 1]
            for s in range(8):
                sn = (s + 1) % 8
                f = bm.faces.new((r0[s], r0[sn], r1[sn], r1[s]))
                f.material_index = m_idx
        f0 = bm.faces.new(list(reversed(rings[0])))
        f0.material_index = m_list[0]
        f1 = bm.faces.new(rings[-1])
        f1.material_index = m_list[-1]

    add_octagonal_spine(shaft_pts, sx, sy, mat_map)

    # 2. Bifurcated split nail-puller claw prongs at end of gooseneck hook (DS P1, total hook reach ~7.9 cm)
    for side in (-1.0, 1.0):
        prong_pts = [
            (side * 0.0056, -0.0715, 0.188),
            (side * 0.0062, -0.0755, 0.171),
            (side * 0.0058, -0.0785, 0.156),
        ]
        psx = [0.0038, 0.0033, 0.0024]
        psy = [0.0036, 0.0024, 0.0012]
        add_octagonal_spine(prong_pts, psx, psy, [0, 1])

    # 3. Brown leather belt-loop keeper strap with 2 brass rivets right below the hook (Z = +0.098..+0.126, DS P1)
    # Collar wrapping snugly around octagonal shaft
    strap_collar = [
        (0.0082, 0.098),
        (0.0108, 0.100),
        (0.0108, 0.124),
        (0.0082, 0.126),
    ]
    add_lathe(bm, strap_collar, sides=16, axis="Z", cap_start=True, cap_end=True, mat_idx=3)
    # Folded hanging belt-loop ears projecting to +Y and -Y (with 2 domed brass rivets, matching T-B)
    for sy_dir in (-1.0, 1.0):
        add_box(bm, (0.0052, 0.022, 0.024), Matrix.Translation((0.0, sy_dir * 0.019, 0.112)), mat_idx=3)
        add_torus(
            bm,
            0.0085,
            0.0028,
            14,
            6,
            Matrix.Translation((0.0, sy_dir * 0.030, 0.112)) @ Matrix.Rotation(math.pi / 2.0, 4, "Y"),
            mat_idx=3,
        )
        # Brass rivet on both sides of each leather ear
        for sx_dir in (-1.0, 1.0):
            add_uv_sphere(bm, 0.0026, 8, 6, Matrix.Translation((sx_dir * 0.0032, sy_dir * 0.022, 0.112)), mat_idx=4)

    # 4. Tightly wound flush matte-black cord grip wrap (Z = -0.090 to +0.070, Ø ~2.24 cm, 32 flush overlapping turns — zero spring gaps, DS P1)
    coil_count = 32
    z_start, z_end = -0.090, 0.070
    for i in range(coil_count):
        t = i / float(coil_count - 1)
        cz = z_start + t * (z_end - z_start)
        r_coil = 0.0086 + 0.0003 * math.sin(t * math.pi)
        add_torus(bm, r_coil, 0.0029, 10, 5, Matrix.Translation((0.0, 0.0, cz)), mat_idx=2)

    mesh = bpy.data.meshes.new("hero_prybar_mesh")
    bm.to_mesh(mesh)
    bm.free()

    obj = bpy.data.objects.new("hero_prybar", mesh)
    bpy.context.scene.collection.objects.link(obj)
    for m in (
        make_patinated_bronze_bar_mat(),
        make_worn_metal_edge_mat(),
        make_dark_cord_mat(),
        make_leather_mat(),
        make_aged_brass_mat(),
    ):
        obj.data.materials.append(m)

    set_smooth_by_angle(obj, 42.0)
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
