"""True Cycles path-traced lightmap re-bake for Gallery of Kings (Area 7).

Bakes all 16 wall torches individually (zero fill, zero ambient, zero carried light),
each stored in its channel of pack_0.png..pack_3.png (2048x2048, packed4_pow4, range=12.0),
denoised per torch via Blender 4.5.17 LTS compositor OpenImageDenoise (HDR).

Run via:
  .tools/blender-4.5.17-linux-x64/blender -b --factory-startup --python \
      pipeline/blender/gallery/bake_gallery_lightmaps.py -- \
      --repo /home/user/workspace/Desert-Tomb-Expedition \
      --samples 96 --threads 4 --mode lit6|rest10|all
"""
import argparse
import json
import math
import os
import sys
import time

import bpy
import numpy as np
from mathutils import Euler, Vector



def load_rgba_u8(path, n):
    if not os.path.exists(path):
        return np.zeros((n, n, 4), dtype=np.uint8)
    img = bpy.data.images.load(path)
    img.colorspace_settings.name = "Non-Color"
    buf = np.empty(n * n * 4, dtype=np.float32)
    img.pixels.foreach_get(buf)
    arr = np.clip(np.round(buf.reshape(n, n, 4)[::-1, :, :] * 255.0), 0, 255).astype(np.uint8)
    bpy.data.images.remove(img)
    return arr


def save_rgba_u8(arr_u8, path):
    h, w, _ = arr_u8.shape
    img = bpy.data.images.new("_save_pack", w, h, alpha=True, float_buffer=False, is_data=True)
    img.colorspace_settings.name = "Non-Color"
    f = (arr_u8[::-1, :, :].astype(np.float32) / 255.0).ravel()
    img.pixels.foreach_set(f)
    img.filepath_raw = path
    img.file_format = "PNG"
    img.save()
    bpy.data.images.remove(img)


def parse_args():
    argv = sys.argv
    if "--" in argv:
        argv = argv[argv.index("--") + 1 :]
    else:
        argv = []
    ap = argparse.ArgumentParser()
    ap.add_argument("--repo", required=True)
    ap.add_argument("--samples", type=int, default=96)
    ap.add_argument("--threads", type=int, default=4)
    ap.add_argument("--size", type=int, default=2048)
    ap.add_argument("--mode", choices=("lit6", "rest10", "all"), default="all")
    ap.add_argument("--out-dir", default=None)
    return ap.parse_args(argv)


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def gltf_to_blender_pos(pos):
    # glTF is Y-up (x, y, z); Blender is Z-up (x, -z, y)
    return Vector((pos[0], -pos[2], pos[1]))


def load_glb_mesh(glb_path):
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=glb_path)
    added = [o for o in bpy.data.objects if o not in before]
    meshes = [o for o in added if o.type == "MESH"]
    if len(meshes) == 1:
        ob = meshes[0]
        bpy.context.view_layer.update()
        mat = ob.matrix_world.copy()
        ob.parent = None
        ob.matrix_world = mat
        bpy.ops.object.select_all(action="DESELECT")
        ob.select_set(True)
        bpy.context.view_layer.objects.active = ob
        bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
        for o in added:
            if o != ob:
                bpy.data.objects.remove(o, do_unlink=True)
        return ob
    bpy.ops.object.select_all(action="DESELECT")
    for m in meshes:
        m.select_set(True)
    bpy.context.view_layer.objects.active = meshes[0]
    bpy.ops.object.join()
    ob = bpy.context.view_layer.objects.active
    ob.parent = None
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    for o in added:
        if o in bpy.data.objects.values() and o != ob:
            bpy.data.objects.remove(o, do_unlink=True)
    return ob


