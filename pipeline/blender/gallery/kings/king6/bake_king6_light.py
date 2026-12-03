"""King 6: path-trace the fire light of his place onto his second UV set (UVLightmap), one layer a fire.

The bay's way (pipeline/blender/look/bake_bay1_lightmap.py on agent/blender-gallery-bay1), copied here and cut to
one figure; what came from there: the Cycles settings, the light (colour, energy, size, 0.08 m over the flame point),
the DIFFUSE pass without colour, and the packing as 8-bit RGBA PNG, "RGBM with the multiplier to the power 4".

  - Fires: the two torches nearest to the plinth "left 2" among the six the look view lights (pillars 2 to 4 on both
    sides): "left 2" and "left 3". Their flame points are read from world/layout.json.
  - Blockers: the layout's floor, walls, ceiling, pillars and plinths as plain boxes and cylinders. No king but this one.
  - Black world, Cycles CPU, 96 samples, 4 diffuse bounces, no glossy bounce, indirect clamp 6.0, the hall's flame
    emitter of 500 W (hall_emitter below; one 260 W point light and clamp 1.0 before Dec 3, 11:44 AM MT).
  - Out: public/assets/gallery/kings/king6/king6_fires_left2.png and king6_fires_left3.png (1024), each with its
    .json (range, flame point, statistics).

Run after bake_king6.py (it reads the albedo map for the colour of the bounce):
  .tools/blender-4.5.17-linux-x64/blender --background --python pipeline/blender/gallery/kings/king6/bake_king6_light.py
"""
import json
import math
import os
import sys
import time

import bpy
import numpy as np
import OpenImageIO as oiio

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, "..", "..", "..", "..", ".."))
sys.path.insert(0, os.path.abspath(os.path.join(HERE, "..", "..")))
from common import load_gallery_layout, three_to_blender  # noqa: E402

OUT_PUBLIC = os.path.join(ROOT, "public", "assets", "gallery", "kings", "king6")
OUT_WORK = os.path.join(ROOT, "out", "work", "king6")
RES = 1024
RGBM_POWER = 4
FIRES = (("left_2", "Wall torch on pillar, left 2", 0), ("left_3", "Wall torch on pillar, left 3", 1))
BLOCKER_KINDS = ("floor", "wall", "ceiling", "pillar", "plinth")
# Plain colours of the blockers (linear): the mean of the bay's own albedo maps, MEASURED by code on
# public/assets/gallery/bay1/maps/{wall_left_bay1,floor_bay1,pillar_left2,plinth_left1}_albedo.png.
# The ceiling has no map yet: the floor's value, CHOSEN.
BLOCKER_COLOUR = {
    "wall": (0.155, 0.117, 0.511, 1.0),
    "floor": (0.119, 0.092, 0.058, 1.0),
    "pillar": (0.517, 0.400, 0.137, 1.0),
    "plinth": (0.492, 0.487, 0.467, 1.0),
    "ceiling": (0.119, 0.092, 0.058, 1.0),
}


def write_rgbm_pow4_png(rgb_top_first, filepath):
    """float32 (rows, columns, 3), top row first -> 8-bit RGBA PNG, linear = (rgb/255) * (a/255)^4 * range."""
    rgb = np.maximum(np.ascontiguousarray(rgb_top_first, dtype=np.float32), 0.0)
    peak = float(rgb.max())
    if peak <= 0.0:
        raise RuntimeError("the baked light is black")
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
        raise RuntimeError("write failed " + filepath)
    cfg = oiio.ImageSpec()
    cfg.attribute("oiio:UnassociatedAlpha", 1)
    inp = oiio.ImageInput.open(filepath, cfg)
    back8 = np.asarray(inp.read_image(0, 0, 0, 4, "uint8")).reshape(h, w, 4)
    inp.close()
    dec = back8[..., :3].astype(np.float64) / 255.0 * ((back8[..., 3:4].astype(np.float64) / 255.0) ** RGBM_POWER) * peak
    return {
        "peak": peak,
        "mean": float(rgb.mean()),
        "nonzero_fraction": float((rgb.max(axis=2) > 1e-6).mean()),
        "bytes_exact": bool(np.array_equal(back8, rgba)),
        "max_abs_err_over_peak": float(np.abs(dec - rgb.astype(np.float64)).max() / peak),
    }


