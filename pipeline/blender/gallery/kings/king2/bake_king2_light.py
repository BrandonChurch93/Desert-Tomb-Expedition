"""King 2: the baked fire light, on the model's second UV set (UVLightmap), the first bay's way
(read from origin/agent/blender-gallery-bay1: pipeline/blender/look/bake_bay1_lightmap.py and
src/world/gallery/bay1/rgbm.ts): Cycles, black world, one wall torch a layer as a point light of the bay's colour and
wattage, diffuse pass (direct and indirect, without colour), 128 samples without the denoiser, at 2048, each layer an 8-bit RGBA PNG, RGBM power 4,
unassociated alpha, top row first, with its JSON beside it (the bay's fields).

The layers are the two torches nearest to the plinth among the six the look view lights (pillars 2 to 4, both sides):
right 2 and right 3. The layout's floor, walls, plinth, pillars and ceiling stand in as plain blockers. A first bake:
the last one follows when the hall's architecture stands.

Why: the staging scene has no environment light, and gold of high metalness has almost no diffuse share; without
this the gold mirrors black. King 1 takes its light from such a map.

Run after bake_king2.py (from the repo root):
  .tools/blender-4.5.17-linux-x64/blender --background --python pipeline/blender/gallery/kings/king2/bake_king2_light.py
Writes public/assets/gallery/kings/king2/king2_fire_right2.png/.json, king2_fire_right3.png/.json and adds them to
manifest.json.
"""
import hashlib, json, os, re, sys, time

import bpy
import numpy as np
import OpenImageIO as oiio

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.abspath(os.path.join(HERE, "..", "..")))
from common import REPO_ROOT, load_gallery_layout, three_to_blender  # noqa: E402

WORK = os.path.join(REPO_ROOT, "out", "work", "k2")
PUB = os.path.join(REPO_ROOT, "public", "assets", "gallery", "kings", "king2")
RES, RGBM_POWER, LAYERS, SAMPLES = 2048, 4, 2, 128   # 2048: check_cheek.py found 60 texels a metre on the head at 1024
LIGHT_COLOR, LIGHT_W, LIGHT_REACH, INDIRECT_CLAMP = (1.0, 0.60, 0.27), 500.0, 10.0, 6.0   # the hall's, at 41f56e5
FLAME = [(-0.03, 0.13, 0.22), (0.14, 0.15, 0.30), (0.31, 0.13, 0.28), (0.47, 0.09, 0.20)]   # (height over the fire point, radius, share of the watts)


def sha(path):
    return hashlib.sha256(open(path, "rb").read()).hexdigest()


def write_rgbm_pow4_png(rgb_top_first, filepath):
    """As bake_bay1_lightmap.py writes it (copied, so that file is not changed)."""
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
        raise RuntimeError("could not write " + filepath)
    return {"peak": peak, "mean": float(rgb.mean()), "nonzero_fraction": float((rgb.max(axis=2) > 1e-6).mean())}


def box(name, centre, size, colour):
    c = three_to_blender(*centre)
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(c.x, c.y, c.z))
    ob = bpy.context.active_object
    ob.name = name
    ob.scale = (size[0], size[2], size[1])       # three (x, y, z) sizes -> Blender (x, y = depth, z = up)
    m = bpy.data.materials.new("k2_lm_" + name)
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    o = nt.nodes.new("ShaderNodeOutputMaterial")
    d = nt.nodes.new("ShaderNodeBsdfDiffuse")
    d.inputs["Color"].default_value = (*colour, 1.0)
    nt.links.new(d.outputs["BSDF"], o.inputs["Surface"])
    ob.data.materials.append(m)
    return ob


