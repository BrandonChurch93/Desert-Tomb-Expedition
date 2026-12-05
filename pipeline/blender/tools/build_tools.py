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

    # Charred dark hardwood with warm grain & pale worn patches (T-A, matte wood, NEVER grey metal!)
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.30
    ramp.color_ramp.elements[0].color = (0.032, 0.024, 0.018, 1.0)
    e_mid = ramp.color_ramp.elements.new(0.64)
    e_mid.color = (0.095, 0.064, 0.038, 1.0)
    ramp.color_ramp.elements[2].position = 0.84
    ramp.color_ramp.elements[2].color = (0.245, 0.170, 0.100, 1.0)
    nt.links.new(noise.outputs["Fac"], ramp.inputs["Fac"])

    # Darken small drying checks into deep charcoal fissures
    mix_crack = nt.nodes.new("ShaderNodeMix")
    mix_crack.data_type = "RGBA"
    mix_crack.inputs["A"].default_value = (0.022, 0.018, 0.015, 1.0)
    nt.links.new(crack_ramp.outputs["Color"], mix_crack.inputs["Factor"])
    nt.links.new(ramp.outputs["Color"], mix_crack.inputs["B"])

    # Heavier soot charring toward the brass collar & pommel end (T-A)
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(pos, sep.inputs["Vector"])
    mr = nt.nodes.new("ShaderNodeMapRange")
    mr.inputs["From Min"].default_value = 0.055
    mr.inputs["From Max"].default_value = 0.138
    mr.inputs["To Min"].default_value = 0.0
    mr.inputs["To Max"].default_value = 0.82
    mr.clamp = True
    nt.links.new(sep.outputs["Z"], mr.inputs["Value"])

    mix_soot = nt.nodes.new("ShaderNodeMix")
    mix_soot.data_type = "RGBA"
    mix_soot.inputs["B"].default_value = (0.026, 0.022, 0.019, 1.0)
    nt.links.new(mr.outputs["Result"], mix_soot.inputs["Factor"])
    nt.links.new(mix_crack.outputs["Result"], mix_soot.inputs["A"])
    nt.links.new(mix_soot.outputs["Result"], bsdf.inputs["Base Color"])

    bsdf.inputs["Metallic"].default_value = 0.0
    # Matte charred wood roughness (0.78..0.95 — eliminates grey metallic specular streaks!)
    r_map = nt.nodes.new("ShaderNodeMapRange")
    r_map.inputs["From Min"].default_value = 0.2
    r_map.inputs["From Max"].default_value = 0.8
    r_map.inputs["To Min"].default_value = 0.78
    r_map.inputs["To Max"].default_value = 0.95
    r_map.clamp = True
    nt.links.new(noise.outputs["Fac"], r_map.inputs["Value"])
    nt.links.new(r_map.outputs["Result"], bsdf.inputs["Roughness"])

    # Combine open longitudinal wood grain + drying checks into tactile bump (zero ridges/flutes, T-A)
    bump_mix = nt.nodes.new("ShaderNodeMix")
    bump_mix.data_type = "FLOAT"
    bump_mix.inputs["Factor"].default_value = 0.42
    nt.links.new(noise.outputs["Fac"], bump_mix.inputs["A"])
    nt.links.new(crack_ramp.outputs["Color"], bump_mix.inputs["B"])

    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.82
    bump.inputs["Distance"].default_value = 0.0028
    nt.links.new(bump_mix.outputs["Result"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    return mat


def make_leather_mat(name="mat_leather", gain=1.0):
    """Smooth worn warm dark-brown oiled leather grip & lanyard (all base >= 0.03 linear, matches T-A)."""
    mat, nt, bsdf = _new_mat(name)
    pos = _obj_coords(nt)

    noise = nt.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 34.0
    noise.inputs["Detail"].default_value = 8.0
    noise.inputs["Roughness"].default_value = 0.58
    nt.links.new(pos, noise.inputs["Vector"])

    fine = nt.nodes.new("ShaderNodeTexNoise")
    fine.inputs["Scale"].default_value = 160.0
    fine.inputs["Detail"].default_value = 6.0
    fine.inputs["Roughness"].default_value = 0.60
    nt.links.new(pos, fine.inputs["Vector"])

    # Darker red-brown creased wrapped leather (T-A, NOT smooth pale tan!)
    crease_wave = nt.nodes.new("ShaderNodeTexWave")
    crease_wave.wave_type = "BANDS"
    crease_wave.bands_direction = "DIAGONAL"
    crease_wave.inputs["Scale"].default_value = 18.0
    crease_wave.inputs["Distortion"].default_value = 4.2
    crease_wave.inputs["Detail"].default_value = 6.0
    nt.links.new(pos, crease_wave.inputs["Vector"])

    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.22
    ramp.color_ramp.elements[0].color = (min(1.0, 0.046 * gain), min(1.0, 0.020 * gain), min(1.0, 0.012 * gain), 1.0)
    ramp.color_ramp.elements[1].position = 0.80
    ramp.color_ramp.elements[1].color = (min(1.0, 0.138 * gain), min(1.0, 0.052 * gain), min(1.0, 0.028 * gain), 1.0)
    nt.links.new(noise.outputs["Fac"], ramp.inputs["Fac"])

    # Darken recessed leather wrap creases
    mix_cr = nt.nodes.new("ShaderNodeMix")
    mix_cr.data_type = "RGBA"
    mix_cr.inputs["A"].default_value = (0.026, 0.012, 0.008, 1.0)
    nt.links.new(crease_wave.outputs["Fac"], mix_cr.inputs["Factor"])
    nt.links.new(ramp.outputs["Color"], mix_cr.inputs["B"])
    nt.links.new(mix_cr.outputs["Result"], bsdf.inputs["Base Color"])

    bsdf.inputs["Metallic"].default_value = 0.0
    r_map = nt.nodes.new("ShaderNodeMapRange")
    r_map.inputs["To Min"].default_value = 0.46
    r_map.inputs["To Max"].default_value = 0.74
    nt.links.new(noise.outputs["Fac"], r_map.inputs["Value"])
    nt.links.new(r_map.outputs["Result"], bsdf.inputs["Roughness"])

    bump_mix = nt.nodes.new("ShaderNodeMix")
    bump_mix.data_type = "FLOAT"
    bump_mix.inputs["Factor"].default_value = 0.55
    nt.links.new(fine.outputs["Fac"], bump_mix.inputs["A"])
    nt.links.new(crease_wave.outputs["Fac"], bump_mix.inputs["B"])

    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.52
    bump.inputs["Distance"].default_value = 0.0018
    nt.links.new(bump_mix.outputs["Result"], bump.inputs["Height"])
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

    # Rich warm oiled saddle-brown leather matching T-B (a* ~ +11.8, b* ~ +13.8, all channels >= 0.03 linear)
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.22
    ramp.color_ramp.elements[0].color = (0.052, 0.032, 0.030, 1.0)
    ramp.color_ramp.elements[1].position = 0.82
    ramp.color_ramp.elements[1].color = (0.135, 0.062, 0.036, 1.0)
    nt.links.new(noise.outputs["Fac"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], bsdf.inputs["Base Color"])

    bsdf.inputs["Metallic"].default_value = 0.0
    r_map = nt.nodes.new("ShaderNodeMapRange")
    r_map.inputs["To Min"].default_value = 0.18
    r_map.inputs["To Max"].default_value = 0.48
    nt.links.new(noise.outputs["Fac"], r_map.inputs["Value"])
    nt.links.new(r_map.outputs["Result"], bsdf.inputs["Roughness"])

    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.24
    bump.inputs["Distance"].default_value = 0.0010
    nt.links.new(fine.outputs["Fac"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    return mat


def make_aged_brass_mat(name="mat_aged_brass", gain=1.0):
    """Warm dull antique brass with tarnished wear & specular highlights (a* ~ +5.8, never greenish olive, T-A & T-B)."""
    mat, nt, bsdf = _new_mat(name)
    pos = _obj_coords(nt)

    noise = nt.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 28.0
    noise.inputs["Detail"].default_value = 9.0
    noise.inputs["Roughness"].default_value = 0.64
    nt.links.new(pos, noise.inputs["Vector"])

    # Subtle fine isotropic surface scratches & wear (NO Z-band lathe ribs!)
    scratch = nt.nodes.new("ShaderNodeTexNoise")
    scratch.inputs["Scale"].default_value = 160.0
    scratch.inputs["Detail"].default_value = 6.0
    scratch.inputs["Roughness"].default_value = 0.68
    nt.links.new(pos, scratch.inputs["Vector"])

    # AO node to darken turned lip recess & collar transitions gently
    ao = nt.nodes.new("ShaderNodeAmbientOcclusion")
    ao.samples = 8
    ao.inputs["Distance"].default_value = 0.015

    # Aged dull antique brass with dark tarnished edges (T-A, NEVER clean bright yellow!)
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.22
    ramp.color_ramp.elements[0].color = (min(1.0, 0.135 * gain), min(1.0, 0.092 * gain), min(1.0, 0.038 * gain), 1.0)
    ramp.color_ramp.elements[1].position = 0.80
    ramp.color_ramp.elements[1].color = (min(1.0, 0.350 * gain), min(1.0, 0.232 * gain), min(1.0, 0.084 * gain), 1.0)
    nt.links.new(noise.outputs["Fac"], ramp.inputs["Fac"])

    mix_ao = nt.nodes.new("ShaderNodeMix")
    mix_ao.data_type = "RGBA"
    mix_ao.blend_type = "MULTIPLY"
    mix_ao.inputs["Factor"].default_value = 0.72
    nt.links.new(ramp.outputs["Color"], mix_ao.inputs["A"])
    nt.links.new(ao.outputs["Color"], mix_ao.inputs["B"])
    nt.links.new(mix_ao.outputs["Result"], bsdf.inputs["Base Color"])

    bsdf.inputs["Metallic"].default_value = 0.78
    r_map = nt.nodes.new("ShaderNodeMapRange")
    r_map.inputs["To Min"].default_value = 0.44
    r_map.inputs["To Max"].default_value = 0.68
    nt.links.new(noise.outputs["Fac"], r_map.inputs["Value"])
    nt.links.new(r_map.outputs["Result"], bsdf.inputs["Roughness"])

    bump_mix = nt.nodes.new("ShaderNodeMix")
    bump_mix.data_type = "FLOAT"
    bump_mix.inputs["Factor"].default_value = 0.35
    nt.links.new(noise.outputs["Fac"], bump_mix.inputs["A"])
    nt.links.new(scratch.outputs["Fac"], bump_mix.inputs["B"])

    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.16
    bump.inputs["Distance"].default_value = 0.0006
    nt.links.new(bump_mix.outputs["Result"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    return mat


def make_forged_iron_mat(name="mat_forged_iron", gain=1.0):
    """Dark forged-scale iron for the torch cage basket & wire (non-metal scale + metallic worn edges, >= 0.03 linear, DS T1)."""
    mat, nt, bsdf = _new_mat(name)
    pos = _obj_coords(nt)

    noise = nt.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 48.0
    noise.inputs["Detail"].default_value = 10.0
    noise.inputs["Roughness"].default_value = 0.64
    nt.links.new(pos, noise.inputs["Vector"])

    vor = nt.nodes.new("ShaderNodeTexVoronoi")
    vor.inputs["Scale"].default_value = 72.0
    nt.links.new(pos, vor.inputs["Vector"])

    # Dark blackened forged-iron straps with subtle worn rivet/edge sheen (T-A: clearly darker than woven canvas wrap!)
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.25
    ramp.color_ramp.elements[0].color = (min(1.0, 0.022 * gain), min(1.0, 0.020 * gain), min(1.0, 0.019 * gain), 1.0)
    ramp.color_ramp.elements[1].position = 0.78
    ramp.color_ramp.elements[1].color = (min(1.0, 0.052 * gain), min(1.0, 0.048 * gain), min(1.0, 0.045 * gain), 1.0)
    nt.links.new(noise.outputs["Fac"], ramp.inputs["Fac"])

    # Worn bright iron strictly on sharp strap edges & rivet crowns (Pointiness)
    geom = nt.nodes.new("ShaderNodeNewGeometry")
    edge_ramp = nt.nodes.new("ShaderNodeValToRGB")
    edge_ramp.color_ramp.elements[0].position = 0.66
    edge_ramp.color_ramp.elements[0].color = (0.0, 0.0, 0.0, 1.0)
    edge_ramp.color_ramp.elements[1].position = 0.76
    edge_ramp.color_ramp.elements[1].color = (1.0, 1.0, 1.0, 1.0)
    nt.links.new(geom.outputs["Pointiness"], edge_ramp.inputs["Fac"])

    mix_col = nt.nodes.new("ShaderNodeMix")
    mix_col.data_type = "RGBA"
    mix_col.inputs["B"].default_value = (min(1.0, 0.22 * gain), min(1.0, 0.20 * gain), min(1.0, 0.19 * gain), 1.0)
    nt.links.new(edge_ramp.outputs["Color"], mix_col.inputs["Factor"])
    nt.links.new(ramp.outputs["Color"], mix_col.inputs["A"])
    nt.links.new(mix_col.outputs["Result"], bsdf.inputs["Base Color"])

    # Forge scale = low metalness (0.18); worn strap edges = bright metal (0.78)
    met_mix = nt.nodes.new("ShaderNodeMix")
    met_mix.data_type = "FLOAT"
    met_mix.inputs["A"].default_value = 0.18
    met_mix.inputs["B"].default_value = 0.78
    nt.links.new(edge_ramp.outputs["Color"], met_mix.inputs["Factor"])
    nt.links.new(met_mix.outputs["Result"], bsdf.inputs["Metallic"])

    r_base = nt.nodes.new("ShaderNodeMapRange")
    r_base.inputs["To Min"].default_value = 0.54
    r_base.inputs["To Max"].default_value = 0.78
    nt.links.new(noise.outputs["Fac"], r_base.inputs["Value"])

    r_mix = nt.nodes.new("ShaderNodeMix")
    r_mix.data_type = "FLOAT"
    r_mix.inputs["B"].default_value = 0.30
    nt.links.new(edge_ramp.outputs["Color"], r_mix.inputs["Factor"])
    nt.links.new(r_base.outputs["Result"], r_mix.inputs["A"])
    nt.links.new(r_mix.outputs["Result"], bsdf.inputs["Roughness"])

    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.32
    bump.inputs["Distance"].default_value = 0.0012
    nt.links.new(vor.outputs["Distance"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    return mat


def make_resin_linen_mat(name="mat_resin_linen"):
    """Dirty oil-soaked olive-brown burlap torch head with charred soot top rim (all base >= 0.03 linear, DS T1)."""
    mat, nt, bsdf = _new_mat(name)
    pos = _obj_coords(nt)

    # Crisp orthogonal woven canvas / burlap cross-weave (T-A: woven canvas cloth, NEVER striated olive bark!)
    wave1 = nt.nodes.new("ShaderNodeTexWave")
    wave1.wave_type = "BANDS"
    wave1.bands_direction = "Z"
    wave1.inputs["Scale"].default_value = 78.0
    wave1.inputs["Distortion"].default_value = 1.8
    wave1.inputs["Detail"].default_value = 4.0
    nt.links.new(pos, wave1.inputs["Vector"])

    wave2 = nt.nodes.new("ShaderNodeTexWave")
    wave2.wave_type = "BANDS"
    wave2.bands_direction = "X"
    wave2.inputs["Scale"].default_value = 78.0
    wave2.inputs["Distortion"].default_value = 1.8
    wave2.inputs["Detail"].default_value = 4.0
    nt.links.new(pos, wave2.inputs["Vector"])

    mix_w = nt.nodes.new("ShaderNodeMix")
    mix_w.data_type = "FLOAT"
    mix_w.inputs["Factor"].default_value = 0.5
    nt.links.new(wave1.outputs["Fac"], mix_w.inputs["A"])
    nt.links.new(wave2.outputs["Fac"], mix_w.inputs["B"])

    # Subtle oil-staining mottling without destroying the woven canvas grid
    mottle = nt.nodes.new("ShaderNodeTexNoise")
    mottle.inputs["Scale"].default_value = 24.0
    mottle.inputs["Detail"].default_value = 6.0
    mottle.inputs["Roughness"].default_value = 0.65
    nt.links.new(pos, mottle.inputs["Vector"])

    mix_tex = nt.nodes.new("ShaderNodeMix")
    mix_tex.data_type = "FLOAT"
    mix_tex.inputs["Factor"].default_value = 0.22
    nt.links.new(mix_w.outputs["Result"], mix_tex.inputs["A"])
    nt.links.new(mottle.outputs["Fac"], mix_tex.inputs["B"])

    # Warm brown-tan woven canvas burlap (T-A: clearly lighter & warmer than the dark iron straps)
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.22
    ramp.color_ramp.elements[0].color = (0.095, 0.068, 0.042, 1.0)
    ramp.color_ramp.elements[1].position = 0.80
    ramp.color_ramp.elements[1].color = (0.255, 0.185, 0.112, 1.0)
    nt.links.new(mix_tex.outputs["Result"], ramp.inputs["Fac"])

    # Soot charring only across the very top burning rim (Z in 0.225..0.268)
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(pos, sep.inputs["Vector"])
    mr = nt.nodes.new("ShaderNodeMapRange")
    mr.inputs["From Min"].default_value = 0.225
    mr.inputs["From Max"].default_value = 0.268
    mr.inputs["To Min"].default_value = 0.0
    mr.inputs["To Max"].default_value = 0.82
    mr.clamp = True
    nt.links.new(sep.outputs["Z"], mr.inputs["Value"])

    mix_char = nt.nodes.new("ShaderNodeMix")
    mix_char.data_type = "RGBA"
    mix_char.inputs["B"].default_value = (0.032, 0.028, 0.024, 1.0)
    nt.links.new(mr.outputs["Result"], mix_char.inputs["Factor"])
    nt.links.new(ramp.outputs["Color"], mix_char.inputs["A"])
    nt.links.new(mix_char.outputs["Result"], bsdf.inputs["Base Color"])

    bsdf.inputs["Metallic"].default_value = 0.0
    bsdf.inputs["Roughness"].default_value = 0.94

    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.65
    bump.inputs["Distance"].default_value = 0.0020
    nt.links.new(mix_w.outputs["Result"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    return mat


def make_patinated_bronze_bar_mat(name="mat_forged_steel_bar"):
    """Dark rough forge-scale iron pry bar with hammer facets, ~10% rust & bright metallic worn edges (all base >= 0.03 linear, T-B)."""
    mat, nt, bsdf = _new_mat(name)
    pos = _obj_coords(nt)

    # Hammer-mark dimples (Voronoi F1) + forged mill-scale oxidation noise
    vor = nt.nodes.new("ShaderNodeTexVoronoi")
    vor.inputs["Scale"].default_value = 48.0
    nt.links.new(pos, vor.inputs["Vector"])

    noise = nt.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 24.0
    noise.inputs["Detail"].default_value = 10.0
    noise.inputs["Roughness"].default_value = 0.65
    nt.links.new(pos, noise.inputs["Vector"])

    # Warm rusted / brown-oxidized hammer-forged iron calibrated to T-B (target a* ~ +9.6, b* ~ +13.3)
    iron_ramp = nt.nodes.new("ShaderNodeValToRGB")
    iron_ramp.color_ramp.elements[0].position = 0.22
    iron_ramp.color_ramp.elements[0].color = (0.060, 0.044, 0.042, 1.0)
    iron_ramp.color_ramp.elements[1].position = 0.80
    iron_ramp.color_ramp.elements[1].color = (0.140, 0.104, 0.094, 1.0)
    nt.links.new(noise.outputs["Fac"], iron_ramp.inputs["Fac"])

    # Warm rust-brown oxide patina patches across ~32% of the forged iron surface (T-B)
    rust_noise = nt.nodes.new("ShaderNodeTexNoise")
    rust_noise.inputs["Scale"].default_value = 24.0
    rust_noise.inputs["Detail"].default_value = 9.0
    rust_noise.inputs["Roughness"].default_value = 0.68
    nt.links.new(pos, rust_noise.inputs["Vector"])

    rust_ramp = nt.nodes.new("ShaderNodeValToRGB")
    rust_ramp.color_ramp.elements[0].position = 0.44
    rust_ramp.color_ramp.elements[0].color = (0.0, 0.0, 0.0, 1.0)
    rust_ramp.color_ramp.elements[1].position = 0.70
    rust_ramp.color_ramp.elements[1].color = (1.0, 1.0, 1.0, 1.0)
    nt.links.new(rust_noise.outputs["Fac"], rust_ramp.inputs["Fac"])

    mix_rust = nt.nodes.new("ShaderNodeMix")
    mix_rust.data_type = "RGBA"
    mix_rust.inputs["B"].default_value = (0.185, 0.095, 0.068, 1.0)
    nt.links.new(rust_ramp.outputs["Color"], mix_rust.inputs["Factor"])
    nt.links.new(iron_ramp.outputs["Color"], mix_rust.inputs["A"])

    # Small warm rubbed bare-iron wear strictly along sharp forged ridges & claw tips
    geom = nt.nodes.new("ShaderNodeNewGeometry")
    edge_ramp = nt.nodes.new("ShaderNodeValToRGB")
    edge_ramp.color_ramp.elements[0].position = 0.62
    edge_ramp.color_ramp.elements[0].color = (0.0, 0.0, 0.0, 1.0)
    edge_ramp.color_ramp.elements[1].position = 0.72
    edge_ramp.color_ramp.elements[1].color = (1.0, 1.0, 1.0, 1.0)
    nt.links.new(geom.outputs["Pointiness"], edge_ramp.inputs["Fac"])

    mix_edge = nt.nodes.new("ShaderNodeMix")
    mix_edge.data_type = "RGBA"
    mix_edge.inputs["B"].default_value = (0.34, 0.28, 0.22, 1.0)
    nt.links.new(edge_ramp.outputs["Color"], mix_edge.inputs["Factor"])
    nt.links.new(mix_rust.outputs["Result"], mix_edge.inputs["A"])
    nt.links.new(mix_edge.outputs["Result"], bsdf.inputs["Base Color"])

    # Oxidized forged iron = low metalness (0.14), rust = 0.0, scraped ridges = warm metal (0.76)
    met_scale = nt.nodes.new("ShaderNodeMix")
    met_scale.data_type = "FLOAT"
    met_scale.inputs["A"].default_value = 0.14
    met_scale.inputs["B"].default_value = 0.0
    nt.links.new(rust_ramp.outputs["Color"], met_scale.inputs["Factor"])

    met_final = nt.nodes.new("ShaderNodeMix")
    met_final.data_type = "FLOAT"
    met_final.inputs["B"].default_value = 0.76
    nt.links.new(edge_ramp.outputs["Color"], met_final.inputs["Factor"])
    nt.links.new(met_scale.outputs["Result"], met_final.inputs["A"])
    nt.links.new(met_final.outputs["Result"], bsdf.inputs["Metallic"])

    r_map = nt.nodes.new("ShaderNodeMapRange")
    r_map.inputs["To Min"].default_value = 0.44
    r_map.inputs["To Max"].default_value = 0.74
    nt.links.new(rust_noise.outputs["Fac"], r_map.inputs["Value"])

    r_final = nt.nodes.new("ShaderNodeMix")
    r_final.data_type = "FLOAT"
    r_final.inputs["B"].default_value = 0.26
    nt.links.new(edge_ramp.outputs["Color"], r_final.inputs["Factor"])
    nt.links.new(r_map.outputs["Result"], r_final.inputs["A"])
    nt.links.new(r_final.outputs["Result"], bsdf.inputs["Roughness"])

    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.62
    bump.inputs["Distance"].default_value = 0.0024
    nt.links.new(vor.outputs["Distance"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    return mat


def make_worn_metal_edge_mat(name="mat_worn_steel_edge"):
    """Warm rubbed bare-iron wear highlight along the outer bend crest & claw tips (T-B, never pale bone)."""
    mat, nt, bsdf = _new_mat(name)
    pos = _obj_coords(nt)

    noise = nt.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 55.0
    noise.inputs["Detail"].default_value = 8.0
    nt.links.new(pos, noise.inputs["Vector"])

    # Warm scraped bare-iron wear (never pale white/bone under torchlight!)
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.28
    ramp.color_ramp.elements[0].color = (0.26, 0.21, 0.16, 1.0)
    ramp.color_ramp.elements[1].position = 0.78
    ramp.color_ramp.elements[1].color = (0.40, 0.34, 0.28, 1.0)
    nt.links.new(noise.outputs["Fac"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], bsdf.inputs["Base Color"])

    bsdf.inputs["Metallic"].default_value = 0.78
    bsdf.inputs["Roughness"].default_value = 0.34

    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.16
    bump.inputs["Distance"].default_value = 0.0008
    nt.links.new(noise.outputs["Fac"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    return mat


def make_dark_cord_mat(name="mat_dark_cord"):
    """Tight, tactile dark tarred hemp cord turns (all base >= 0.03 linear, non-metal, reads in hands.test, T-B)."""
    mat, nt, bsdf = _new_mat(name)
    pos = _obj_coords(nt)

    # Fine tight horizontal turns along Z (spacing ~2mm)
    wave_z = nt.nodes.new("ShaderNodeTexWave")
    wave_z.wave_type = "BANDS"
    wave_z.bands_direction = "Z"
    wave_z.inputs["Scale"].default_value = 95.0
    wave_z.inputs["Distortion"].default_value = 0.65
    wave_z.inputs["Detail"].default_value = 3.0
    nt.links.new(pos, wave_z.inputs["Vector"])

    # Subtle diagonal fiber twist inside each cord strand
    wave_d = nt.nodes.new("ShaderNodeTexWave")
    wave_d.wave_type = "BANDS"
    wave_d.bands_direction = "DIAGONAL"
    wave_d.inputs["Scale"].default_value = 210.0
    wave_d.inputs["Distortion"].default_value = 1.1
    nt.links.new(pos, wave_d.inputs["Vector"])

    mix_h = nt.nodes.new("ShaderNodeMix")
    mix_h.data_type = "FLOAT"
    mix_h.inputs["Factor"].default_value = 0.28
    nt.links.new(wave_z.outputs["Fac"], mix_h.inputs["A"])
    nt.links.new(wave_d.outputs["Fac"], mix_h.inputs["B"])

    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.18
    ramp.color_ramp.elements[0].color = (0.048, 0.043, 0.039, 1.0)
    ramp.color_ramp.elements[1].position = 0.85
    ramp.color_ramp.elements[1].color = (0.220, 0.195, 0.172, 1.0)
    nt.links.new(mix_h.outputs["Result"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], bsdf.inputs["Base Color"])

    bsdf.inputs["Metallic"].default_value = 0.0
    bsdf.inputs["Roughness"].default_value = 0.74

    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.88
    bump.inputs["Distance"].default_value = 0.0022
    nt.links.new(mix_h.outputs["Result"], bump.inputs["Height"])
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
    add_lathe(bm, shaft_profile, sides=22, axis="Z", cap_start=True, cap_end=True, mat_idx=0)

    # 2. Darker red-brown leather grip in WRAPPED BANDS, creased, with TWO stitched seams (T-A)
    grip_profile = []
    n_bands = 5
    z_g0, z_g1 = -0.072, 0.052
    band_h = (z_g1 - z_g0) / float(n_bands)
    for bi in range(n_bands):
        zb0 = z_g0 + bi * band_h
        zb1 = zb0 + band_h
        # Overlapping wrapped leather band profile: crisp crease tuck at bottom, pillowed swell in middle, rolled overlap lip at top
        grip_profile.append((0.0180, zb0))
        grip_profile.append((0.0196, zb0 + band_h * 0.28))
        grip_profile.append((0.0201, zb0 + band_h * 0.68))
        grip_profile.append((0.0196, zb1 - band_h * 0.08))
    grip_profile.append((0.0180, z_g1))
    add_lathe(bm, grip_profile, sides=16, axis="Z", cap_start=True, cap_end=True, mat_idx=1)

    # TWO visible stitched seams with cross-lacing (front-left & front-right so both seams read on sheet & in hand, T-A)
    for seam_deg in (-112.0, -48.0):
        seam_rot = Matrix.Rotation(math.radians(seam_deg), 4, "Z")
        add_box(bm, (0.0026, 0.0052, 0.116), seam_rot @ Matrix.Translation((0.0196, 0.0, -0.010)), mat_idx=1)
        for si in range(7):
            sz = -0.056 + si * 0.0170
            rot_a = Matrix.Rotation(math.radians(38), 4, "X")
            rot_b = Matrix.Rotation(math.radians(-38), 4, "X")
            add_box(bm, (0.0020, 0.0098, 0.0018), seam_rot @ Matrix.Translation((0.0210, 0.0, sz)) @ rot_a, mat_idx=5)
            add_box(bm, (0.0020, 0.0098, 0.0018), seam_rot @ Matrix.Translation((0.0210, 0.0, sz)) @ rot_b, mat_idx=5)

    # Cord binding at lower end of leather grip (5 tight coils, Z = -0.088..-0.072, T-A)
    for cz in (-0.087, -0.083, -0.079, -0.075, -0.0715):
        add_torus(bm, 0.0184, 0.0018, 12, 5, Matrix.Translation((0, 0, cz)), mat_idx=5)

    # 3. Aged dull-brass upper collar ferrule (Z = 0.126..0.170) with pronounced ROLLED LIP (T-A)
    ferrule_profile = [
        (0.0190, 0.126),
        (0.0216, 0.128),  # stepped lower collar edge
        (0.0220, 0.132),
        (0.0218, 0.144),  # aged tapered brass sleeve
        (0.0228, 0.155),  # flare into rolled lip
        (0.0274, 0.159),  # prominent rolled brass lip underside
        (0.0286, 0.163),  # rolled lip crest
        (0.0274, 0.167),  # rolled lip top curve
        (0.0246, 0.170),  # seat under iron cage
    ]
    add_lathe(bm, ferrule_profile, sides=16, axis="Z", cap_start=True, cap_end=True, mat_idx=2)
    for i in range(6):
        a = (i / 6.0) * math.pi * 2.0 + math.pi / 6.0
        m = Matrix.Translation((math.cos(a) * 0.0220, math.sin(a) * 0.0220, 0.140))
        add_uv_sphere(bm, 0.0016, 6, 4, m, mat_idx=2)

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
    # Small brass eye screw mounted into the charred wooden butt
    add_lathe(bm, [(0.0042, -0.173), (0.0032, -0.181)], sides=8, axis="Z", mat_idx=2)
    # One aged brass ring + ONE flat dark red-brown leather thong hanging down from it (T-A)
    add_torus(
        bm,
        0.0108,
        0.0020,
        14,
        6,
        Matrix.Translation((0, 0, -0.191)) @ Matrix.Rotation(math.pi / 2.0, 4, "X"),
        mat_idx=2,
    )
    # Soft curved open leather lanyard loop hanging naturally from the single brass ring (NO stiff flat tab! T-A)
    n_lan = 16
    lanyard_pts = []
    for k in range(n_lan):
        ang = (k / float(n_lan)) * math.pi * 2.0
        # Open teardrop loop curving softly outward and resting like T-A's soft leather loop
        lx = 0.006 * math.sin(ang) + 0.014 * (0.5 - 0.5 * math.cos(ang))
        ly = 0.017 * math.sin(ang)
        lz = -0.232 + 0.032 * math.cos(ang)
        lanyard_pts.append((lx, ly, lz))
    lan_rings = []
    half_w_lan = 0.0036
    half_t_lan = 0.0011
    LAN_CROSS = [
        (-1.0, 0.0), (-0.55, -1.0), (0.55, -1.0),
        (1.0, 0.0), (0.55, 1.0), (-0.55, 1.0),
    ]
    for k in range(len(lanyard_pts)):
        p = Vector(lanyard_pts[k])
        p_prev = Vector(lanyard_pts[(k - 1) % len(lanyard_pts)])
        p_next = Vector(lanyard_pts[(k + 1) % len(lanyard_pts)])
        tang = (p_next - p_prev).normalized()
        n_side = Vector((1.0, 0.0, 0.0))
        n_thick = tang.cross(n_side)
        if n_thick.length < 1e-4:
            n_thick = Vector((0.0, 1.0, 0.0))
        else:
            n_thick.normalize()
        n_side = n_thick.cross(tang).normalized()
        lan_rings.append([bm.verts.new(p + n_side * (cw * half_w_lan) + n_thick * (ct * half_t_lan)) for cw, ct in LAN_CROSS])
    for k in range(len(lan_rings)):
        r0, r1 = lan_rings[k], lan_rings[(k + 1) % len(lan_rings)]
        for s in range(len(LAN_CROSS)):
            sn = (s + 1) % len(LAN_CROSS)
            f = bm.faces.new((r0[s], r0[sn], r1[sn], r1[s]))
            f.material_index = 1

    # 4. Bulging tapered dark olive-brown burlap bundle (tapering cleanly down to brass collar, swelling strongly between straps! T-A)
    linen_profile = [
        (0.0205, 0.162),  # tight taper into brass collar
        (0.0258, 0.174),  # lower iron band pinch
        (0.0342, 0.193),  # strong lower belly swell between bands
        (0.0332, 0.212),  # mid iron band pinch
        (0.0408, 0.232),  # bold upper burlap bulge between bands!
        (0.0362, 0.252),  # upper iron band pinch
        (0.0335, 0.264),  # charred irregular top rim
        (0.0265, 0.267),
        (0.0185, 0.246),  # recessed charred burning hollow (flame root sits down inside!)
        (0.0090, 0.232),
    ]
    rings, _ = add_lathe(bm, linen_profile, sides=24, axis="Z", cap_start=True, cap_end=True, mat_idx=3)
    # Organic wrapped burlap cloth swelling strongly OUT between the 6 curved iron straps & pinching under them (T-A)
    for ri, ring in enumerate(rings[1:-2]):
        t_h = min(1.0, ri / max(1, len(rings) - 5))
        # Strong pillowing between the 6 vertical straps (and extra bulge at mid-bellies ri=2, 4)
        belly_boost = 1.45 if ri in (2, 4) else 0.75
        bulge = 0.0068 * belly_boost * math.sin(max(0.08, t_h) * math.pi)
        for v in ring:
            ang = math.atan2(v.co.y, v.co.x)
            r_cur = math.hypot(v.co.x, v.co.y)
            # Pinch inward (-0.0018) at strap angles (cos(6*ang) == +1), swell strongly outward between straps (cos(6*ang) == -1)
            dr = (
                bulge * (0.5 - 0.5 * math.cos(6.0 * ang))
                - 0.0016 * max(0.0, math.cos(6.0 * ang))
                + 0.0020 * math.sin(3.0 * ang + ri * 1.1)
                + 0.0014 * math.cos(5.0 * ang - ri * 0.8)
            )
            if r_cur > 1e-5:
                v.co.x *= (r_cur + dr) / r_cur
                v.co.y *= (r_cur + dr) / r_cur
            if ri >= len(rings) - 5:
                v.co.z += 0.0032 * math.sin(4.0 * ang + 0.7) + 0.0018 * math.cos(7.0 * ang)

    # 5. Bent, hand-forged riveted iron cage bands squeezing the tapered bulging cloth + unevenly wound wire (T-A)
    band_specs = [
        (0.174, 0.0286, 0.0102),
        (0.212, 0.0366, 0.0108),
        (0.252, 0.0394, 0.0104),
    ]
    for bi, (bz, br, bh) in enumerate(band_specs):
        band_prof = [
            (br - 0.0010, bz - bh * 0.5),
            (br + 0.0032, bz - bh * 0.5),
            (br + 0.0032, bz + bh * 0.5),
            (br - 0.0010, bz + bh * 0.5),
            (br - 0.0010, bz - bh * 0.5),
        ]
        b_rings, _ = add_lathe(bm, band_prof, sides=20, axis="Z", cap_start=False, cap_end=False, mat_idx=4)
        # Subtle hand-forged irregularity in band height & radius so hoops read as bent iron, not machined rings
        for ring in b_rings:
            for v in ring:
                ang = math.atan2(v.co.y, v.co.x)
                v.co.z += 0.0012 * math.sin(2.0 * ang + bi * 1.7)
                r_c = math.hypot(v.co.x, v.co.y)
                if r_c > 1e-5:
                    s_r = (r_c + 0.0009 * math.cos(3.0 * ang - bi * 1.3)) / r_c
                    v.co.x *= s_r
                    v.co.y *= s_r

    # 3 thin dark forged-iron binding wire turns matching T-A (2 tight neck turns + 1 mid-rear binding turn, ~2.5 mm dia)
    for wz, wr, tilt_deg, phase in (
        (0.168, 0.0282, 2.5, 0.0),
        (0.172, 0.0292, -2.0, 1.4),
        (0.194, 0.0362, 5.5, 0.6),
    ):
        w_pts = []
        n_w = 18
        for k in range(n_w):
            a = (k / float(n_w)) * math.pi * 2.0
            r_loc = wr + 0.0008 * math.sin(6.0 * a + phase)
            z_loc = wz + 0.0012 * math.cos(3.0 * a + phase) + wr * math.tan(math.radians(tilt_deg)) * math.sin(a + phase * 0.3)
            w_pts.append((math.cos(a) * r_loc, math.sin(a) * r_loc, z_loc))
        w_pts.append(w_pts[0])
        add_lofted_tube(bm, w_pts, [0.00125] * len(w_pts), sides=6, mat_idx=4)

    # 6 bent curved forged-iron vertical straps hugging the tapered bulging cage + bold dome rivets (T-A)
    strap_count = 6
    strap_profile_zr = [
        (0.164, 0.0268),
        (0.174, 0.0300),
        (0.193, 0.0352),
        (0.212, 0.0382),
        (0.232, 0.0412),
        (0.252, 0.0408),
        (0.266, 0.0382),
    ]
    for i in range(strap_count):
        a = (i / float(strap_count)) * math.pi * 2.0
        ca, sa = math.cos(a), math.sin(a)
        rad_v = Vector((ca, sa, 0.0))
        tan_v = Vector((-sa, ca, 0.0))
        st_rings = []
        half_w = 0.0042
        thick = 0.0028
        for sz, sr in strap_profile_zr:
            # Slight per-strap forged bend variation
            sr_loc = sr + 0.0008 * math.sin(i * 2.1 + sz * 28.0)
            p_in = rad_v * (sr_loc - 0.0006) + Vector((0.0, 0.0, sz))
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
            rm = Matrix.Translation((ca * (br + 0.0040), sa * (br + 0.0040), bz))
            add_uv_sphere(bm, 0.0024, 6, 4, rm, mat_idx=4)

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

    # 1. Thick forged OCTAGONAL iron bar (~1:1 depth-to-width) + tight stout forged gooseneck + short stout split V-claw + stout flared nicked chisel (T-B)
    shaft_pts = [
        (0.0, 0.010, -0.236),   # thick flared forged chisel edge with nick (T-B)
        (0.0, 0.005, -0.214),   # flared stout chisel bevel
        (0.0, 0.001, -0.192),   # stout chisel shoulder
        (0.0, 0.0, -0.155),     # lower stout forged bar
        (0.0, 0.0, -0.050),     # mid grip shaft
        (0.0, 0.0, 0.050),      # upper grip shaft
        (0.0, 0.0, 0.128),      # leather strap zone
        (0.0, 0.0, 0.168),      # gooseneck bend start
    ]
    sx = [0.0168, 0.0146, 0.0106, 0.0102, 0.0102, 0.0102, 0.0102, 0.0102]
    sy = [0.0036, 0.0062, 0.0098, 0.0102, 0.0102, 0.0102, 0.0102, 0.0102]
    # 98 = dark forged iron on octagonal flats, worn steel on narrow diagonal bevels; 99 = also worn steel on outer bend crest (s==1)
    mat_map = [98, 98, 98, 98, 98, 98, 98]

    # Smooth high-resolution forged gooseneck hook (36 segments, zero flat polygonal kinks!)
    n_arc = 36
    arc_cy = -0.025
    arc_cz = 0.178
    arc_ry = 0.025
    arc_rz = 0.027
    for i in range(1, n_arc + 1):
        t = i / float(n_arc)
        ang = t * (math.pi * 1.06)
        py = arc_cy + math.cos(ang) * arc_ry
        pz = arc_cz + math.sin(ang) * arc_rz
        shaft_pts.append((0.0, py, pz))
        taper = max(0.0, (t - 0.55) / 0.45)
        sx.append(0.0102 + 0.0034 * (taper ** 1.1))
        sy.append(0.0102 - 0.0044 * (taper ** 1.1))
        # Narrow warm rubbed wear strictly on outer bend crest (t in 0.24..0.68)
        mat_map.append(99 if 0.24 <= t <= 0.68 else 98)

    # Smoothly BEVELLED 16-vertex forged octagon (soft rounded chamfers so hook & claw shade silky-smooth with ZERO flat facets!)
    _raw_oct = [
        (1.000, 0.414), (0.414, 1.000),
        (-0.414, 1.000), (-1.000, 0.414),
        (-1.000, -0.414), (-0.414, -1.000),
        (0.414, -1.000), (1.000, -0.414),
    ]
    OCT_16 = []
    for k in range(8):
        p_prev = _raw_oct[(k - 1) % 8]
        p_cur = _raw_oct[k]
        p_next = _raw_oct[(k + 1) % 8]
        # Two smooth bevel points straddling each octagonal corner
        OCT_16.append((p_cur[0] * 0.82 + p_prev[0] * 0.18, p_cur[1] * 0.82 + p_prev[1] * 0.18))
        OCT_16.append((p_cur[0] * 0.82 + p_next[0] * 0.18, p_cur[1] * 0.82 + p_next[1] * 0.18))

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
                if nick_chisel and i == 0 and s in (0, 1, 14, 15):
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
                    # Narrow rubbed iron crest strip on top bend (s in (2, 3))
                    f.material_index = 1 if s in (2, 3) else 0
                elif m_idx == 98:
                    f.material_index = 0
                else:
                    f.material_index = m_idx
        f0 = bm.faces.new(list(reversed(rings[0])))
        f0.material_index = 0
        f1 = bm.faces.new(rings[-1])
        f1.material_index = 0

    add_forged_oct_spine(shaft_pts, sx, sy, mat_map, nick_chisel=True)

    # 2. Smoothly curved split forged claw of TWO TAPERING PRONGS (10 interpolated steps, zero facets!)
    for side in (-1.0, 1.0):
        ctrl_p = [
            (side * 0.0042, -0.0492, 0.181, 0.0066, 0.0054),
            (side * 0.0068, -0.0522, 0.170, 0.0056, 0.0044),
            (side * 0.0086, -0.0558, 0.158, 0.0044, 0.0033),
            (side * 0.0094, -0.0598, 0.146, 0.0032, 0.0022),
            (side * 0.0096, -0.0642, 0.135, 0.0018, 0.0010),
        ]
        prong_pts, psx, psy, pm = [], [], [], []
        for ci in range(len(ctrl_p) - 1):
            a, b = ctrl_p[ci], ctrl_p[ci + 1]
            for sub in range(2):
                u = sub / 2.0
                prong_pts.append((a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u))
                psx.append(a[3] + (b[3] - a[3]) * u)
                psy.append(a[4] + (b[4] - a[4]) * u)
                pm.append(99 if (ci == len(ctrl_p) - 2 and sub >= 1) else 98)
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

    # Snug thick leather collar wrapping the octagonal bar
    collar_xy = []
    for k in range(18):
        ang = (k / 18.0) * math.pi * 2.0
        ca, sa = math.cos(ang), math.sin(ang)
        r_oct = 0.0124
        collar_xy.append((ca * r_oct, sa * r_oct))
    add_thick_leather_collar(collar_xy, z_center=0.114, half_h=0.0155, half_t=0.0030)

    # Tall, thick folded brown leather belt-loop extending above (+Y) and below (-Y) the bar (matching T-B!)
    def add_folded_leather_tab(y_sign: float):
        n_p = 20
        pts_xy = []
        for k in range(n_p):
            ang = (k / float(n_p)) * math.pi * 2.0
            py = y_sign * (0.0295 + 0.0175 * math.cos(ang))
            px = 0.0064 * math.sin(ang) * (1.0 + 0.25 * math.cos(ang))
            pts_xy.append((px, py))
        rib_rings = []
        for k, (px, py) in enumerate(pts_xy):
            pvec = Vector((px, py, 0.114))
            p_prev = Vector((pts_xy[(k - 1) % n_p][0], pts_xy[(k - 1) % n_p][1], 0.114))
            p_next = Vector((pts_xy[(k + 1) % n_p][0], pts_xy[(k + 1) % n_p][1], 0.114))
            tang = (p_next - p_prev).normalized()
            n_out = Vector((-tang.y, tang.x, 0.0)).normalized()
            out_t = max(0.0, (abs(py) - 0.012) / 0.036)
            local_h = 0.0152 * (1.0 - 0.16 * (out_t ** 1.6))
            ring = [bm.verts.new(pvec + n_out * (ct * 0.0028) + Vector((0, 0, ch * local_h))) for ct, ch in CROSS_6]
            rib_rings.append(ring)
        for k in range(n_p):
            r0, r1 = rib_rings[k], rib_rings[(k + 1) % n_p]
            for s in range(len(CROSS_6)):
                sn = (s + 1) % len(CROSS_6)
                f = bm.faces.new((r0[s], r0[sn], r1[sn], r1[s]))
                f.material_index = 3

    add_folded_leather_tab(1.0)
    add_folded_leather_tab(-1.0)

    # TWO LARGE DOME-HEAD BRASS RIVETS pinching the upper (+Y) and lower (-Y) folded loops (T-B!)
    for ry in (-0.0265, 0.0265):
        for sx_dir in (-1.0, 1.0):
            rivet_m = Matrix.Translation((sx_dir * 0.0086, ry, 0.114)) @ Matrix.Diagonal((0.55, 1.0, 1.0, 1.0))
            add_uv_sphere(bm, 0.0052, 10, 6, rivet_m, mat_idx=4)

    # 4. Black tarred cord grip wrap wound slightly unevenly (Z = -0.092 to +0.072, 50 hand-wound turns, T-B)
    cord_profile = [(0.0098, -0.094)]
    n_turns = 50
    z_start, z_end = -0.092, 0.072
    dz = (z_end - z_start) / float(n_turns)
    for i in range(n_turns):
        t_mid = (i + 0.5) / float(n_turns)
        # Slight hand-wound radius & pitch unevenness (T-B)
        r_jitter = 0.00032 * math.sin(i * 1.9 + 0.4) + 0.00018 * math.cos(i * 3.7)
        r_base = 0.0124 + 0.00050 * math.sin(t_mid * math.pi) + r_jitter
        z0 = z_start + i * dz + 0.00025 * math.sin(i * 2.3)
        cord_profile.append((r_base - 0.00034, z0))
        cord_profile.append((r_base + 0.00032, z0 + dz * 0.52))
    cord_profile.append((0.0121, z_end))
    cord_profile.append((0.0098, z_end + 0.002))
    add_lathe(bm, cord_profile, sides=14, axis="Z", cap_start=True, cap_end=True, mat_idx=2)

    mesh = bpy.data.meshes.new("hero_prybar_mesh")
    bm.to_mesh(mesh)
    bm.free()

    obj = bpy.data.objects.new("hero_prybar", mesh)
    bpy.context.scene.collection.objects.link(obj)
    for m in (
        make_patinated_bronze_bar_mat(),
        make_worn_metal_edge_mat(),
        make_dark_cord_mat(),
        make_tan_leather_mat(),
        make_aged_brass_mat(name="mat_prybar_brass_rivet", gain=1.0),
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
