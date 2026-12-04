"""Shade, beauty-render, bake PBR maps (1024x1024), and export Hero Giant Scorpion GLB.

Reads `out/work/scorpion/scorpion_build.blend` (pass on CLI):
  .tools/blender-4.5.17-linux-x64/blender -b out/work/scorpion/scorpion_build.blend \
      --python pipeline/blender/scorpion/bake_scorpion.py

Outputs:
  - out/work/scorpion/scorpion_beauty_3q_2720x1530.png (unmarked 2720x1530 beauty 3/4)
  - public/assets/creatures/scorpion/scorpion.glb
  - public/assets/creatures/scorpion/scorpion_albedo.png
  - public/assets/creatures/scorpion/scorpion_normal.png
  - public/assets/creatures/scorpion/scorpion_orm.png
  - public/assets/creatures/scorpion/manifest.json
"""
import json
import os
import bpy
import numpy as np
from mathutils import Vector

REPO = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", ".."))
WORK_DIR = os.path.join(REPO, "out", "work", "scorpion")
OUT_DIR = os.path.join(REPO, "public", "assets", "creatures", "scorpion")
TEX_SIZE = 1536


def _set_zero_emissive(bsdf):
    for name in ("Emission Strength", "Emission"):
        if name in bsdf.inputs:
            if name == "Emission Strength":
                bsdf.inputs[name].default_value = 0.0
            else:
                bsdf.inputs[name].default_value = (0.0, 0.0, 0.0, 1.0)


