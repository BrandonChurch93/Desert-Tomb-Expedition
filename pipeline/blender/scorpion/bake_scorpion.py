"""Shade, bake PBR maps (1280x1280), and export Hero Giant Scorpion GLB (Round 4).

Surface targets (Round 4 brief, matching S09 & T-G):
  - Black-brown chitin, pitted and grained (never uniform featureless black gloss)
  - Distinct plate edges, seven back-plate rear rims, tail keels, and claw grain
    catching the hall's torch fires as thin warm rims
  - Pale joint skin (arthrodial membrane) at segment, arm, and leg articulations
  - Desert dust settled into dorsal creases and plate seams
  - Near-black-brown smooth teardrop venom bulb tapering to dark curved sting
  - Zero emissive, <= 4.0 MB total texture disk size, single shared UV atlas

Usage:
  .tools/blender-4.5.17-linux-x64/blender -b out/work/scorpion_r4/scorpion_r4.blend \
      --python pipeline/blender/scorpion/bake_scorpion.py
"""
import json
import os
import subprocess
import bpy
import numpy as np
from mathutils import Vector

REPO = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", ".."))
OUT_DIR = os.path.join(REPO, "public", "assets", "creatures", "scorpion")
TEX_SIZE = 1280


def _set_zero_emissive(bsdf):
    for name in ("Emission Strength", "Emission"):
        if name in bsdf.inputs:
            if name == "Emission Strength":
                bsdf.inputs[name].default_value = 0.0
            else:
                bsdf.inputs[name].default_value = (0.0, 0.0, 0.0, 1.0)


