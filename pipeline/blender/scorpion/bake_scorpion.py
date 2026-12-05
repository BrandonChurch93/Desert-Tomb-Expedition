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
):
    """Black-brown pitted & grained chitin with fire-catching plate rims, crevice dust, and pale joint skin."""
    mat = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()

    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    _set_zero_emissive(bsdf)
    bsdf.inputs["Metallic"].default_value = 0.0
    if "Specular IOR Level" in bsdf.inputs:
        bsdf.inputs["Specular IOR Level"].default_value = 0.62
    if "Specular Tint" in bsdf.inputs:
        bsdf.inputs["Specular Tint"].default_value = (1.0, 1.0, 1.0, 1.0)
    if "Coat Weight" in bsdf.inputs:
        bsdf.inputs["Coat Weight"].default_value = 0.0

    texcoord = nt.nodes.new("ShaderNodeTexCoord")
    geom = nt.nodes.new("ShaderNodeNewGeometry")

    # 1. Macro organic mottling across chitin plates
    noise_macro = nt.nodes.new("ShaderNodeTexNoise")
    noise_macro.inputs["Scale"].default_value = 3.6
    noise_macro.inputs["Detail"].default_value = 6.0
    noise_macro.inputs["Roughness"].default_value = 0.60
    nt.links.new(texcoord.outputs["Object"], noise_macro.inputs["Vector"])

    # 2. Chitin granules / beaded grain (especially readable on claw palms, carapace & keels)
    vor_gran = nt.nodes.new("ShaderNodeTexVoronoi")
    vor_gran.feature = "SMOOTH_F1"
    vor_gran.inputs["Scale"].default_value = granule_scale
    if "Smoothness" in vor_gran.inputs:
        vor_gran.inputs["Smoothness"].default_value = 0.34
    nt.links.new(texcoord.outputs["Object"], vor_gran.inputs["Vector"])

    gran_inv = nt.nodes.new("ShaderNodeMapRange")
    gran_inv.clamp = True
    gran_inv.inputs["From Min"].default_value = 0.0
    gran_inv.inputs["From Max"].default_value = 0.70
    gran_inv.inputs["To Min"].default_value = 0.82
    gran_inv.inputs["To Max"].default_value = 0.0
    nt.links.new(vor_gran.outputs["Distance"], gran_inv.inputs["Value"])

    # 3. Micro-pits (sunken chitin pores across plates and palms)
    vor_pit = nt.nodes.new("ShaderNodeTexVoronoi")
    vor_pit.feature = "F1"
    vor_pit.inputs["Scale"].default_value = pit_scale
    nt.links.new(texcoord.outputs["Object"], vor_pit.inputs["Vector"])

    pit_mask = nt.nodes.new("ShaderNodeMapRange")
    pit_mask.clamp = True
    pit_mask.inputs["From Min"].default_value = 0.0
    pit_mask.inputs["From Max"].default_value = 0.26
    pit_mask.inputs["To Min"].default_value = -0.80
    pit_mask.inputs["To Max"].default_value = 0.0
    nt.links.new(vor_pit.outputs["Distance"], pit_mask.inputs["Value"])

    # 4. Fine directional wear & scratches along chitin grain
    mapping_scr = nt.nodes.new("ShaderNodeMapping")
    mapping_scr.inputs["Scale"].default_value = (24.0, 3.0, 24.0)
    nt.links.new(texcoord.outputs["Object"], mapping_scr.inputs["Vector"])

    noise_scratch = nt.nodes.new("ShaderNodeTexNoise")
    noise_scratch.inputs["Scale"].default_value = 5.2
    noise_scratch.inputs["Detail"].default_value = 6.0
    noise_scratch.inputs["Roughness"].default_value = 0.56
    nt.links.new(mapping_scr.outputs["Vector"], noise_scratch.inputs["Vector"])

    # 5. Raised plate rims, tergite rear edges & tail keels via Pointiness
    edge_ramp = nt.nodes.new("ShaderNodeValToRGB")
    edge_ramp.color_ramp.elements[0].position = 0.505
    edge_ramp.color_ramp.elements[0].color = (0.0, 0.0, 0.0, 1.0)
    edge_ramp.color_ramp.elements[1].position = 0.595
    edge_ramp.color_ramp.elements[1].color = (1.0, 1.0, 1.0, 1.0)
    nt.links.new(geom.outputs["Pointiness"], edge_ramp.inputs["Fac"])

    # Combine granules + sunken pits + scratches + keel/rim bevels into tactile normal map
    add_gp = nt.nodes.new("ShaderNodeMath")
    add_gp.operation = "ADD"
    nt.links.new(gran_inv.outputs["Result"], add_gp.inputs[0])
    nt.links.new(pit_mask.outputs["Result"], add_gp.inputs[1])

    mix_gps = nt.nodes.new("ShaderNodeMix")
    mix_gps.data_type = "FLOAT"
    mix_gps.inputs[0].default_value = 0.28
    nt.links.new(add_gp.outputs["Value"], mix_gps.inputs[2])
    nt.links.new(noise_scratch.outputs["Fac"], mix_gps.inputs[3])

    add_keel = nt.nodes.new("ShaderNodeMath")
    add_keel.operation = "ADD"
    nt.links.new(mix_gps.outputs[0], add_keel.inputs[0])
    nt.links.new(edge_ramp.outputs["Color"], add_keel.inputs[1])

    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = bump_strength
    bump.inputs["Distance"].default_value = 0.011
    nt.links.new(add_keel.outputs["Value"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])

    # Round 5 Pass 2: True obsidian/graphite-black chitin (matching S09 & T-G) with pale dusty sand-worn crests
    # and bevelled plate rims so the hall's orange torches paint warm firelight bands across every plate crest
    # while crevices fall deep dark. Zero emissive.
    base_mix = nt.nodes.new("ShaderNodeMix")
    base_mix.data_type = "RGBA"
    base_mix.inputs[6].default_value = (0.012, 0.013, 0.015, 1.0)  # deep obsidian-charcoal crevices/valleys
    base_mix.inputs[7].default_value = (0.044, 0.045, 0.048, 1.0)  # graphite-obsidian raised domes (not brown)
    nt.links.new(noise_macro.outputs["Fac"], base_mix.inputs[0])

    # Subtle worn scratches & grain highlights on obsidian chitin plates
    scratch_mask = nt.nodes.new("ShaderNodeMapRange")
    scratch_mask.clamp = True
    scratch_mask.inputs["From Min"].default_value = 0.58
    scratch_mask.inputs["From Max"].default_value = 0.76
    scratch_mask.inputs["To Min"].default_value = 0.0
    scratch_mask.inputs["To Max"].default_value = 0.35
    nt.links.new(noise_scratch.outputs["Fac"], scratch_mask.inputs["Value"])

    scratch_mix = nt.nodes.new("ShaderNodeMix")
    scratch_mix.data_type = "RGBA"
    scratch_mix.inputs[7].default_value = (0.105, 0.100, 0.094, 1.0)
    nt.links.new(scratch_mask.outputs["Result"], scratch_mix.inputs[0])
    nt.links.new(base_mix.outputs[2], scratch_mix.inputs[6])

    # Distinct worn/bevelled plate edges, tergite ribs & keels in pale bone-ochre so orange torchlight catches them crisply
    ridge_mix = nt.nodes.new("ShaderNodeMix")
    ridge_mix.data_type = "RGBA"
    ridge_mix.inputs[7].default_value = (0.22, 0.19, 0.155, 1.0)
    nt.links.new(edge_ramp.outputs["Color"], ridge_mix.inputs[0])
    nt.links.new(scratch_mix.outputs[2], ridge_mix.inputs[6])

    # Desert dust tucked into AO plate creases & subtle upper dorsal seams
    ao = nt.nodes.new("ShaderNodeAmbientOcclusion")
    ao.samples = 16
    ao.inputs["Distance"].default_value = 0.24

    inv_ao = nt.nodes.new("ShaderNodeMapRange")
    inv_ao.clamp = True
    inv_ao.inputs["From Min"].default_value = 0.14
    inv_ao.inputs["From Max"].default_value = 0.56
    inv_ao.inputs["To Min"].default_value = 0.72
    inv_ao.inputs["To Max"].default_value = 0.0
    nt.links.new(ao.outputs["AO"], inv_ao.inputs["Value"])

    sep_n = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(geom.outputs["Normal"], sep_n.inputs["Vector"])

    up_mask = nt.nodes.new("ShaderNodeMapRange")
    up_mask.clamp = True
    up_mask.inputs["From Min"].default_value = 0.40
    up_mask.inputs["From Max"].default_value = 0.85
    up_mask.inputs["To Min"].default_value = 0.0
    up_mask.inputs["To Max"].default_value = 0.42
    nt.links.new(sep_n.outputs["Z"], up_mask.inputs["Value"])

    dust_patch = nt.nodes.new("ShaderNodeMapRange")
    dust_patch.clamp = True
    dust_patch.inputs["From Min"].default_value = 0.48
    dust_patch.inputs["From Max"].default_value = 0.72
    dust_patch.inputs["To Min"].default_value = 0.0
    dust_patch.inputs["To Max"].default_value = 0.45
    nt.links.new(noise_macro.outputs["Fac"], dust_patch.inputs["Value"])

    dorsal_dust = nt.nodes.new("ShaderNodeMath")
    dorsal_dust.operation = "MULTIPLY"
    nt.links.new(up_mask.outputs["Result"], dorsal_dust.inputs[0])
    nt.links.new(dust_patch.outputs["Result"], dorsal_dust.inputs[1])

    dust_combine = nt.nodes.new("ShaderNodeMath")
    dust_combine.operation = "MAXIMUM"
    dust_combine.use_clamp = True
    nt.links.new(inv_ao.outputs["Result"], dust_combine.inputs[0])
    nt.links.new(dorsal_dust.outputs["Value"], dust_combine.inputs[1])

    dust_var = nt.nodes.new("ShaderNodeMath")
    dust_var.operation = "MULTIPLY"
    dust_var.use_clamp = True
    nt.links.new(dust_combine.outputs["Value"], dust_var.inputs[0])
    dust_var.inputs[1].default_value = 0.48

    dust_col_mix = nt.nodes.new("ShaderNodeMix")
    dust_col_mix.data_type = "RGBA"
    dust_col_mix.inputs[7].default_value = (0.34, 0.29, 0.23, 1.0)  # pale dusty desert sand in dorsal creases (S09 & T-G)
    nt.links.new(dust_var.outputs["Value"], dust_col_mix.inputs[0])
    nt.links.new(ridge_mix.outputs[2], dust_col_mix.inputs[6])

    # Pale joint skin (arthrodial membrane) at articulation ends of segments, legs, and arms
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
        j0.inputs["To Min"].default_value = 0.85
        j0.inputs["To Max"].default_value = 0.0
        nt.links.new(abs_axis.outputs["Value"], j0.inputs["Value"])

        joint_mask_out = j0.outputs["Result"]
        if joint_end_range is not None:
            j1 = nt.nodes.new("ShaderNodeMapRange")
            j1.clamp = True
            j1.inputs["From Min"].default_value = joint_end_range[0]
            j1.inputs["From Max"].default_value = joint_end_range[1]
            j1.inputs["To Min"].default_value = 0.0
            j1.inputs["To Max"].default_value = 0.78
            nt.links.new(abs_axis.outputs["Value"], j1.inputs["Value"])

            j_comb = nt.nodes.new("ShaderNodeMath")
            j_comb.operation = "MAXIMUM"
            j_comb.use_clamp = True
            nt.links.new(j0.outputs["Result"], j_comb.inputs[0])
            nt.links.new(j1.outputs["Result"], j_comb.inputs[1])
            joint_mask_out = j_comb.outputs["Value"]

        final_col = nt.nodes.new("ShaderNodeMix")
        final_col.data_type = "RGBA"
        final_col.inputs[7].default_value = (0.28, 0.24, 0.19, 1.0)  # pale chitinous joint membrane
        nt.links.new(joint_mask_out, final_col.inputs[0])
        nt.links.new(dust_col_mix.outputs[2], final_col.inputs[6])
        nt.links.new(final_col.outputs[2], bsdf.inputs["Base Color"])
    else:
        joint_mask_out = None
        nt.links.new(dust_col_mix.outputs[2], bsdf.inputs["Base Color"])

    # ROUGHNESS (Round 5 Pass 2): satin-glossy convex plate crests (0.16..0.28) catch broad warm orange hall-fire bands
    # on obsidian chitin, smooth domes (0.26..0.44) carry rich rolloff without wet-plastic glare, crevices stay matte (0.88).
    rough_base = nt.nodes.new("ShaderNodeMapRange")
    rough_base.clamp = True
    rough_base.inputs["From Min"].default_value = 0.10
    rough_base.inputs["From Max"].default_value = 0.85
    rough_base.inputs["To Min"].default_value = 0.26
    rough_base.inputs["To Max"].default_value = 0.44
    nt.links.new(gran_inv.outputs["Result"], rough_base.inputs["Value"])

    # Polish raised plate rims & keels glossier (0.16) to catch hall fires as warm rims
    rough_keel = nt.nodes.new("ShaderNodeMix")
    rough_keel.data_type = "FLOAT"
    rough_keel.inputs[3].default_value = 0.16
    nt.links.new(edge_ramp.outputs["Color"], rough_keel.inputs[0])
    nt.links.new(rough_base.outputs["Result"], rough_keel.inputs[2])

    rough_dust = nt.nodes.new("ShaderNodeMix")
    rough_dust.data_type = "FLOAT"
    rough_dust.inputs[3].default_value = 0.88
    nt.links.new(dust_var.outputs["Value"], rough_dust.inputs[0])
    nt.links.new(rough_keel.outputs[0], rough_dust.inputs[2])

    if joint_mask_out is not None:
        rough_final = nt.nodes.new("ShaderNodeMix")
        rough_final.data_type = "FLOAT"
        rough_final.inputs[3].default_value = 0.80
        nt.links.new(joint_mask_out, rough_final.inputs[0])
        nt.links.new(rough_dust.outputs[0], rough_final.inputs[2])
        nt.links.new(rough_final.outputs[0], bsdf.inputs["Roughness"])
    else:
        nt.links.new(rough_dust.outputs[0], bsdf.inputs["Roughness"])

    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    return mat