def make_bake_material(name, albedo_path, target_img):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfDiffuse")
    if albedo_path and os.path.exists(albedo_path):
        tex = nt.nodes.new("ShaderNodeTexImage")
        img = bpy.data.images.load(albedo_path, check_existing=True)
        tex.image = img
        uv0 = nt.nodes.new("ShaderNodeUVMap")
        uv0.uv_map = "UVMap"
        nt.links.new(uv0.outputs["UV"], tex.inputs["Vector"])
        nt.links.new(tex.outputs["Color"], bsdf.inputs["Color"])
    else:
        bsdf.inputs["Color"].default_value = (0.35, 0.28, 0.18, 1.0)
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])

    bake_node = nt.nodes.new("ShaderNodeTexImage")
    bake_node.name = "BakeTarget"
    bake_node.image = target_img
    nt.nodes.active = bake_node
    return mat


def make_occluder_material(name, color=(0.55, 0.40, 0.14, 1.0)):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfDiffuse")
    bsdf.inputs["Color"].default_value = color
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    return mat


def set_opt(node, attr, sock, value):
    if hasattr(node, attr):
        try:
            setattr(node, attr, value)
            return
        except Exception:
            pass
    if sock in node.inputs:
        node.inputs[sock].default_value = value


def denoise_float_sheet(rgb_f32, threads, tmp_dir):
    """Run Blender 4.5.17 LTS compositor OpenImageDenoise (HDR) on a 2048x2048 float32 sheet."""
    h, w, _ = rgb_f32.shape
    src_exr = os.path.join(tmp_dir, "_dn_in.exr")
    dst_exr = os.path.join(tmp_dir, "_dn_out.exr")

    in_img = bpy.data.images.new("_dn_src", w, h, alpha=False, float_buffer=True, is_data=True)
    rgba = np.ones((h, w, 4), dtype=np.float32)
    rgba[:, :, :3] = rgb_f32[::-1, :, :]
    in_img.pixels.foreach_set(rgba.ravel())
    in_img.filepath_raw = src_exr
    in_img.file_format = "OPEN_EXR"
    in_img.save()
    bpy.data.images.remove(in_img)

    src = bpy.data.images.load(src_exr)
    src.colorspace_settings.name = "Non-Color"
    sc = bpy.data.scenes.new("_denoise_sc")
    sc.render.resolution_x = w
    sc.render.resolution_y = h
    sc.render.resolution_percentage = 100
    sc.render.threads_mode = "FIXED"
    sc.render.threads = threads
    cam = bpy.data.objects.new("_dn_cam", bpy.data.cameras.new("_dn_cam"))
    sc.collection.objects.link(cam)
    sc.camera = cam
    sc.use_nodes = True
    nt = sc.node_tree
    nt.nodes.clear()
    im = nt.nodes.new("CompositorNodeImage")
    im.image = src
    dn = nt.nodes.new("CompositorNodeDenoise")
    set_opt(dn, "use_hdr", "HDR", True)
    set_opt(dn, "prefilter", "Prefilter", "NONE")
    comp = nt.nodes.new("CompositorNodeComposite")
    nt.links.new(im.outputs["Image"], dn.inputs["Image"])
    nt.links.new(dn.outputs["Image"], comp.inputs["Image"])
    st = sc.render.image_settings
    st.file_format = "OPEN_EXR"
    st.color_mode = "RGB"
    st.color_depth = "32"
    st.exr_codec = "ZIP"
    sc.render.filepath = dst_exr
    sc.render.use_file_extension = False
    bpy.ops.render.render(write_still=True, scene=sc.name)

    out_img = bpy.data.images.load(dst_exr)
    buf = np.empty(w * h * 4, dtype=np.float32)
    out_img.pixels.foreach_get(buf)
    dn_rgb = buf.reshape(h, w, 4)[::-1, :, :3].copy()

    bpy.data.images.remove(out_img)
    bpy.data.images.remove(src)
    bpy.data.scenes.remove(sc)
    for p in (src_exr, dst_exr):
        if os.path.exists(p):
            os.remove(p)
    return np.maximum(dn_rgb, 0.0)


