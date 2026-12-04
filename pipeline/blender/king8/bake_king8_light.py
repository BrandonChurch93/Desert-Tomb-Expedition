"""King 8 (Gallery of Kings, right 3): bake the hall's flame lightmap layers onto UVLightmap (TEXCOORD_1).

Uses the exact Gallery hall flame emitter & RGBM-pow4 packing convention (matching King 7):
  - colour (1.0, 0.60, 0.27), 500 W across 4 flame spheres + 3 shaft glow lights, reach window (1 - (d/reach)^4)^2
  - 64 Cycles samples, 4 diffuse bounces, indirect clamp 6.0, blocker bounce gain 1.6 (capped at 0.93)
  - 3x3 covered-texel soften pass, 1024x1024 RGBM-pow4 unassociated-alpha linear PNG + JSON sidecar
  - 4 nearest gallery torches to King 8 ([3.85, -1.05, -82.4]):
      right3 (index 9), right4 (index 10), left3 (index 1), left4 (index 2)

Run after bake_king8.py:
  .tools/blender-4.5.17-linux-x64/blender -b out/work/king8/king8_baked.blend --python pipeline/blender/king8/bake_king8_light.py
"""

import json
import os
import sys
import time

import bpy
import numpy as np
import OpenImageIO as oiio

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import PUBLIC_DIR as PUB, load_gallery_layout, sha256_file, three_to_blender

RES = 1024
RGBM_POWER = 4
SAMPLES = int(os.environ.get("K8_LIGHT_SAMPLES", "64"))
LIGHT_COLOUR = (1.0, 0.60, 0.27)
LIGHT_W = 500.0
LIGHT_REACH = 10.0
INDIRECT_CLAMP = 6.0
BOUNCE_GAIN = 1.6
FLAME = [(-0.03, 0.13, 0.22), (0.14, 0.15, 0.30), (0.31, 0.13, 0.28), (0.47, 0.09, 0.20)]
GLOW = [(0.68, 0.12, 260.0), (1.00, 0.12, 150.0), (1.40, 0.12, 60.0)]
GLOW_REACH, GLOW_OUT = 1.5, 0.40

LAYERS = (
    ("right3", "Wall torch on pillar, right 3"),
    ("right4", "Wall torch on pillar, right 4"),
    ("left3", "Wall torch on pillar, left 3"),
    ("left4", "Wall torch on pillar, left 4"),
)
BLOCKER_KINDS = ("floor", "wall", "pillar", "ceiling", "plinth")
BLOCKER_COLOUR = (0.46, 0.37, 0.27)


def soften(rgb, cover):
    """One pass of a 3x3 mean over texels that hold light, never across empty texels."""
    acc = np.zeros_like(rgb)
    wsum = np.zeros(cover.shape, np.float32)
    for dy in (-1, 0, 1):
        for dx in (-1, 0, 1):
            wgt = 2.0 if (dx == 0 and dy == 0) else 1.0
            acc += np.roll(np.roll(rgb * cover[..., None], dy, 0), dx, 1) * wgt
            wsum += np.roll(np.roll(cover, dy, 0), dx, 1) * wgt
    out = acc / np.maximum(wsum, 1e-6)[..., None]
    return np.where(cover[..., None] > 0, out, rgb)


def windowed_light(name, colour, watts, radius, reach):
    ld = bpy.data.lights.new(name, "POINT")
    ld.color = colour
    ld.energy = watts
    ld.shadow_soft_size = radius
    ld.use_nodes = True
    nt = ld.node_tree
    em = next(n for n in nt.nodes if n.type == "EMISSION")
    lp = nt.nodes.new("ShaderNodeLightPath")

    def m(op, a, b=None):
        n = nt.nodes.new("ShaderNodeMath")
        n.operation = op
        for k, v in enumerate((a, b)):
            if v is None:
                continue
            if isinstance(v, (int, float)):
                n.inputs[k].default_value = v
            else:
                nt.links.new(v, n.inputs[k])
        return n.outputs[0]

    q = m("POWER", m("DIVIDE", lp.outputs["Ray Length"], reach), 4.0)
    nt.links.new(m("POWER", m("MAXIMUM", m("SUBTRACT", 1.0, q), 0.0), 2.0), em.inputs["Strength"])
    return ld