def build_chitin_material():
    """Obsidian-black/charcoal chitin with warm bronze edge wear, sand-caked crevices, and micro-granulation."""
    mat = bpy.data.materials.get("sc_chitin") or bpy.data.materials.new("sc_chitin")
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()

    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    _set_zero_emissive(bsdf)
    bsdf.inputs["Metallic"].default_value = 0.0
    if "Specular IOR Level" in bsdf.inputs:
        bsdf.inputs["Specular IOR Level"].default_value = 0.72
    if "Specular Tint" in bsdf.inputs:
        bsdf.inputs["Specular Tint"].default_value = (1.0, 0.76, 0.50, 1.0)
    if "Coat Weight" in bsdf.inputs:
        bsdf.inputs["Coat Weight"].default_value = 0.48
        bsdf.inputs["Coat Roughness"].default_value = 0.10

    texcoord = nt.nodes.new("ShaderNodeTexCoord")
    geom = nt.nodes.new("ShaderNodeNewGeometry")

    # 1. Micro-granulation (coarse chitin tubercles + fine pitting + wear striations)
    vor_coarse = nt.nodes.new("ShaderNodeTexVoronoi")
    vor_coarse.inputs["Scale"].default_value = 46.0
    nt.links.new(texcoord.outputs["Object"], vor_coarse.inputs["Vector"])

    vor_fine = nt.nodes.new("ShaderNodeTexVoronoi")
    vor_fine.inputs["Scale"].default_value = 115.0
    nt.links.new(texcoord.outputs["Object"], vor_fine.inputs["Vector"])

    noise_hi = nt.nodes.new("ShaderNodeTexNoise")
    noise_hi.inputs["Scale"].default_value = 26.0
    noise_hi.inputs["Detail"].default_value = 8.0
    noise_hi.inputs["Roughness"].default_value = 0.62
    nt.links.new(texcoord.outputs["Object"], noise_hi.inputs["Vector"])

    noise_macro = nt.nodes.new("ShaderNodeTexNoise")
    noise_macro.inputs["Scale"].default_value = 3.8
    noise_macro.inputs["Detail"].default_value = 6.0
    noise_macro.inputs["Roughness"].default_value = 0.65
    nt.links.new(texcoord.outputs["Object"], noise_macro.inputs["Vector"])

    # Layer coarse bumpy granules + fine pitting + organic scratches for rich tangent-space normals
    mix_vor = nt.nodes.new("ShaderNodeMix")
    mix_vor.data_type = "FLOAT"
    mix_vor.inputs[0].default_value = 0.35
    nt.links.new(vor_coarse.outputs["Distance"], mix_vor.inputs[2])
    nt.links.new(vor_fine.outputs["Distance"], mix_vor.inputs[3])

    mix_bump = nt.nodes.new("ShaderNodeMix")
    mix_bump.data_type = "FLOAT"
    mix_bump.inputs[0].default_value = 0.42
    nt.links.new(mix_vor.outputs[0], mix_bump.inputs[2])
    nt.links.new(noise_hi.outputs["Fac"], mix_bump.inputs[3])

    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.92
    bump.inputs["Distance"].default_value = 0.048
    nt.links.new(mix_bump.outputs[0], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])

    # 2. Deep cold obsidian-charcoal chitin + subtle gunmetal-umber ridge wear (S09, T-G, T-H)
    edge_ramp = nt.nodes.new("ShaderNodeValToRGB")
    edge_ramp.color_ramp.elements[0].position = 0.53
    edge_ramp.color_ramp.elements[0].color = (0.0, 0.0, 0.0, 1.0)
    edge_ramp.color_ramp.elements[1].position = 0.64
    edge_ramp.color_ramp.elements[1].color = (0.55, 0.55, 0.55, 1.0)
    nt.links.new(geom.outputs["Pointiness"], edge_ramp.inputs["Fac"])

    base_mix = nt.nodes.new("ShaderNodeMix")
    base_mix.data_type = "RGBA"
    base_mix.inputs[6].default_value = (0.018, 0.019, 0.022, 1.0)  # deep cold obsidian-black chitin
    base_mix.inputs[7].default_value = (0.036, 0.035, 0.038, 1.0)  # dark charcoal raised chitin plates
    nt.links.new(noise_macro.outputs["Fac"], base_mix.inputs[0])

    bronze_mix = nt.nodes.new("ShaderNodeMix")
    bronze_mix.data_type = "RGBA"
    bronze_mix.inputs[7].default_value = (0.075, 0.064, 0.052, 1.0)  # scuffed dark-slate/umber ridge wear
    nt.links.new(edge_ramp.outputs["Color"], bronze_mix.inputs[0])
    nt.links.new(base_mix.outputs[2], bronze_mix.inputs[6])

    # 3. High-contrast ochre/buff desert sand in plate crevices AND patchy dorsal flats (S09, T-G, T-H)
    ao = nt.nodes.new("ShaderNodeAmbientOcclusion")
    ao.samples = 16
    ao.inputs["Distance"].default_value = 0.16

    inv_ao = nt.nodes.new("ShaderNodeMapRange")
    inv_ao.clamp = True
    inv_ao.inputs["From Min"].default_value = 0.22
    inv_ao.inputs["From Max"].default_value = 0.68
    inv_ao.inputs["To Min"].default_value = 0.88
    inv_ao.inputs["To Max"].default_value = 0.0
    nt.links.new(ao.outputs["AO"], inv_ao.inputs["Value"])

    sep_n = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(geom.outputs["Normal"], sep_n.inputs["Vector"])

    # Upward-facing dorsal dust mask (carapace tergites & upper forearm flats, N.z > 0.48)
    up_mask = nt.nodes.new("ShaderNodeMapRange")
    up_mask.clamp = True
    up_mask.inputs["From Min"].default_value = 0.48
    up_mask.inputs["From Max"].default_value = 0.85
    up_mask.inputs["To Min"].default_value = 0.0
    up_mask.inputs["To Max"].default_value = 0.90
    nt.links.new(sep_n.outputs["Z"], up_mask.inputs["Value"])

    # High-contrast patchy noise so black chitin ridges poke starkly through dry sandy patches
    dust_patch = nt.nodes.new("ShaderNodeMapRange")
    dust_patch.clamp = True
    dust_patch.inputs["From Min"].default_value = 0.42
    dust_patch.inputs["From Max"].default_value = 0.62
    dust_patch.inputs["To Min"].default_value = 0.0
    dust_patch.inputs["To Max"].default_value = 1.0
    nt.links.new(noise_macro.outputs["Fac"], dust_patch.inputs["Value"])

    dorsal_dust = nt.nodes.new("ShaderNodeMath")
    dorsal_dust.operation = "MULTIPLY"
    nt.links.new(up_mask.outputs["Result"], dorsal_dust.inputs[0])
    nt.links.new(dust_patch.outputs["Result"], dorsal_dust.inputs[1])

    # Combine crevice sand (max) + patchy dorsal settled dust
    dust_combine = nt.nodes.new("ShaderNodeMath")
    dust_combine.operation = "MAXIMUM"
    dust_combine.use_clamp = True
    nt.links.new(inv_ao.outputs["Result"], dust_combine.inputs[0])
    nt.links.new(dorsal_dust.outputs["Value"], dust_combine.inputs[1])

    dust_var = nt.nodes.new("ShaderNodeMath")
    dust_var.operation = "MULTIPLY"
    dust_var.use_clamp = True
    nt.links.new(dust_combine.outputs["Value"], dust_var.inputs[0])
    dust_var.inputs[1].default_value = 0.95

    final_col = nt.nodes.new("ShaderNodeMix")
    final_col.data_type = "RGBA"
    final_col.inputs[7].default_value = (0.56, 0.45, 0.31, 1.0)  # dry pale-ochre desert tomb dust
    nt.links.new(dust_var.outputs["Value"], final_col.inputs[0])
    nt.links.new(bronze_mix.outputs[2], final_col.inputs[6])
    nt.links.new(final_col.outputs[2], bsdf.inputs["Base Color"])

    # Roughness: glossy obsidian dorsal armor (0.18..0.32), matte dry sand crevices/patches (0.90)
    rough_base = nt.nodes.new("ShaderNodeMapRange")
    rough_base.inputs["From Min"].default_value = 0.25
    rough_base.inputs["From Max"].default_value = 0.75
    rough_base.inputs["To Min"].default_value = 0.18
    rough_base.inputs["To Max"].default_value = 0.32
    nt.links.new(noise_hi.outputs["Fac"], rough_base.inputs["Value"])

    rough_mix = nt.nodes.new("ShaderNodeMix")
    rough_mix.data_type = "FLOAT"
    rough_mix.inputs[3].default_value = 0.90
    nt.links.new(dust_var.outputs["Value"], rough_mix.inputs[0])
    nt.links.new(rough_base.outputs["Result"], rough_mix.inputs[2])
    nt.links.new(rough_mix.outputs[0], bsdf.inputs["Roughness"])

    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    return mat


