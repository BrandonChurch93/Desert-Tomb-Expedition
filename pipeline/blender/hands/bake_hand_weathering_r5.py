"""
Round 5 weathered skin + dust-in-folds + sculpted AO/cavity map enhancement for `public/assets/hands/hands_{albedo,orm}.png`.
Backs up original maps to `out/work/hands_r5/maps_backup/`, bakes true 2048x2048 AO & Pointiness/Cavity from the sculpted
Round 5 `hand_left.glb` mesh in Blender Cycles, and composites:
  - Natural sun-weathered explorer skin tone (de-oranged so under #ffae54 firelight it reads as natural human skin)
  - Dry pale desert limestone dust & crease grime settled into knuckle creases, inter-finger folds, and tendon valleys
  - Readable knuckle/tendon/nail contrast & updated ORM (true sculpted AO + dusty-fold roughness)

Run:
  .tools/blender-4.5.17-linux-x64/blender -b --factory-startup --python pipeline/blender/hands/bake_hand_weathering_r5.py
"""
import os
import shutil
import bpy
import numpy as np

REPO_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", ".."))
HANDS_DIR = os.path.join(REPO_ROOT, "public", "assets", "hands")
BACKUP_DIR = os.path.join(REPO_ROOT, "out", "work", "hands_r5", "maps_backup")
WORK_DIR = os.path.join(REPO_ROOT, "out", "work", "hands_r5")


def bake_ao_and_pointiness(size: int = 2048):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=os.path.join(HANDS_DIR, "hand_left.glb"))

    # Keep only the skin mesh (remove cuff meshes so they don't occlude forearm UV islands)
    skin_obj = None
    for obj in list(bpy.context.scene.objects):
        if obj.type == "MESH":
            if "cuff" in obj.name.lower() or len(obj.data.vertices) < 1000:
                bpy.data.objects.remove(obj, do_unlink=True)
            else:
                skin_obj = obj
    assert skin_obj is not None, "Could not find sculpted hand skin mesh"
    skin_obj.modifiers.clear()
    skin_obj.parent = None
    skin_obj.hide_viewport = False
    skin_obj.hide_render = False
    skin_obj.hide_set(False)
    if skin_obj.name not in bpy.context.scene.collection.objects:
        bpy.context.scene.collection.objects.link(skin_obj)
    bpy.context.view_layer.update()

    bpy.context.scene.render.engine = "CYCLES"
    bpy.context.scene.cycles.device = "CPU"
    bpy.context.scene.cycles.samples = 24
    bpy.context.scene.cycles.use_denoising = False
    bpy.context.scene.render.bake.margin = 16

    mat = bpy.data.materials.new("bake_mat")
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()

    out_node = nt.nodes.new("ShaderNodeOutputMaterial")
    emit_node = nt.nodes.new("ShaderNodeEmission")
    geom_node = nt.nodes.new("ShaderNodeNewGeometry")
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.44
    ramp.color_ramp.elements[0].color = (0.0, 0.0, 0.0, 1.0)
    ramp.color_ramp.elements[1].position = 0.56
    ramp.color_ramp.elements[1].color = (1.0, 1.0, 1.0, 1.0)
    nt.links.new(geom_node.outputs["Pointiness"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], emit_node.inputs["Color"])
    nt.links.new(emit_node.outputs["Emission"], out_node.inputs["Surface"])

    skin_obj.data.materials.clear()
    skin_obj.data.materials.append(mat)

    bpy.ops.object.select_all(action="DESELECT")
    skin_obj.select_set(True)
    bpy.context.view_layer.objects.active = skin_obj

    # 1. Bake Pointiness / Cavity
    img_cav = bpy.data.images.new("_bake_cavity", width=size, height=size, alpha=False)
    img_cav.colorspace_settings.name = "Non-Color"
    tex_node = nt.nodes.new("ShaderNodeTexImage")
    tex_node.image = img_cav
    nt.nodes.active = tex_node

    bpy.ops.object.bake(type="EMIT")
    cav_arr = np.array(img_cav.pixels[:], dtype=np.float32).reshape((size, size, 4))[:, :, 0]
    cav_arr = np.flipud(cav_arr)  # Blender pixels are bottom-to-top, PNG is top-to-bottom

    # 2. Bake Local Crevice Ambient Occlusion via ShaderNodeAmbientOcclusion -> EMIT (independent of World!)
    ao_node = nt.nodes.new("ShaderNodeAmbientOcclusion")
    ao_node.samples = 16
    ao_node.inputs["Distance"].default_value = 0.035
    nt.links.new(ao_node.outputs["AO"], emit_node.inputs["Color"])

    img_ao = bpy.data.images.new("_bake_ao", width=size, height=size, alpha=False)
    img_ao.colorspace_settings.name = "Non-Color"
    tex_node.image = img_ao
    nt.nodes.active = tex_node

    bpy.ops.object.bake(type="EMIT")
    ao_arr = np.array(img_ao.pixels[:], dtype=np.float32).reshape((size, size, 4))[:, :, 0]
    ao_arr = np.flipud(ao_arr)

    return ao_arr, cav_arr