def write_rgbm_pow4_png(rgb_top_first, filepath):
    rgb = np.maximum(np.ascontiguousarray(rgb_top_first, dtype=np.float32), 0.0)
    peak = float(rgb.max())
    if peak <= 0.0:
        raise RuntimeError("Baked light is black all over")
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
        raise RuntimeError(f"Could not write {filepath}")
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
    king = bpy.data.objects["king8"]
    for o in list(bpy.data.objects):
        if o is not king:
            bpy.data.objects.remove(o, do_unlink=True)
    scene = bpy.context.scene
    assert "UVMap" in king.data.uv_layers and "UVLightmap" in king.data.uv_layers

    # Architecture blockers from world/layout.json Area 7
    bmat = bpy.data.materials.new("k8_blocker")
    bmat.use_nodes = True
    nt = bmat.node_tree
    nt.nodes.clear()
    bo = nt.nodes.new("ShaderNodeOutputMaterial")
    bd = nt.nodes.new("ShaderNodeBsdfDiffuse")
    bd.inputs["Color"].default_value = (*[min(0.93, c_ * BOUNCE_GAIN) for c_ in BLOCKER_COLOUR], 1.0)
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
    print(f"[king8-light] Blockers from layout: {n_block}")

    # King 8 bounce material using baked albedo, bake target on UVLightmap
    img = bpy.data.images.new("k8_light", RES, RES, alpha=False, float_buffer=True)
    img.colorspace_settings.name = "Linear Rec.709"
    king.data.uv_layers.active = king.data.uv_layers["UVLightmap"]

    mat = bpy.data.materials.new("k8_light_bounce")
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfDiffuse")
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    uv = nt.nodes.new("ShaderNodeUVMap")
    uv.uv_map = "UVMap"
    tex = nt.nodes.new("ShaderNodeTexImage")
    alb = bpy.data.images.load(os.path.join(PUB, "king8_albedo.png"), check_existing=False)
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

    world = bpy.data.worlds.new("k8_black")
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    bg.inputs["Color"].default_value = (0.0, 0.0, 0.0, 1.0)
    bg.inputs["Strength"].default_value = 0.0
    scene.world = world

    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = SAMPLES
    scene.cycles.use_adaptive_sampling = False
    scene.cycles.sample_clamp_indirect = INDIRECT_CLAMP
    scene.cycles.max_bounces = 4
    scene.cycles.diffuse_bounces = 4
    scene.cycles.glossy_bounces = 0
    scene.cycles.transmission_bounces = 0
    scene.cycles.volume_bounces = 0
    scene.cycles.use_denoising = False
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
        lamps = []
        for dy, rad, share in FLAME:
            lo = bpy.data.objects.new(f"fire_{lid}", windowed_light(f"fire_{lid}", LIGHT_COLOUR, LIGHT_W * share, rad, LIGHT_REACH))
            lo.location = (pb.x, pb.y, pb.z + dy)
            lamps.append(lo)
        for dy, rad, watts in GLOW:
            lo = bpy.data.objects.new(f"fire_glow_{lid}", windowed_light(f"fire_glow_{lid}", LIGHT_COLOUR, watts, rad, GLOW_REACH))
            lo.location = (pb.x - GLOW_OUT * (1.0 if p3[0] > 0 else -1.0), pb.y, pb.z + dy)
            lamps.append(lo)
        for lo in lamps:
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
        rgb_top_first = soften(rgb_top_first, (rgb_top_first.max(axis=2) > 0).astype(np.float32))

        png = os.path.join(PUB, f"king8_fires_{lid}.png")
        stats = write_rgbm_pow4_png(rgb_top_first, png)
        meta = {
            "group": "fires",
            "fireId": lid.replace("right", "right_").replace("left", "left_"),
            "fireIndex": idx,
            "fireName": fname,
            "firePosition": list(p3),
            "encoding": "rgbm_pow4",
            "power": RGBM_POWER,
            "range": stats["peak"],
            "premultiplyAlpha": False,
            "width": RES,
            "height": RES,
            "uvSet": "UVLightmap (TEXCOORD_1)",
            "cyclesSamples": SAMPLES,
            "diffuseBounces": 4,
            "emitter": "flame",
            "denoised": False,
            "indirectClamp": INDIRECT_CLAMP,
            "lightWatts": LIGHT_W,
            "lightColour": list(LIGHT_COLOUR),
            "lightReachM": LIGHT_REACH,
            "bounceGain": BOUNCE_GAIN,
            "blockers": n_block,
            "bakeSeconds": round(time.perf_counter() - t1, 2),
            "state": "in work: plain blockers; gallery flame emitter",
            "stats": stats,
        }
        jpath = os.path.join(PUB, f"king8_fires_{lid}.json")
        with open(jpath, "w", encoding="utf-8") as f:
            json.dump(meta, f, indent=2)
            f.write("\n")
        made.append((lid, png, jpath, idx))
        print(
            f"[king8-light] {lid}: fire {idx} at {p3}, peak {stats['peak']:.3f}, "
            f"mean {[round(x, 4) for x in stats['lit_texels_mean_rgb']]}, cover {stats['nonzero_fraction']:.3f}"
        )
        for lo in lamps:
            bpy.data.objects.remove(lo, do_unlink=True)

    # Update manifest.json with the 4 fire lightmap layers
    mpath = os.path.join(PUB, "manifest.json")
    man = json.load(open(mpath))
    man["files"] = [f for f in man["files"] if "king8_fires_" not in f["path"]]
    for lid, png, jpath, idx in made:
        man["files"].append({
            "path": f"public/assets/gallery/kings/king8/{os.path.basename(png)}",
            "kind": "lightmap",
            "group": "fires",
            "fireIndex": idx,
            "encoding": "rgbm_pow4",
            "colorSpace": "linear",
            "size": [RES, RES],
            "bytes": os.path.getsize(png),
            "sha256": sha256_file(png),
        })
        man["files"].append({
            "path": f"public/assets/gallery/kings/king8/{os.path.basename(jpath)}",
            "kind": "lightmap_meta",
            "group": "fires",
            "fireIndex": idx,
            "bytes": os.path.getsize(jpath),
            "sha256": sha256_file(jpath),
        })
    with open(mpath, "w", encoding="utf-8") as f:
        json.dump(man, f, indent=2)
        f.write("\n")
    print(f"[king8-light] Wrote {len(made)} layers and updated manifest in {time.perf_counter() - t0:.1f} s")


if __name__ == "__main__":
    main()