def build_membrane_material():
    """Pale warm dusty grey-tan flexible intersegmental joint membrane (matches T-H & kit/sheets/scorpion.md)."""
    mat = bpy.data.materials.get("sc_membrane") or bpy.data.materials.new("sc_membrane")
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    _set_zero_emissive(bsdf)
    bsdf.inputs["Base Color"].default_value = (0.22, 0.18, 0.135, 1.0)
    bsdf.inputs["Roughness"].default_value = 0.80
    bsdf.inputs["Metallic"].default_value = 0.0

    tc = nt.nodes.new("ShaderNodeTexCoord")
    ns = nt.nodes.new("ShaderNodeTexNoise")
    ns.inputs["Scale"].default_value = 32.0
    ns.inputs["Detail"].default_value = 6.0
    nt.links.new(tc.outputs["Object"], ns.inputs["Vector"])
    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.22
    bump.inputs["Distance"].default_value = 0.005
    nt.links.new(ns.outputs["Fac"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])

    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    return mat


def build_telson_material():
    """Deep mahogany/oxblood-amber venom vesicle tapering into glossy black stinger (matches T-G, T-H, S09)."""
    mat = bpy.data.materials.get("sc_telson") or bpy.data.materials.new("sc_telson")
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    _set_zero_emissive(bsdf)
    bsdf.inputs["Metallic"].default_value = 0.08
    bsdf.inputs["Roughness"].default_value = 0.15
    if "Coat Weight" in bsdf.inputs:
        bsdf.inputs["Coat Weight"].default_value = 0.55
        bsdf.inputs["Coat Roughness"].default_value = 0.08

    tc = nt.nodes.new("ShaderNodeTexCoord")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(tc.outputs["Object"], sep.inputs["Vector"])

    # In Blender local coords for telson, +Z is along the venom bulb toward the stinger tip (0..0.615)
    grad = nt.nodes.new("ShaderNodeMapRange")
    grad.inputs["From Min"].default_value = 0.28
    grad.inputs["From Max"].default_value = 0.50
    grad.inputs["To Min"].default_value = 0.0
    grad.inputs["To Max"].default_value = 1.0
    nt.links.new(sep.outputs["Z"], grad.inputs["Value"])

    cmix = nt.nodes.new("ShaderNodeMix")
    cmix.data_type = "RGBA"
    cmix.inputs[6].default_value = (0.24, 0.048, 0.026, 1.0)  # deep glossy mahogany / oxblood venom vesicle
    cmix.inputs[7].default_value = (0.014, 0.010, 0.009, 1.0)  # jet-black glossy aculeus tip
    nt.links.new(grad.outputs["Result"], cmix.inputs[0])
    nt.links.new(cmix.outputs[2], bsdf.inputs["Base Color"])

    vor = nt.nodes.new("ShaderNodeTexVoronoi")
    vor.inputs["Scale"].default_value = 55.0
    nt.links.new(tc.outputs["Object"], vor.inputs["Vector"])
    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.20
    bump.inputs["Distance"].default_value = 0.005
    nt.links.new(vor.outputs["Distance"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])

    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    return mat