def main():
    bpy.ops.wm.open_mainfile(filepath=os.path.join(OUT_WORK, "king6.blend"))
    king = bpy.data.objects["king6"]
    for o in list(bpy.data.objects):
        if o is not king:
            bpy.data.objects.remove(o, do_unlink=True)
    scene = bpy.context.scene
    area = load_gallery_layout()

    # plain blockers out of the layout
    bmats = {}
    for kind, colour in BLOCKER_COLOUR.items():
        bmat = bpy.data.materials.new("king6_blocker_" + kind)
        bmat.use_nodes = True
        bmat.node_tree.nodes.clear()
        o_ = bmat.node_tree.nodes.new("ShaderNodeOutputMaterial")
        d_ = bmat.node_tree.nodes.new("ShaderNodeBsdfDiffuse")
        d_.inputs["Color"].default_value = colour
        bmat.node_tree.links.new(d_.outputs["BSDF"], o_.inputs["Surface"])
        bmats[kind] = bmat
    count = 0
    for s in area["solids"]:
        if s.get("kind") not in BLOCKER_KINDS:
            continue
        c = three_to_blender(*s["centre"])
        sx, sy, sz = s["size"]
        if s.get("shape") == "cylinder":
            bpy.ops.mesh.primitive_cylinder_add(vertices=32, radius=0.5 * sx, depth=sy, location=c)
        else:
            bpy.ops.mesh.primitive_cube_add(size=1.0, location=c)
            bpy.context.object.scale = (sx, sz, sy)
            bpy.context.object.rotation_euler = (0.0, 0.0, math.radians(s.get("turn_y_deg") or 0.0))
        bpy.context.object.data.materials.append(bmats[s["kind"]])
        count += 1
    print(f"[king6] light: {count} plain blockers out of world/layout.json")

    # the king: plain diffuse in the colour of his albedo map, so that the bounce carries it
    mat = bpy.data.materials.new("king6_light_bake")
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfDiffuse")
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    uv = nt.nodes.new("ShaderNodeUVMap")
    uv.uv_map = "UVMap"
    tex = nt.nodes.new("ShaderNodeTexImage")
    alb = bpy.data.images.load(os.path.join(OUT_PUBLIC, "king6_albedo.png"), check_existing=True)
    alb.colorspace_settings.name = "sRGB"
    tex.image = alb
    nt.links.new(uv.outputs["UV"], tex.inputs["Vector"])
    nt.links.new(tex.outputs["Color"], bsdf.inputs["Color"])
    target = nt.nodes.new("ShaderNodeTexImage")
    img = bpy.data.images.new("king6_fires_bake", RES, RES, alpha=False, float_buffer=True)
    img.colorspace_settings.name = "Linear Rec.709"
    target.image = img
    for n in nt.nodes:
        n.select = False
    target.select = True
    nt.nodes.active = target
    king.data.materials.clear()
    king.data.materials.append(mat)
    king.data.uv_layers.active = king.data.uv_layers["UVLightmap"]

    world = bpy.data.worlds.new("king6_black")
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    bg.inputs["Color"].default_value = (0.0, 0.0, 0.0, 1.0)
    bg.inputs["Strength"].default_value = 0.0
    scene.world = world

    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = HALL_SAMPLES
    scene.cycles.use_adaptive_sampling = False
    scene.cycles.sample_clamp_indirect = HALL_INDIRECT_CLAMP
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

    fires = {f["name"]: f["p"] for f in area["fires"]}
    for fire_id, name, index in FIRES:
        t0 = time.perf_counter()
        p = fires[name]
        fb = three_to_blender(*p)
        emitters = hall_emitter(scene, fb, p[0])

        img.pixels.foreach_set(np.zeros(RES * RES * 4, dtype=np.float32))
        bpy.ops.object.select_all(action="DESELECT")
        king.select_set(True)
        bpy.context.view_layer.objects.active = king
        bpy.ops.object.bake(type="DIFFUSE")
        raw = np.empty(RES * RES * 4, dtype=np.float32)
        img.pixels.foreach_get(raw)
        rgb = np.flipud(raw.reshape((RES, RES, 4))[..., :3])
        png = os.path.join(OUT_PUBLIC, f"king6_fires_{fire_id.replace('_', '')}.png")
        stats = write_rgbm_pow4_png(rgb, png)
        meta = {
            "group": "fires",
            "fireId": fire_id,
            "fireIndex": index,
            "firePosition": list(p),
            "encoding": "rgbm_pow4",
            "power": RGBM_POWER,
            "range": stats["peak"],
            "premultiplyAlpha": False,
            "width": RES,
            "height": RES,
            "cyclesSamples": HALL_SAMPLES,
            "diffuseBounces": 4,
            "emitter": "flame",
            "indirectClamp": HALL_INDIRECT_CLAMP,
            "lightWatts": HALL_LIGHT_W,
            "lightColor": list(HALL_LIGHT_COLOR),
            "lightReachM": HALL_LIGHT_REACH,
            "stats": stats,
        }
        with open(png[:-4] + ".json", "w", encoding="utf-8") as f:
            json.dump(meta, f, indent=2)
            f.write("\n")
        print(f"[king6] light {fire_id}: flame point {p}, peak {stats['peak']:.4f}, mean {stats['mean']:.5f}, "
              f"lit texels {stats['nonzero_fraction'] * 100:.1f}%, {time.perf_counter() - t0:.1f} s")
        for lobj in emitters:
            bpy.data.objects.remove(lobj, do_unlink=True)


