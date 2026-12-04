"""King 4: bake the 4 nearest gallery fire lightmaps onto UVLightmap in RGBM-pow4 PNG + JSON.

Uses the exact same hall flame emitter and Cycles settings as King 3 / gallery architecture:
  500 W shared over 4 flame spheres + 3 shaft glow lights, reach window 10 m / 1.5 m,
  colour (1.0, 0.60, 0.27), 64 samples, 4 diffuse bounces, indirect clamp 6.0, OIDN denoiser,
  margin 12 EXTEND, packed as 8-bit unassociated RGBA PNG RGBM-pow4.

Run after finish_king5.py:
  .tools/blender-4.5.17-linux-x64/blender -b out/work/king5/king5_maps.blend \
      --python pipeline/blender/king5/bake_king5_light.py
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
from mathutils import Matrix

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, "..", "..", ".."))
if HERE not in sys.path:
    sys.path.insert(0, HERE)
from common import load_gallery_layout  # noqa: E402

WORK = os.path.join(REPO, "out", "work", "king5")
OUT = os.path.join(REPO, "public", "assets", "gallery", "kings", "king5")
LIGHTMAP_RES = 1024
RGBM_POWER = 4
FIRES = [
    ("right_4", "Wall torch on pillar, right 4"),
    ("right_5", "Wall torch on pillar, right 5"),
    ("left_4", "Wall torch on pillar, left 4"),
    ("left_5", "Wall torch on pillar, left 5"),
]
KING_SOLID = "Gold king, right 4"
BLOCKER_KINDS = ("floor", "wall", "pillar", "plinth", "ceiling")
BLOCKER_ALBEDO = (0.40, 0.34, 0.27)

# three.js world (x, y up, z) -> Blender world (x, -z, y)
C = Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1)))
CI = C.inverted()


def write_rgbm_pow4_png(rgb_top_first, filepath):
    rgb = np.maximum(np.ascontiguousarray(rgb_top_first, dtype=np.float32), 0.0)
    peak = float(rgb.max())
    if peak <= 0.0:
        raise RuntimeError("Baked lightmap is completely black (peak == 0)")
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
        raise RuntimeError(f"Failed to write {filepath}")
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


def king_matrix_three(solid, side="left"):
    cx, cy, cz = solid["centre"]
    height = solid["size"][1]
    facing = math.pi / 2 if side == "left" else -math.pi / 2
    tilt = math.radians(solid.get("tilt_z_deg", 0.0))
    return Matrix.Translation((cx, cy - height / 2, cz)) @ Matrix.Rotation(facing, 4, "Y") @ Matrix.Rotation(tilt, 4, "Z")


t0 = time.perf_counter()
area = load_gallery_layout()
king_solid = next(s for s in area["solids"] if s["name"].startswith(KING_SOLID))
M3 = king_matrix_three(king_solid, side="right")

ob = next(o for o in bpy.data.objects if o.type == "MESH" and o.name.startswith("king5"))
me = ob.data
ob.matrix_world = C @ M3 @ CI
bpy.context.view_layer.update()

# ----------------------------------------------------------------------------- Layout blockers
sc = bpy.context.scene
bmat = bpy.data.materials.new("king5_lm_blocker")
bmat.use_nodes = True
bmat.node_tree.nodes.clear()
o_ = bmat.node_tree.nodes.new("ShaderNodeOutputMaterial")
d_ = bmat.node_tree.nodes.new("ShaderNodeBsdfDiffuse")
d_.inputs["Color"].default_value = (*BLOCKER_ALBEDO, 1.0)
bmat.node_tree.links.new(d_.outputs[0], o_.inputs[0])

blockers = []
for s in area["solids"]:
    if s.get("kind") not in BLOCKER_KINDS or s.get("shape") not in ("box", "cylinder") or s.get("moves"):
        continue
    cx, cy, cz = s["centre"]
    sx, sy, sz = s["size"]
    if s["shape"] == "cylinder":
        bpy.ops.mesh.primitive_cylinder_add(vertices=32, radius=sx / 2, depth=sy, location=(cx, -cz, cy))
    else:
        bpy.ops.mesh.primitive_cube_add(size=1.0, location=(cx, -cz, cy))
        bpy.context.object.scale = (sx, sz, sy)
    b = bpy.context.object
    b.rotation_euler[2] = math.radians(s.get("turn_y_deg", 0))
    b.name = "blk_" + s["name"][:40]
    b.data.materials.append(bmat)
    blockers.append(b)
print("[king5] blockers:", len(blockers))

for o in bpy.data.objects:
    if o is not ob and o not in blockers:
        o.hide_render = True
        o.hide_viewport = True

# ----------------------------------------------------------------------------- Bounce material & bake target
img = bpy.data.images.new("king5_fire_bake", LIGHTMAP_RES, LIGHTMAP_RES, alpha=False, float_buffer=True)
img.colorspace_settings.name = "Linear Rec.709"
me.uv_layers.active = me.uv_layers["UVLightmap"]
mat = bpy.data.materials.new("king5_lm_bounce")
mat.use_nodes = True
nt = mat.node_tree
nt.nodes.clear()
out_n = nt.nodes.new("ShaderNodeOutputMaterial")
bsdf = nt.nodes.new("ShaderNodeBsdfDiffuse")
nt.links.new(bsdf.outputs["BSDF"], out_n.inputs["Surface"])
uvn = nt.nodes.new("ShaderNodeUVMap")
uvn.uv_map = "UVMap"
ta = nt.nodes.new("ShaderNodeTexImage")
ta.image = bpy.data.images.load(os.path.join(OUT, "maps", "king5_albedo.png"), check_existing=True)
ta.image.colorspace_settings.name = "sRGB"
nt.links.new(uvn.outputs["UV"], ta.inputs["Vector"])
nt.links.new(ta.outputs["Color"], bsdf.inputs["Color"])
target = nt.nodes.new("ShaderNodeTexImage")
target.image = img
for nd in nt.nodes:
    nd.select = False
target.select = True
nt.nodes.active = target
me.materials.clear()
me.materials.append(mat)

world = bpy.data.worlds.new("King5BlackWorld")
world.use_nodes = True
bg = world.node_tree.nodes.get("Background")
bg.inputs["Color"].default_value = (0, 0, 0, 1)
bg.inputs["Strength"].default_value = 0.0
sc.world = world

# Hall flame emitter (matches gallery architecture & King 3)
HALL_LIGHT_W, HALL_LIGHT_REACH, HALL_CLAMP = 500.0, 10.0, 6.0
HALL_FLAME = [(-0.03, 0.13, 0.22), (0.14, 0.15, 0.30), (0.31, 0.13, 0.28), (0.47, 0.09, 0.20)]
HALL_GLOW = [(0.68, 0.12, 260.0), (1.00, 0.12, 150.0), (1.40, 0.12, 24.0)]
HALL_GLOW_REACH, HALL_GLOW_OUT = 1.5, 0.40
LIGHT_COLOR = (1.0, 0.60, 0.27)

sc.render.engine = "CYCLES"
sc.cycles.device = "CPU"
sc.cycles.samples = 64
sc.cycles.use_adaptive_sampling = False
sc.cycles.sample_clamp_indirect = HALL_CLAMP
sc.cycles.max_bounces = 4
sc.cycles.diffuse_bounces = 4
sc.cycles.glossy_bounces = 0
sc.cycles.transmission_bounces = 0
sc.cycles.volume_bounces = 0
sc.cycles.use_denoising = True
sc.cycles.denoiser = "OPENIMAGEDENOISE"
sc.cycles.denoising_input_passes = "RGB"
sc.render.bake.use_selected_to_active = False
sc.render.bake.use_pass_direct = True
sc.render.bake.use_pass_indirect = True
sc.render.bake.use_pass_color = False
sc.render.bake.margin = 12
sc.render.bake.margin_type = "EXTEND"
sc.render.bake.use_clear = True


def _window(light, reach):
    light.use_nodes = True
    lnt = light.node_tree
    em = next(n for n in lnt.nodes if n.type == "EMISSION")
    lp = lnt.nodes.new("ShaderNodeLightPath")

    def m(op, a, b=None):
        n = lnt.nodes.new("ShaderNodeMath")
        n.operation = op
        for k, v in enumerate((a, b)):
            if v is None:
                continue
            if isinstance(v, (int, float)):
                n.inputs[k].default_value = v
            else:
                lnt.links.new(v, n.inputs[k])
        return n.outputs[0]

    q = m("POWER", m("DIVIDE", lp.outputs["Ray Length"], reach), 4.0)
    lnt.links.new(m("POWER", m("MAXIMUM", m("SUBTRACT", 1.0, q), 0.0), 2.0), em.inputs["Strength"])


ldata = bpy.data.lights.new(name="King5Fire", type="POINT")
ldata.color = LIGHT_COLOR
ldata.energy = HALL_LIGHT_W * HALL_FLAME[0][2]
ldata.shadow_soft_size = HALL_FLAME[0][1]
_window(ldata, HALL_LIGHT_REACH)
lobj = bpy.data.objects.new(name="King5Fire", object_data=ldata)
sc.collection.objects.link(lobj)

extra_lights = []
for dy, rad, share in HALL_FLAME[1:]:
    l2 = ldata.copy()
    l2.energy = HALL_LIGHT_W * share
    l2.shadow_soft_size = rad
    o2 = bpy.data.objects.new("King5Fire", l2)
    sc.collection.objects.link(o2)
    extra_lights.append((o2, dy, 0.0))
for dy, rad, watts in HALL_GLOW:
    gl = bpy.data.lights.new("King5FireGlow", "POINT")
    gl.color = LIGHT_COLOR
    gl.energy = watts
    gl.shadow_soft_size = rad
    _window(gl, HALL_GLOW_REACH)
    go = bpy.data.objects.new("King5FireGlow", gl)
    sc.collection.objects.link(go)
    extra_lights.append((go, dy, HALL_GLOW_OUT))

_tp = os.path.join(WORK, "tiny_islands.json")
TINY = json.load(open(_tp))["islands"] if os.path.exists(_tp) else []
HIDDEN_SUM = 0.03
FILL_REACH = 6
HIDDEN_GROW = 2

baked = []
for fire_id, fire_name in FIRES:
    f = next(x for x in area["fires"] if x["name"] == fire_name)
    px, py, pz = f["p"]
    lobj.location = (px, -pz, py + HALL_FLAME[0][0])
    for o2, dy, out_ in extra_lights:
        o2.location = (px - out_ * (1.0 if px > 0 else -1.0), -pz, py + dy)
    bpy.context.view_layer.update()
    bpy.ops.object.select_all(action="DESELECT")
    ob.select_set(True)
    bpy.context.view_layer.objects.active = ob
    t1 = time.perf_counter()
    bpy.ops.object.bake(type="DIFFUSE")
    raw = np.empty(LIGHTMAP_RES * LIGHTMAP_RES * 4, dtype=np.float32)
    img.pixels.foreach_get(raw)
    rgb = np.flipud(raw.reshape((LIGHTMAP_RES, LIGHTMAP_RES, 4))[..., :3]).copy()
    for t_ in TINY:
        x0, y0, x1, y1 = [int(math.floor(v * LIGHTMAP_RES)) for v in t_["bbox_uv"]]
        sx = min(LIGHTMAP_RES - 1, max(0, int(t_["from_uv"][0] * LIGHTMAP_RES)))
        sy = min(LIGHTMAP_RES - 1, max(0, int(t_["from_uv"][1] * LIGHTMAP_RES)))
        r0, r1 = LIGHTMAP_RES - 1 - y1, LIGHTMAP_RES - 1 - y0
        rgb[max(0, r0 - 1):min(LIGHTMAP_RES, r1 + 2), max(0, x0 - 1):min(LIGHTMAP_RES, x1 + 2)] = rgb[LIGHTMAP_RES - 1 - sy, sx]
    baked.append((fire_id, fire_name, f, rgb, time.perf_counter() - t1))

# Fill closed-off rim texels so linear filtering / denoising never bleeds dark smudges over collar/waist rims
total = sum(b[3].max(axis=2) for b in baked)
hidden = total < HIDDEN_SUM
for _ in range(HIDDEN_GROW):
    pad = np.pad(hidden, 1, mode="edge")
    hidden = np.zeros_like(hidden)
    for dy in (0, 1, 2):
        for dx in (0, 1, 2):
            hidden |= pad[dy:dy + LIGHTMAP_RES, dx:dx + LIGHTMAP_RES]
known = ~hidden
filled = 0
for _ in range(FILL_REACH):
    kp = np.pad(known, 1, mode="constant").astype(np.float32)
    cnt = np.zeros(known.shape, dtype=np.float32)
    for dy in (0, 1, 2):
        for dx in (0, 1, 2):
            cnt += kp[dy:dy + LIGHTMAP_RES, dx:dx + LIGHTMAP_RES]
    new = (~known) & (cnt > 0)
    for b in baked:
        vp = np.pad(b[3] * known[..., None], ((1, 1), (1, 1), (0, 0)), mode="constant")
        acc = np.zeros_like(b[3])
        for dy in (0, 1, 2):
            for dx in (0, 1, 2):
                acc += vp[dy:dy + LIGHTMAP_RES, dx:dx + LIGHTMAP_RES]
        b[3][new] = acc[new] / cnt[new][:, None]
    filled += int(new.sum())
    known |= new
print("[king5] closed-off rim texels filled: %d" % filled)

entries = []
for fire_id, fire_name, f, rgb, bake_s in baked:
    png = os.path.join(OUT, f"fires_{fire_id}.png")
    stats = write_rgbm_pow4_png(rgb, png)
    meta = {
        "group": "fires",
        "fireId": fire_id,
        "fireIndex": [x["name"] for x in area["fires"]].index(fire_name),
        "firePosition": list(f["p"]),
        "encoding": "rgbm_pow4",
        "power": RGBM_POWER,
        "range": stats["peak"],
        "premultiplyAlpha": False,
        "width": LIGHTMAP_RES,
        "height": LIGHTMAP_RES,
        "cyclesSamples": 64,
        "emitter": "flame",
        "lightWatts": HALL_LIGHT_W,
        "lightColor": list(LIGHT_COLOR),
        "indirectClamp": HALL_CLAMP,
        "diffuseBounces": 4,
        "bakeSeconds": round(bake_s, 2),
        "blockers": "world/layout.json Area 7: floor, walls, pillars, plinths, ceiling and beams as plain diffuse boxes and cylinders",
        "kingPlaced": "upright on plinth left 4, tilt_z_deg 0.0",
        "closedOffTexelsFilled": {"sumBelow": HIDDEN_SUM, "grownTexels": HIDDEN_GROW, "reachTexels": FILL_REACH, "texels": filled},
        "stats": stats,
    }
    jpath = os.path.join(OUT, f"fires_{fire_id}.json")
    with open(jpath, "w", encoding="utf-8") as fh:
        json.dump(meta, fh, indent=2)
        fh.write("\n")
    print("[king5] baked %s peak=%.3f mean=%.4f in %.1fs" % (fire_id, stats["peak"], stats["mean"], bake_s))
    for path, kind in ((png, "lightmap"), (jpath, "lightmap_meta")):
        b = open(path, "rb").read()
        e = {
            "path": os.path.relpath(path, REPO).replace(os.sep, "/"),
            "partId": "ramp.wall-torches-in-holders",
            "kind": kind,
            "group": "fires",
            "fireId": fire_id,
            "bytes": len(b),
            "sha256": hashlib.sha256(b).hexdigest(),
        }
        if kind == "lightmap":
            e.update({"encoding": "rgbm_pow4", "colorSpace": "linear", "width": LIGHTMAP_RES, "height": LIGHTMAP_RES})
        entries.append(e)

mpath = os.path.join(OUT, "manifest.json")
man = json.load(open(mpath))
man["files"] = [e for e in man["files"] if not e["kind"].startswith("lightmap")] + entries
man["lightGroup"] = "fires"
with open(mpath, "w", encoding="utf-8") as fh:
    json.dump(man, fh, indent=2)
    fh.write("\n")
print("[king5] light layers done in %.1fs" % (time.perf_counter() - t0))