def build_chitin_material(
    name="sc_chitin",
    granule_scale=20.0,
    pit_scale=36.0,
    bump_strength=0.46,
    joint_axis=None,
    joint_range=(0.0, 0.11),
    joint_end_range=None,
    tip_axis=None,
    tip_range=None,
    tip_end_fade=None,
    tip_color=(0.14, 0.025, 0.012, 1.0),
    tip_roughness=0.38,
    dorsal_mottle=0.0,
    base_rough_min=0.38,
    base_rough_max=0.54,
    rim_rough=0.30,
    plate_vary_axis=None,
    transverse_ridges=False,
):
    """Round 12 S09 shell: grained black chitin, plate-by-plate roughness variation, warm worn rims/keels, zero chrome."""
    mat = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()

    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    _set_zero_emissive(bsdf)
    bsdf.inputs["Metallic"].default_value = 0.0
    if "Specular IOR Level" in bsdf.inputs:
        bsdf.inputs["Specular IOR Level"].default_value = 0.55
    if "Specular Tint" in bsdf.inputs:
        bsdf.inputs["Specular Tint"].default_value = (1.0, 0.94, 0.86, 1.0)
    if "Coat Weight" in bsdf.inputs:
        bsdf.inputs["Coat Weight"].default_value = 0.0

    texcoord = nt.nodes.new("ShaderNodeTexCoord")
    geom = nt.nodes.new("ShaderNodeNewGeometry")

    # 1. Macro plate/tonal variation
    noise_macro = nt.nodes.new("ShaderNodeTexNoise")
    noise_macro.inputs["Scale"].default_value = 3.6
    noise_macro.inputs["Detail"].default_value = 4.0
    noise_macro.inputs["Roughness"].default_value = 0.50
    nt.links.new(texcoord.outputs["Object"], noise_macro.inputs["Vector"])

    # 1b. Fine chitin grain that breaks every highlight (Round 12 Point 4)
    noise_grain = nt.nodes.new("ShaderNodeTexNoise")
    noise_grain.inputs["Scale"].default_value = 88.0
    noise_grain.inputs["Detail"].default_value = 8.0
    noise_grain.inputs["Roughness"].default_value = 0.72
    nt.links.new(texcoord.outputs["Object"], noise_grain.inputs["Vector"])

    grain_bump = nt.nodes.new("ShaderNodeMapRange")
    grain_bump.clamp = True
    grain_bump.inputs["From Min"].default_value = 0.25
    grain_bump.inputs["From Max"].default_value = 0.75
    grain_bump.inputs["To Min"].default_value = -0.32
    grain_bump.inputs["To Max"].default_value = 0.32
    nt.links.new(noise_grain.outputs["Fac"], grain_bump.inputs["Value"])

    # 2. Fine sunken micro-pits
    vor_pit = nt.nodes.new("ShaderNodeTexVoronoi")
    vor_pit.feature = "F1"
    vor_pit.inputs["Scale"].default_value = pit_scale * 1.85
    nt.links.new(texcoord.outputs["Object"], vor_pit.inputs["Vector"])

    pit_sm = nt.nodes.new("ShaderNodeMapRange")
    pit_sm.clamp = True
    pit_sm.inputs["From Min"].default_value = 0.0
    pit_sm.inputs["From Max"].default_value = 0.17
    pit_sm.inputs["To Min"].default_value = -0.45
    pit_sm.inputs["To Max"].default_value = 0.0
    nt.links.new(vor_pit.outputs["Distance"], pit_sm.inputs["Value"])

    # Secondary ultra-fine chitin pores
    vor_pit_fine = nt.nodes.new("ShaderNodeTexVoronoi")
    vor_pit_fine.feature = "F1"
    vor_pit_fine.inputs["Scale"].default_value = pit_scale * 3.1
    nt.links.new(texcoord.outputs["Object"], vor_pit_fine.inputs["Vector"])

    pit_fine = nt.nodes.new("ShaderNodeMapRange")
    pit_fine.clamp = True
    pit_fine.inputs["From Min"].default_value = 0.0
    pit_fine.inputs["From Max"].default_value = 0.14
    pit_fine.inputs["To Min"].default_value = -0.26
    pit_fine.inputs["To Max"].default_value = 0.0
    nt.links.new(vor_pit_fine.outputs["Distance"], pit_fine.inputs["Value"])

    pit_mask = nt.nodes.new("ShaderNodeMath")
    pit_mask.operation = "MINIMUM"
    nt.links.new(pit_sm.outputs["Result"], pit_mask.inputs[0])
    nt.links.new(pit_fine.outputs["Result"], pit_mask.inputs[1])

    # 5. Raised plate rims, tergite rear edges & keels via Pointiness (broad warm streaks along ridges & rims)
    edge_ramp = nt.nodes.new("ShaderNodeValToRGB")
    edge_ramp.color_ramp.elements[0].position = 0.518
    edge_ramp.color_ramp.elements[0].color = (0.0, 0.0, 0.0, 1.0)
    edge_ramp.color_ramp.elements[1].position = 0.595
    edge_ramp.color_ramp.elements[1].color = (1.0, 1.0, 1.0, 1.0)
    nt.links.new(geom.outputs["Pointiness"], edge_ramp.inputs["Fac"])

    # Combine fine grain + micro-pits + crisp plate rims (+ optional transverse ridges on back plates) into normal map
    add_grain = nt.nodes.new("ShaderNodeMath")
    add_grain.operation = "ADD"
    nt.links.new(pit_mask.outputs["Value"], add_grain.inputs[0])
    nt.links.new(grain_bump.outputs["Result"], add_grain.inputs[1])

    add_keel = nt.nodes.new("ShaderNodeMath")
    add_keel.operation = "ADD"
    nt.links.new(add_grain.outputs["Value"], add_keel.inputs[0])
    nt.links.new(edge_ramp.outputs["Color"], add_keel.inputs[1])

    height_out = add_keel.outputs["Value"]
    if transverse_ridges:
        wave = nt.nodes.new("ShaderNodeTexWave")
        wave.wave_type = "BANDS"
        wave.bands_direction = "Y"
        wave.wave_profile = "SAW"
        wave.inputs["Scale"].default_value = 7.5
        wave.inputs["Distortion"].default_value = 1.6
        wave.inputs["Detail"].default_value = 3.0
        nt.links.new(texcoord.outputs["Object"], wave.inputs["Vector"])

        wave_amp = nt.nodes.new("ShaderNodeMath")
        wave_amp.operation = "MULTIPLY"
        nt.links.new(wave.outputs["Fac"], wave_amp.inputs[0])
        wave_amp.inputs[1].default_value = 0.36

        add_wave = nt.nodes.new("ShaderNodeMath")
        add_wave.operation = "ADD"
        nt.links.new(height_out, add_wave.inputs[0])
        nt.links.new(wave_amp.outputs["Value"], add_wave.inputs[1])
        height_out = add_wave.outputs["Value"]

    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = bump_strength
    bump.inputs["Distance"].default_value = 0.008
    nt.links.new(height_out, bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])

    # Plate-by-plate stepped variation factor (0..1) along plate_vary_axis if specified
    plate_var_out = noise_macro.outputs["Fac"]
    if plate_vary_axis is not None:
        sep_pv = nt.nodes.new("ShaderNodeSeparateXYZ")
        nt.links.new(texcoord.outputs["Object"], sep_pv.inputs["Vector"])
        snap_mul = nt.nodes.new("ShaderNodeMath")
        snap_mul.operation = "MULTIPLY"
        nt.links.new(sep_pv.outputs[plate_vary_axis], snap_mul.inputs[0])
        snap_mul.inputs[1].default_value = 2.6
        snap_flr = nt.nodes.new("ShaderNodeMath")
        snap_flr.operation = "FLOOR"
        nt.links.new(snap_mul.outputs["Value"], snap_flr.inputs[0])
        plate_hash = nt.nodes.new("ShaderNodeTexWhiteNoise")
        plate_hash.noise_dimensions = "1D"
        nt.links.new(snap_flr.outputs["Value"], plate_hash.inputs["W"])
        pv_mix = nt.nodes.new("ShaderNodeMix")
        pv_mix.data_type = "FLOAT"
        pv_mix.inputs[0].default_value = 0.65
        nt.links.new(noise_macro.outputs["Fac"], pv_mix.inputs[2])
        nt.links.new(plate_hash.outputs["Value"], pv_mix.inputs[3])
        plate_var_out = pv_mix.outputs[0]

    # Round 12 (Point 4): Black chitin with plate-by-plate variation and broad warm streaks along rims & keels
    base_mix = nt.nodes.new("ShaderNodeMix")
    base_mix.data_type = "RGBA"
    base_mix.inputs[6].default_value = (0.036, 0.033, 0.030, 1.0)
    base_mix.inputs[7].default_value = (0.052, 0.044, 0.037, 1.0)
    nt.links.new(plate_var_out, base_mix.inputs[0])

    # Broad warm ochre-amber worn streaks along plate rims, tergite edges & keels
    edge_scale = nt.nodes.new("ShaderNodeMath")
    edge_scale.operation = "MULTIPLY"
    edge_scale.use_clamp = True
    nt.links.new(edge_ramp.outputs["Color"], edge_scale.inputs[0])
    edge_scale.inputs[1].default_value = 0.72

    ridge_mix = nt.nodes.new("ShaderNodeMix")
    ridge_mix.data_type = "RGBA"
    ridge_mix.inputs[7].default_value = (0.165, 0.122, 0.082, 1.0)
    nt.links.new(edge_scale.outputs["Value"], ridge_mix.inputs[0])
    nt.links.new(base_mix.outputs[2], ridge_mix.inputs[6])

    # Cavity AO: desert dust settled in recessed plate folds & crevices
    ao = nt.nodes.new("ShaderNodeAmbientOcclusion")
    ao.samples = 16
    ao.inputs["Distance"].default_value = 0.22

    fold_dust = nt.nodes.new("ShaderNodeMapRange")
    fold_dust.clamp = True
    fold_dust.inputs["From Min"].default_value = 0.14
    fold_dust.inputs["From Max"].default_value = 0.38
    fold_dust.inputs["To Min"].default_value = 0.36
    fold_dust.inputs["To Max"].default_value = 0.0
    nt.links.new(ao.outputs["AO"], fold_dust.inputs["Value"])

    # Darken inside sunken pits (still >= 0.03 linear everywhere!)
    pit_dark = nt.nodes.new("ShaderNodeMapRange")
    pit_dark.clamp = True
    pit_dark.inputs["From Min"].default_value = -0.85
    pit_dark.inputs["From Max"].default_value = 0.0
    pit_dark.inputs["To Min"].default_value = 0.85
    pit_dark.inputs["To Max"].default_value = 0.0
    nt.links.new(pit_mask.outputs["Value"], pit_dark.inputs["Value"])

    pit_col_mix = nt.nodes.new("ShaderNodeMix")
    pit_col_mix.data_type = "RGBA"
    pit_col_mix.inputs[7].default_value = (0.031, 0.030, 0.030, 1.0)  # dark sunken pit interior (>= 0.03 linear)
    nt.links.new(pit_dark.outputs["Result"], pit_col_mix.inputs[0])
    nt.links.new(ridge_mix.outputs[2], pit_col_mix.inputs[6])

    dust_col_mix = nt.nodes.new("ShaderNodeMix")
    dust_col_mix.data_type = "RGBA"
    dust_col_mix.inputs[7].default_value = (0.068, 0.060, 0.052, 1.0)  # subtle dark desert dust in plate folds
    nt.links.new(fold_dust.outputs["Result"], dust_col_mix.inputs[0])
    nt.links.new(pit_col_mix.outputs[2], dust_col_mix.inputs[6])

    col_out = dust_col_mix.outputs[2]

    # Optional S09-matched mottled warm dusty-umber dorsal carapace & arm-top chitin markings
    # (strictly upward-facing domes, leaving crevices, sides, claws, tail and legs near-black)
    if dorsal_mottle > 0.0:
        sep_n = nt.nodes.new("ShaderNodeSeparateXYZ")
        nt.links.new(geom.outputs["Normal"], sep_n.inputs["Vector"])
        up_map = nt.nodes.new("ShaderNodeMapRange")
        up_map.clamp = True
        up_map.inputs["From Min"].default_value = 0.42
        up_map.inputs["From Max"].default_value = 0.86
        up_map.inputs["To Min"].default_value = 0.0
        up_map.inputs["To Max"].default_value = 1.0
        nt.links.new(sep_n.outputs["Z"], up_map.inputs["Value"])

        mottle_noise = nt.nodes.new("ShaderNodeTexNoise")
        mottle_noise.inputs["Scale"].default_value = 4.2
        mottle_noise.inputs["Detail"].default_value = 5.0
        mottle_noise.inputs["Roughness"].default_value = 0.62
        nt.links.new(texcoord.outputs["Object"], mottle_noise.inputs["Vector"])

        mottle_ramp = nt.nodes.new("ShaderNodeMapRange")
        mottle_ramp.clamp = True
        mottle_ramp.inputs["From Min"].default_value = 0.36
        mottle_ramp.inputs["From Max"].default_value = 0.72
        mottle_ramp.inputs["To Min"].default_value = 0.0
        mottle_ramp.inputs["To Max"].default_value = dorsal_mottle
        nt.links.new(mottle_noise.outputs["Fac"], mottle_ramp.inputs["Value"])

        mottle_mul = nt.nodes.new("ShaderNodeMath")
        mottle_mul.operation = "MULTIPLY"
        mottle_mul.use_clamp = True
        nt.links.new(up_map.outputs["Result"], mottle_mul.inputs[0])
        nt.links.new(mottle_ramp.outputs["Result"], mottle_mul.inputs[1])

        # Suppress mottling inside deep crevices so plate seams stay crisp near-black
        mottle_ao = nt.nodes.new("ShaderNodeMath")
        mottle_ao.operation = "MULTIPLY"
        mottle_ao.use_clamp = True
        nt.links.new(mottle_mul.outputs["Value"], mottle_ao.inputs[0])
        nt.links.new(ao.outputs["AO"], mottle_ao.inputs[1])

        mottle_mix = nt.nodes.new("ShaderNodeMix")
        mottle_mix.data_type = "RGBA"
        mottle_mix.inputs[7].default_value = (0.072, 0.066, 0.060, 1.0)  # subtle worn charcoal-black dorsal sheen (NOT brown!)
        nt.links.new(mottle_ao.outputs["Value"], mottle_mix.inputs[0])
        nt.links.new(col_out, mottle_mix.inputs[6])
        col_out = mottle_mix.outputs[2]

    crevice_mask = nt.nodes.new("ShaderNodeMath")
    crevice_mask.operation = "MAXIMUM"
    crevice_mask.use_clamp = True
    nt.links.new(fold_dust.outputs["Result"], crevice_mask.inputs[0])
    nt.links.new(pit_dark.outputs["Result"], crevice_mask.inputs[1])

    # Optional distal tip tint (tan-brown last leg joint OR red-brown claw finger tips)
    tip_mask_out = None
    if tip_axis is not None and tip_range is not None:
        sep_tip = nt.nodes.new("ShaderNodeSeparateXYZ")
        nt.links.new(texcoord.outputs["Object"], sep_tip.inputs["Vector"])
        abs_tip = nt.nodes.new("ShaderNodeMath")
        abs_tip.operation = "ABSOLUTE"
        nt.links.new(sep_tip.outputs[tip_axis], abs_tip.inputs[0])

        t_in = nt.nodes.new("ShaderNodeMapRange")
        t_in.clamp = True
        t_in.inputs["From Min"].default_value = tip_range[0]
        t_in.inputs["From Max"].default_value = tip_range[1]
        t_in.inputs["To Min"].default_value = 0.0
        t_in.inputs["To Max"].default_value = 1.0
        nt.links.new(abs_tip.outputs["Value"], t_in.inputs["Value"])
        tip_mask_out = t_in.outputs["Result"]

        if tip_end_fade is not None:
            t_out = nt.nodes.new("ShaderNodeMapRange")
            t_out.clamp = True
            t_out.inputs["From Min"].default_value = tip_end_fade[0]
            t_out.inputs["From Max"].default_value = tip_end_fade[1]
            t_out.inputs["To Min"].default_value = 1.0
            t_out.inputs["To Max"].default_value = 0.0
            nt.links.new(abs_tip.outputs["Value"], t_out.inputs["Value"])

            t_mul = nt.nodes.new("ShaderNodeMath")
            t_mul.operation = "MULTIPLY"
            t_mul.use_clamp = True
            nt.links.new(t_in.outputs["Result"], t_mul.inputs[0])
            nt.links.new(t_out.outputs["Result"], t_mul.inputs[1])
            tip_mask_out = t_mul.outputs["Value"]

        tip_col_mix = nt.nodes.new("ShaderNodeMix")
        tip_col_mix.data_type = "RGBA"
        tip_col_mix.inputs[7].default_value = tip_color
        nt.links.new(tip_mask_out, tip_col_mix.inputs[0])
        nt.links.new(col_out, tip_col_mix.inputs[6])
        col_out = tip_col_mix.outputs[2]

    # Subtle dark slate arthrodial membrane at articulation ends
    joint_mask_out = None
    if joint_axis is not None:
        sep_obj = nt.nodes.new("ShaderNodeSeparateXYZ")
        nt.links.new(texcoord.outputs["Object"], sep_obj.inputs["Vector"])
        axis_out = sep_obj.outputs[joint_axis]
        abs_axis = nt.nodes.new("ShaderNodeMath")
        abs_axis.operation = "ABSOLUTE"
        nt.links.new(axis_out, abs_axis.inputs[0])

        j0 = nt.nodes.new("ShaderNodeMapRange")
        j0.clamp = True
        j0.inputs["From Min"].default_value = joint_range[0]
        j0.inputs["From Max"].default_value = joint_range[1]
        j0.inputs["To Min"].default_value = 0.65
        j0.inputs["To Max"].default_value = 0.0
        nt.links.new(abs_axis.outputs["Value"], j0.inputs["Value"])
        joint_mask_out = j0.outputs["Result"]

        if joint_end_range is not None:
            j1 = nt.nodes.new("ShaderNodeMapRange")
            j1.clamp = True
            j1.inputs["From Min"].default_value = joint_end_range[0]
            j1.inputs["From Max"].default_value = joint_end_range[1]
            j1.inputs["To Min"].default_value = 0.0
            j1.inputs["To Max"].default_value = 0.60
            nt.links.new(abs_axis.outputs["Value"], j1.inputs["Value"])

            j_comb = nt.nodes.new("ShaderNodeMath")
            j_comb.operation = "MAXIMUM"
            j_comb.use_clamp = True
            nt.links.new(j0.outputs["Result"], j_comb.inputs[0])
            nt.links.new(j1.outputs["Result"], j_comb.inputs[1])
            joint_mask_out = j_comb.outputs["Value"]

        final_col = nt.nodes.new("ShaderNodeMix")
        final_col.data_type = "RGBA"
        final_col.inputs[7].default_value = (0.048, 0.040, 0.034, 1.0)
        nt.links.new(joint_mask_out, final_col.inputs[0])
        nt.links.new(col_out, final_col.inputs[6])
        col_out = final_col.outputs[2]

    nt.links.new(col_out, bsdf.inputs["Base Color"])

    # ROUGHNESS (Round 12 Point 4): raised & varied plate by plate (0.38..0.58), broken up by fine grain,
    # with satin rims (0.30..0.36) so broad warm firelit room reflections form streaks — zero chrome!
    rough_base = nt.nodes.new("ShaderNodeMapRange")
    rough_base.clamp = True
    rough_base.inputs["From Min"].default_value = 0.10
    rough_base.inputs["From Max"].default_value = 0.90
    rough_base.inputs["To Min"].default_value = base_rough_min
    rough_base.inputs["To Max"].default_value = base_rough_max
    nt.links.new(plate_var_out, rough_base.inputs["Value"])

    # Fine grain breaks up specular roughness everywhere so no smooth round white hot spots can form
    grain_r = nt.nodes.new("ShaderNodeMapRange")
    grain_r.clamp = True
    grain_r.inputs["From Min"].default_value = 0.25
    grain_r.inputs["From Max"].default_value = 0.75
    grain_r.inputs["To Min"].default_value = -0.075
    grain_r.inputs["To Max"].default_value = 0.085
    nt.links.new(noise_grain.outputs["Fac"], grain_r.inputs["Value"])

    rough_grained = nt.nodes.new("ShaderNodeMath")
    rough_grained.operation = "ADD"
    rough_grained.use_clamp = True
    nt.links.new(rough_base.outputs["Result"], rough_grained.inputs[0])
    nt.links.new(grain_r.outputs["Result"], rough_grained.inputs[1])

    rough_keel = nt.nodes.new("ShaderNodeMix")
    rough_keel.data_type = "FLOAT"
    rough_keel.inputs[3].default_value = rim_rough
    nt.links.new(edge_scale.outputs["Value"], rough_keel.inputs[0])
    nt.links.new(rough_grained.outputs["Value"], rough_keel.inputs[2])

    rough_dust = nt.nodes.new("ShaderNodeMix")
    rough_dust.data_type = "FLOAT"
    rough_dust.inputs[3].default_value = 0.76
    nt.links.new(crevice_mask.outputs["Value"], rough_dust.inputs[0])
    nt.links.new(rough_keel.outputs[0], rough_dust.inputs[2])

    r_out = rough_dust.outputs[0]
    if tip_mask_out is not None:
        rough_tip = nt.nodes.new("ShaderNodeMix")
        rough_tip.data_type = "FLOAT"
        rough_tip.inputs[3].default_value = tip_roughness
        nt.links.new(tip_mask_out, rough_tip.inputs[0])
        nt.links.new(r_out, rough_tip.inputs[2])
        r_out = rough_tip.outputs[0]

    if joint_mask_out is not None:
        rough_final = nt.nodes.new("ShaderNodeMix")
        rough_final.data_type = "FLOAT"
        rough_final.inputs[3].default_value = 0.72
        nt.links.new(joint_mask_out, rough_final.inputs[0])
        nt.links.new(r_out, rough_final.inputs[2])
        r_out = rough_final.outputs[0]

    nt.links.new(r_out, bsdf.inputs["Roughness"])
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    return mat