def build_telson_material():
    """Smooth dark black-brown teardrop venom bulb tapering into jet-dark curved stinger."""
    mat = bpy.data.materials.get("sc_telson") or bpy.data.materials.new("sc_telson")
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    _set_zero_emissive(bsdf)
    bsdf.inputs["Metallic"].default_value = 0.0
    bsdf.inputs["Roughness"].default_value = 0.16

    tc = nt.nodes.new("ShaderNodeTexCoord")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(tc.outputs["Object"], sep.inputs["Vector"])

    # Along Blender local +Z of telson: 0..0.54 is bulb, 0.54..1.05 is hooked stinger
    grad = nt.nodes.new("ShaderNodeMapRange")
    grad.clamp = True
    grad.inputs["From Min"].default_value = 0.36
    grad.inputs["From Max"].default_value = 0.68
    grad.inputs["To Min"].default_value = 0.0
    grad.inputs["To Max"].default_value = 1.0
    nt.links.new(sep.outputs["Z"], grad.inputs["Value"])

    cmix = nt.nodes.new("ShaderNodeMix")
    cmix.data_type = "RGBA"
    cmix.inputs[6].default_value = (0.055, 0.036, 0.032, 1.0)  # deep obsidian-plum venom bulb (S09 & T-G)
    cmix.inputs[7].default_value = (0.022, 0.018, 0.018, 1.0)  # dark glossy stout aculeus barb
    nt.links.new(grad.outputs["Result"], cmix.inputs[0])
    nt.links.new(cmix.outputs[2], bsdf.inputs["Base Color"])

    ns = nt.nodes.new("ShaderNodeTexVoronoi")
    ns.feature = "SMOOTH_F1"
    ns.inputs["Scale"].default_value = 34.0
    nt.links.new(tc.outputs["Object"], ns.inputs["Vector"])
    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.24
    bump.inputs["Distance"].default_value = 0.007
    nt.links.new(ns.outputs["Distance"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])

    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    return mat