def build_claw_tip_material():
    """Dark mahogany-obsidian worn pincer tips, crushing teeth, and tarsal claws."""
    mat = bpy.data.materials.get("sc_claw_tip") or bpy.data.materials.new("sc_claw_tip")
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    _set_zero_emissive(bsdf)
    bsdf.inputs["Base Color"].default_value = (0.028, 0.012, 0.007, 1.0)
    bsdf.inputs["Roughness"].default_value = 0.16
    bsdf.inputs["Metallic"].default_value = 0.12
    if "Coat Weight" in bsdf.inputs:
        bsdf.inputs["Coat Weight"].default_value = 0.45
        bsdf.inputs["Coat Roughness"].default_value = 0.09
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    return mat


def build_eye_material():
    """Ultra-glossy jet-black ocelli beads (zero emissive)."""
    mat = bpy.data.materials.get("sc_eye") or bpy.data.materials.new("sc_eye")
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    _set_zero_emissive(bsdf)
    bsdf.inputs["Base Color"].default_value = (0.004, 0.004, 0.005, 1.0)
    bsdf.inputs["Roughness"].default_value = 0.04
    bsdf.inputs["Metallic"].default_value = 0.02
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


def render_beauty_3q(col_parts, col_preview):
    """Render unmarked 2720x1530 Cycles beauty 3/4 still with warm torch key + cool tomb fill on flagstones."""
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = 48
    scene.cycles.use_denoising = True
    scene.render.resolution_x = 2720
    scene.render.resolution_y = 1530
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "PNG"
    scene.view_layers[0].material_override = None

    col_parts.hide_render = True
    col_preview.hide_render = False

    if not scene.world:
        scene.world = bpy.data.worlds.new("BeautyWorld")
    scene.world.use_nodes = True
    bg = scene.world.node_tree.nodes.get("Background")
    if bg:
        bg.inputs["Color"].default_value = (0.015, 0.018, 0.025, 1.0)
        bg.inputs["Strength"].default_value = 0.85

    col_studio = bpy.data.collections.new("BeautyStudio")
    scene.collection.children.link(col_studio)

    # Dark sandy tomb limestone floor
    bpy.ops.mesh.primitive_plane_add(size=22.0, location=(0.0, 0.0, 0.0))
    floor = bpy.context.active_object
    for c in list(floor.users_collection):
        c.objects.unlink(floor)
    col_studio.objects.link(floor)
    fmat = bpy.data.materials.new("TombFloor")
    fmat.use_nodes = True
    fnt = fmat.node_tree
    fbsdf = fnt.nodes.get("Principled BSDF")
    tc = fnt.nodes.new("ShaderNodeTexCoord")
    ns = fnt.nodes.new("ShaderNodeTexNoise")
    ns.inputs["Scale"].default_value = 3.2
    ns.inputs["Detail"].default_value = 8.0
    fnt.links.new(tc.outputs["Object"], ns.inputs["Vector"])
    cm = fnt.nodes.new("ShaderNodeMix")
    cm.data_type = "RGBA"
    cm.inputs[6].default_value = (0.065, 0.055, 0.042, 1.0)
    cm.inputs[7].default_value = (0.145, 0.118, 0.082, 1.0)
    fnt.links.new(ns.outputs["Fac"], cm.inputs[0])
    fnt.links.new(cm.outputs[2], fbsdf.inputs["Base Color"])
    fbsdf.inputs["Roughness"].default_value = 0.86
    floor.data.materials.append(fmat)

    def add_area(name, loc, target, energy, size, color):
        ld = bpy.data.lights.new(name, type="AREA")
        ld.energy = energy
        ld.size = size
        ld.color = color
        lo = bpy.data.objects.new(name, ld)
        col_studio.objects.link(lo)
        lo.location = Vector(loc)
        lo.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()

    target = Vector((0.0, -0.35, 1.05))
    # Warm torchlight side key (matches T-G / T-H / S09 fiery orange specular streaks on glossy obsidian!)
    add_area("torch_key", (4.6, -5.2, 3.6), target, 2600.0, 1.6, (1.0, 0.64, 0.30))
    # Cool tomb ambient bounce from opposite side
    add_area("tomb_fill", (-5.4, -3.5, 3.0), target, 520.0, 3.2, (0.52, 0.66, 0.90))
    # Crisp warm-amber rim light to carve the arched tail, telson & serrated pincer silhouette
    add_area("torch_rim", (-2.2, 5.2, 4.4), target, 1500.0, 2.0, (1.0, 0.72, 0.40))

    cam_d = bpy.data.cameras.new("BeautyCam3Q")
    cam_d.lens = 38.0
    cam_o = bpy.data.objects.new("BeautyCam3Q", cam_d)
    col_studio.objects.link(cam_o)
    cam_o.location = Vector((4.25, -7.15, 2.45))
    cam_o.rotation_euler = (target - cam_o.location).to_track_quat("-Z", "Y").to_euler()
    scene.camera = cam_o

    os.makedirs(WORK_DIR, exist_ok=True)
    out_p = os.path.join(WORK_DIR, "scorpion_beauty_3q_2720x1530.png")
    scene.render.filepath = out_p
    bpy.ops.render.render(write_still=True)
    print(f"[scorpion-bake] Rendered {out_p}")

    # Clean up beauty studio
    for o in list(col_studio.objects):
        bpy.data.objects.remove(o, do_unlink=True)
    bpy.data.collections.remove(col_studio)
    col_parts.hide_render = False
    col_preview.hide_render = True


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
    """Bake 1024x1024 albedo, tangent-space normal, and packed ORM (AO/Roughness/Metallic) PNGs."""
    os.makedirs(OUT_DIR, exist_ok=True)
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = 16
    scene.cycles.use_denoising = False
    scene.render.bake.margin = 8
    scene.render.bake.use_clear = True

    # Isolate each canonical part onto a non-overlapping 6 m grid during baking so
    # ShaderNodeAmbientOcclusion and AO bake compute clean self-occlusion instead of
    # cross-occluding all 20 parts stacked at (0, 0, 0). Object-space UVs/coords stay identical.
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

    # 4. AO
    img_ao = new_img("scorpion_ao_tmp", "Non-Color")
    t_nodes = _add_bake_target_to_all_mats(img_ao, mats)
    bpy.ops.object.bake(type="AO")
    _remove_bake_targets(t_nodes)

    # Restore all canonical part transforms to (0, 0, 0) before GLB export
    for o in part_objs:
        o.location = saved_locs[o.name]
    bpy.context.view_layer.update()

    # Pack ORM: R = AO, G = Roughness, B = Metallic (0.0 pure dielectric chitin)
    ao_arr = np.array(img_ao.pixels[:], dtype=np.float32).reshape((TEX_SIZE, TEX_SIZE, 4))
    rg_arr = np.array(img_rough.pixels[:], dtype=np.float32).reshape((TEX_SIZE, TEX_SIZE, 4))
    orm_arr = np.ones((TEX_SIZE, TEX_SIZE, 4), dtype=np.float32)
    orm_arr[:, :, 0] = np.clip(ao_arr[:, :, 0], 0.18, 1.0)
    orm_arr[:, :, 1] = np.clip(rg_arr[:, :, 0], 0.08, 0.94)
    orm_arr[:, :, 2] = 0.0

    img_orm = new_img("scorpion_orm", "Non-Color")
    img_orm.pixels.foreach_set(orm_arr.ravel())
    orm_p = os.path.join(OUT_DIR, "scorpion_orm.png")
    img_orm.filepath_raw = orm_p
    img_orm.file_format = "PNG"
    img_orm.save()
    print(f"[scorpion-bake] Saved {orm_p}")

    return albedo_p, normal_p, orm_p