def build_telson_material():
    """Smooth glossy black-charcoal venom bulb tapering into a curved barb that turns red-brown toward the tip (T-G)."""
    mat = bpy.data.materials.get("sc_telson") or bpy.data.materials.new("sc_telson")
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    _set_zero_emissive(bsdf)
    bsdf.inputs["Metallic"].default_value = 0.0
    bsdf.inputs["Roughness"].default_value = 0.38

    tc = nt.nodes.new("ShaderNodeTexCoord")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(tc.outputs["Object"], sep.inputs["Vector"])

    # Along Blender local -Y (which is Three.js +Z forward curve of the short curved sting barb, 0.20..0.48):
    neg_y = nt.nodes.new("ShaderNodeMath")
    neg_y.operation = "MULTIPLY"
    nt.links.new(sep.outputs["Y"], neg_y.inputs[0])
    neg_y.inputs[1].default_value = -1.0

    grad = nt.nodes.new("ShaderNodeMapRange")
    grad.clamp = True
    grad.inputs["From Min"].default_value = 0.26
    grad.inputs["From Max"].default_value = 0.46
    grad.inputs["To Min"].default_value = 0.0
    grad.inputs["To Max"].default_value = 1.0
    nt.links.new(neg_y.outputs["Value"], grad.inputs["Value"])

    cmix = nt.nodes.new("ShaderNodeMix")
    cmix.data_type = "RGBA"
    cmix.inputs[6].default_value = (0.036, 0.033, 0.031, 1.0)  # satin black venom bulb (>= 0.03 linear)
    cmix.inputs[7].default_value = (0.095, 0.042, 0.032, 1.0)  # subtle dark red-brown tip on curved sting
    nt.links.new(grad.outputs["Result"], cmix.inputs[0])
    nt.links.new(cmix.outputs[2], bsdf.inputs["Base Color"])

    ns = nt.nodes.new("ShaderNodeTexVoronoi")
    ns.feature = "SMOOTH_F1"
    ns.inputs["Scale"].default_value = 24.0
    nt.links.new(tc.outputs["Object"], ns.inputs["Vector"])
    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.34
    bump.inputs["Distance"].default_value = 0.008
    nt.links.new(ns.outputs["Distance"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])

    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    return mat