def composite_maps(ao_arr: np.ndarray, cav_arr: np.ndarray):
    os.makedirs(BACKUP_DIR, exist_ok=True)
    for fname in ("hands_albedo.png", "hands_normal.png", "hands_orm.png"):
        src = os.path.join(HANDS_DIR, fname)
        bak = os.path.join(BACKUP_DIR, fname)
        if not os.path.exists(bak):
            shutil.copy2(src, bak)

    # Load backed-up maps via Blender image loader (no external PIL dependency required inside Blender Python)
    def load_png(path: str) -> np.ndarray:
        im = bpy.data.images.load(path, check_existing=False)
        w, h = im.size
        arr = np.array(im.pixels[:], dtype=np.float32).reshape((h, w, 4))
        bpy.data.images.remove(im)
        return np.flipud(arr)

    def save_png(path: str, arr_rgb_or_rgba: np.ndarray, is_srgb: bool):
        h, w = arr_rgb_or_rgba.shape[:2]
        if arr_rgb_or_rgba.shape[2] == 3:
            rgba = np.ones((h, w, 4), dtype=np.float32)
            rgba[:, :, :3] = arr_rgb_or_rgba
        else:
            rgba = arr_rgb_or_rgba
        rgba = np.clip(rgba, 0.0, 1.0)
        rgba_bl = np.flipud(rgba)
        im = bpy.data.images.new("_save_tmp", width=w, height=h, alpha=False)
        im.colorspace_settings.name = "sRGB" if is_srgb else "Non-Color"
        im.pixels.foreach_set(rgba_bl.ravel())
        im.filepath_raw = path
        im.file_format = "PNG"
        im.save()
        bpy.data.images.remove(im)

    albedo = load_png(os.path.join(BACKUP_DIR, "hands_albedo.png"))[:, :, :3]
    orm = load_png(os.path.join(BACKUP_DIR, "hands_orm.png"))[:, :, :3]

    # Mask valid UV texels (non-black background)
    lum = albedo[:, :, 0] * 0.299 + albedo[:, :, 1] * 0.587 + albedo[:, :, 2] * 0.114
    valid = np.clip((lum - 0.02) / 0.04, 0.0, 1.0)

    # 1. De-orange & weather the base skin tone:
    # Pull back warm orange chroma ~28% and shift slightly olive-neutral so under #ffae54 firelight it reads as natural weathered skin
    desat = np.stack([lum, lum, lum], axis=-1)
    skin = albedo * 0.72 + desat * 0.28
    # Subtle cool-olive balance (reduces red excess, lifts green/blue slightly)
    skin[:, :, 0] *= 0.94
    skin[:, :, 1] *= 1.01
    skin[:, :, 2] *= 1.12

    # 2. Sculpted knuckle/tendon peaks vs deep crease troughs from baked cavity & AO
    # cavity ~0.5 is flat; <0.45 is deep crease/fold; >0.55 is knuckle dome/tendon crest
    crease = np.clip((0.48 - cav_arr) / 0.22, 0.0, 1.0)
    ridge = np.clip((cav_arr - 0.52) / 0.22, 0.0, 1.0)
    deep_fold = np.clip((0.78 - ao_arr) / 0.38, 0.0, 1.0)

    # Darken very bottom of creases & folds (natural weathered skin grime + crease definition)
    grime_w = np.clip(crease * 0.55 + deep_fold * 0.40, 0.0, 0.65)
    skin *= (1.0 - 0.34 * grime_w)[:, :, None]

    # Deposit fine pale dry desert limestone dust along recessed fold rims & knuckle wrinkles
    # (peaks in medium-deep creases & inter-finger folds so dust in folds reads clearly at hands.test!)
    h, w = ao_arr.shape
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    dust_noise = (
        0.50
        + 0.25 * np.sin(xx * 0.055 + yy * 0.031)
        + 0.15 * np.cos(xx * 0.14 - yy * 0.11)
        + 0.10 * np.sin((xx + yy) * 0.27)
    )
    dust_mask = np.clip((crease * 0.75 + deep_fold * 0.55) * (0.55 + 0.65 * dust_noise), 0.0, 0.52) * valid
    dust_col = np.array([0.52, 0.47, 0.39], dtype=np.float32)  # pale dry desert limestone dust
    skin = skin * (1.0 - dust_mask[:, :, None]) + dust_col[None, None, :] * dust_mask[:, :, None]

    # Gently lighten weathered knuckle domes & extensor tendon crests so hand anatomy pops in firelight
    skin *= (1.0 + 0.14 * ridge)[:, :, None]

    out_albedo = albedo * (1.0 - valid[:, :, None]) + np.clip(skin, 0.0, 1.0) * valid[:, :, None]

    # 3. Update ORM: blend true sculpted AO into R, increase roughness slightly in dusty creases in G
    out_orm = orm.copy()
    out_orm[:, :, 0] = np.clip(orm[:, :, 0] * 0.35 + ao_arr * 0.65, 0.15, 1.0)
    out_orm[:, :, 1] = np.clip(orm[:, :, 1] + dust_mask * 0.14 - ridge * 0.04, 0.38, 0.96)

    save_png(os.path.join(HANDS_DIR, "hands_albedo.png"), out_albedo, is_srgb=True)
    save_png(os.path.join(HANDS_DIR, "hands_orm.png"), out_orm, is_srgb=False)
    print(
        f"[bake_hand_weathering_r5] updated hands_albedo.png (mean={out_albedo.mean(axis=(0,1)).round(3)}) "
        f"& hands_orm.png (ao_mean={out_orm[:,:,0].mean():.3f}, rough_mean={out_orm[:,:,1].mean():.3f})"
    )


if __name__ == "__main__":
    ao, cav = bake_ao_and_pointiness(2048)
    composite_maps(ao, cav)
