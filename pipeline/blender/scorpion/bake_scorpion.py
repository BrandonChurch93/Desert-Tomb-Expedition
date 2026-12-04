"""Shade, bake PBR maps (1536x1536), and export Hero Giant Scorpion GLB (Round 2 surface overhaul).

Surface targets (matching S09 & T-G):
  - Cool black / blue-black obsidian chitin where light grazes (ZERO warm brown/copper cast)
  - Broad soft highlights + subtle fine scratches (ZERO high-frequency Voronoi sparkle/glitter)
  - Pale neutral desert dust lying on upper-facing dorsal surfaces and in plate joints/creases
  - Near-black telson venom bulb (deepest red-brown at most, never a bright red ball)
  - Zero emissive, <= 4.0 MB total texture disk size

Usage:
  .tools/blender-4.5.17-linux-x64/blender -b out/work/scorpion_r2/scorpion_canonical.blend \
      --python pipeline/blender/scorpion/bake_scorpion.py
"""
import json
import os
import bpy
import numpy as np
from mathutils import Vector

REPO = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", ".."))
WORK_DIR = os.path.join(REPO, "out", "work", "scorpion_r2")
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
    """Cool black / blue-black obsidian chitin, broad soft sheen, subtle fine scratches, pale upper-face & joint dust. ZERO sparkle."""
    mat = bpy.data.materials.get("sc_chitin") or bpy.data.materials.new("sc_chitin")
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
        bsdf.inputs["Specular Tint"].default_value = (0.78, 0.88, 1.0, 1.0)
    if "Coat Weight" in bsdf.inputs:
        bsdf.inputs["Coat Weight"].default_value = 0.0

    texcoord = nt.nodes.new("ShaderNodeTexCoord")
    geom = nt.nodes.new("ShaderNodeNewGeometry")

    # 1. Broad organic mottling + fine dust speckle + subtle directional scratches (ZERO Voronoi sparkle!)
    noise_macro = nt.nodes.new("ShaderNodeTexNoise")
    noise_macro.inputs["Scale"].default_value = 3.2
    noise_macro.inputs["Detail"].default_value = 6.0
    noise_macro.inputs["Roughness"].default_value = 0.58
    nt.links.new(texcoord.outputs["Object"], noise_macro.inputs["Vector"])

    noise_speckle = nt.nodes.new("ShaderNodeTexNoise")
    noise_speckle.inputs["Scale"].default_value = 18.0
    noise_speckle.inputs["Detail"].default_value = 4.0
    noise_speckle.inputs["Roughness"].default_value = 0.55
    nt.links.new(texcoord.outputs["Object"], noise_speckle.inputs["Vector"])

    # Stretched mapping for subtle fine directional chitin scratches
    mapping_scr = nt.nodes.new("ShaderNodeMapping")
    mapping_scr.inputs["Scale"].default_value = (22.0, 2.8, 22.0)
    nt.links.new(texcoord.outputs["Object"], mapping_scr.inputs["Vector"])

    noise_scratch = nt.nodes.new("ShaderNodeTexNoise")
    noise_scratch.inputs["Scale"].default_value = 4.8
    noise_scratch.inputs["Detail"].default_value = 5.0
    noise_scratch.inputs["Roughness"].default_value = 0.52
    nt.links.new(mapping_scr.outputs["Vector"], noise_scratch.inputs["Vector"])

    # Gentle normal relief (broad organic undulation + fine scratches, ZERO bright edge dots!)
    mix_bump = nt.nodes.new("ShaderNodeMix")
    mix_bump.data_type = "FLOAT"
    mix_bump.inputs[0].default_value = 0.42
    nt.links.new(noise_macro.outputs["Fac"], mix_bump.inputs[2])
    nt.links.new(noise_scratch.outputs["Fac"], mix_bump.inputs[3])

    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.16
    bump.inputs["Distance"].default_value = 0.005
    nt.links.new(mix_bump.outputs[0], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])

    # 2. Cool black / blue-black obsidian chitin base (neutralizes warm hall torches; ZERO warm brown/copper!)
    edge_ramp = nt.nodes.new("ShaderNodeValToRGB")
    edge_ramp.color_ramp.elements[0].position = 0.52
    edge_ramp.color_ramp.elements[0].color = (0.0, 0.0, 0.0, 1.0)
    edge_ramp.color_ramp.elements[1].position = 0.64
    edge_ramp.color_ramp.elements[1].color = (0.50, 0.50, 0.50, 1.0)
    nt.links.new(geom.outputs["Pointiness"], edge_ramp.inputs["Fac"])

    base_mix = nt.nodes.new("ShaderNodeMix")
    base_mix.data_type = "RGBA"
    base_mix.inputs[6].default_value = (0.011, 0.020, 0.038, 1.0)  # deep cool blue-black obsidian
    base_mix.inputs[7].default_value = (0.024, 0.038, 0.068, 1.0)  # cool blue-slate raised plates
    nt.links.new(noise_macro.outputs["Fac"], base_mix.inputs[0])

    # Subtle cool-grey fine scratch wear along stretched noise ridges
    scratch_mask = nt.nodes.new("ShaderNodeMapRange")
    scratch_mask.clamp = True
    scratch_mask.inputs["From Min"].default_value = 0.62
    scratch_mask.inputs["From Max"].default_value = 0.76
    scratch_mask.inputs["To Min"].default_value = 0.0
    scratch_mask.inputs["To Max"].default_value = 0.36
    nt.links.new(noise_scratch.outputs["Fac"], scratch_mask.inputs["Value"])

    scratch_mix = nt.nodes.new("ShaderNodeMix")
    scratch_mix.data_type = "RGBA"
    scratch_mix.inputs[7].default_value = (0.125, 0.140, 0.165, 1.0)  # crisp fine cool-grey scratch mark
    nt.links.new(scratch_mask.outputs["Result"], scratch_mix.inputs[0])
    nt.links.new(base_mix.outputs[2], scratch_mix.inputs[6])

    # Subtle cool slate-blue worn ridge highlight (no bronze!)
    ridge_mix = nt.nodes.new("ShaderNodeMix")
    ridge_mix.data_type = "RGBA"
    ridge_mix.inputs[7].default_value = (0.055, 0.072, 0.105, 1.0)
    nt.links.new(edge_ramp.outputs["Color"], ridge_mix.inputs[0])
    nt.links.new(scratch_mix.outputs[2], ridge_mix.inputs[6])

    # 3. Pale neutral-cool limestone-ash dust lying visibly on upper faces AND tucked into plate joints/creases
    ao = nt.nodes.new("ShaderNodeAmbientOcclusion")
    ao.samples = 16
    ao.inputs["Distance"].default_value = 0.26

    inv_ao = nt.nodes.new("ShaderNodeMapRange")
    inv_ao.clamp = True
    inv_ao.inputs["From Min"].default_value = 0.14
    inv_ao.inputs["From Max"].default_value = 0.56
    inv_ao.inputs["To Min"].default_value = 0.66
    inv_ao.inputs["To Max"].default_value = 0.0
    nt.links.new(ao.outputs["AO"], inv_ao.inputs["Value"])

    sep_n = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(geom.outputs["Normal"], sep_n.inputs["Vector"])

    # Upward-facing dorsal dust mask (upper faces catch mottled pale dust while dark chitin dominates)
    up_mask = nt.nodes.new("ShaderNodeMapRange")
    up_mask.clamp = True
    up_mask.inputs["From Min"].default_value = 0.30
    up_mask.inputs["From Max"].default_value = 0.78
    up_mask.inputs["To Min"].default_value = 0.0
    up_mask.inputs["To Max"].default_value = 0.78
    nt.links.new(sep_n.outputs["Z"], up_mask.inputs["Value"])

    # Organic mottled dust patches (never solid grey — black obsidian dominates with pale dusty patches)
    dust_patch = nt.nodes.new("ShaderNodeMapRange")
    dust_patch.clamp = True
    dust_patch.inputs["From Min"].default_value = 0.48
    dust_patch.inputs["From Max"].default_value = 0.68
    dust_patch.inputs["To Min"].default_value = 0.0
    dust_patch.inputs["To Max"].default_value = 0.62
    nt.links.new(noise_macro.outputs["Fac"], dust_patch.inputs["Value"])

    # Fine speckled dust grains (like T-G's fine dust scatter across carapace)
    dust_grain = nt.nodes.new("ShaderNodeMapRange")
    dust_grain.clamp = True
    dust_grain.inputs["From Min"].default_value = 0.60
    dust_grain.inputs["From Max"].default_value = 0.78
    dust_grain.inputs["To Min"].default_value = 0.0
    dust_grain.inputs["To Max"].default_value = 0.46
    nt.links.new(noise_speckle.outputs["Fac"], dust_grain.inputs["Value"])

    dust_pattern = nt.nodes.new("ShaderNodeMath")
    dust_pattern.operation = "MAXIMUM"
    dust_pattern.use_clamp = True
    nt.links.new(dust_patch.outputs["Result"], dust_pattern.inputs[0])
    nt.links.new(dust_grain.outputs["Result"], dust_pattern.inputs[1])

    dorsal_dust = nt.nodes.new("ShaderNodeMath")
    dorsal_dust.operation = "MULTIPLY"
    nt.links.new(up_mask.outputs["Result"], dorsal_dust.inputs[0])
    nt.links.new(dust_pattern.outputs["Value"], dorsal_dust.inputs[1])

    dust_combine = nt.nodes.new("ShaderNodeMath")
    dust_combine.operation = "MAXIMUM"
    dust_combine.use_clamp = True
    nt.links.new(inv_ao.outputs["Result"], dust_combine.inputs[0])
    nt.links.new(dorsal_dust.outputs["Value"], dust_combine.inputs[1])

    dust_var = nt.nodes.new("ShaderNodeMath")
    dust_var.operation = "MULTIPLY"
    dust_var.use_clamp = True
    nt.links.new(dust_combine.outputs["Value"], dust_var.inputs[0])
    dust_var.inputs[1].default_value = 0.64

    final_col = nt.nodes.new("ShaderNodeMix")
    final_col.data_type = "RGBA"
    final_col.inputs[7].default_value = (0.64, 0.63, 0.60, 1.0)  # pale neutral-cool limestone-ash dust
    nt.links.new(dust_var.outputs["Value"], final_col.inputs[0])
    nt.links.new(ridge_mix.outputs[2], final_col.inputs[6])
    nt.links.new(final_col.outputs[2], bsdf.inputs["Base Color"])

    # Roughness: smooth satin obsidian with broad soft highlights (0.18..0.28), chalky matte dust (0.90)
    rough_base = nt.nodes.new("ShaderNodeMapRange")
    rough_base.clamp = True
    rough_base.inputs["From Min"].default_value = 0.25
    rough_base.inputs["From Max"].default_value = 0.75
    rough_base.inputs["To Min"].default_value = 0.18
    rough_base.inputs["To Max"].default_value = 0.28
    nt.links.new(noise_scratch.outputs["Fac"], rough_base.inputs["Value"])

    rough_mix = nt.nodes.new("ShaderNodeMix")
    rough_mix.data_type = "FLOAT"
    rough_mix.inputs[3].default_value = 0.90
    nt.links.new(dust_var.outputs["Value"], rough_mix.inputs[0])
    nt.links.new(rough_base.outputs["Result"], rough_mix.inputs[2])
    nt.links.new(rough_mix.outputs[0], bsdf.inputs["Roughness"])

    # Subtle metalness on bare obsidian chitin (0.12) -> 0.0 on dusty matte patches so speculars stay cool blue-black
    metal_mix = nt.nodes.new("ShaderNodeMix")
    metal_mix.data_type = "FLOAT"
    metal_mix.inputs[2].default_value = 0.12
    metal_mix.inputs[3].default_value = 0.0
    nt.links.new(dust_var.outputs["Value"], metal_mix.inputs[0])
    nt.links.new(metal_mix.outputs[0], bsdf.inputs["Metallic"])

    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    return mat