def build_eye_material():
    """Smooth glossy jet-black ocelli beads (zero emissive)."""
    mat = bpy.data.materials.get("sc_eye") or bpy.data.materials.new("sc_eye")
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    _set_zero_emissive(bsdf)
    bsdf.inputs["Base Color"].default_value = (0.006, 0.006, 0.008, 1.0)
    bsdf.inputs["Roughness"].default_value = 0.14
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

    # Pack ORM: R = AO, G = Roughness (0.14 on polished rims/keels -> 0.54 on grained plates -> 0.90 in dust), B = 0.0
    ao_arr = np.array(img_ao.pixels[:], dtype=np.float32).reshape((TEX_SIZE, TEX_SIZE, 4))
    rg_arr = np.array(img_rough.pixels[:], dtype=np.float32).reshape((TEX_SIZE, TEX_SIZE, 4))
    orm_arr = np.ones((TEX_SIZE, TEX_SIZE, 4), dtype=np.float32)
    orm_arr[:, :, 0] = np.clip(ao_arr[:, :, 0], 0.22, 1.0)
    orm_arr[:, :, 1] = np.clip(rg_arr[:, :, 0], 0.14, 0.92)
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
        granule_scale=18.0,
        pit_scale=34.0,
        bump_strength=0.46,
    )
    mat_claw = build_chitin_material(
        name="sc_chitin_claw",
        granule_scale=24.0,
        pit_scale=42.0,
        bump_strength=0.52,
        joint_axis="X",
        joint_range=(0.0, 0.12),
    )
    mat_tail = build_chitin_material(
        name="sc_chitin_tail",
        granule_scale=20.0,
        pit_scale=36.0,
        bump_strength=0.46,
        joint_axis="Z",
        joint_range=(0.0, 0.095),
    )
    mat_leg = build_chitin_material(
        name="sc_chitin_leg",
        granule_scale=22.0,
        pit_scale=38.0,
        bump_strength=0.42,
        joint_axis="Z",
        joint_range=(0.0, 0.11),
        joint_end_range=(1.12, 1.24),
    )
    mat_telson = build_telson_material()
    mat_eye = build_eye_material()
    mats = [mat_body, mat_claw, mat_tail, mat_leg, mat_telson, mat_eye]

    for o in part_objs:
        o.data.materials.clear()
        if o.name == "scorpion_telson_mesh":
            o.data.materials.append(mat_telson)
        elif o.name == "scorpion_eyes":
            o.data.materials.append(mat_eye)
        elif "claw_" in o.name:
            o.data.materials.append(mat_claw)
        elif "tail_mesh_" in o.name:
            o.data.materials.append(mat_tail)
        elif "leg_" in o.name:
            o.data.materials.append(mat_leg)
        else:
            o.data.materials.append(mat_body)

    setup_shared_uv_atlas(part_objs)
    albedo_p, normal_p, orm_p = bake_pbr_maps(part_objs, mats)
    export_glb_and_manifest(part_objs, albedo_p, normal_p, orm_p)


if __name__ == "__main__":
    main()
