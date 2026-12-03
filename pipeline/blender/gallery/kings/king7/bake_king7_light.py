"""King 7 (gallery of kings, right 1), in work: the fire light of his place, baked onto his second UV set.

The bay's way (the lead's decision, Dec 3, 2026). Taken from the first bay's
`pipeline/blender/look/bake_bay1_lightmap.py` and copied here, since that file is not to be edited:
  - the light: a point light, colour (1.0, 0.50, 0.15), 260 W, soft size 0.11, 0.08 m above the flame point;
  - Cycles on the CPU, black world, 64 samples, no adaptive sampling, indirect clamp 1.0, 4 bounces
    (4 diffuse, 0 glossy), denoised; the DIFFUSE pass, direct and indirect, without colour;
  - the packing: 8-bit RGBA PNG, RGBM power 4, unassociated alpha, top row first, with a JSON beside it.

What is this king's own:
  - one layer a fire, for the two torches nearest to his plinth among the six the look view lights
    (pillars 2 to 4 on both sides): right 2 and left 2. Their flame points are read from world/layout.json.
  - blockers: the layout's floor, walls, pillars, beams, ceiling and plinths of Area 7, as plain boxes
    and cylinders of one sandstone colour. No other king and no torch holder stands in this first bake.
  - the king takes his own baked albedo for the light he throws back on himself.

Writes public/assets/gallery/kings/king7/king7_fires_right2.png/.json and king7_fires_left2.png/.json,
and adds them to manifest.json.

Run after bake_king7.py:
  .tools/blender-4.5.17-linux-x64/blender -b out/work/king7/king7_baked.blend --python pipeline/blender/gallery/kings/king7/bake_king7_light.py
"""
import hashlib
import json
import math
import os
import sys
import time

import bpy
import numpy as np
import OpenImageIO as oiio

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.abspath(os.path.join(HERE, "..", "..")))
from common import REPO_ROOT, load_gallery_layout, three_to_blender  # noqa: E402

PUB = os.path.join(REPO_ROOT, "public", "assets", "gallery", "kings", "king7")
RES = 1024
RGBM_POWER = 4
SAMPLES = int(os.environ.get("K7_LIGHT_SAMPLES", "64"))
# (layer id, the fire's name in world/layout.json, its index in the area's fires = the torch's index in the world)
LAYERS = (("right2", "Wall torch on pillar, right 2"), ("left2", "Wall torch on pillar, left 2"))
BLOCKER_KINDS = ("floor", "wall", "pillar", "ceiling", "plinth")
BLOCKER_COLOUR = (0.46, 0.37, 0.27)  # plain sandstone, for the bounce


def sha256_file(path):
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(65536), b""):
            h.update(chunk)
    return h.hexdigest()


def write_rgbm_pow4_png(rgb_top_first, filepath):
    """As the first bay packs it: float RGB, top row first, to RGBM power 4, 8-bit RGBA, unassociated alpha."""
    rgb = np.maximum(np.ascontiguousarray(rgb_top_first, dtype=np.float32), 0.0)
    peak = float(rgb.max())
    if peak <= 0.0:
        raise RuntimeError("the baked light is black all over")
    m = np.clip(rgb.max(axis=2).astype(np.float64) / peak, 0.0, 1.0)
    a8 = np.clip(np.ceil(m ** (1.0 / RGBM_POWER) * 255.0 - 1e-9), 1, 255)
    scale = (a8 / 255.0) ** RGBM_POWER * peak
    c8 = np.clip(np.rint(rgb / scale[..., None] * 255.0), 0, 255)
    rgba = np.concatenate([c8, a8[..., None]], axis=2).astype(np.uint8)
    h, w, c = rgba.shape
    spec = oiio.ImageSpec(w, h, c, "uint8")
    spec.attribute("oiio:UnassociatedAlpha", 1)
    spec.attribute("png:compressionLevel", 9)
    spec.attribute("oiio:ColorSpace", "linear")
    out = oiio.ImageOutput.create(filepath)
    if out is None or not out.open(filepath, spec):
        raise RuntimeError(oiio.geterror())
    ok = out.write_image(rgba)
    out.close()
    if not ok:
        raise RuntimeError(f"could not write {filepath}")
    cfg = oiio.ImageSpec()
    cfg.attribute("oiio:UnassociatedAlpha", 1)
    inp = oiio.ImageInput.open(filepath, cfg)
    back8 = np.asarray(inp.read_image(0, 0, 0, 4, "uint8")).reshape(h, w, 4)
    inp.close()
    dec = back8[..., :3].astype(np.float64) / 255.0 * ((back8[..., 3:4].astype(np.float64) / 255.0) ** RGBM_POWER) * peak
    lit = rgb.max(axis=2) > 1e-6
    return {
        "peak": peak,
        "mean": float(rgb.mean()),
        "nonzero_fraction": float(lit.mean()),
        "lit_texels_mean_rgb": [float(x) for x in rgb[lit].mean(axis=0)] if lit.any() else [0.0, 0.0, 0.0],
        "lit_texels_median_rgb": [float(x) for x in np.median(rgb[lit], axis=0)] if lit.any() else [0.0, 0.0, 0.0],
        "bytes_exact": bool(np.array_equal(back8, rgba)),
        "max_abs_err_over_peak": float(np.abs(dec - rgb.astype(np.float64)).max() / peak),
    }