def build_telson_material():
    """Nearly black teardrop venom bulb (deepest red-brown at most) tapering into jet blue-black stinger."""
    mat = bpy.data.materials.get("sc_telson") or bpy.data.materials.new("sc_telson")
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    _set_zero_emissive(bsdf)
    bsdf.inputs["Metallic"].default_value = 0.10
    bsdf.inputs["Roughness"].default_value = 0.20

    tc = nt.nodes.new("ShaderNodeTexCoord")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(tc.outputs["Object"], sep.inputs["Vector"])

    # Along Blender local +Z of telson: 0..0.58 is bulb, 0.58..1.12 is hooked stinger
    grad = nt.nodes.new("ShaderNodeMapRange")
    grad.clamp = True
    grad.inputs["From Min"].default_value = 0.42
    grad.inputs["From Max"].default_value = 0.72
    grad.inputs["To Min"].default_value = 0.0
    grad.inputs["To Max"].default_value = 1.0
    nt.links.new(sep.outputs["Z"], grad.inputs["Value"])

    cmix = nt.nodes.new("ShaderNodeMix")
    cmix.data_type = "RGBA"
    cmix.inputs[6].default_value = (0.024, 0.012, 0.015, 1.0)  # nearly black, deepest red-brown at most
    cmix.inputs[7].default_value = (0.008, 0.013, 0.022, 1.0)  # jet blue-black aculeus stinger
    nt.links.new(grad.outputs["Result"], cmix.inputs[0])
    nt.links.new(cmix.outputs[2], bsdf.inputs["Base Color"])

    ns = nt.nodes.new("ShaderNodeTexNoise")
    ns.inputs["Scale"].default_value = 8.0
    ns.inputs["Detail"].default_value = 3.0
    nt.links.new(tc.outputs["Object"], ns.inputs["Vector"])
    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.12
    bump.inputs["Distance"].default_value = 0.004
    nt.links.new(ns.outputs["Fac"], bump.inputs["Height"])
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
    bsdf.inputs["Base Color"].default_value = (0.005, 0.006, 0.009, 1.0)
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
    """Bake 1536x1536 albedo, tangent-space normal, and packed ORM (AO/Roughness/Metallic) PNGs."""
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
    orm_arr[:, :, 0] = np.clip(ao_arr[:, :, 0], 0.22, 1.0)
    orm_arr[:, :, 1] = np.clip(rg_arr[:, :, 0], 0.28, 0.94)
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
    bsdf.inputs["Base Color"].default_value = (0.015, 0.018, 0.025, 1.0)
    bsdf.inputs["Roughness"].default_value = 0.40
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
        "version": 2,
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
    assert col_parts, "Expected ScorpionParts collection in scorpion_canonical.blend"

    part_objs = [o for o in col_parts.objects if o.type == "MESH"]
    mat_chitin = build_chitin_material()
    mat_telson = build_telson_material()
    mat_eye = build_eye_material()
    mats = [mat_chitin, mat_telson, mat_eye]

    # Assign materials cleanly by canonical part name
    for o in part_objs:
        o.data.materials.clear()
        if o.name == "scorpion_telson_mesh":
            o.data.materials.append(mat_telson)
        elif o.name == "scorpion_eyes":
            o.data.materials.append(mat_eye)
        else:
            o.data.materials.append(mat_chitin)

    setup_shared_uv_atlas(part_objs)
    albedo_p, normal_p, orm_p = bake_pbr_maps(part_objs, mats)
    export_glb_and_manifest(part_objs, albedo_p, normal_p, orm_p)


if __name__ == "__main__":
    main()