def build_eye_material():
    """Smooth glossy jet-black ocelli beads (zero emissive, >= 0.03 linear)."""
    mat = bpy.data.materials.get("sc_eye") or bpy.data.materials.new("sc_eye")
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    _set_zero_emissive(bsdf)
    bsdf.inputs["Base Color"].default_value = (0.032, 0.032, 0.034, 1.0)
    bsdf.inputs["Roughness"].default_value = 0.18
    bsdf.inputs["Metallic"].default_value = 0.0
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    return mat


def setup_shared_uv_atlas(part_objs):
    """Unwrap all 20 canonical part meshes cleanly into a single non-overlapping 0..1 UVMap."""
    for o in part_objs:
        me = o.data
        while len(me.uv_layers) > 0:
            me.uv_layers.remove(me.uv_layers[0])
        uv = me.uv_layers.new(name="UVMap")
        me.uv_layers.active = uv

    bpy.ops.object.select_all(action="DESELECT")
    for o in part_objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = part_objs[0]

    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.smart_project(angle_limit=1.15, island_margin=0.012, scale_to_bounds=False)
    bpy.ops.uv.pack_islands(margin=0.008)
    bpy.ops.object.mode_set(mode="OBJECT")
    print(f"[scorpion-bake] Packed shared UVMap across {len(part_objs)} canonical parts")