def main():
    t0 = time.perf_counter()
    area = load_gallery_layout()
    king = bpy.data.objects["king7"] if "king7" in bpy.data.objects else [o for o in bpy.data.objects if o.type == "MESH"][0]
    for o in list(bpy.data.objects):
        if o is not king:
            bpy.data.objects.remove(o, do_unlink=True)
    scene = bpy.context.scene
    assert "UVMap" in king.data.uv_layers and "UVLightmap" in king.data.uv_layers

    # blockers, from the layout
    bmat = bpy.data.materials.new("k7_blocker")
    bmat.use_nodes = True
    nt = bmat.node_tree
    nt.nodes.clear()
    bo = nt.nodes.new("ShaderNodeOutputMaterial")
    bd = nt.nodes.new("ShaderNodeBsdfDiffuse")
    bd.inputs["Color"].default_value = (*BLOCKER_COLOUR, 1.0)
    nt.links.new(bd.outputs["BSDF"], bo.inputs["Surface"])
    n_block = 0
    for s in area["solids"]:
        if s.get("kind") not in BLOCKER_KINDS:
            continue
        c = three_to_blender(*s["centre"])
        sx, sy, sz = s["size"]
        if s.get("shape") == "cylinder":
            bpy.ops.mesh.primitive_cylinder_add(vertices=24, radius=0.5 * sx, depth=sy, location=(c.x, c.y, c.z))
        else:
            bpy.ops.mesh.primitive_cube_add(size=1.0, location=(c.x, c.y, c.z))
            bpy.context.object.scale = (sx, sz, sy)
        ob = bpy.context.object
        ob.name = "blocker_" + s["name"][:40]
        ob.data.materials.append(bmat)
        n_block += 1
    print(f"[king7 light] blockers from the layout: {n_block}")

    # the king: diffuse, his own albedo for the bounce; the bake's target on UVLightmap
    img = bpy.data.images.new("k7_light", RES, RES, alpha=False, float_buffer=True)
    img.colorspace_settings.name = "Linear Rec.709"
    king.data.uv_layers.active = king.data.uv_layers["UVLightmap"]
    mat = bpy.data.materials.new("k7_light_bounce")
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfDiffuse")
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    uv = nt.nodes.new("ShaderNodeUVMap")
    uv.uv_map = "UVMap"
    tex = nt.nodes.new("ShaderNodeTexImage")
    alb = bpy.data.images.load(os.path.join(PUB, "king7_albedo.png"), check_existing=False)
    alb.colorspace_settings.name = "sRGB"
    tex.image = alb
    nt.links.new(uv.outputs["UV"], tex.inputs["Vector"])
    nt.links.new(tex.outputs["Color"], bsdf.inputs["Color"])
    target = nt.nodes.new("ShaderNodeTexImage")
    target.image = img
    for n in nt.nodes:
        n.select = False
    target.select = True
    nt.nodes.active = target
    king.data.materials.clear()
    king.data.materials.append(mat)
    for p in king.data.polygons:
        p.material_index = 0

    world = bpy.data.worlds.new("k7_black")
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    bg.inputs["Color"].default_value = (0.0, 0.0, 0.0, 1.0)
    bg.inputs["Strength"].default_value = 0.0
    scene.world = world

    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = SAMPLES
    scene.cycles.use_adaptive_sampling = False
    scene.cycles.sample_clamp_indirect = 1.0
    scene.cycles.max_bounces = 4
    scene.cycles.diffuse_bounces = 4
    scene.cycles.glossy_bounces = 0
    scene.cycles.transmission_bounces = 0
    scene.cycles.volume_bounces = 0
    scene.cycles.use_denoising = True
    scene.cycles.denoiser = "OPENIMAGEDENOISE"
    scene.cycles.denoising_input_passes = "RGB"
    scene.render.bake.use_selected_to_active = False
    scene.render.bake.use_pass_direct = True
    scene.render.bake.use_pass_indirect = True
    scene.render.bake.use_pass_color = False
    scene.render.bake.margin = 12
    scene.render.bake.margin_type = "EXTEND"
    scene.render.bake.use_clear = False

    fires = area["fires"]
    made = []
    for lid, fname in LAYERS:
        idx = next(i for i, f in enumerate(fires) if f["name"] == fname)
        p3 = fires[idx]["p"]
        pb = three_to_blender(*p3)
        ld = bpy.data.lights.new(name=f"fire_{lid}", type="POINT")
        ld.color = (1.0, 0.50, 0.15)
        ld.energy = 260.0
        ld.shadow_soft_size = 0.11
        lo = bpy.data.objects.new(f"fire_{lid}", ld)
        lo.location = (pb.x, pb.y, pb.z + 0.08)
        scene.collection.objects.link(lo)

        img.pixels.foreach_set(np.zeros(RES * RES * 4, dtype=np.float32))
        bpy.ops.object.select_all(action="DESELECT")
        king.select_set(True)
        bpy.context.view_layer.objects.active = king
        t1 = time.perf_counter()
        bpy.ops.object.bake(type="DIFFUSE")
        raw = np.empty(RES * RES * 4, dtype=np.float32)
        img.pixels.foreach_get(raw)
        rgb_top_first = np.flipud(raw.reshape((RES, RES, 4))[..., :3])
        png = os.path.join(PUB, f"king7_fires_{lid}.png")
        stats = write_rgbm_pow4_png(rgb_top_first, png)
        meta = {
            "group": "fires", "fireId": lid.replace("right", "right_").replace("left", "left_"), "fireIndex": idx,
            "fireName": fname, "firePosition": list(p3), "encoding": "rgbm_pow4", "power": RGBM_POWER, "range": stats["peak"],
            "premultiplyAlpha": False, "width": RES, "height": RES, "uvSet": "UVLightmap (TEXCOORD_1)",
            "cyclesSamples": SAMPLES, "diffuseBounces": 4, "lightWatts": 260.0, "lightColour": [1.0, 0.50, 0.15],
            "blockers": n_block, "bakeSeconds": round(time.perf_counter() - t1, 2), "state": "in work: a first bake, plain blockers", "stats": stats,
        }
        jpath = os.path.join(PUB, f"king7_fires_{lid}.json")
        with open(jpath, "w", encoding="utf-8") as f:
            json.dump(meta, f, indent=2)
            f.write("\n")
        made.append((lid, png, jpath, idx))
        print(f"[king7 light] {lid}: fire {idx} at {p3}, peak {stats['peak']:.3f}, lit texels mean {[round(x, 4) for x in stats['lit_texels_mean_rgb']]}, "
              f"median {[round(x, 4) for x in stats['lit_texels_median_rgb']]}, cover {stats['nonzero_fraction']:.3f}, exact {stats['bytes_exact']}")
        bpy.data.objects.remove(lo, do_unlink=True)

    # the manifest: the light's files beside the model and its maps
    mpath = os.path.join(PUB, "manifest.json")
    man = json.load(open(mpath))
    man["files"] = [f for f in man["files"] if "king7_fires_" not in f["path"]]
    for lid, png, jpath, idx in made:
        man["files"].append({"path": f"public/assets/gallery/kings/king7/{os.path.basename(png)}", "kind": "lightmap", "group": "fires", "fireIndex": idx,
                             "encoding": "rgbm_pow4", "colorSpace": "linear", "size": [RES, RES], "bytes": os.path.getsize(png), "sha256": sha256_file(png)})
        man["files"].append({"path": f"public/assets/gallery/kings/king7/{os.path.basename(jpath)}", "kind": "lightmap_meta", "group": "fires", "fireIndex": idx,
                             "bytes": os.path.getsize(jpath), "sha256": sha256_file(jpath)})
    with open(mpath, "w", encoding="utf-8") as f:
        json.dump(man, f, indent=2)
        f.write("\n")
    print(f"[king7 light] wrote {len(made)} layers and the manifest in {time.perf_counter() - t0:.1f} s")


if __name__ == "__main__":
    main()