# Dec 3, 11:44 AM MT (the lead, follow-up 10, item 3; MEASURED by the audit, task 15, item 3): these sheets were baked
# with one 260 W point light of colour (1, 0.5, 0.15) and an indirect clamp of 1.0; the hall's sheets are baked with a
# flame emitter of 500 W. The emitter below is the hall's, number for number, from
# pipeline/blender/gallery/architecture/bake_lightmaps.py on agent/gallery-architecture at 41f56e5: four spheres up the
# flame's height (height over the fire point, radius, share of the watts), three short-reach glow lights up the
# shaft's aisle side, the colour (1, 0.6, 0.27), the reach window (1 - (d / reach)^4)^2 and the indirect clamp 6.0.
HALL_LIGHT_COLOR = (1.0, 0.60, 0.27)
HALL_LIGHT_W = 500.0
HALL_LIGHT_REACH = 10.0
HALL_INDIRECT_CLAMP = 6.0
HALL_SAMPLES = 96
HALL_FLAME = [(-0.03, 0.13, 0.22), (0.14, 0.15, 0.30), (0.31, 0.13, 0.28), (0.47, 0.09, 0.20)]
HALL_GLOW = [(0.68, 0.12, 260.0), (1.00, 0.12, 150.0), (1.40, 0.12, 60.0)]
HALL_GLOW_REACH = 1.5
HALL_GLOW_OUT = 0.40


def hall_emitter(scene, fb, fire_x):
    """The hall's flame emitter at one fire point (fb: the point in Blender's axes). Returns its objects."""
    def windowed(name, watts, radius, reach):
        ld = bpy.data.lights.new(name=name, type="POINT")
        ld.color = HALL_LIGHT_COLOR
        ld.energy = watts
        ld.shadow_soft_size = radius
        ld.use_nodes = True
        nt = ld.node_tree
        em = next(n for n in nt.nodes if n.type == "EMISSION")
        lp = nt.nodes.new("ShaderNodeLightPath")

        def math_(op, a_, b_=None):
            n = nt.nodes.new("ShaderNodeMath")
            n.operation = op
            for k, v in enumerate((a_, b_)):
                if v is None:
                    continue
                if isinstance(v, (int, float)):
                    n.inputs[k].default_value = v
                else:
                    nt.links.new(v, n.inputs[k])
            return n.outputs[0]

        q = math_("POWER", math_("DIVIDE", lp.outputs["Ray Length"], reach), 4.0)
        nt.links.new(math_("POWER", math_("MAXIMUM", math_("SUBTRACT", 1.0, q), 0.0), 2.0), em.inputs["Strength"])
        return ld

    objs = []
    for dy, rad, share in HALL_FLAME:
        o = bpy.data.objects.new("fire", windowed("fire", HALL_LIGHT_W * share, rad, HALL_LIGHT_REACH))
        o.location = (fb.x, fb.y, fb.z + dy)
        scene.collection.objects.link(o)
        objs.append(o)
    out_x = -HALL_GLOW_OUT * (1.0 if fire_x > 0 else -1.0)          # metres toward the aisle
    for dy, rad, watts in HALL_GLOW:
        o = bpy.data.objects.new("fire_glow", windowed("fire_glow", watts, rad, HALL_GLOW_REACH))
        o.location = (fb.x + out_x, fb.y, fb.z + dy)
        scene.collection.objects.link(o)
        objs.append(o)
    return objs


if __name__ == "__main__":
    main()