def main():
    t0 = time.perf_counter()
    bpy.ops.wm.open_mainfile(filepath=os.path.join(WORK, "king2_baked.blend"))
    king = bpy.data.objects["king_right2"]
    area = load_gallery_layout()
    solids = {s["name"]: s for s in area["solids"]}
    kc = solids["Gold king, right 2: King 2"]["centre"]

    # What stands round the king and throws light back or shade on it: floor, wall, plinth, the pillar beside it.
    sand, gilt = (0.42, 0.33, 0.22), (0.55, 0.36, 0.14)
    blockers = [("Gallery floor", sand), ("Gallery right wall", sand), ("Gallery left wall", sand), ("Plinth, right 2", sand),
                ("Star ceiling between the beams", (0.05, 0.06, 0.12))]
    blockers += [(n, gilt) for n in solids if re.match(r"Painted gilded pillar, (left|right) [1234]$", n)]
    print("K2 light: blockers:", [n for n, _ in blockers])
    for n, col in blockers:
        s = solids[n]
        box(n, s["centre"], s["size"], col)

    # The king: diffuse, coloured by its own baked albedo (UVMap), the bake's target on UVLightmap.
    img = bpy.data.images.new("king2_light_bake", RES, RES, alpha=False, float_buffer=True)
    img.colorspace_settings.name = "Linear Rec.709"
    me = king.data
    me.uv_layers.active = me.uv_layers["UVLightmap"]
    mat = bpy.data.materials.new("k2_lm_king")
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    o = nt.nodes.new("ShaderNodeOutputMaterial")
    d = nt.nodes.new("ShaderNodeBsdfDiffuse")
    nt.links.new(d.outputs["BSDF"], o.inputs["Surface"])
    uv = nt.nodes.new("ShaderNodeUVMap"); uv.uv_map = "UVMap"
    tex = nt.nodes.new("ShaderNodeTexImage")
    alb = bpy.data.images.load(os.path.join(PUB, "king2_albedo.png"), check_existing=False)
    alb.colorspace_settings.name = "sRGB"
    tex.image = alb
    nt.links.new(uv.outputs["UV"], tex.inputs["Vector"])
    nt.links.new(tex.outputs["Color"], d.inputs["Color"])
    target = nt.nodes.new("ShaderNodeTexImage")
    target.image = img
    for n in nt.nodes:
        n.select = False
    target.select = True
    nt.nodes.active = target
    me.materials.clear()
    me.materials.append(mat)
    for p in me.polygons:
        p.material_index = 0

    scene = bpy.context.scene
    world = bpy.data.worlds.new("K2BlackWorld")
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    bg.inputs["Color"].default_value = (0, 0, 0, 1); bg.inputs["Strength"].default_value = 0.0
    scene.world = world
    for ob in list(bpy.data.objects):
        if ob.type == "LIGHT":
            bpy.data.objects.remove(ob, do_unlink=True)

    # One layer a fire, as the first bay's `fires_left2.png` is the layer of one torch: the torches nearest to the plinth
    # among the six the look view lights (pillars 2 to 4, both sides), flame points from world/layout.json.
    six = []
    for f in area["fires"]:
        m = re.match(r"Wall torch on pillar, (left|right) ([234])$", f["name"])
        if m:
            dist = sum((f["p"][i] - kc[i]) ** 2 for i in range(3)) ** 0.5
            six.append((dist, m.group(1) + m.group(2), f))
    six.sort(key=lambda t: t[0])
    layers = six[:LAYERS]
    print("K2 light: layers:", [(fid, round(d, 3)) for d, fid, _ in layers])


    scene.render.engine = "CYCLES"
    c = scene.cycles
    c.device = "CPU"; c.samples = SAMPLES; c.use_adaptive_sampling = False; c.sample_clamp_indirect = INDIRECT_CLAMP
    c.max_bounces = 4; c.diffuse_bounces = 4; c.glossy_bounces = 0; c.transmission_bounces = 0; c.volume_bounces = 0
    c.use_denoising = False     # denoised, the layers showed patches on the cheek, island by island
    scene.render.threads_mode = "FIXED"; scene.render.threads = int(os.environ.get("K2_THREADS", "2"))
    bk = scene.render.bake
    bk.use_selected_to_active = False
    bk.use_pass_direct = True; bk.use_pass_indirect = True; bk.use_pass_color = False
    bk.margin = 4; bk.margin_type = "EXTEND"; bk.use_clear = True
    mpath = os.path.join(PUB, "manifest.json")
    man = json.load(open(mpath))
    man["files"] = [f for f in man["files"] if f["kind"] not in ("lightmap", "lightmap_meta")]
    for stale in ("king2_light.png", "king2_light.json"):
        if os.path.exists(os.path.join(PUB, stale)):
            os.remove(os.path.join(PUB, stale))
    for index, (dist, fid, f) in enumerate(layers):
        t1 = time.perf_counter()
        # Follow-up 11: the hall's own emitter (agent/gallery-architecture at 41f56e5, bake_lightmaps.py, emitter
        # "flame"): four spheres up the flame's height, 500 W in all, of the hall's lamp colour, each with the
        # hall's window of reach (10 m), indirect clamp 6.0. Until then: one point light of 260 W, (1, 0.5, 0.15).
        # The hall's small glow lights up the shaft (reach 1.5 m, the picture's glare on the pillar) are left out.
        b = three_to_blender(*f["p"])
        flame_objs = []
        for dy, rad, share in FLAME:
            ld = bpy.data.lights.new("k2_fire_" + fid, "POINT")
            ld.color = LIGHT_COLOR; ld.energy = LIGHT_W * share; ld.shadow_soft_size = rad
            ld.use_nodes = True
            lnt = ld.node_tree
            em = next(n for n in lnt.nodes if n.type == "EMISSION")
            lp = lnt.nodes.new("ShaderNodeLightPath")
            def lmath(op, a, b2=None, lnt=lnt):
                n = lnt.nodes.new("ShaderNodeMath"); n.operation = op
                for k, v in enumerate((a, b2)):
                    if v is None: continue
                    if isinstance(v, (int, float)): n.inputs[k].default_value = v
                    else: lnt.links.new(v, n.inputs[k])
                return n.outputs[0]
            q = lmath("POWER", lmath("DIVIDE", lp.outputs["Ray Length"], LIGHT_REACH), 4.0)
            lnt.links.new(lmath("POWER", lmath("MAXIMUM", lmath("SUBTRACT", 1.0, q), 0.0), 2.0), em.inputs["Strength"])
            lo = bpy.data.objects.new(ld.name, ld)
            lo.location = (b.x, b.y, b.z + dy)
            scene.collection.objects.link(lo)
            flame_objs.append(lo)
        bpy.ops.object.select_all(action="DESELECT")
        king.select_set(True)
        bpy.context.view_layer.objects.active = king
        bpy.ops.object.bake(type="DIFFUSE")
        for lo in flame_objs:
            bpy.data.objects.remove(lo, do_unlink=True)

        raw = np.empty(RES * RES * 4, dtype=np.float32)
        img.pixels.foreach_get(raw)
        rgb = np.flipud(raw.reshape((RES, RES, 4))[..., :3])
        png = os.path.join(PUB, "king2_fire_%s.png" % fid)
        stats = write_rgbm_pow4_png(rgb, png)
        # the same fields as the first bay's fires_left2.json, and a few of this bake's own
        meta = {"group": "fires", "fireId": f["name"], "fireIndex": index, "firePosition": f["p"], "encoding": "rgbm_pow4",
                "power": RGBM_POWER, "range": stats["peak"], "premultiplyAlpha": False, "width": RES, "height": RES,
                "uvSet": "UVLightmap", "emitter": "flame", "lightWatts": LIGHT_W, "lightColor": list(LIGHT_COLOR), "lightReachM": LIGHT_REACH, "indirectClamp": INDIRECT_CLAMP, "distanceM": round(dist, 3), "cyclesSamples": SAMPLES, "diffuseBounces": 4,
                "bakeSeconds": round(time.perf_counter() - t1, 2), "stats": stats}
        jpath = os.path.join(PUB, "king2_fire_%s.json" % fid)
        json.dump(meta, open(jpath, "w"), indent=2)
        open(jpath, "a").write("\n")
        for path, kind in ((png, "lightmap"), (jpath, "lightmap_meta")):
            man["files"].append({"path": os.path.relpath(path, REPO_ROOT).replace(os.sep, "/"), "partId": "gallery.gold-kings-eight-designs",
                                 "kind": kind, "bytes": os.path.getsize(path), "sha256": sha(path)})
        print("K2 light baked:", fid, json.dumps(stats))
    json.dump(man, open(mpath, "w"), indent=2)
    open(mpath, "a").write("\n")


main()
