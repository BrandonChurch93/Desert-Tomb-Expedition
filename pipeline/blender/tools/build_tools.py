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
    """Near-black charred wood with fine wood grain, pale worn rub patches and scuffs (T-A, zero deep rod grooves)."""
    mat, nt, bsdf = _new_mat(name)
    pos = _obj_coords(nt)

    # Fine subtle longitudinal wood grain stretched along Z (NO deep Voronoi rod flutes!)
    mapping = nt.nodes.new("ShaderNodeMapping")
    mapping.inputs["Scale"].default_value = (42.0, 42.0, 3.2)
    nt.links.new(pos, mapping.inputs["Vector"])

    grain = nt.nodes.new("ShaderNodeTexNoise")
    grain.inputs["Scale"].default_value = 5.5
    grain.inputs["Detail"].default_value = 10.0
    grain.inputs["Roughness"].default_value = 0.68
    grain.inputs["Distortion"].default_value = 0.55
    nt.links.new(mapping.outputs["Vector"], grain.inputs["Vector"])

    # Localized pale worn tan/ochre rub patches & scuffs along middle shaft (T-A)
    wear_map = nt.nodes.new("ShaderNodeMapping")
    wear_map.inputs["Scale"].default_value = (6.0, 6.0, 1.4)
    nt.links.new(pos, wear_map.inputs["Vector"])

    wear_noise = nt.nodes.new("ShaderNodeTexNoise")
    wear_noise.inputs["Scale"].default_value = 3.2
    wear_noise.inputs["Detail"].default_value = 7.0
    wear_noise.inputs["Roughness"].default_value = 0.62
    nt.links.new(wear_map.outputs["Vector"], wear_noise.inputs["Vector"])

    wear_mask = nt.nodes.new("ShaderNodeValToRGB")
    wear_mask.color_ramp.elements[0].position = 0.54
    wear_mask.color_ramp.elements[0].color = (0.0, 0.0, 0.0, 1.0)
    wear_mask.color_ramp.elements[1].position = 0.78
    wear_mask.color_ramp.elements[1].color = (1.0, 1.0, 1.0, 1.0)
    nt.links.new(wear_noise.outputs["Fac"], wear_mask.inputs["Fac"])

    # Rich charred wood grain with warm exposed amber-umber grain streaks showing through char (T-A, R23 Step D)
    char_ramp = nt.nodes.new("ShaderNodeValToRGB")
    char_ramp.color_ramp.elements[0].position = 0.22
    char_ramp.color_ramp.elements[0].color = (0.020, 0.013, 0.008, 1.0)
    char_ramp.color_ramp.elements[1].position = 0.76
    char_ramp.color_ramp.elements[1].color = (0.145, 0.098, 0.056, 1.0)
    nt.links.new(grain.outputs["Fac"], char_ramp.inputs["Fac"])

    # Worn rub patches modulated by grain
    pale_ramp = nt.nodes.new("ShaderNodeValToRGB")
    pale_ramp.color_ramp.elements[0].position = 0.24
    pale_ramp.color_ramp.elements[0].color = (0.085, 0.058, 0.034, 1.0)
    pale_ramp.color_ramp.elements[1].position = 0.78
    pale_ramp.color_ramp.elements[1].color = (0.205, 0.145, 0.088, 1.0)
    nt.links.new(grain.outputs["Fac"], pale_ramp.inputs["Fac"])

    mix_wear = nt.nodes.new("ShaderNodeMix")
    mix_wear.data_type = "RGBA"
    nt.links.new(wear_mask.outputs["Color"], mix_wear.inputs["Factor"])
    nt.links.new(char_ramp.outputs["Color"], mix_wear.inputs["A"])
    nt.links.new(pale_ramp.outputs["Color"], mix_wear.inputs["B"])

    # Gradual heat-charring right under the brass collar (Z = 0.105..0.140, capped at 0.56 so wood grain stays legible!)
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(pos, sep.inputs["Vector"])
    mr = nt.nodes.new("ShaderNodeMapRange")
    mr.inputs["From Min"].default_value = 0.105
    mr.inputs["From Max"].default_value = 0.140
    mr.inputs["To Min"].default_value = 0.0
    mr.inputs["To Max"].default_value = 0.56
    mr.clamp = True
    nt.links.new(sep.outputs["Z"], mr.inputs["Value"])

    mix_soot = nt.nodes.new("ShaderNodeMix")
    mix_soot.data_type = "RGBA"
    mix_soot.inputs["B"].default_value = (0.018, 0.014, 0.011, 1.0)
    nt.links.new(mr.outputs["Result"], mix_soot.inputs["Factor"])
    nt.links.new(mix_wear.outputs["Result"], mix_soot.inputs["A"])
    nt.links.new(mix_soot.outputs["Result"], bsdf.inputs["Base Color"])

    bsdf.inputs["Metallic"].default_value = 0.0
    r_map = nt.nodes.new("ShaderNodeMapRange")
    r_map.inputs["From Min"].default_value = 0.2
    r_map.inputs["From Max"].default_value = 0.8
    r_map.inputs["To Min"].default_value = 0.66
    r_map.inputs["To Max"].default_value = 0.90
    r_map.clamp = True
    nt.links.new(grain.outputs["Fac"], r_map.inputs["Value"])
    nt.links.new(r_map.outputs["Result"], bsdf.inputs["Roughness"])

    # Crisp longitudinal wood grain & char relief so firelight rakes across the shaft above the hand
    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.62
    bump.inputs["Distance"].default_value = 0.0014
    nt.links.new(grain.outputs["Fac"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    return mat


def make_leather_mat(name="mat_leather", gain=1.0):
    """Dark red-brown creased spiral-wrapped leather grip & flat leather thong (T-A, never bright orange-red)."""
    mat, nt, bsdf = _new_mat(name)
    pos = _obj_coords(nt)

    noise = nt.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 38.0
    noise.inputs["Detail"].default_value = 8.0
    noise.inputs["Roughness"].default_value = 0.60
    nt.links.new(pos, noise.inputs["Vector"])

    fine = nt.nodes.new("ShaderNodeTexNoise")
    fine.inputs["Scale"].default_value = 180.0
    fine.inputs["Detail"].default_value = 6.0
    fine.inputs["Roughness"].default_value = 0.62
    nt.links.new(pos, fine.inputs["Vector"])

    # Subtle diagonal leather creases
    crease_wave = nt.nodes.new("ShaderNodeTexWave")
    crease_wave.wave_type = "BANDS"
    crease_wave.bands_direction = "DIAGONAL"
    crease_wave.inputs["Scale"].default_value = 24.0
    crease_wave.inputs["Distortion"].default_value = 5.5
    crease_wave.inputs["Detail"].default_value = 6.0
    nt.links.new(pos, crease_wave.inputs["Vector"])

    # Rich chestnut-brown aged leather grip (T-A, readable warm brown leather with creases under torchlight)
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.22
    ramp.color_ramp.elements[0].color = (min(1.0, 0.055 * gain), min(1.0, 0.025 * gain), min(1.0, 0.013 * gain), 1.0)
    ramp.color_ramp.elements[1].position = 0.80
    ramp.color_ramp.elements[1].color = (min(1.0, 0.155 * gain), min(1.0, 0.072 * gain), min(1.0, 0.036 * gain), 1.0)
    nt.links.new(noise.outputs["Fac"], ramp.inputs["Fac"])

    # Darken recessed leather wrap creases
    mix_cr = nt.nodes.new("ShaderNodeMix")
    mix_cr.data_type = "RGBA"
    mix_cr.inputs["A"].default_value = (0.028, 0.014, 0.008, 1.0)
    nt.links.new(crease_wave.outputs["Fac"], mix_cr.inputs["Factor"])
    nt.links.new(ramp.outputs["Color"], mix_cr.inputs["B"])
    nt.links.new(mix_cr.outputs["Result"], bsdf.inputs["Base Color"])

    bsdf.inputs["Metallic"].default_value = 0.0
    r_map = nt.nodes.new("ShaderNodeMapRange")
    r_map.inputs["To Min"].default_value = 0.50
    r_map.inputs["To Max"].default_value = 0.78
    nt.links.new(noise.outputs["Fac"], r_map.inputs["Value"])
    nt.links.new(r_map.outputs["Result"], bsdf.inputs["Roughness"])

    bump_mix = nt.nodes.new("ShaderNodeMix")
    bump_mix.data_type = "FLOAT"
    bump_mix.inputs["Factor"].default_value = 0.45
    nt.links.new(fine.outputs["Fac"], bump_mix.inputs["A"])
    nt.links.new(crease_wave.outputs["Fac"], bump_mix.inputs["B"])

    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.34
    bump.inputs["Distance"].default_value = 0.0010
    nt.links.new(bump_mix.outputs["Result"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    return mat


def make_dark_stitch_mat(name="mat_dark_stitch"):
    """Weathered waxed-linen thread stitches on torch leather grip (T-A, readable stitching where camera sees it)."""
    mat, nt, bsdf = _new_mat(name)
    bsdf.inputs["Base Color"].default_value = (0.265, 0.195, 0.122, 1.0)
    bsdf.inputs["Metallic"].default_value = 0.0
    bsdf.inputs["Roughness"].default_value = 0.84
    return mat


def make_tan_twine_mat(name="mat_tan_twine"):
    """A few turns of weathered tan hemp twine before the torch's lower brass ring (T-A)."""
    mat, nt, bsdf = _new_mat(name)
    pos = _obj_coords(nt)

    noise = nt.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 120.0
    noise.inputs["Detail"].default_value = 8.0
    noise.inputs["Roughness"].default_value = 0.72
    nt.links.new(pos, noise.inputs["Vector"])

    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.25
    ramp.color_ramp.elements[0].color = (0.068, 0.050, 0.030, 1.0)
    ramp.color_ramp.elements[1].position = 0.80
    ramp.color_ramp.elements[1].color = (0.165, 0.125, 0.075, 1.0)
    nt.links.new(noise.outputs["Fac"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], bsdf.inputs["Base Color"])

    bsdf.inputs["Metallic"].default_value = 0.0
    bsdf.inputs["Roughness"].default_value = 0.92

    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.35
    bump.inputs["Distance"].default_value = 0.0008
    nt.links.new(noise.outputs["Fac"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    return mat


def make_tan_leather_mat(name="mat_tan_leather"):
    """Rich warm saddle-brown oiled leather hanging strap for pry bar (all base >= 0.03 linear, T-B)."""
    mat, nt, bsdf = _new_mat(name)
    pos = _obj_coords(nt)

    noise = nt.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 36.0
    noise.inputs["Detail"].default_value = 8.0
    noise.inputs["Roughness"].default_value = 0.58
    nt.links.new(pos, noise.inputs["Vector"])

    fine = nt.nodes.new("ShaderNodeTexNoise")
    fine.inputs["Scale"].default_value = 150.0
    fine.inputs["Detail"].default_value = 5.0
    nt.links.new(pos, fine.inputs["Vector"])

    # Dark oiled chestnut/mahogany-brown leather matching T-B (R24 Step 1)
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.22
    ramp.color_ramp.elements[0].color = (0.026, 0.011, 0.004, 1.0)
    ramp.color_ramp.elements[1].position = 0.82
    ramp.color_ramp.elements[1].color = (0.095, 0.038, 0.013, 1.0)
    nt.links.new(noise.outputs["Fac"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], bsdf.inputs["Base Color"])

    bsdf.inputs["Metallic"].default_value = 0.0
    r_map = nt.nodes.new("ShaderNodeMapRange")
    r_map.inputs["To Min"].default_value = 0.38
    r_map.inputs["To Max"].default_value = 0.62
    nt.links.new(noise.outputs["Fac"], r_map.inputs["Value"])
    nt.links.new(r_map.outputs["Result"], bsdf.inputs["Roughness"])

    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.24
    bump.inputs["Distance"].default_value = 0.0010
    nt.links.new(fine.outputs["Fac"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    return mat


def make_aged_brass_mat(name="mat_aged_brass", gain=1.0):
    """Dull aged antique brass with dark brown-black tarnish, fine scratches & darker edges (T-A, never clean yellow!)."""
    mat, nt, bsdf = _new_mat(name)
    pos = _obj_coords(nt)

    noise = nt.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 32.0
    noise.inputs["Detail"].default_value = 10.0
    noise.inputs["Roughness"].default_value = 0.68
    nt.links.new(pos, noise.inputs["Vector"])

    # Dark tarnish mottling patches (aged oxidation on brass collar & rings)
    tarnish = nt.nodes.new("ShaderNodeTexNoise")
    tarnish.inputs["Scale"].default_value = 16.0
    tarnish.inputs["Detail"].default_value = 8.0
    tarnish.inputs["Roughness"].default_value = 0.70
    nt.links.new(pos, tarnish.inputs["Vector"])

    tarn_mask = nt.nodes.new("ShaderNodeValToRGB")
    tarn_mask.color_ramp.elements[0].position = 0.44
    tarn_mask.color_ramp.elements[0].color = (0.0, 0.0, 0.0, 1.0)
    tarn_mask.color_ramp.elements[1].position = 0.74
    tarn_mask.color_ramp.elements[1].color = (0.82, 0.82, 0.82, 1.0)
    nt.links.new(tarnish.outputs["Fac"], tarn_mask.inputs["Fac"])

    # Fine surface scratches
    scratch = nt.nodes.new("ShaderNodeTexNoise")
    scratch.inputs["Scale"].default_value = 210.0
    scratch.inputs["Detail"].default_value = 7.0
    scratch.inputs["Roughness"].default_value = 0.72
    nt.links.new(pos, scratch.inputs["Vector"])

    # Stronger AO to darken rolled lip recesses & collar edges
    ao = nt.nodes.new("ShaderNodeAmbientOcclusion")
    ao.samples = 12
    ao.inputs["Distance"].default_value = 0.018

    # Aged dark burnished bronze-brass (T-A: heavily patinated dark brass collar, never clean bright yellow!)
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.22
    ramp.color_ramp.elements[0].color = (min(1.0, 0.20 * gain), min(1.0, 0.145 * gain), min(1.0, 0.048 * gain), 1.0)
    ramp.color_ramp.elements[1].position = 0.80
    ramp.color_ramp.elements[1].color = (min(1.0, 0.42 * gain), min(1.0, 0.30 * gain), min(1.0, 0.095 * gain), 1.0)
    nt.links.new(noise.outputs["Fac"], ramp.inputs["Fac"])

    mix_tarn = nt.nodes.new("ShaderNodeMix")
    mix_tarn.data_type = "RGBA"
    mix_tarn.inputs["B"].default_value = (0.055, 0.040, 0.016, 1.0)
    nt.links.new(tarn_mask.outputs["Color"], mix_tarn.inputs["Factor"])
    nt.links.new(ramp.outputs["Color"], mix_tarn.inputs["A"])

    mix_ao = nt.nodes.new("ShaderNodeMix")
    mix_ao.data_type = "RGBA"
    mix_ao.blend_type = "MULTIPLY"
    mix_ao.inputs["Factor"].default_value = 0.65
    nt.links.new(mix_tarn.outputs["Result"], mix_ao.inputs["A"])
    nt.links.new(ao.outputs["Color"], mix_ao.inputs["B"])
    nt.links.new(mix_ao.outputs["Result"], bsdf.inputs["Base Color"])

    # Aged brass: genuine metallic response so flame light catches bright brass highlights
    met_mix = nt.nodes.new("ShaderNodeMix")
    met_mix.data_type = "FLOAT"
    met_mix.inputs["A"].default_value = 0.82
    met_mix.inputs["B"].default_value = 0.44
    nt.links.new(tarn_mask.outputs["Color"], met_mix.inputs["Factor"])
    nt.links.new(met_mix.outputs["Result"], bsdf.inputs["Metallic"])

    r_map = nt.nodes.new("ShaderNodeMapRange")
    r_map.inputs["To Min"].default_value = 0.26
    r_map.inputs["To Max"].default_value = 0.48
    nt.links.new(tarnish.outputs["Fac"], r_map.inputs["Value"])
    nt.links.new(r_map.outputs["Result"], bsdf.inputs["Roughness"])

    bump_mix = nt.nodes.new("ShaderNodeMix")
    bump_mix.data_type = "FLOAT"
    bump_mix.inputs["Factor"].default_value = 0.45
    nt.links.new(noise.outputs["Fac"], bump_mix.inputs["A"])
    nt.links.new(scratch.outputs["Fac"], bump_mix.inputs["B"])

    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.24
    bump.inputs["Distance"].default_value = 0.0007
    nt.links.new(bump_mix.outputs["Result"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    return mat


def make_forged_iron_mat(name="mat_forged_iron", gain=1.0):
    """Thin hammered iron bands & wire with dark forged scale and rusty edges (T-A)."""
    mat, nt, bsdf = _new_mat(name)
    pos = _obj_coords(nt)

    noise = nt.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 54.0
    noise.inputs["Detail"].default_value = 10.0
    noise.inputs["Roughness"].default_value = 0.68
    nt.links.new(pos, noise.inputs["Vector"])

    vor = nt.nodes.new("ShaderNodeTexVoronoi")
    vor.inputs["Scale"].default_value = 84.0
    nt.links.new(pos, vor.inputs["Vector"])

    # Cool dark gunmetal-slate hammered forged iron straps (R26 Item 2: stays cool neutral under #ff9838 -> T-A L* ~20.7, C* ~6.3)
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.18
    ramp.color_ramp.elements[0].color = (min(1.0, 0.044 * gain), min(1.0, 0.048 * gain), min(1.0, 0.056 * gain), 1.0)
    ramp.color_ramp.elements[1].position = 0.80
    ramp.color_ramp.elements[1].color = (min(1.0, 0.148 * gain), min(1.0, 0.158 * gain), min(1.0, 0.178 * gain), 1.0)
    nt.links.new(noise.outputs["Fac"], ramp.inputs["Fac"])

    # Tight localized dark-umber rust strictly in crevices/edges (so straps stay cool gunmetal C* ~6.3, not warm brown!)
    rust_n = nt.nodes.new("ShaderNodeTexNoise")
    rust_n.inputs["Scale"].default_value = 34.0
    rust_n.inputs["Detail"].default_value = 9.0
    rust_n.inputs["Roughness"].default_value = 0.72
    nt.links.new(pos, rust_n.inputs["Vector"])

    edge_ramp = nt.nodes.new("ShaderNodeValToRGB")
    edge_ramp.color_ramp.elements[0].position = 0.62
    edge_ramp.color_ramp.elements[0].color = (0.0, 0.0, 0.0, 1.0)
    edge_ramp.color_ramp.elements[1].position = 0.82
    edge_ramp.color_ramp.elements[1].color = (0.42, 0.42, 0.42, 1.0)
    nt.links.new(rust_n.outputs["Fac"], edge_ramp.inputs["Fac"])

    # Dark muted umber rust oxide patches
    mix_rust = nt.nodes.new("ShaderNodeMix")
    mix_rust.data_type = "RGBA"
    mix_rust.inputs["B"].default_value = (min(1.0, 0.095 * gain), min(1.0, 0.048 * gain), min(1.0, 0.026 * gain), 1.0)
    nt.links.new(edge_ramp.outputs["Color"], mix_rust.inputs["Factor"])
    nt.links.new(ramp.outputs["Color"], mix_rust.inputs["A"])
    nt.links.new(mix_rust.outputs["Result"], bsdf.inputs["Base Color"])

    # Hammered forged iron = 0.72 metallic; matte rust oxide = 0.0
    met_mix = nt.nodes.new("ShaderNodeMix")
    met_mix.data_type = "FLOAT"
    met_mix.inputs["A"].default_value = 0.72
    met_mix.inputs["B"].default_value = 0.0
    nt.links.new(edge_ramp.outputs["Color"], met_mix.inputs["Factor"])
    nt.links.new(met_mix.outputs["Result"], bsdf.inputs["Metallic"])

    r_base = nt.nodes.new("ShaderNodeMapRange")
    r_base.inputs["To Min"].default_value = 0.34
    r_base.inputs["To Max"].default_value = 0.54
    nt.links.new(noise.outputs["Fac"], r_base.inputs["Value"])

    r_mix = nt.nodes.new("ShaderNodeMix")
    r_mix.data_type = "FLOAT"
    r_mix.inputs["B"].default_value = 0.84
    nt.links.new(edge_ramp.outputs["Color"], r_mix.inputs["Factor"])
    nt.links.new(r_base.outputs["Result"], r_mix.inputs["A"])
    nt.links.new(r_mix.outputs["Result"], bsdf.inputs["Roughness"])

    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.36
    bump.inputs["Distance"].default_value = 0.0010
    nt.links.new(vor.outputs["Distance"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    return mat


def make_resin_linen_mat(name="mat_resin_linen"):
    """Dirty khaki canvas with fine weave, stains, folds, and heavy soot toward the mouth (T-A, ZERO waffle/stripes!)."""
    mat, nt, bsdf = _new_mat(name)
    pos = _obj_coords(nt)

    # Very fine woven canvas grain (Scale=240, subtle amplitude so it NEVER reads as waffle grid or horizontal stripes!)
    wave1 = nt.nodes.new("ShaderNodeTexWave")
    wave1.wave_type = "BANDS"
    wave1.bands_direction = "Z"
    wave1.inputs["Scale"].default_value = 240.0
    wave1.inputs["Distortion"].default_value = 2.8
    wave1.inputs["Detail"].default_value = 3.0
    nt.links.new(pos, wave1.inputs["Vector"])

    wave2 = nt.nodes.new("ShaderNodeTexWave")
    wave2.wave_type = "BANDS"
    wave2.bands_direction = "X"
    wave2.inputs["Scale"].default_value = 240.0
    wave2.inputs["Distortion"].default_value = 2.8
    wave2.inputs["Detail"].default_value = 3.0
    nt.links.new(pos, wave2.inputs["Vector"])

    mix_w = nt.nodes.new("ShaderNodeMix")
    mix_w.data_type = "FLOAT"
    mix_w.inputs["Factor"].default_value = 0.5
    nt.links.new(wave1.outputs["Fac"], mix_w.inputs["A"])
    nt.links.new(wave2.outputs["Fac"], mix_w.inputs["B"])

    # Organic cloth stains, oil grime & soft fabric fold mottling (dominant visual breakup, T-A!)
    stain = nt.nodes.new("ShaderNodeTexNoise")
    stain.inputs["Scale"].default_value = 18.0
    stain.inputs["Detail"].default_value = 9.0
    stain.inputs["Roughness"].default_value = 0.70
    nt.links.new(pos, stain.inputs["Vector"])

    folds = nt.nodes.new("ShaderNodeTexNoise")
    folds.inputs["Scale"].default_value = 11.0
    folds.inputs["Detail"].default_value = 5.0
    folds.inputs["Roughness"].default_value = 0.55
    nt.links.new(pos, folds.inputs["Vector"])

    # 86% organic stain/mottle + 14% fine weave (kills waffle grid & grazing stripes!)
    mix_tex = nt.nodes.new("ShaderNodeMix")
    mix_tex.data_type = "FLOAT"
    mix_tex.inputs["Factor"].default_value = 0.86
    nt.links.new(mix_w.outputs["Result"], mix_tex.inputs["A"])
    nt.links.new(stain.outputs["Fac"], mix_tex.inputs["B"])

    # Muted desaturated olive-khaki / grey-tan oil-soaked burlap cloth (R26 Item 2: kills paper-lantern beige -> T-A L* ~35, C* ~18.3)
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.24
    ramp.color_ramp.elements[0].color = (0.088, 0.082, 0.068, 1.0)
    e_mid = ramp.color_ramp.elements.new(0.54)
    e_mid.color = (0.245, 0.228, 0.188, 1.0)
    ramp.color_ramp.elements[2].position = 0.84
    ramp.color_ramp.elements[2].color = (0.410, 0.378, 0.315, 1.0)
    nt.links.new(mix_tex.outputs["Result"], ramp.inputs["Fac"])

    # Strong AO darkening where stuffed burlap creases tuck under wide iron straps & folds (breaks up uniform panels!)
    ao = nt.nodes.new("ShaderNodeAmbientOcclusion")
    ao.samples = 12
    ao.inputs["Distance"].default_value = 0.024

    mix_ao = nt.nodes.new("ShaderNodeMix")
    mix_ao.data_type = "RGBA"
    mix_ao.blend_type = "MULTIPLY"
    mix_ao.inputs["Factor"].default_value = 0.72
    nt.links.new(ramp.outputs["Color"], mix_ao.inputs["A"])
    nt.links.new(ao.outputs["Color"], mix_ao.inputs["B"])

    # Ragged oil-soot & heavy charring creeping down the upper third toward the burning mouth (Z in 0.205..0.268, T-A!)
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(pos, sep.inputs["Vector"])
    char_off = nt.nodes.new("ShaderNodeMath")
    char_off.operation = "MULTIPLY"
    char_off.inputs[1].default_value = 0.028
    nt.links.new(stain.outputs["Fac"], char_off.inputs[0])
    z_pert = nt.nodes.new("ShaderNodeMath")
    z_pert.operation = "ADD"
    nt.links.new(sep.outputs["Z"], z_pert.inputs[0])
    nt.links.new(char_off.outputs["Value"], z_pert.inputs[1])
    mr = nt.nodes.new("ShaderNodeMapRange")
    mr.inputs["From Min"].default_value = 0.208
    mr.inputs["From Max"].default_value = 0.268
    mr.inputs["To Min"].default_value = 0.0
    mr.inputs["To Max"].default_value = 0.92
    mr.clamp = True
    nt.links.new(z_pert.outputs["Value"], mr.inputs["Value"])

    mix_char = nt.nodes.new("ShaderNodeMix")
    mix_char.data_type = "RGBA"
    mix_char.inputs["B"].default_value = (0.010, 0.009, 0.009, 1.0)
    nt.links.new(mr.outputs["Result"], mix_char.inputs["Factor"])
    nt.links.new(mix_ao.outputs["Result"], mix_char.inputs["A"])
    nt.links.new(mix_char.outputs["Result"], bsdf.inputs["Base Color"])

    bsdf.inputs["Metallic"].default_value = 0.0
    bsdf.inputs["Roughness"].default_value = 0.96

    # Stronger coarse burlap weave + deep cloth fold relief (T-A stuffed sackcloth)
    bump_h = nt.nodes.new("ShaderNodeMix")
    bump_h.data_type = "FLOAT"
    bump_h.inputs["Factor"].default_value = 0.78
    nt.links.new(mix_w.outputs["Result"], bump_h.inputs["A"])
    nt.links.new(folds.outputs["Fac"], bump_h.inputs["B"])

    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.62
    bump.inputs["Distance"].default_value = 0.0020
    nt.links.new(bump_h.outputs["Result"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    return mat


def make_patinated_bronze_bar_mat(name="mat_forged_steel_bar"):
    """Dark charcoal hammer-forged iron pry bar with dark pits, burnt-umber rust & tight scraped bare-steel highlights (T-B)."""
    mat, nt, bsdf = _new_mat(name)
    pos = _obj_coords(nt)

    # Forged hammer pits (Voronoi F1) + dark mill-scale variation
    vor = nt.nodes.new("ShaderNodeTexVoronoi")
    vor.inputs["Scale"].default_value = 56.0
    nt.links.new(pos, vor.inputs["Vector"])

    pit_ramp = nt.nodes.new("ShaderNodeValToRGB")
    pit_ramp.color_ramp.elements[0].position = 0.08
    pit_ramp.color_ramp.elements[0].color = (0.28, 0.28, 0.28, 1.0)
    pit_ramp.color_ramp.elements[1].position = 0.55
    pit_ramp.color_ramp.elements[1].color = (1.0, 1.0, 1.0, 1.0)
    nt.links.new(vor.outputs["Distance"], pit_ramp.inputs["Fac"])

    noise = nt.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 28.0
    noise.inputs["Detail"].default_value = 10.0
    noise.inputs["Roughness"].default_value = 0.68
    nt.links.new(pos, noise.inputs["Vector"])

    # Dark charcoal hammered forged iron base (R24 Step 1: dark forged steel matching T-B, bright ONLY on scraped edges)
    iron_ramp = nt.nodes.new("ShaderNodeValToRGB")
    iron_ramp.color_ramp.elements[0].position = 0.22
    iron_ramp.color_ramp.elements[0].color = (0.011, 0.012, 0.014, 1.0)
    iron_ramp.color_ramp.elements[1].position = 0.80
    iron_ramp.color_ramp.elements[1].color = (0.030, 0.032, 0.036, 1.0)
    nt.links.new(noise.outputs["Fac"], iron_ramp.inputs["Fac"])

    # Darken hammer pits into forged iron base
    mix_pits = nt.nodes.new("ShaderNodeMix")
    mix_pits.data_type = "RGBA"
    mix_pits.blend_type = "MULTIPLY"
    mix_pits.inputs["Factor"].default_value = 0.88
    nt.links.new(iron_ramp.outputs["Color"], mix_pits.inputs["A"])
    nt.links.new(pit_ramp.outputs["Color"], mix_pits.inputs["B"])

    # Dark burnt-umber rust strictly in recessed hammered pits (~22% coverage, matte non-metal, T-B)
    rust_noise = nt.nodes.new("ShaderNodeTexNoise")
    rust_noise.inputs["Scale"].default_value = 26.0
    rust_noise.inputs["Detail"].default_value = 9.0
    rust_noise.inputs["Roughness"].default_value = 0.72
    nt.links.new(pos, rust_noise.inputs["Vector"])

    rust_ramp = nt.nodes.new("ShaderNodeValToRGB")
    rust_ramp.color_ramp.elements[0].position = 0.54
    rust_ramp.color_ramp.elements[0].color = (0.0, 0.0, 0.0, 1.0)
    rust_ramp.color_ramp.elements[1].position = 0.76
    rust_ramp.color_ramp.elements[1].color = (1.0, 1.0, 1.0, 1.0)
    nt.links.new(rust_noise.outputs["Fac"], rust_ramp.inputs["Fac"])

    mix_rust = nt.nodes.new("ShaderNodeMix")
    mix_rust.data_type = "RGBA"
    mix_rust.inputs["B"].default_value = (0.042, 0.020, 0.011, 1.0)
    nt.links.new(rust_ramp.outputs["Color"], mix_rust.inputs["Factor"])
    nt.links.new(mix_pits.outputs["Result"], mix_rust.inputs["A"])

    # Sharp scraped bare-steel highlights strictly along forged arrises + localized bare-metal scuffs (R25 Item C matching T-B)
    geom = nt.nodes.new("ShaderNodeNewGeometry")
    edge_ramp = nt.nodes.new("ShaderNodeValToRGB")
    edge_ramp.color_ramp.elements[0].position = 0.595
    edge_ramp.color_ramp.elements[0].color = (0.0, 0.0, 0.0, 1.0)
    edge_ramp.color_ramp.elements[1].position = 0.650
    edge_ramp.color_ramp.elements[1].color = (0.85, 0.85, 0.85, 1.0)
    nt.links.new(geom.outputs["Pointiness"], edge_ramp.inputs["Fac"])

    scuff_n = nt.nodes.new("ShaderNodeTexNoise")
    scuff_n.inputs["Scale"].default_value = 22.0
    scuff_n.inputs["Detail"].default_value = 9.0
    scuff_n.inputs["Roughness"].default_value = 0.68
    nt.links.new(pos, scuff_n.inputs["Vector"])

    scuff_ramp = nt.nodes.new("ShaderNodeValToRGB")
    scuff_ramp.color_ramp.elements[0].position = 0.72
    scuff_ramp.color_ramp.elements[0].color = (0.0, 0.0, 0.0, 1.0)
    scuff_ramp.color_ramp.elements[1].position = 0.78
    scuff_ramp.color_ramp.elements[1].color = (0.78, 0.78, 0.78, 1.0)
    nt.links.new(scuff_n.outputs["Fac"], scuff_ramp.inputs["Fac"])

    scrape_max = nt.nodes.new("ShaderNodeMath")
    scrape_max.operation = "MAXIMUM"
    nt.links.new(edge_ramp.outputs["Color"], scrape_max.inputs[0])
    nt.links.new(scuff_ramp.outputs["Color"], scrape_max.inputs[1])

    mix_edge = nt.nodes.new("ShaderNodeMix")
    mix_edge.data_type = "RGBA"
    mix_edge.inputs["B"].default_value = (0.50, 0.52, 0.56, 1.0)
    nt.links.new(scrape_max.outputs["Value"], mix_edge.inputs["Factor"])
    nt.links.new(mix_rust.outputs["Result"], mix_edge.inputs["A"])
    nt.links.new(mix_edge.outputs["Result"], bsdf.inputs["Base Color"])

    # Dark forged iron = 0.52 metallic; rust = 0.0; scraped bare steel = 0.78
    met_scale = nt.nodes.new("ShaderNodeMix")
    met_scale.data_type = "FLOAT"
    met_scale.inputs["A"].default_value = 0.52
    met_scale.inputs["B"].default_value = 0.0
    nt.links.new(rust_ramp.outputs["Color"], met_scale.inputs["Factor"])

    met_final = nt.nodes.new("ShaderNodeMix")
    met_final.data_type = "FLOAT"
    met_final.inputs["B"].default_value = 0.78
    nt.links.new(edge_ramp.outputs["Color"], met_final.inputs["Factor"])
    nt.links.new(met_scale.outputs["Result"], met_final.inputs["A"])
    nt.links.new(met_final.outputs["Result"], bsdf.inputs["Metallic"])

    r_map = nt.nodes.new("ShaderNodeMapRange")
    r_map.inputs["To Min"].default_value = 0.54
    r_map.inputs["To Max"].default_value = 0.78
    nt.links.new(rust_noise.outputs["Fac"], r_map.inputs["Value"])

    r_final = nt.nodes.new("ShaderNodeMix")
    r_final.data_type = "FLOAT"
    r_final.inputs["B"].default_value = 0.30
    nt.links.new(edge_ramp.outputs["Color"], r_final.inputs["Factor"])
    nt.links.new(r_map.outputs["Result"], r_final.inputs["A"])
    nt.links.new(r_final.outputs["Result"], bsdf.inputs["Roughness"])

    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.78
    bump.inputs["Distance"].default_value = 0.0024
    nt.links.new(vor.outputs["Distance"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    return mat


def make_worn_metal_edge_mat(name="mat_worn_steel_edge"):
    """Bright scraped bare-steel blended organically into dark hammered iron along the outer gooseneck bevel & claw tine tips (T-B)."""
    mat, nt, bsdf = _new_mat(name)
    pos = _obj_coords(nt)

    # Anisotropic directional scrape noise so scraped steel tapers irregularly into dark forged iron (no hard silver-sock edge!)
    mapping = nt.nodes.new("ShaderNodeMapping")
    mapping.inputs["Scale"].default_value = (12.0, 65.0, 18.0)
    nt.links.new(pos, mapping.inputs["Vector"])

    noise = nt.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 3.2
    noise.inputs["Detail"].default_value = 9.0
    noise.inputs["Roughness"].default_value = 0.65
    nt.links.new(mapping.outputs["Vector"], noise.inputs["Vector"])

    # Worn cool silvery-steel bevels on dark forged iron hook (T-B: bright ONLY on worn edges, never near-white blowout)
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.30
    ramp.color_ramp.elements[0].color = (0.055, 0.060, 0.070, 1.0)
    e_mid = ramp.color_ramp.elements.new(0.58)
    e_mid.color = (0.125, 0.138, 0.158, 1.0)
    ramp.color_ramp.elements[2].position = 0.84
    ramp.color_ramp.elements[2].color = (0.225, 0.245, 0.278, 1.0)
    nt.links.new(noise.outputs["Fac"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], bsdf.inputs["Base Color"])

    bsdf.inputs["Metallic"].default_value = 0.68

    r_map = nt.nodes.new("ShaderNodeMapRange")
    r_map.inputs["From Min"].default_value = 0.32
    r_map.inputs["From Max"].default_value = 0.82
    r_map.inputs["To Min"].default_value = 0.50
    r_map.inputs["To Max"].default_value = 0.34
    nt.links.new(noise.outputs["Fac"], r_map.inputs["Value"])
    nt.links.new(r_map.outputs["Result"], bsdf.inputs["Roughness"])

    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.26
    bump.inputs["Distance"].default_value = 0.0008
    nt.links.new(noise.outputs["Fac"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    return mat


def make_dark_cord_mat(name="mat_dark_cord"):
    """Dark grimy tarred charcoal-brown twisted fibrous rope/cord wrap, darker where the hand holds it (T-B, matte, NEVER bright steel spring!)."""
    mat, nt, bsdf = _new_mat(name)
    pos = _obj_coords(nt)

    # Diagonal fibrous twist inside each cord strand
    wave_d = nt.nodes.new("ShaderNodeTexWave")
    wave_d.wave_type = "BANDS"
    wave_d.bands_direction = "DIAGONAL"
    wave_d.inputs["Scale"].default_value = 185.0
    wave_d.inputs["Distortion"].default_value = 2.4
    wave_d.inputs["Detail"].default_value = 4.0
    nt.links.new(pos, wave_d.inputs["Vector"])

    # Organic grime & dirt variation across the cord turns
    grime = nt.nodes.new("ShaderNodeTexNoise")
    grime.inputs["Scale"].default_value = 36.0
    grime.inputs["Detail"].default_value = 8.0
    grime.inputs["Roughness"].default_value = 0.72
    nt.links.new(pos, grime.inputs["Vector"])

    mix_h = nt.nodes.new("ShaderNodeMix")
    mix_h.data_type = "FLOAT"
    mix_h.inputs["Factor"].default_value = 0.55
    nt.links.new(wave_d.outputs["Fac"], mix_h.inputs["A"])
    nt.links.new(grime.outputs["Fac"], mix_h.inputs["B"])

    # Dark weathered tarred hemp cord (R26 Item 5: legible fibrous cord crests & deep dark crevices, never Vantablack!)
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.20
    ramp.color_ramp.elements[0].color = (0.0085, 0.0070, 0.0058, 1.0)
    ramp.color_ramp.elements[1].position = 0.82
    ramp.color_ramp.elements[1].color = (0.0340, 0.0265, 0.0195, 1.0)
    nt.links.new(mix_h.outputs["Result"], ramp.inputs["Fac"])

    # Darker hand-grease & sweat patina in the central grip zone (Z in -0.055..+0.035)
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(pos, sep.inputs["Vector"])
    # Distance from center Z = -0.010
    sub_z = nt.nodes.new("ShaderNodeMath")
    sub_z.operation = "SUBTRACT"
    sub_z.inputs[1].default_value = -0.010
    nt.links.new(sep.outputs["Z"], sub_z.inputs[0])

    abs_z = nt.nodes.new("ShaderNodeMath")
    abs_z.operation = "ABSOLUTE"
    nt.links.new(sub_z.outputs["Value"], abs_z.inputs[0])

    hold_mr = nt.nodes.new("ShaderNodeMapRange")
    hold_mr.inputs["From Min"].default_value = 0.0
    hold_mr.inputs["From Max"].default_value = 0.068
    hold_mr.inputs["To Min"].default_value = 0.52
    hold_mr.inputs["To Max"].default_value = 1.0
    hold_mr.clamp = True
    nt.links.new(abs_z.outputs["Value"], hold_mr.inputs["Value"])

    # Multiply central hand-hold darkening + AO crevices
    ao = nt.nodes.new("ShaderNodeAmbientOcclusion")
    ao.samples = 10
    ao.inputs["Distance"].default_value = 0.008

    mix_hold = nt.nodes.new("ShaderNodeMix")
    mix_hold.data_type = "RGBA"
    mix_hold.blend_type = "MULTIPLY"
    mix_hold.inputs["Factor"].default_value = 1.0
    nt.links.new(ramp.outputs["Color"], mix_hold.inputs["A"])
    nt.links.new(hold_mr.outputs["Result"], mix_hold.inputs["B"])

    mix_ao = nt.nodes.new("ShaderNodeMix")
    mix_ao.data_type = "RGBA"
    mix_ao.blend_type = "MULTIPLY"
    mix_ao.inputs["Factor"].default_value = 0.80
    nt.links.new(mix_hold.outputs["Result"], mix_ao.inputs["A"])
    nt.links.new(ao.outputs["Color"], mix_ao.inputs["B"])
    nt.links.new(mix_ao.outputs["Result"], bsdf.inputs["Base Color"])

    bsdf.inputs["Metallic"].default_value = 0.0
    bsdf.inputs["Roughness"].default_value = 0.94

    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.45
    bump.inputs["Distance"].default_value = 0.0009
    nt.links.new(wave_d.outputs["Fac"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    return mat


def make_dark_collar_rim_mat(name="mat_dark_collar_rim"):
    """Darker tarnished bronze-iron rolled rim crowning the wide dull brass collar (T-A)."""
    mat, nt, bsdf = _new_mat(name)
    pos = _obj_coords(nt)
    noise = nt.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 42.0
    noise.inputs["Detail"].default_value = 8.0
    nt.links.new(pos, noise.inputs["Vector"])
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.25
    ramp.color_ramp.elements[0].color = (0.028, 0.022, 0.012, 1.0)
    ramp.color_ramp.elements[1].position = 0.80
    ramp.color_ramp.elements[1].color = (0.062, 0.048, 0.024, 1.0)
    nt.links.new(noise.outputs["Fac"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], bsdf.inputs["Base Color"])
    bsdf.inputs["Metallic"].default_value = 0.56
    bsdf.inputs["Roughness"].default_value = 0.58
    return mat


def make_rivet_mat(name="mat_torch_rivet"):
    """Worn forged iron/steel rivet heads on torch cage straps that catch firelight (T-A)."""
    mat, nt, bsdf = _new_mat(name)
    pos = _obj_coords(nt)
    noise = nt.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 60.0
    noise.inputs["Detail"].default_value = 6.0
    nt.links.new(pos, noise.inputs["Vector"])
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.25
    ramp.color_ramp.elements[0].color = (0.15, 0.13, 0.11, 1.0)
    ramp.color_ramp.elements[1].position = 0.80
    ramp.color_ramp.elements[1].color = (0.30, 0.26, 0.22, 1.0)
    nt.links.new(noise.outputs["Fac"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], bsdf.inputs["Base Color"])
    bsdf.inputs["Metallic"].default_value = 0.84
    bsdf.inputs["Roughness"].default_value = 0.28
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

def smoothstep_py(edge0: float, edge1: float, x: float) -> float:
    t = max(0.0, min(1.0, (x - edge0) / max(edge1 - edge0, 1e-6)))
    return t * t * (3.0 - 2.0 * t)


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

    # 1. Smooth hand-turned charred wooden shaft (Z = -0.168 to +0.142, Ø ~3.5-3.9 cm) — ZERO flutes (T-A)
    shaft_profile = [
        (0.0142, -0.168),
        (0.0158, -0.158),
        (0.0166, -0.110),
        (0.0174, -0.050),
        (0.0180, 0.015),
        (0.0186, 0.075),
        (0.0193, 0.125),
        (0.0198, 0.142),
    ]
    add_lathe(bm, shaft_profile, sides=18, axis="Z", cap_start=True, cap_end=True, mat_idx=0)

    # 2. Dark red-brown leather grip wrapped in a tight SPIRAL with subtle creases (T-A, extends cleanly above index finger to Z=0.066)
    z_g0, z_g1 = -0.072, 0.066
    n_g_rings = 20
    n_g_sides = 14
    g_rings = []
    for ri in range(n_g_rings + 1):
        u = ri / float(n_g_rings)
        zg = z_g0 + u * (z_g1 - z_g0)
        # Smooth end taper into shaft
        end_taper = min(1.0, u / 0.06, (1.0 - u) / 0.06)
        r_shaft = 0.0174 + 0.0014 * u
        ring = []
        for si in range(n_g_sides):
            ang = (si / float(n_g_sides)) * math.pi * 2.0
            # Continuous spiral leather wrap (6.5 helical turns) with gentle overlap ridge & soft hand-creases
            spiral_phase = (u * 6.5 + ang / (math.pi * 2.0)) % 1.0
            # Subtle asymmetrical overlap step (~0.55 mm), NOT deep pillowy rings
            overlap = 0.00055 * (1.0 - spiral_phase) * smoothstep_py(0.0, 0.14, spiral_phase)
            crease = 0.00028 * math.sin(ang * 3.0 + zg * 68.0) + 0.00018 * math.cos(ang * 5.0 - zg * 95.0)
            r_loc = r_shaft + (0.00145 + overlap + crease) * end_taper
            ring.append(bm.verts.new((math.cos(ang) * r_loc, math.sin(ang) * r_loc, zg)))
        g_rings.append(ring)
    for ri in range(n_g_rings):
        r0, r1 = g_rings[ri], g_rings[ri + 1]
        for si in range(n_g_sides):
            sn = (si + 1) % n_g_sides
            f = bm.faces.new((r0[si], r0[sn], r1[sn], r1[si]))
            f.material_index = 1
    bm.faces.new(list(reversed(g_rings[0]))).material_index = 1
    bm.faces.new(g_rings[-1]).material_index = 1

    # Camera-facing stitched leather seams (above index finger Z=0.026..0.064 AND below pinky Z=-0.068..-0.048, R23 Step D)
    short_seams = [
        # (angle_deg, z_start, n_stitches, step_z)
        (-84.0, 0.026, 8, 0.0048),   # camera-facing upper seam cleanly visible above left index finger
        (-96.0, -0.068, 4, 0.0048),  # lower seam visible below pinky
    ]
    for seam_deg, sz0, n_st, dz_st in short_seams:
        seam_rot = Matrix.Rotation(math.radians(seam_deg), 4, "Z")
        for si in range(n_st):
            sz = sz0 + si * dz_st
            rot_a = Matrix.Rotation(math.radians(28), 4, "X")
            rot_b = Matrix.Rotation(math.radians(-28), 4, "X")
            # Readable waxed-linen cross/whip stitches (mat_idx=6) seated proud of the leather wrap
            add_box(bm, (0.0014, 0.0056, 0.0014), seam_rot @ Matrix.Translation((0.0203, 0.0, sz)) @ rot_a, mat_idx=6)
            add_box(bm, (0.0014, 0.0056, 0.0014), seam_rot @ Matrix.Translation((0.0203, 0.0, sz + dz_st * 0.48)) @ rot_b, mat_idx=6)

    # A few uneven turns of warm tan hemp twine right before the lower brass ring (Z = -0.088..-0.072, T-A, mat_idx=5)
    for ti, cz in enumerate((-0.0865, -0.0830, -0.0794, -0.0758, -0.0724)):
        tw_pts = []
        n_tw = 12
        for k in range(n_tw):
            a = (k / float(n_tw)) * math.pi * 2.0
            r_tw = 0.0184 + 0.00035 * math.sin(3.0 * a + ti * 1.3)
            z_tw = cz + 0.00045 * math.sin(a + ti * 1.1)
            tw_pts.append((math.cos(a) * r_tw, math.sin(a) * r_tw, z_tw))
        tw_pts.append(tw_pts[0])
        add_lofted_tube(bm, tw_pts, [0.00155] * len(tw_pts), sides=4, mat_idx=5)

    # 3. SHORT aged-brass collar ring right under the head (Z = 0.136..0.157, h=2.1 cm = 0.57x shaft_w, T-A!)
    #    + compact darker rolled rim right under the cage base (Z = 0.156..0.165)
    ferrule_band_profile = [
        (0.0192, 0.136),
        (0.0226, 0.138),  # crisp stepped lower collar edge over dark charred wood
        (0.0234, 0.145),
        (0.0246, 0.153),
        (0.0260, 0.157),  # seat under rolled rim
    ]
    add_lathe(bm, ferrule_band_profile, sides=18, axis="Z", cap_start=True, cap_end=True, mat_idx=2)
    # Compact darker rolled collar rim (mat_idx=7) directly beneath iron cage neck
    ferrule_rim_profile = [
        (0.0256, 0.156),
        (0.0294, 0.159),
        (0.0308, 0.162),  # rolled rim crest
        (0.0294, 0.165),
        (0.0260, 0.167),
    ]
    add_lathe(bm, ferrule_rim_profile, sides=18, axis="Z", cap_start=True, cap_end=True, mat_idx=7)
    for i in range(6):
        a = (i / 6.0) * math.pi * 2.0 + math.pi / 6.0
        m = Matrix.Translation((math.cos(a) * 0.0238, math.sin(a) * 0.0238, 0.146))
        add_uv_sphere(bm, 0.0019, 6, 4, m, mat_idx=2)

    # Lower brass band below cord lashing (Z = -0.102..-0.088) + 6 small rivets (T-A)
    butt_band_profile = [
        (0.0166, -0.102),
        (0.0184, -0.099),
        (0.0185, -0.090),
        (0.0172, -0.087),
    ]
    add_lathe(bm, butt_band_profile, sides=18, axis="Z", cap_start=True, cap_end=True, mat_idx=2)
    for i in range(6):
        a = (i / 6.0) * math.pi * 2.0
        m = Matrix.Translation((math.cos(a) * 0.0187, math.sin(a) * 0.0187, -0.095))
        add_uv_sphere(bm, 0.0014, 6, 4, m, mat_idx=2)

    # POMMEL (T-A): DARK CHARRED WOODEN END (NO gold cap!) + small brass eye post + brass ring + flat leather thong
    wood_end_profile = [
        (0.0060, -0.174),
        (0.0128, -0.171),
        (0.0158, -0.165),
        (0.0162, -0.156),
    ]
    add_lathe(bm, wood_end_profile, sides=16, axis="Z", cap_start=True, cap_end=True, mat_idx=0)
    # Small brass eye screw mounted into the charred wooden butt (T-A)
    add_lathe(bm, [(0.0044, -0.172), (0.0032, -0.178)], sides=10, axis="Z", mat_idx=2)
    add_torus(
        bm,
        0.0036,
        0.0012,
        10,
        6,
        Matrix.Translation((0, 0, -0.181)) @ Matrix.Rotation(math.pi / 2.0, 4, "Y"),
        mat_idx=2,
    )
    # Aged brass ring hanging from the brass eye (T-A)
    add_torus(
        bm,
        0.0112,
        0.0020,
        16,
        6,
        Matrix.Translation((0, 0, -0.193)) @ Matrix.Rotation(math.pi / 2.0, 4, "X"),
        mat_idx=2,
    )
    # Flat dark brown leather thong lying on the stone in a loose folded loop (T-A, NEVER a stiff hoop in mid-air!)
    # Express control points in sheet-resting world space (Y=0 is flagstone top) then invert sheetScene pivot Rz(1.24), Ry(0.14), Rx(0.03)
    # Pivot in sheetScene: pos=(0.045, 0.088, 0.012), Three.js default Euler 'XYZ' = Rx @ Ry @ Rz!
    # Using exact inverse of pivot world transform so strap rests naturally on the flagstones right below the brass ring:
    _r_sheet = (
        Matrix.Rotation(0.03, 4, "X")
        @ Matrix.Rotation(0.14, 4, "Y")
        @ Matrix.Rotation(1.24, 4, "Z")
    )
    _p_sheet = Vector((0.045, 0.088, 0.012))
    _r_sheet_inv = _r_sheet.inverted()

    def _sheet_world_to_blender(xw: float, yw: float, zw: float) -> Vector:
        # Three.js world -> Three.js local
        loc_three = _r_sheet_inv @ (Vector((xw, yw, zw)) - _p_sheet)
        # Three.js local (x, y, z) -> Blender local (x, -z, y)
        return Vector((loc_three.x, -loc_three.z, loc_three.y))

    # Loose folded flat leather strap: loops DIRECTLY through the brass ring (~0.228, 0.016, 0.008),
    # drapes onto the flagstones (yw=0.007..0.011), sweeps forward-right, and folds softly back to the left (T-A!)
    thong_world_ctrl = [
        (0.224, 0.021, 0.004),  # threaded directly inside brass ring
        (0.236, 0.014, 0.010),  # exiting brass ring downward
        (0.256, 0.008, 0.022),  # touching down on flagstone
        (0.272, 0.007, 0.044),  # sweeping forward-right on stone
        (0.262, 0.007, 0.068),  # curving forward
        (0.232, 0.007, 0.078),  # sweeping left across flagstones
        (0.198, 0.007, 0.072),  # far-left bend of loose loop
        (0.190, 0.011, 0.056),  # soft return fold lifting slightly
        (0.212, 0.009, 0.046),  # folded inner return running parallel
        (0.242, 0.009, 0.036),  # returning toward ring
        (0.248, 0.012, 0.020),  # lifting cleanly to brass ring
        (0.231, 0.016, 0.009),  # underside pass directly into brass ring
    ]
    # Catmull-Rom smooth interpolation for silky flat ribbon
    thong_bl_ctrl = [_sheet_world_to_blender(*pt) for pt in thong_world_ctrl]
    lanyard_pts = []
    n_ctrl = len(thong_bl_ctrl)
    for ci in range(n_ctrl):
        p0 = thong_bl_ctrl[(ci - 1) % n_ctrl]
        p1 = thong_bl_ctrl[ci]
        p2 = thong_bl_ctrl[(ci + 1) % n_ctrl]
        p3 = thong_bl_ctrl[(ci + 2) % n_ctrl]
        for sub in range(2):
            t = sub / 2.0
            t2 = t * t
            t3 = t2 * t
            pt = 0.5 * (
                (2.0 * p1)
                + (-p0 + p2) * t
                + (2.0 * p0 - 5.0 * p1 + 4.0 * p2 - p3) * t2
                + (-p0 + 3.0 * p1 - 3.0 * p2 + p3) * t3
            )
            lanyard_pts.append(pt)

    # World-up vector in Blender local space so the flat strap lies wide-side horizontal on the stone
    up_bl = _r_sheet_inv.to_3x3() @ Vector((0.0, 1.0, 0.0))
    up_bl = Vector((up_bl.x, -up_bl.z, up_bl.y)).normalized()

    lan_rings = []
    half_w_lan = 0.0044
    half_t_lan = 0.00095
    LAN_CROSS = [
        (-1.0, -0.6), (1.0, -0.6),
        (1.0, 0.6), (-1.0, 0.6),
    ]
    for k in range(len(lanyard_pts)):
        p = lanyard_pts[k]
        p_prev = lanyard_pts[(k - 1) % len(lanyard_pts)]
        p_next = lanyard_pts[(k + 1) % len(lanyard_pts)]
        tang = (p_next - p_prev).normalized()
        n_side = tang.cross(up_bl)
        if n_side.length < 1e-4:
            n_side = Vector((1.0, 0.0, 0.0))
        else:
            n_side.normalize()
        n_thick = n_side.cross(tang).normalized()
        lan_rings.append([bm.verts.new(p + n_side * (cw * half_w_lan) + n_thick * (ct * half_t_lan)) for cw, ct in LAN_CROSS])
    for k in range(len(lan_rings)):
        r0, r1 = lan_rings[k], lan_rings[(k + 1) % len(lan_rings)]
        for s in range(len(LAN_CROSS)):
            sn = (s + 1) % len(LAN_CROSS)
            f = bm.faces.new((r0[s], r0[sn], r1[sn], r1[s]))
            f.material_index = 1

    # 4. Larger, longer, uneven hand-wrapped cloth bundle matching T-A measured ratios:
    #    head_width ~0.088 m (2.38x shaft_width 0.037 m), head_length ~0.106 m (Z = 0.163..0.269, 1.20x head_width)
    #    Uneven helical cloth wrap ridges, asymmetric dents/lumps, and ragged charred burning end (NOT a neat wicker lantern!)
    linen_profile = [
        (0.0235, 0.163),  # tight tuck into rolled collar rim
        (0.0308, 0.174),  # lower iron band seat
        (0.0362, 0.187),  # lower cloth belly
        (0.0390, 0.201),  # lower-mid wrap
        (0.0400, 0.214),  # mid iron band seat
        (0.0410, 0.228),  # upper-mid full bundle
        (0.0404, 0.242),  # upper bundle
        (0.0390, 0.256),  # upper rim band seat
        (0.0358, 0.267),  # ragged charred cloth lip
        (0.0285, 0.269),
        (0.0200, 0.246),  # deep charred burning hollow
        (0.0100, 0.232),
    ]
    rings, _ = add_lathe(bm, linen_profile, sides=24, axis="Z", cap_start=True, cap_end=True, mat_idx=3)
    # Uneven cloth wrap overlaps, asymmetric dents, and organic bulging BETWEEN bands and straps (never clipping through bands!)
    band_zs = (0.174, 0.214, 0.256)
    for ri, ring in enumerate(rings[1:-2]):
        t_h = min(1.0, ri / max(1, len(rings) - 4))
        env = math.sin(max(0.10, t_h) * math.pi)
        for v in ring:
            ang = math.atan2(v.co.y, v.co.x)
            r_cur = math.hypot(v.co.x, v.co.y)
            # Pinch cloth cleanly INWARD at each horizontal iron band so the band cinches the cloth tightly
            band_pinch = 0.0
            for bz in band_zs:
                dz = abs(v.co.z - bz)
                if dz < 0.014:
                    band_pinch = max(band_pinch, 1.0 - dz / 0.014)
            between_bands = 1.0 - band_pinch
            # Bulge between 8 vertical straps + pinch under straps (aligned with strap_count=8, T-A stuffed burlap!)
            strap_gap = 0.5 - 0.5 * math.cos(8.0 * ang)
            strap_pinch = max(0.0, math.cos(8.0 * ang))
            # Helical coarse cloth wrap overlap + deep stuffed burlap creases
            wrap_phase = (t_h * 4.5 + ang / (math.pi * 2.0)) % 1.0
            wrap_ridge = 0.0032 * (1.0 - wrap_phase) * smoothstep_py(0.0, 0.16, wrap_phase)
            # Asymmetric dents, creases & crushed pockets so bundle never looks like clean paper lantern panels
            asym_lump = 0.0028 * math.sin(2.0 * ang + 0.9 + t_h * 2.4) + 0.0020 * math.cos(3.0 * ang - t_h * 4.8)
            crease_fold = -0.0026 * abs(math.sin(5.0 * ang + t_h * 6.5))
            dent = -0.0040 * max(0.0, math.sin(ang - 1.1) * math.sin((t_h - 0.35) * math.pi * 1.4))
            dent2 = -0.0032 * max(0.0, math.cos(ang + 0.7) * math.sin((t_h - 0.55) * math.pi * 1.6))
            dr = between_bands * (0.0056 * env * strap_gap + wrap_ridge + asym_lump + crease_fold + dent + dent2) - 0.0030 * band_pinch - 0.0024 * strap_pinch
            dr = max(-0.0060, min(0.0024, dr))
            if r_cur > 1e-5:
                v.co.x *= (r_cur + dr) / r_cur
                v.co.y *= (r_cur + dr) / r_cur
            # Irregular z-creasing and ragged burning top edge
            v.co.z += 0.0015 * math.sin(3.0 * ang + ri * 1.2)
            if ri >= len(rings) - 5:
                v.co.z += 0.0038 * math.sin(4.0 * ang + 0.6) + 0.0026 * math.cos(7.0 * ang - 0.4)

    # 5. Broad flat hammered forged-iron cage bands (3 wider bands hugging the stuffed burlap, T-A)
    band_specs = [
        (0.174, 0.0314, 0.0124),
        (0.214, 0.0402, 0.0128),
        (0.256, 0.0392, 0.0112),
    ]
    for bi, (bz, br, bh) in enumerate(band_specs):
        band_prof = [
            (br - 0.0014, bz - bh * 0.5),
            (br + 0.0028, bz - bh * 0.5),
            (br + 0.0028, bz + bh * 0.5),
            (br - 0.0014, bz + bh * 0.5),
            (br - 0.0014, bz - bh * 0.5),
        ]
        b_rings, _ = add_lathe(bm, band_prof, sides=18, axis="Z", cap_start=False, cap_end=False, mat_idx=4)
        for ring in b_rings:
            for v in ring:
                ang = math.atan2(v.co.y, v.co.x)
                v.co.z += 0.0014 * math.sin(2.0 * ang + bi * 1.9) + 0.0007 * math.cos(3.0 * ang)
                r_c = math.hypot(v.co.x, v.co.y)
                if r_c > 1e-5:
                    s_r = (r_c + 0.0009 * math.cos(3.0 * ang - bi * 1.3)) / r_c
                    v.co.x *= s_r
                    v.co.y *= s_r

    # Loose uneven loops of thin blackened iron binding wire wound round neck & upper bundle (T-A)
    for wz, wr, tilt_deg, phase in (
        (0.1655, 0.0290, 2.8, 0.0),
        (0.1695, 0.0308, -3.2, 1.3),
        (0.1735, 0.0330, 3.6, 2.5),
        (0.1800, 0.0352, -2.4, 3.8),
        (0.1970, 0.0384, 4.8, 0.7),
        (0.2360, 0.0402, -3.9, 2.1),
    ):
        w_pts = []
        n_w = 14
        for k in range(n_w):
            a = (k / float(n_w)) * math.pi * 2.0
            r_loc = wr + 0.0008 * math.sin(5.0 * a + phase)
            z_loc = wz + 0.0011 * math.cos(3.0 * a + phase) + wr * math.tan(math.radians(tilt_deg)) * math.sin(a + phase * 0.3)
            w_pts.append((math.cos(a) * r_loc, math.sin(a) * r_loc, z_loc))
        w_pts.append(w_pts[0])
        add_lofted_tube(bm, w_pts, [0.00095] * len(w_pts), sides=4, mat_idx=7)

    # 8 broader flat hand-forged vertical dark iron straps with flush round dome rivets (T-A, zero spiky pyramids!)
    strap_count = 8
    strap_profile_zr = [
        (0.166, 0.0272),
        (0.174, 0.0312),
        (0.194, 0.0378),
        (0.214, 0.0400),
        (0.235, 0.0410),
        (0.256, 0.0392),
        (0.265, 0.0368),
    ]
    for i in range(strap_count):
        # Slight hand-placed angular irregularity so cage never reads as a sterile CAD grid
        a = (i / float(strap_count)) * math.pi * 2.0 + 0.07 * math.sin(i * 2.3)
        ca, sa = math.cos(a), math.sin(a)
        rad_v = Vector((ca, sa, 0.0))
        tan_v = Vector((-sa, ca, 0.0))
        st_rings = []
        half_w = 0.0058
        thick = 0.0029
        for sz, sr in strap_profile_zr:
            sr_loc = sr + 0.0008 * math.sin(i * 2.1 + sz * 28.0)
            p_in = rad_v * (sr_loc - 0.0014) + Vector((0.0, 0.0, sz))
            p_out = rad_v * (sr_loc + thick) + Vector((0.0, 0.0, sz))
            st_rings.append([
                bm.verts.new(p_in - tan_v * half_w),
                bm.verts.new(p_out - tan_v * half_w),
                bm.verts.new(p_out + tan_v * half_w),
                bm.verts.new(p_in + tan_v * half_w),
            ])
        for k in range(len(st_rings) - 1):
            r0, r1 = st_rings[k], st_rings[k + 1]
            for s in range(4):
                sn = (s + 1) % 4
                f = bm.faces.new((r0[s], r0[sn], r1[sn], r1[s]))
                f.material_index = 4
        bm.faces.new(list(reversed(st_rings[0]))).material_index = 4
        bm.faces.new(st_rings[-1]).material_index = 4
        for bz, br, _ in band_specs:
            # Flush low-profile round hammered dome rivet (6x3 smooth dome flattened along radial axis, never a spiky pyramid!)
            rot_r = Matrix.Rotation(a, 4, "Z")
            scale_r = Matrix.Diagonal((0.46, 1.0, 1.0, 1.0))
            rm = Matrix.Translation((ca * (br + 0.0028), sa * (br + 0.0028), bz)) @ rot_r @ scale_r
            add_uv_sphere(bm, 0.0024, 6, 3, rm, mat_idx=8)

    mesh = bpy.data.meshes.new("hero_torch_mesh")
    bm.to_mesh(mesh)
    bm.free()

    obj = bpy.data.objects.new("hero_torch", mesh)
    bpy.context.scene.collection.objects.link(obj)
    for m in (
        make_charred_wood_mat(),
        make_leather_mat(gain=1.0),
        make_aged_brass_mat(gain=1.0),
        make_resin_linen_mat(),
        make_forged_iron_mat(gain=1.0),
        make_tan_twine_mat(),
        make_dark_stitch_mat(),
        make_dark_collar_rim_mat(),
        make_rivet_mat(),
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

    # 1. Stout forged OCTAGONAL iron bar (~2.28 cm across flats) + bold forged gooseneck + broad stout split V-claw + flared nicked chisel (T-B, R24 Step 1)
    shaft_pts = [
        (0.0, 0.012, -0.236),   # thick flared forged chisel edge with nick (T-B)
        (0.0, 0.006, -0.214),   # flared stout chisel bevel
        (0.0, 0.001, -0.190),   # stout chisel shoulder
        (0.0, 0.0, -0.155),     # lower stout forged bar
        (0.0, 0.0, -0.050),     # mid grip shaft
        (0.0, 0.0, 0.050),      # upper grip shaft
        (0.0, 0.0, 0.128),      # leather strap zone
        (0.0, 0.0, 0.166),      # gooseneck bend start
    ]
    sx = [0.0185, 0.0160, 0.0120, 0.0114, 0.0114, 0.0114, 0.0114, 0.0114]
    sy = [0.0040, 0.0068, 0.0108, 0.0112, 0.0112, 0.0112, 0.0112, 0.0112]
    # 98 = dark forged iron on octagonal flats; 99 = worn steel strictly on narrow outer crest edge
    mat_map = [98, 98, 98, 98, 98, 98, 98]

    # Bold high-resolution forged gooseneck hook (36 segments, muscular forged curve matching T-B)
    n_arc = 36
    arc_cy = -0.031
    arc_cz = 0.175
    arc_ry = 0.031
    arc_rz = 0.033
    for i in range(1, n_arc + 1):
        t = i / float(n_arc)
        ang = t * (math.pi * 1.07)
        py = arc_cy + math.cos(ang) * arc_ry
        pz = arc_cz + math.sin(ang) * arc_rz
        shaft_pts.append((0.0, py, pz))
        taper = max(0.0, (t - 0.50) / 0.50)
        sx.append(0.0114 + 0.0046 * (taper ** 1.05))
        sy.append(0.0112 - 0.0052 * (taper ** 1.05))
        # Dark forged iron across gooseneck body; narrow scraped steel only on outer crest edge (t in 0.25..0.82)
        mat_map.append(99 if 0.25 <= t <= 0.82 else 98)

    # Crisp 8-sided forged octagon (45-deg corners > 36-deg auto-smooth so forged flats read cleanly like T-B,
    # NEVER a smooth pale grey cylinder!)
    OCT_16 = [
        (1.000, 0.414), (0.414, 1.000),
        (-0.414, 1.000), (-1.000, 0.414),
        (-1.000, -0.414), (-0.414, -1.000),
        (0.414, -1.000), (1.000, -0.414),
    ]

    def add_forged_oct_spine(pts, sx_list, sy_list, m_list, nick_chisel=False):
        rings = []
        n = len(pts)
        pvecs = [Vector(p) for p in pts]
        n_sides = len(OCT_16)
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
            for s, (cx, cy) in enumerate(OCT_16):
                # Smooth low-frequency organic forged swell (ZERO high-frequency per-ring jitter!)
                u_len = i / float(max(n - 1, 1))
                swell = 1.0 + 0.008 * math.sin(u_len * math.pi * 4.0 + s * 0.39)
                v = pvecs[i] + ux * (cx * sx_list[i] * swell) + uy * (cy * sy_list[i] * swell)
                if nick_chisel and i == 0 and s in (0, 7):
                    v.z += 0.0040
                    v.x -= 0.0022
                ring.append(bm.verts.new(v))
            rings.append(ring)
        for i in range(n - 1):
            m_idx = m_list[min(i, len(m_list) - 1)]
            r0, r1 = rings[i], rings[i + 1]
            for s in range(n_sides):
                sn = (s + 1) % n_sides
                f = bm.faces.new((r0[s], r0[sn], r1[sn], r1[s]))
                if m_idx == 99:
                    # Narrow worn steel scrape strictly on one outer crest bevel (dark forged iron everywhere else)
                    f.material_index = 1 if s == 1 else 0
                elif m_idx == 97:
                    # Worn bare steel strictly on inner beveled edge of claw tips (never pale whole prongs!)
                    f.material_index = 1 if s == 1 else 0
                elif m_idx == 98:
                    f.material_index = 0
                else:
                    f.material_index = m_idx
        f0 = bm.faces.new(list(reversed(rings[0])))
        f0.material_index = 0
        f1 = bm.faces.new(rings[-1])
        f1.material_index = 0

    add_forged_oct_spine(shaft_pts, sx, sy, mat_map, nick_chisel=True)

    # 2. Broad, stout beveled split forged claw prongs seamlessly continuing the gooseneck curve (T-B)
    # Gooseneck end at t=1.0 (ang = 1.07*pi): py = -0.031 + cos(1.07*pi)*0.031 = -0.0612, pz = 0.175 + sin(1.07*pi)*0.033 = 0.1678
    # Tangent at end points toward (-0.218, -0.976) in (Y, Z), sx = 0.0160, sy = 0.0060
    for side in (-1.0, 1.0):
        ctrl_p = [
            (side * 0.0074, -0.0595, 0.1745, 0.0086, 0.0062),
            (side * 0.0080, -0.0628, 0.1615, 0.0078, 0.0052),
            (side * 0.0086, -0.0668, 0.1480, 0.0068, 0.0040),
            (side * 0.0092, -0.0715, 0.1355, 0.0058, 0.0028),
            (side * 0.0096, -0.0768, 0.1245, 0.0048, 0.0014),
        ]
        prong_pts, psx, psy, pm = [], [], [], []
        for ci in range(len(ctrl_p) - 1):
            a, b = ctrl_p[ci], ctrl_p[ci + 1]
            for sub in range(2):
                u = sub / 2.0
                prong_pts.append((a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u))
                psx.append(a[3] + (b[3] - a[3]) * u)
                psy.append(a[4] + (b[4] - a[4]) * u)
                pm.append(97 if (ci >= len(ctrl_p) - 2) else 98)
        prong_pts.append((ctrl_p[-1][0], ctrl_p[-1][1], ctrl_p[-1][2]))
        psx.append(ctrl_p[-1][3])
        psy.append(ctrl_p[-1][4])
        add_forged_oct_spine(prong_pts, psx, psy, pm)

    # 3. Thick dark tan-brown leather belt-loop strap wrapped tightly round the bar and folded flat into two stout hanging tabs (±Y) with TWO PROMINENT BRASS RIVETS facing ±X (camera side in hands.test, T-B!)
    CROSS_6 = [
        (-1.0, 0.0), (-0.60, -1.0), (0.60, -1.0),
        (1.0, 0.0), (0.60, 1.0), (-0.60, 1.0),
    ]

    def add_thick_leather_collar(pts_xy, z_center=0.114, half_h=0.0125, half_t=0.0024):
        rib_rings = []
        n_p = len(pts_xy)
        for k, (px, py) in enumerate(pts_xy):
            pvec = Vector((px, py, z_center))
            p_prev = Vector((pts_xy[(k - 1) % n_p][0], pts_xy[(k - 1) % n_p][1], z_center))
            p_next = Vector((pts_xy[(k + 1) % n_p][0], pts_xy[(k + 1) % n_p][1], z_center))
            tang = (p_next - p_prev).normalized()
            n_out = Vector((-tang.y, tang.x, 0.0)).normalized()
            ring = [bm.verts.new(pvec + n_out * (ct * half_t) + Vector((0, 0, ch * half_h))) for ct, ch in CROSS_6]
            rib_rings.append(ring)
        for k in range(n_p):
            r0, r1 = rib_rings[k], rib_rings[(k + 1) % n_p]
            for s in range(len(CROSS_6)):
                sn = (s + 1) % len(CROSS_6)
                f = bm.faces.new((r0[s], r0[sn], r1[sn], r1[s]))
                f.material_index = 3

    # Snug narrower oiled chestnut leather collar wrapping the octagonal bar (R25 Item C matching T-B)
    collar_xy = []
    for k in range(18):
        ang = (k / 18.0) * math.pi * 2.0
        ca, sa = math.cos(ang), math.sin(ang)
        r_oct = 0.0138
        collar_xy.append((ca * r_oct, sa * r_oct))
    add_thick_leather_collar(collar_xy, z_center=0.114, half_h=0.0110, half_t=0.0024)

    # Taller narrow folded saddle-leather belt-loop ears extending above (+Y) and below (-Y) the bar (T-B!)
    def add_folded_leather_tab(y_sign: float):
        n_p = 24
        pts_xy = []
        for k in range(n_p):
            ang = (k / float(n_p)) * math.pi * 2.0
            # Pinched waist near bar (|py| ~ 0.013..0.025) opening into tall rounded belt loop (|py| ~ 0.053)
            py = y_sign * (0.0320 + 0.0210 * math.cos(ang))
            waist = 0.62 + 0.65 * max(0.0, math.cos(ang))
            px = 0.0068 * math.sin(ang) * waist
            pts_xy.append((px, py))
        rib_rings = []
        for k, (px, py) in enumerate(pts_xy):
            pvec = Vector((px, py, 0.114))
            p_prev = Vector((pts_xy[(k - 1) % n_p][0], pts_xy[(k - 1) % n_p][1], 0.114))
            p_next = Vector((pts_xy[(k + 1) % n_p][0], pts_xy[(k + 1) % n_p][1], 0.114))
            tang = (p_next - p_prev).normalized()
            n_out = Vector((-tang.y, tang.x, 0.0)).normalized()
            out_t = max(0.0, (abs(py) - 0.014) / 0.040)
            local_h = 0.0108 * (1.0 - 0.10 * (out_t ** 1.5))
            ring = [bm.verts.new(pvec + n_out * (ct * 0.0022) + Vector((0, 0, ch * local_h))) for ct, ch in CROSS_6]
            rib_rings.append(ring)
        for k in range(n_p):
            r0, r1 = rib_rings[k], rib_rings[(k + 1) % n_p]
            for s in range(len(CROSS_6)):
                sn = (s + 1) % len(CROSS_6)
                f = bm.faces.new((r0[s], r0[sn], r1[sn], r1[s]))
                f.material_index = 3

    add_folded_leather_tab(1.0)
    add_folded_leather_tab(-1.0)

    # TWO AGED-BRASS RIVETS pinching the upper (+Y) and lower (-Y) folded belt loops (T-B!)
    for ry in (-0.0280, 0.0280):
        for sx_dir in (-1.0, 1.0):
            rivet_m = Matrix.Translation((sx_dir * 0.0072, ry, 0.114)) @ Matrix.Diagonal((0.45, 1.0, 1.0, 1.0))
            add_uv_sphere(bm, 0.0040, 12, 8, rivet_m, mat_idx=4)

    # 4. Dark charcoal-soot tightly-wound helical twisted cord grip wrap (Z = -0.092 to +0.072, 30 chunkier legible helical turns, R26 Item 5)
    n_turns = 30
    n_c_sides = 14
    z_start, z_end = -0.092, 0.072
    dz = (z_end - z_start) / float(n_turns)
    cord_rings = []
    # Start taper cap ring snug onto stouter octagonal bar
    cord_rings.append([bm.verts.new((math.cos(s / n_c_sides * math.pi * 2.0) * 0.0110, math.sin(s / n_c_sides * math.pi * 2.0) * 0.0110, z_start - 0.0020)) for s in range(n_c_sides)])
    for i in range(n_turns):
        t_mid = (i + 0.5) / float(n_turns)
        # Organic hand-wound hemp cord turns with true helical progression (matching T-B, keeping Ø ~2.58-2.66cm for R23 fist contact)
        end_tuck = 0.00038 if (i < 2 or i >= n_turns - 2) else 0.0
        r_jitter = 0.00024 * math.sin(i * 2.1 + 0.3) + 0.00016 * math.cos(i * 4.3 + 1.1)
        r_base = 0.0127 + 0.00038 * math.sin(t_mid * math.pi) + r_jitter + end_tuck
        z_jitter = 0.00024 * math.sin(i * 2.7 + 0.5)
        tilt_z = 0.00048 * math.sin(i * 1.5 + 0.8)
        z0 = z_start + i * dz + z_jitter
        # Deeper rounded valley & crest per turn with helical pitch slant so individual cord strands read clearly
        for sub_r, sub_z in ((-0.00085, 0.0), (0.00068, dz * 0.50)):
            ring = []
            for s in range(n_c_sides):
                frac = s / float(n_c_sides)
                ang = frac * math.pi * 2.0
                r_ang = r_base + sub_r + 0.00014 * math.sin(2.0 * ang + i * 1.4)
                z_ang = z0 + sub_z + dz * 0.55 * math.sin(ang * 0.5) + tilt_z * math.cos(ang + i * 0.7)
                ring.append(bm.verts.new((math.cos(ang) * r_ang, math.sin(ang) * r_ang, z_ang)))
            cord_rings.append(ring)
    cord_rings.append([bm.verts.new((math.cos(s / n_c_sides * math.pi * 2.0) * 0.0110, math.sin(s / n_c_sides * math.pi * 2.0) * 0.0110, z_end + 0.0022)) for s in range(n_c_sides)])
    for ri in range(len(cord_rings) - 1):
        r0, r1 = cord_rings[ri], cord_rings[ri + 1]
        for s in range(n_c_sides):
            sn = (s + 1) % n_c_sides
            f = bm.faces.new((r0[s], r0[sn], r1[sn], r1[s]))
            f.material_index = 2
    bm.faces.new(list(reversed(cord_rings[0]))).material_index = 2
    bm.faces.new(cord_rings[-1]).material_index = 2

    mesh = bpy.data.meshes.new("hero_prybar_mesh")
    bm.to_mesh(mesh)
    bm.free()

    obj = bpy.data.objects.new("hero_prybar", mesh)
    bpy.context.scene.collection.objects.link(obj)
    for m in (
        make_patinated_bronze_bar_mat(),
        make_worn_metal_edge_mat(),
        make_dark_cord_mat(),
        make_leather_mat(name="mat_prybar_leather", gain=0.82),
        make_aged_brass_mat(name="mat_prybar_brass_rivet", gain=0.90),
        make_dark_stitch_mat(name="mat_prybar_loop_stitch"),
    ):
        obj.data.materials.append(m)

    set_smooth_by_angle(obj, 36.0)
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