def export_glb_and_manifest(part_objs, albedo_p, normal_p, orm_p):
    """Assign single clean baked PBR material and export canonical origin-aligned parts to scorpion.glb."""
    mat = bpy.data.materials.new("ScorpionHeroPBR")
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    _set_zero_emissive(bsdf)
    bsdf.inputs["Base Color"].default_value = (0.03, 0.03, 0.03, 1.0)
    bsdf.inputs["Roughness"].default_value = 0.28
    bsdf.inputs["Metallic"].default_value = 0.05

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
        "version": 1,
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
    print(f"[scorpion-bake] Exported {glb_p} ({glb_bytes / 1024:.1f} KB), textures={tex_bytes / (1024 * 1024):.2f} MB, instanced_tris={instanced_tris}")


def main():
    col_parts = bpy.data.collections.get("ScorpionParts")
    col_preview = bpy.data.collections.get("ScorpionPreview")
    assert col_parts and col_preview, "Expected ScorpionParts and ScorpionPreview collections in scorpion_build.blend"

    part_objs = [o for o in col_parts.objects if o.type == "MESH"]
    mats = [
        build_chitin_material(),
        build_membrane_material(),
        build_telson_material(),
        build_claw_tip_material(),
        build_eye_material(),
    ]

    setup_shared_uv_atlas(part_objs)
    if os.environ.get("SCORPION_RENDER_BEAUTY") == "1":
        render_beauty_3q(col_parts, col_preview)
    albedo_p, normal_p, orm_p = bake_pbr_maps(part_objs, mats)
    export_glb_and_manifest(part_objs, albedo_p, normal_p, orm_p)


if __name__ == "__main__":
    main()