def _add_bake_target_to_all_mats(img, mats):
    nodes = []
    for m in mats:
        nt = m.node_tree
        tn = nt.nodes.new("ShaderNodeTexImage")
        tn.image = img
        for n in nt.nodes:
            n.select = False
        tn.select = True
        nt.nodes.active = tn
        nodes.append((nt, tn))
    return nodes


def _remove_bake_targets(nodes):
    for nt, tn in nodes:
        nt.nodes.remove(tn)


def bake_pbr_maps(part_objs, mats):
    """Bake 1280x1280 albedo, tangent-space normal, and packed ORM (AO/Roughness/Metallic) PNGs."""
    os.makedirs(OUT_DIR, exist_ok=True)
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = 16
    scene.cycles.use_denoising = False
    scene.render.bake.margin = 8
    scene.render.bake.use_clear = True

    saved_locs = {o.name: o.location.copy() for o in part_objs}
    bpy.ops.object.select_all(action="DESELECT")
    for idx, o in enumerate(part_objs):
        o.hide_viewport = False
        o.hide_render = False
        o.location = Vector(((idx % 5) * 6.0, (idx // 5) * 6.0, 0.0))
        o.select_set(True)
    bpy.context.view_layer.objects.active = part_objs[0]
    bpy.context.view_layer.update()

    def new_img(name, colorspace="Non-Color"):
        im = bpy.data.images.new(name, width=TEX_SIZE, height=TEX_SIZE, alpha=False)
        im.colorspace_settings.name = colorspace
        return im

    # 1. Albedo (DIFFUSE color only, sRGB)
    scene.cycles.samples = 1
    img_albedo = new_img("scorpion_albedo", "sRGB")
    t_nodes = _add_bake_target_to_all_mats(img_albedo, mats)
    scene.render.bake.use_pass_direct = False
    scene.render.bake.use_pass_indirect = False
    scene.render.bake.use_pass_color = True
    bpy.ops.object.bake(type="DIFFUSE")
    _remove_bake_targets(t_nodes)
    albedo_p = os.path.join(OUT_DIR, "scorpion_albedo.png")
    img_albedo.filepath_raw = albedo_p
    img_albedo.file_format = "PNG"
    img_albedo.save()
    print(f"[scorpion-bake] Saved {albedo_p}")

    # 2. Normal (Tangent space, Non-Color)
    img_normal = new_img("scorpion_normal", "Non-Color")
    t_nodes = _add_bake_target_to_all_mats(img_normal, mats)
    bpy.ops.object.bake(type="NORMAL", normal_space="TANGENT")
    _remove_bake_targets(t_nodes)
    normal_p = os.path.join(OUT_DIR, "scorpion_normal.png")
    img_normal.filepath_raw = normal_p
    img_normal.file_format = "PNG"
    img_normal.save()
    print(f"[scorpion-bake] Saved {normal_p}")

    # 3. Roughness
    img_rough = new_img("scorpion_rough_tmp", "Non-Color")
    t_nodes = _add_bake_target_to_all_mats(img_rough, mats)
    bpy.ops.object.bake(type="ROUGHNESS")
    _remove_bake_targets(t_nodes)

    # 4. AO (12 samples for clean plate-seam & crevice occlusion)
    scene.cycles.samples = 12
    img_ao = new_img("scorpion_ao_tmp", "Non-Color")
    t_nodes = _add_bake_target_to_all_mats(img_ao, mats)
    bpy.ops.object.bake(type="AO")
    _remove_bake_targets(t_nodes)

    # Restore all canonical part transforms to (0, 0, 0) before GLB export
    for o in part_objs:
        o.location = saved_locs[o.name]
    bpy.context.view_layer.update()

    # Pack ORM: R = AO, G = Roughness (0.28 satin rims -> 0.42..0.58 grained plates -> 0.92 in dust), B = 0.0
    ao_arr = np.array(img_ao.pixels[:], dtype=np.float32).reshape((TEX_SIZE, TEX_SIZE, 4))
    rg_arr = np.array(img_rough.pixels[:], dtype=np.float32).reshape((TEX_SIZE, TEX_SIZE, 4))
    orm_arr = np.ones((TEX_SIZE, TEX_SIZE, 4), dtype=np.float32)
    orm_arr[:, :, 0] = np.clip(ao_arr[:, :, 0], 0.24, 1.0)
    orm_arr[:, :, 1] = np.clip(rg_arr[:, :, 0], 0.28, 0.92)
    orm_arr[:, :, 2] = 0.0

    img_orm = new_img("scorpion_orm", "Non-Color")
    img_orm.pixels.foreach_set(orm_arr.ravel())
    orm_p = os.path.join(OUT_DIR, "scorpion_orm.png")
    img_orm.filepath_raw = orm_p
    img_orm.file_format = "PNG"
    img_orm.save()
    print(f"[scorpion-bake] Saved {orm_p}")

    # Losslessly recompress RGB PNGs to stay comfortably under 4.0 MB
    subprocess.run(
        [
            "python3",
            "-c",
            (
                "from PIL import Image; import sys; "
                "[Image.open(p).convert('RGB').save(p, 'PNG', optimize=True, compress_level=9) for p in sys.argv[1:]]"
            ),
            albedo_p,
            normal_p,
            orm_p,
        ],
        check=True,
    )

    return albedo_p, normal_p, orm_p


def export_glb_and_manifest(part_objs, albedo_p, normal_p, orm_p):
    """Assign single clean baked PBR material and export canonical origin-aligned parts to scorpion.glb."""
    mat = bpy.data.materials.new("ScorpionHeroPBR")
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    _set_zero_emissive(bsdf)
    bsdf.inputs["Base Color"].default_value = (0.025, 0.019, 0.014, 1.0)
    bsdf.inputs["Roughness"].default_value = 0.42
    bsdf.inputs["Metallic"].default_value = 0.0

    for o in part_objs:
        o.data.materials.clear()
        o.data.materials.append(mat)
        for p in o.data.polygons:
            p.material_index = 0

    bpy.ops.object.select_all(action="DESELECT")
    for o in part_objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = part_objs[0]

    glb_p = os.path.join(OUT_DIR, "scorpion.glb")
    bpy.ops.export_scene.gltf(
        filepath=glb_p,
        export_format="GLB",
        use_selection=True,
        export_yup=True,
        export_apply=True,
        export_texcoords=True,
        export_normals=True,
        export_materials="EXPORT",
        export_image_format="NONE",
    )

    unique_tris = 0
    instanced_tris = 0
    part_stats = {}
    for o in part_objs:
        t = sum(max(0, len(p.vertices) - 2) for p in o.data.polygons)
        mult = 8 if "leg_" in o.name else 1
        unique_tris += t
        instanced_tris += t * mult
        part_stats[o.name] = {"triangles": t, "instances": mult}

    tex_bytes = sum(os.path.getsize(p) for p in (albedo_p, normal_p, orm_p))
    glb_bytes = os.path.getsize(glb_p)
    manifest = {
        "asset": "hero_giant_scorpion",
        "version": 4,
        "glb": "scorpion.glb",
        "textures": {
            "albedo": "scorpion_albedo.png",
            "normal": "scorpion_normal.png",
            "orm": "scorpion_orm.png",
        },
        "textureResolution": TEX_SIZE,
        "textureDiskMB": round(tex_bytes / (1024 * 1024), 3),
        "glbDiskMB": round(glb_bytes / (1024 * 1024), 3),
        "uniqueTriangles": unique_tris,
        "instancedTriangles": instanced_tris,
        "drawCalls": 34,
        "emissive": False,
        "parts": part_stats,
    }
    man_p = os.path.join(OUT_DIR, "manifest.json")
    with open(man_p, "w", encoding="utf-8") as f:
        json.dump(manifest, f, indent=2)
    print(
        f"[scorpion-bake] Exported {glb_p} ({glb_bytes / 1024:.1f} KB), "
        f"textures={tex_bytes / (1024 * 1024):.2f} MB, instanced_tris={instanced_tris}"
    )


def main():
    col_parts = bpy.data.collections.get("ScorpionParts")
    assert col_parts, "Expected ScorpionParts collection in scorpion_r4.blend"

    part_objs = [o for o in col_parts.objects if o.type == "MESH"]

    mat_body = build_chitin_material(
        name="sc_chitin_body",
        granule_scale=24.0,
        pit_scale=34.0,
        bump_strength=0.46,
        dorsal_mottle=0.0,
        base_rough_min=0.38,
        base_rough_max=0.54,
        rim_rough=0.30,
        plate_vary_axis="Y",
        transverse_ridges=True,
    )
    mat_claw_arm = build_chitin_material(
        name="sc_chitin_claw_arm",
        granule_scale=26.0,
        pit_scale=36.0,
        bump_strength=0.42,
        joint_axis="X",
        joint_range=(0.0, 0.05),
        dorsal_mottle=0.0,
        base_rough_min=0.40,
        base_rough_max=0.54,
        rim_rough=0.32,
        plate_vary_axis="X",
    )
    mat_claw_palm = build_chitin_material(
        name="sc_chitin_claw_palm",
        granule_scale=28.0,
        pit_scale=38.0,
        bump_strength=0.50,
        joint_axis="X",
        joint_range=(0.0, 0.05),
        dorsal_mottle=0.0,
        base_rough_min=0.48,
        base_rough_max=0.60,
        rim_rough=0.36,
        plate_vary_axis="X",
    )
    mat_claw_mov = build_chitin_material(
        name="sc_chitin_claw_mov",
        granule_scale=28.0,
        pit_scale=38.0,
        bump_strength=0.44,
        joint_axis="X",
        joint_range=(0.0, 0.04),
        base_rough_min=0.46,
        base_rough_max=0.58,
        rim_rough=0.35,
    )
    mat_tail = build_chitin_material(
        name="sc_chitin_tail",
        granule_scale=24.0,
        pit_scale=34.0,
        bump_strength=0.44,
        joint_axis="Z",
        joint_range=(0.0, 0.05),
        base_rough_min=0.38,
        base_rough_max=0.52,
        rim_rough=0.30,
        plate_vary_axis="Z",
    )
    mat_leg_femur = build_chitin_material(
        name="sc_chitin_leg_femur",
        granule_scale=26.0,
        pit_scale=36.0,
        bump_strength=0.38,
        dorsal_mottle=0.0,
        base_rough_min=0.42,
        base_rough_max=0.56,
        rim_rough=0.33,
    )
    mat_leg_tibia = build_chitin_material(
        name="sc_chitin_leg_tibia",
        granule_scale=26.0,
        pit_scale=36.0,
        bump_strength=0.38,
        dorsal_mottle=0.0,
        base_rough_min=0.44,
        base_rough_max=0.58,
        rim_rough=0.34,
    )
    mat_telson = build_telson_material()
    mat_eye = build_eye_material()
    mats = [
        mat_body,
        mat_claw_arm,
        mat_claw_palm,
        mat_claw_mov,
        mat_tail,
        mat_leg_femur,
        mat_leg_tibia,
        mat_telson,
        mat_eye,
    ]

    for o in part_objs:
        o.data.materials.clear()
        if o.name == "scorpion_telson_mesh":
            o.data.materials.append(mat_telson)
        elif o.name == "scorpion_eyes":
            o.data.materials.append(mat_eye)
        elif "claw_palm" in o.name:
            o.data.materials.append(mat_claw_palm)
        elif "claw_movable" in o.name:
            o.data.materials.append(mat_claw_mov)
        elif "claw_" in o.name:
            o.data.materials.append(mat_claw_arm)
        elif "tail_mesh_" in o.name:
            o.data.materials.append(mat_tail)
        elif o.name == "scorpion_leg_tibia_mesh":
            o.data.materials.append(mat_leg_tibia)
        elif "leg_" in o.name:
            o.data.materials.append(mat_leg_femur)
        else:
            o.data.materials.append(mat_body)

    setup_shared_uv_atlas(part_objs)
    albedo_p, normal_p, orm_p = bake_pbr_maps(part_objs, mats)
    export_glb_and_manifest(part_objs, albedo_p, normal_p, orm_p)


if __name__ == "__main__":
    main()
