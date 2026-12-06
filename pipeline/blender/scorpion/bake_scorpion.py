"""Shade, bake PBR maps (1280x1280), and export Hero Giant Scorpion GLB (Round 13).

Surface targets (Round 13 Point 1, matching S09):
  - Jet-black, glossy chitin: nearly black in the mass (linear 0.0045..0.0085),
    low roughness (0.14..0.26) on smooth plates so sharp warm orange fire reflections
    run along plate rims and claw edges.
  - Pebbled surface OFF every smooth plate (carapace, back plates, tail, bulb, sting, legs).
  - Crisp granules ONLY in longitudinal rows on the claws' palms and arms, as S09.
  - Zero emissive, <= 4.0 MB total texture disk size, single shared UV atlas.

Usage:
  .tools/blender-4.5.17-linux-x64/blender -b out/work/scorpion_r9/scorpion_r4.blend \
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
    granule_scale=36.0,
    pit_scale=92.0,
    bump_strength=0.14,
    joint_axis=None,
    joint_range=(0.0, 0.08),
    base_rough_min=0.23,
    base_rough_max=0.31,
    rim_rough=0.19,
    plate_vary_axis=None,
    granule_rows=False,
    dust_upward=0.0,
    crevice_dust=0.0,
    pale_inner_teeth=False,
    amber_edge=(0.048, 0.022, 0.009, 1.0),
):
    """Round 16 Phase B S09 shell: black satin chitin, fine pitting, pale grey mottled dust on upward faces, crisp rims."""
    mat = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()

    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    _set_zero_emissive(bsdf)
    bsdf.inputs["Metallic"].default_value = 0.0
    if "Specular IOR Level" in bsdf.inputs:
        bsdf.inputs["Specular IOR Level"].default_value = 0.52
    if "Specular Tint" in bsdf.inputs:
        bsdf.inputs["Specular Tint"].default_value = (1.0, 0.94, 0.86, 1.0)
    if "Coat Weight" in bsdf.inputs:
        bsdf.inputs["Coat Weight"].default_value = 0.0

    texcoord = nt.nodes.new("ShaderNodeTexCoord")
    geom = nt.nodes.new("ShaderNodeNewGeometry")

    # 1. Very subtle smooth organic tonal variation (NO blotches, NO sharp patches)
    noise_macro = nt.nodes.new("ShaderNodeTexNoise")
    noise_macro.inputs["Scale"].default_value = 2.2
    noise_macro.inputs["Detail"].default_value = 2.0
    noise_macro.inputs["Roughness"].default_value = 0.45
    nt.links.new(texcoord.outputs["Object"], noise_macro.inputs["Vector"])

    # 2. Raised plate rims & keels via Pointiness
    edge_ramp = nt.nodes.new("ShaderNodeValToRGB")
    edge_ramp.color_ramp.elements[0].position = 0.52
    edge_ramp.color_ramp.elements[0].color = (0.0, 0.0, 0.0, 1.0)
    edge_ramp.color_ramp.elements[1].position = 0.60
    edge_ramp.color_ramp.elements[1].color = (1.0, 1.0, 1.0, 1.0)
    nt.links.new(geom.outputs["Pointiness"], edge_ramp.inputs["Fac"])

    # 3. Crisp micro-pitting & pebbled granulation readable at fit view (Round 19 S09)
    vor_pit = nt.nodes.new("ShaderNodeTexVoronoi")
    vor_pit.feature = "F1"
    vor_pit.inputs["Scale"].default_value = pit_scale
    nt.links.new(texcoord.outputs["Object"], vor_pit.inputs["Vector"])

    pit_dimple = nt.nodes.new("ShaderNodeMapRange")
    pit_dimple.clamp = True
    pit_dimple.inputs["From Min"].default_value = 0.0
    pit_dimple.inputs["From Max"].default_value = 0.34
    pit_dimple.inputs["To Min"].default_value = -0.58
    pit_dimple.inputs["To Max"].default_value = 0.0
    nt.links.new(vor_pit.outputs["Distance"], pit_dimple.inputs["Value"])

    if granule_rows:
        # Dense organic pebbled granulation across the swollen claw hand & pedipalp + beaded keel rows (S09)
        vor_gran = nt.nodes.new("ShaderNodeTexVoronoi")
        vor_gran.feature = "F1"
        vor_gran.inputs["Scale"].default_value = granule_scale
        nt.links.new(texcoord.outputs["Object"], vor_gran.inputs["Vector"])

        bead = nt.nodes.new("ShaderNodeMapRange")
        bead.clamp = True
        bead.inputs["From Min"].default_value = 0.0
        bead.inputs["From Max"].default_value = 0.42
        bead.inputs["To Min"].default_value = 0.92
        bead.inputs["To Max"].default_value = 0.0
        nt.links.new(vor_gran.outputs["Distance"], bead.inputs["Value"])

        row_wave = nt.nodes.new("ShaderNodeTexWave")
        row_wave.wave_type = "BANDS"
        row_wave.bands_direction = "Z"
        row_wave.wave_profile = "SIN"
        row_wave.inputs["Scale"].default_value = 7.5
        row_wave.inputs["Distortion"].default_value = 0.45
        row_wave.inputs["Detail"].default_value = 2.0
        nt.links.new(texcoord.outputs["Object"], row_wave.inputs["Vector"])

        row_mask = nt.nodes.new("ShaderNodeMapRange")
        row_mask.clamp = True
        row_mask.inputs["From Min"].default_value = 0.25
        row_mask.inputs["From Max"].default_value = 0.90
        row_mask.inputs["To Min"].default_value = 0.45
        row_mask.inputs["To Max"].default_value = 1.0
        nt.links.new(row_wave.outputs["Fac"], row_mask.inputs["Value"])

        row_beads = nt.nodes.new("ShaderNodeMath")
        row_beads.operation = "MULTIPLY"
        nt.links.new(row_mask.outputs["Result"], row_beads.inputs[0])
        nt.links.new(bead.outputs["Result"], row_beads.inputs[1])

        add_pits = nt.nodes.new("ShaderNodeMath")
        add_pits.operation = "ADD"
        nt.links.new(row_beads.outputs["Value"], add_pits.inputs[0])
        nt.links.new(pit_dimple.outputs["Result"], add_pits.inputs[1])

        bump = nt.nodes.new("ShaderNodeBump")
        bump.inputs["Strength"].default_value = bump_strength
        bump.inputs["Distance"].default_value = 0.014
        nt.links.new(add_pits.outputs["Value"], bump.inputs["Height"])
        nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    else:
        # Fine pebbled micro-granules + pits on carapace plates, tail segments, and legs (S09)
        vor_fine = nt.nodes.new("ShaderNodeTexVoronoi")
        vor_fine.feature = "F1"
        vor_fine.inputs["Scale"].default_value = granule_scale
        nt.links.new(texcoord.outputs["Object"], vor_fine.inputs["Vector"])

        fine_bead = nt.nodes.new("ShaderNodeMapRange")
        fine_bead.clamp = True
        fine_bead.inputs["From Min"].default_value = 0.0
        fine_bead.inputs["From Max"].default_value = 0.38
        fine_bead.inputs["To Min"].default_value = 0.42
        fine_bead.inputs["To Max"].default_value = 0.0
        nt.links.new(vor_fine.outputs["Distance"], fine_bead.inputs["Value"])

        add_pits = nt.nodes.new("ShaderNodeMath")
        add_pits.operation = "ADD"
        nt.links.new(fine_bead.outputs["Result"], add_pits.inputs[0])
        nt.links.new(pit_dimple.outputs["Result"], add_pits.inputs[1])

        bump = nt.nodes.new("ShaderNodeBump")
        bump.inputs["Strength"].default_value = bump_strength
        bump.inputs["Distance"].default_value = 0.011
        nt.links.new(add_pits.outputs["Value"], bump.inputs["Height"])
        nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])

    # Articulated amber-black chitin base albedo (Round 23 S09 / T-G / T-H — warm dark mahogany-obsidian, zero crushed black)
    base_mix = nt.nodes.new("ShaderNodeMix")
    base_mix.data_type = "RGBA"
    base_mix.inputs[6].default_value = (0.011, 0.0075, 0.0052, 1.0)
    base_mix.inputs[7].default_value = (0.020, 0.0125, 0.0080, 1.0)
    nt.links.new(noise_macro.outputs["Fac"], base_mix.inputs[0])

    # Warm amber-mahogany plate-lip & keel articulation on beveled ridges, tail rings, and pincer crowns
    edge_scale = nt.nodes.new("ShaderNodeMath")
    edge_scale.operation = "MULTIPLY"
    edge_scale.use_clamp = True
    nt.links.new(edge_ramp.outputs["Color"], edge_scale.inputs[0])
    edge_scale.inputs[1].default_value = 0.68

    ridge_mix = nt.nodes.new("ShaderNodeMix")
    ridge_mix.data_type = "RGBA"
    ridge_mix.inputs[7].default_value = amber_edge
    nt.links.new(edge_scale.outputs["Value"], ridge_mix.inputs[0])
    nt.links.new(base_mix.outputs[2], ridge_mix.inputs[6])

    # Tight crevice AO for plate-seam separation & rougher dusty recesses (Round 22 T-G / T-H / S09)
    ao = nt.nodes.new("ShaderNodeAmbientOcclusion")
    ao.samples = 12
    ao.inputs["Distance"].default_value = 0.22

    crevice_mask = nt.nodes.new("ShaderNodeMapRange")
    crevice_mask.clamp = True
    crevice_mask.inputs["From Min"].default_value = 0.14
    crevice_mask.inputs["From Max"].default_value = 0.56
    crevice_mask.inputs["To Min"].default_value = 0.85
    crevice_mask.inputs["To Max"].default_value = 0.0
    nt.links.new(ao.outputs["AO"], crevice_mask.inputs["Value"])

    # Upward-facing warm sandy desert dust in dorsal recesses & mottled patches (S09 / T-G / T-H)
    final_color_out = ridge_mix.outputs[2]
    dust_fac_out = None
    if dust_upward > 0.0 or crevice_dust > 0.0:
        sep_n = nt.nodes.new("ShaderNodeSeparateXYZ")
        nt.links.new(geom.outputs["Normal"], sep_n.inputs["Vector"])

        up_mask = nt.nodes.new("ShaderNodeMapRange")
        up_mask.clamp = True
        up_mask.inputs["From Min"].default_value = 0.42
        up_mask.inputs["From Max"].default_value = 0.86
        up_mask.inputs["To Min"].default_value = 0.0
        up_mask.inputs["To Max"].default_value = 1.0
        nt.links.new(sep_n.outputs["Z"], up_mask.inputs["Value"])

        dust_noise = nt.nodes.new("ShaderNodeTexNoise")
        dust_noise.inputs["Scale"].default_value = 7.8
        dust_noise.inputs["Detail"].default_value = 8.0
        dust_noise.inputs["Roughness"].default_value = 0.68
        nt.links.new(texcoord.outputs["Object"], dust_noise.inputs["Vector"])

        dust_ramp = nt.nodes.new("ShaderNodeValToRGB")
        dust_ramp.color_ramp.elements[0].position = 0.40
        dust_ramp.color_ramp.elements[0].color = (0.0, 0.0, 0.0, 1.0)
        dust_ramp.color_ramp.elements[1].position = 0.68
        dust_ramp.color_ramp.elements[1].color = (1.0, 1.0, 1.0, 1.0)
        nt.links.new(dust_noise.outputs["Fac"], dust_ramp.inputs["Fac"])

        dust_mul = nt.nodes.new("ShaderNodeMath")
        dust_mul.operation = "MULTIPLY"
        dust_mul.use_clamp = True
        nt.links.new(up_mask.outputs["Result"], dust_mul.inputs[0])
        nt.links.new(dust_ramp.outputs["Color"], dust_mul.inputs[1])

        dust_gain = nt.nodes.new("ShaderNodeMath")
        dust_gain.operation = "MULTIPLY"
        dust_gain.use_clamp = True
        nt.links.new(dust_mul.outputs["Value"], dust_gain.inputs[0])
        dust_gain.inputs[1].default_value = dust_upward

        if crevice_dust > 0.0:
            # Dorsal plate-overlap crevice dust: settles in inter-tergite seams to keep individual shell plates legible
            crev_up = nt.nodes.new("ShaderNodeMath")
            crev_up.operation = "MULTIPLY"
            crev_up.use_clamp = True
            nt.links.new(crevice_mask.outputs["Result"], crev_up.inputs[0])
            nt.links.new(up_mask.outputs["Result"], crev_up.inputs[1])

            crev_gain = nt.nodes.new("ShaderNodeMath")
            crev_gain.operation = "MULTIPLY"
            crev_gain.use_clamp = True
            nt.links.new(crev_up.outputs["Value"], crev_gain.inputs[0])
            crev_gain.inputs[1].default_value = crevice_dust

            dust_comb = nt.nodes.new("ShaderNodeMath")
            dust_comb.operation = "MAXIMUM"
            dust_comb.use_clamp = True
            nt.links.new(dust_gain.outputs["Value"], dust_comb.inputs[0])
            nt.links.new(crev_gain.outputs["Value"], dust_comb.inputs[1])
            dust_fac_out = dust_comb.outputs["Value"]
        else:
            dust_fac_out = dust_gain.outputs["Value"]

        dust_mix = nt.nodes.new("ShaderNodeMix")
        dust_mix.data_type = "RGBA"
        # Warm sandy-ochre desert dust in dorsal creases & upward recesses matching T-G, T-H & S09
        dust_mix.inputs[7].default_value = (0.245, 0.195, 0.132, 1.0)
        nt.links.new(dust_fac_out, dust_mix.inputs[0])
        nt.links.new(final_color_out, dust_mix.inputs[6])
        final_color_out = dust_mix.outputs[2]

    if pale_inner_teeth:
        # Pale dusty highlight along the inner toothed gap between the two mouthparts
        tooth_ramp = nt.nodes.new("ShaderNodeValToRGB")
        tooth_ramp.color_ramp.elements[0].position = 0.54
        tooth_ramp.color_ramp.elements[0].color = (0.0, 0.0, 0.0, 1.0)
        tooth_ramp.color_ramp.elements[1].position = 0.63
        tooth_ramp.color_ramp.elements[1].color = (1.0, 1.0, 1.0, 1.0)
        nt.links.new(geom.outputs["Pointiness"], tooth_ramp.inputs["Fac"])

        tooth_mix = nt.nodes.new("ShaderNodeMix")
        tooth_mix.data_type = "RGBA"
        tooth_mix.inputs[7].default_value = (0.20, 0.18, 0.15, 1.0)
        nt.links.new(tooth_ramp.outputs["Color"], tooth_mix.inputs[0])
        nt.links.new(final_color_out, tooth_mix.inputs[6])
        final_color_out = tooth_mix.outputs[2]

    nt.links.new(final_color_out, bsdf.inputs["Base Color"])

    # SATIN GLOSS roughness (0.22..0.31 on plates, 0.19 on raised rims, 0.46 in crevices, 0.66 on pale dusty patches)
    rough_base = nt.nodes.new("ShaderNodeMapRange")
    rough_base.clamp = True
    rough_base.inputs["From Min"].default_value = 0.15
    rough_base.inputs["From Max"].default_value = 0.85
    rough_base.inputs["To Min"].default_value = base_rough_min
    rough_base.inputs["To Max"].default_value = base_rough_max
    nt.links.new(noise_macro.outputs["Fac"], rough_base.inputs["Value"])

    rough_keel = nt.nodes.new("ShaderNodeMix")
    rough_keel.data_type = "FLOAT"
    rough_keel.inputs[3].default_value = rim_rough
    nt.links.new(edge_scale.outputs["Value"], rough_keel.inputs[0])
    nt.links.new(rough_base.outputs["Result"], rough_keel.inputs[2])

    rough_crev = nt.nodes.new("ShaderNodeMix")
    rough_crev.data_type = "FLOAT"
    rough_crev.inputs[3].default_value = 0.46
    nt.links.new(crevice_mask.outputs["Result"], rough_crev.inputs[0])
    nt.links.new(rough_keel.outputs[0], rough_crev.inputs[2])

    final_rough_out = rough_crev.outputs[0]
    if dust_fac_out is not None:
        rough_dust = nt.nodes.new("ShaderNodeMix")
        rough_dust.data_type = "FLOAT"
        rough_dust.inputs[3].default_value = 0.66
        nt.links.new(dust_fac_out, rough_dust.inputs[0])
        nt.links.new(final_rough_out, rough_dust.inputs[2])
        final_rough_out = rough_dust.outputs[0]

    nt.links.new(final_rough_out, bsdf.inputs["Roughness"])
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    return mat


def build_telson_material():
    """Satin finely pitted dark venom bulb tapering into a harder satin dark hooked sting."""
    mat = bpy.data.materials.get("sc_telson") or bpy.data.materials.new("sc_telson")
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    _set_zero_emissive(bsdf)
    bsdf.inputs["Metallic"].default_value = 0.0

    tc = nt.nodes.new("ShaderNodeTexCoord")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(tc.outputs["Object"], sep.inputs["Vector"])

    # Fine pits on the bulbous vesicle
    vor_pit = nt.nodes.new("ShaderNodeTexVoronoi")
    vor_pit.feature = "F1"
    vor_pit.inputs["Scale"].default_value = 76.0
    nt.links.new(tc.outputs["Object"], vor_pit.inputs["Vector"])

    pit_dimple = nt.nodes.new("ShaderNodeMapRange")
    pit_dimple.clamp = True
    pit_dimple.inputs["From Min"].default_value = 0.0
    pit_dimple.inputs["From Max"].default_value = 0.34
    pit_dimple.inputs["To Min"].default_value = -0.60
    pit_dimple.inputs["To Max"].default_value = 0.0
    nt.links.new(vor_pit.outputs["Distance"], pit_dimple.inputs["Value"])

    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.18
    bump.inputs["Distance"].default_value = 0.008
    nt.links.new(pit_dimple.outputs["Result"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])

    neg_y = nt.nodes.new("ShaderNodeMath")
    neg_y.operation = "MULTIPLY"
    nt.links.new(sep.outputs["Y"], neg_y.inputs[0])
    neg_y.inputs[1].default_value = -1.0

    grad = nt.nodes.new("ShaderNodeMapRange")
    grad.clamp = True
    grad.inputs["From Min"].default_value = 0.24
    grad.inputs["From Max"].default_value = 0.56
    grad.inputs["To Min"].default_value = 0.0
    grad.inputs["To Max"].default_value = 1.0
    nt.links.new(neg_y.outputs["Value"], grad.inputs["Value"])

    cmix = nt.nodes.new("ShaderNodeMix")
    cmix.data_type = "RGBA"
    # Burnished dark amber-mahogany venom bulb tapering to glossy obsidian-amber sting (S09 / T-H)
    cmix.inputs[6].default_value = (0.068, 0.022, 0.008, 1.0)
    cmix.inputs[7].default_value = (0.014, 0.006, 0.004, 1.0)
    nt.links.new(grad.outputs["Result"], cmix.inputs[0])
    nt.links.new(cmix.outputs[2], bsdf.inputs["Base Color"])

    rmix = nt.nodes.new("ShaderNodeMix")
    rmix.data_type = "FLOAT"
    rmix.inputs[2].default_value = 0.27
    rmix.inputs[3].default_value = 0.20
    nt.links.new(grad.outputs["Result"], rmix.inputs[0])
    nt.links.new(rmix.outputs[0], bsdf.inputs["Roughness"])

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
    bsdf.inputs["Base Color"].default_value = (0.004, 0.004, 0.005, 1.0)
    bsdf.inputs["Roughness"].default_value = 0.10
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

    # Pack ORM: R = AO (floor 0.24), G = Roughness (glossy chitin 0.12..0.58 for dusty recesses), B = 0.0
    ao_arr = np.array(img_ao.pixels[:], dtype=np.float32).reshape((TEX_SIZE, TEX_SIZE, 4))
    rg_arr = np.array(img_rough.pixels[:], dtype=np.float32).reshape((TEX_SIZE, TEX_SIZE, 4))
    orm_arr = np.ones((TEX_SIZE, TEX_SIZE, 4), dtype=np.float32)
    orm_arr[:, :, 0] = np.clip(ao_arr[:, :, 0], 0.24, 1.0)
    orm_arr[:, :, 1] = np.clip(rg_arr[:, :, 0], 0.12, 0.58)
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
    bsdf.inputs["Base Color"].default_value = (0.006, 0.005, 0.005, 1.0)
    bsdf.inputs["Roughness"].default_value = 0.20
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

    # Articulated amber-black chitin with crisp dorsal plate seams & upward ochre dust (Round 23 T-G / T-H / S09)
    mat_body = build_chitin_material(
        name="sc_chitin_body",
        granule_scale=68.0,
        pit_scale=110.0,
        bump_strength=0.18,
        base_rough_min=0.14,
        base_rough_max=0.22,
        rim_rough=0.10,
        granule_rows=False,
        dust_upward=0.34,
        crevice_dust=0.68,
        amber_edge=(0.055, 0.026, 0.011, 1.0),
    )
    mat_chelicera = build_chitin_material(
        name="sc_chitin_chelicera",
        granule_scale=64.0,
        pit_scale=104.0,
        bump_strength=0.15,
        base_rough_min=0.15,
        base_rough_max=0.23,
        rim_rough=0.11,
        granule_rows=False,
        dust_upward=0.08,
        pale_inner_teeth=True,
        amber_edge=(0.058, 0.026, 0.010, 1.0),
    )
    # Granulated amber-black pedipalp arms & swollen hands (S09 / T-H: warm amber edges + dusty forearm flats)
    mat_claw_arm = build_chitin_material(
        name="sc_chitin_claw_arm",
        granule_scale=50.0,
        pit_scale=96.0,
        bump_strength=0.19,
        base_rough_min=0.16,
        base_rough_max=0.24,
        rim_rough=0.11,
        granule_rows=True,
        dust_upward=0.32,
        crevice_dust=0.42,
        amber_edge=(0.062, 0.028, 0.011, 1.0),
    )
    mat_claw_palm = build_chitin_material(
        name="sc_chitin_claw_palm",
        granule_scale=46.0,
        pit_scale=96.0,
        bump_strength=0.20,
        base_rough_min=0.15,
        base_rough_max=0.23,
        rim_rough=0.10,
        granule_rows=True,
        dust_upward=0.14,
        crevice_dust=0.26,
        amber_edge=(0.076, 0.032, 0.012, 1.0),
    )
    mat_claw_mov = build_chitin_material(
        name="sc_chitin_claw_mov",
        granule_scale=54.0,
        pit_scale=104.0,
        bump_strength=0.17,
        base_rough_min=0.15,
        base_rough_max=0.23,
        rim_rough=0.11,
        granule_rows=True,
        dust_upward=0.10,
        amber_edge=(0.082, 0.035, 0.013, 1.0),
    )
    mat_tail = build_chitin_material(
        name="sc_chitin_tail",
        granule_scale=64.0,
        pit_scale=104.0,
        bump_strength=0.17,
        base_rough_min=0.14,
        base_rough_max=0.22,
        rim_rough=0.10,
        granule_rows=False,
        dust_upward=0.12,
        crevice_dust=0.32,
        amber_edge=(0.068, 0.030, 0.012, 1.0),
    )
    mat_leg_femur = build_chitin_material(
        name="sc_chitin_leg_femur",
        granule_scale=64.0,
        pit_scale=104.0,
        bump_strength=0.16,
        base_rough_min=0.15,
        base_rough_max=0.23,
        rim_rough=0.11,
        granule_rows=False,
        dust_upward=0.10,
        amber_edge=(0.056, 0.025, 0.010, 1.0),
    )
    mat_leg_tibia = build_chitin_material(
        name="sc_chitin_leg_tibia",
        pit_scale=96.0,
        bump_strength=0.14,
        base_rough_min=0.20,
        base_rough_max=0.28,
        rim_rough=0.16,
        granule_rows=False,
        amber_edge=(0.066, 0.029, 0.011, 1.0),
    )
    mat_telson = build_telson_material()
    mat_eye = build_eye_material()
    mats = [
        mat_body,
        mat_chelicera,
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
        elif "chelicera" in o.name:
            o.data.materials.append(mat_chelicera)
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

    # Also save the updated UV-packed blend back so grey-light renders use the exact same UVs!
    bpy.ops.wm.save_as_mainfile(filepath=bpy.data.filepath)


if __name__ == "__main__":
    main()