def main():
    args = parse_args()
    repo = args.repo
    arch_dir = os.path.join(repo, "public/assets/gallery/architecture")
    lm_dir = args.out_dir or os.path.join(arch_dir, "lightmaps")
    os.makedirs(lm_dir, exist_ok=True)
    tmp_dir = os.path.join(repo, "out/work/r29b_bake_tmp")
    os.makedirs(tmp_dir, exist_ok=True)

    placement = json.load(open(os.path.join(arch_dir, "placement.json")))
    lm_meta = json.load(open(os.path.join(arch_dir, "lightmaps/lightmaps.json")))

    clear_scene()
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    cy = scene.cycles
    cy.device = "CPU"
    cy.samples = args.samples
    cy.use_adaptive_sampling = False
    cy.seed = 2901
    cy.use_animated_seed = False
    cy.max_bounces = int(lm_meta.get("diffuseBounces", 8))
    cy.diffuse_bounces = int(lm_meta.get("diffuseBounces", 8))
    cy.glossy_bounces = 0
    cy.transmission_bounces = 0
    cy.volume_bounces = 0
    cy.transparent_max_bounces = 2
    cy.caustics_reflective = False
    cy.caustics_refractive = False
    cy.sample_clamp_direct = 0.0
    cy.sample_clamp_indirect = float(lm_meta.get("indirectClamp", 12.0))
    cy.use_denoising = False
    scene.render.threads_mode = "FIXED"
    scene.render.threads = args.threads

    # Strictly ZERO world / ambient / fill light
    world = bpy.data.worlds.new("ZeroWorld")
    scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    if bg:
        bg.inputs["Color"].default_value = (0.0, 0.0, 0.0, 1.0)
        bg.inputs["Strength"].default_value = 0.0

    N = args.size
    bake_img = bpy.data.images.new("BakeTargetImg", N, N, alpha=False, float_buffer=True, is_data=True)

    templates = {}
    part_mats = {}
    for pname, pdef in placement["parts"].items():
        if pdef.get("alpha"):
            continue
        glb_path = os.path.join(arch_dir, pdef["glb"])
        ob = load_glb_mesh(glb_path)
        ob.name = f"_tmpl_{pname}"
        templates[pname] = ob
        maps_of = pdef.get("mapsOf", pname)
        alb_path = os.path.join(arch_dir, "maps", f"{maps_of}_albedo.png")
        part_mats[pname] = make_bake_material(f"mat_{pname}", alb_path, bake_img)

    bake_objs = []
    plinth_positions = []
    for idx_p, pl in enumerate(placement["placements"]):
        pname = pl["part"]
        if pname not in templates:
            continue
        if pname in ("plinth", "plinth_broken"):
            plinth_positions.append((pl["id"], pl["position"]))
        src = templates[pname]
        mesh_copy = src.data.copy()
        ob = bpy.data.objects.new(f"inst_{idx_p:02d}_{pname}", mesh_copy)
        scene.collection.objects.link(ob)

        pos = pl.get("position", [0, 0, 0])
        ob.location = gltf_to_blender_pos(pos)
        rot_y = float(pl.get("turnYDeg", 0.0))
        ob.rotation_euler = Euler((0.0, 0.0, math.radians(rot_y)), "XYZ")
        sc = pl.get("scale", [1, 1, 1])
        if sc:
            ob.scale = (sc[0], sc[2], sc[1])

        uv_layers = mesh_copy.uv_layers
        if len(uv_layers) >= 2:
            uv0_layer = uv_layers[0]
            uv1_layer = uv_layers[1]
        else:
            uv0_layer = uv_layers[0]
            uv1_layer = uv_layers.new(name="Lightmap")
            for i in range(len(uv0_layer.data)):
                uv1_layer.data[i].uv = uv0_layer.data[i].uv
        uv0_layer.name = "UVMap"
        uv1_layer.name = "Lightmap"

        rect = pl["lightmapRect"]
        u0, v0, du, dv = rect
        for loop_uv in uv1_layer.data:
            u_in, v_in = loop_uv.uv[0], loop_uv.uv[1]
            loop_uv.uv = (u0 + u_in * du, v0 + v_in * dv)

        mesh_copy.materials.clear()
        mesh_copy.materials.append(part_mats[pname])
        bake_objs.append(ob)

    for ob in templates.values():
        bpy.data.objects.remove(ob, do_unlink=True)

    # Exclude torch & torch_holder bowls from HallBake so they never self-occlude their own flame!
    shadow_bake_objs = [ob for ob in bake_objs if not (ob.name.endswith("_torch") or ob.name.endswith("_torch_holder"))]
    for ob in bake_objs:
        if ob not in shadow_bake_objs:
            bpy.data.objects.remove(ob, do_unlink=True)
    bpy.ops.object.select_all(action="DESELECT")
    for ob in shadow_bake_objs:
        ob.select_set(True)
    bpy.context.view_layer.objects.active = shadow_bake_objs[0]
    bpy.ops.object.join()
    hall = bpy.context.view_layer.objects.active
    hall.name = "HallBake"
    hall.data.uv_layers.active = hall.data.uv_layers["Lightmap"]
    hall.data.uv_layers["Lightmap"].active_render = True

    occ_gold = make_occluder_material("occ_king_gold", (0.58, 0.42, 0.14, 1.0))
    occ_stone = make_occluder_material("occ_rubble_stone", (0.32, 0.25, 0.17, 1.0))
    king_files = [
        os.path.join(repo, "public/assets/gallery/bay1/king_left1.glb"),
        os.path.join(repo, "public/assets/gallery/kings/king2/king2.glb"),
        os.path.join(repo, "public/assets/gallery/kings/king3/king3.glb"),
        os.path.join(repo, "public/assets/gallery/kings/king4/king4.glb"),
        os.path.join(repo, "public/assets/gallery/kings/king5/king5.glb"),
        os.path.join(repo, "public/assets/gallery/kings/king6/king6.glb"),
        os.path.join(repo, "public/assets/gallery/kings/king7/king7.glb"),
        os.path.join(repo, "public/assets/gallery/kings/king8/king8.glb"),
    ]
    plinth_positions.sort(key=lambda x: (0 if x[1][0] < 0 else 1, -x[1][2]))
    for ki, (pid, ppos) in enumerate(plinth_positions[:8]):
        kpath = king_files[ki] if ki < len(king_files) else None
        if kpath and os.path.exists(kpath):
            kob = load_glb_mesh(kpath)
            kob.name = f"occ_king_{ki+1}"
            kob.location = gltf_to_blender_pos([ppos[0], -2.8, ppos[2]])
            kob.rotation_euler = Euler((0.0, 0.0, math.radians(90.0 if ppos[0] < 0 else -90.0)), "XYZ")
            kob.data.materials.clear()
            kob.data.materials.append(occ_gold)

    for ri, (rx, ry, rz, sx, sy, sz) in enumerate([
        (-2.60, -3.36, -82.25, 0.42, 0.28, 0.34),
        (-2.22, -3.40, -82.05, 0.36, 0.20, 0.28),
        (-2.85, -3.38, -81.75, 0.32, 0.22, 0.26),
        (-2.45, -3.42, -82.65, 0.30, 0.18, 0.24),
    ]):
        bpy.ops.mesh.primitive_cube_add(size=1.0, location=gltf_to_blender_pos([rx, ry, rz]))
        rob = bpy.context.active_object
        rob.name = f"occ_rubble_{ri}"
        rob.scale = (sx, sz, sy)
        rob.data.materials.clear()
        rob.data.materials.append(occ_stone)

    light_data = bpy.data.lights.new(name="TorchFire", type="POINT")
    light_data.energy = float(lm_meta.get("lightWatts", 500.0))
    light_data.color = (1.0, 1.0, 1.0)
    light_data.shadow_soft_size = 0.14
    light_obj = bpy.data.objects.new(name="TorchFire", object_data=light_data)
    scene.collection.objects.link(light_obj)

    packs = {}
    for sname in lm_meta["sheets"]:
        packs[sname] = load_rgba_u8(os.path.join(lm_dir, sname), N)

    lit6_ids = {"torch_left_2", "torch_left_3", "torch_left_4", "torch_right_2", "torch_right_3", "torch_right_4"}
    layers = lm_meta["layers"]
    if args.mode == "lit6":
        todo = [L for L in layers if L["id"] in lit6_ids]
    elif args.mode == "rest10":
        todo = [L for L in layers if L["id"] not in lit6_ids]
    else:
        todo = [L for L in layers if L["id"] in lit6_ids] + [L for L in layers if L["id"] not in lit6_ids]

    bpy.ops.object.select_all(action="DESELECT")
    hall.select_set(True)
    bpy.context.view_layer.objects.active = hall

    margin = max(2, N // 512)
    print(f"Starting Cycles bake: mode={args.mode}, count={len(todo)}, size={N}, samples={args.samples}, threads={args.threads}", flush=True)

    for L in todo:
        tid = L["id"]
        fpos = L["firePosition"]
        rng = float(L.get("range", 12.0))
        light_obj.location = gltf_to_blender_pos(fpos)

        t0 = time.perf_counter()
        bpy.ops.object.bake(
            type="DIFFUSE",
            pass_filter={"DIRECT", "INDIRECT"},
            margin=margin,
            margin_type="EXTEND",
            use_clear=True,
            target="IMAGE_TEXTURES",
        )
        t_bake = time.perf_counter() - t0

        buf = np.empty(N * N * 4, dtype=np.float32)
        bake_img.pixels.foreach_get(buf)
        rgb = buf.reshape(N, N, 4)[::-1, :, :3].copy()

        t1 = time.perf_counter()
        dn_rgb = denoise_float_sheet(rgb, args.threads, tmp_dir)
        t_dn = time.perf_counter() - t1

        irr = 0.2126 * dn_rgb[..., 0] + 0.7152 * dn_rgb[..., 1] + 0.0722 * dn_rgb[..., 2]
        irr = np.maximum(irr, 0.0)
        peak = float(irr.max())
        mean_val = float(irr.mean())
        lit_share = float((irr > 1e-4).mean())

        enc = np.clip(irr / rng, 0.0, 1.0) ** 0.25
        u8 = np.clip(np.round(enc * 255.0), 0, 255).astype(np.uint8)

        packs[L["file"]][..., int(L["channel"])] = u8
        L["mean"] = round(mean_val, 6)
        L["litShare"] = round(lit_share, 4)
        L["peakBeforeClip"] = round(peak, 3)
        L["bakeSeconds"] = round(t_bake + t_dn, 1)

        save_rgba_u8(packs[L["file"]], os.path.join(lm_dir, L["file"]))
        print(f"  BAKED {tid:15s} -> {L['file']}[{L['channel']}] | bake={t_bake:.1f}s dn={t_dn:.1f}s | mean={mean_val:.5f} peak={peak:.2f}", flush=True)

    lm_meta["cyclesSamples"] = args.samples
    lm_meta["denoiser"] = "OpenImageDenoise (Blender 4.5.17 LTS compositor HDR)"
    lm_meta["kingsInBake"] = "All 8 king GLBs (bay1/king_left1.glb + kings/king2..8.glb) + King 3 rubble + sculpted pillar.glb break-out"
    with open(os.path.join(lm_dir, "lightmaps.json"), "w") as f:
        json.dump(lm_meta, f, indent=2)
        f.write("\n")
    print("DONE bake mode:", args.mode, flush=True)


if __name__ == "__main__":
    main()
