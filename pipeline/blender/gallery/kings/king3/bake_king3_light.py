"""King 3: the fire light of his place, baked onto his second UV set (UVLightmap), the bay's way.

The lead's word of Dec 3 (follow-up 2): one layer a fire, the torches nearest to his plinth among the six
that the look view lights (pillars 2 to 4 on both sides), their flame points from world/layout.json, the
layout's pillars, walls, floor, beams and plinths as plain blockers, the king as he stands there (leaning
as the layout has him). Each layer is packed as the bay packs fires_left2.png: 8-bit RGBA PNG, RGBM with
the multiplier to the power 4, unassociated alpha, top row first, its range in a JSON beside it.

Taken from the bay (pipeline/blender/look/bake_bay1_lightmap.py on origin/agent/blender-gallery-bay1),
copied here and not imported, since that file may not be edited: write_rgbm_pow4_png(), the Cycles settings
(CPU, 64 samples, no adaptive sampling, clamp indirect 1.0, 4 bounces, 4 diffuse, 0 glossy, OIDN, DIFFUSE
pass direct + indirect without colour, margin 12 EXTEND) and the fire as a point light (colour 1.0, 0.50,
0.15; 260 W; soft size 0.11; 0.08 m above the flame point).

Also checks the lean by code: the figure's vertices, placed as the layout gives them, against the layout's
solids. Writes lean_check.json beside this file.

Run after finish_king3.py:
  .tools/blender-4.5.17-linux-x64/blender -b out/work/king3/king3_maps.blend \
      --python pipeline/blender/gallery/kings/king3/bake_king3_light.py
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
REPO = os.path.abspath(os.path.join(HERE, "..", "..", "..", "..", ".."))
sys.path.insert(0, os.path.abspath(os.path.join(HERE, "..", "..")))
from common import load_gallery_layout  # noqa: E402

OUT = os.path.join(REPO, "public", "assets", "gallery", "kings", "king3")
LIGHTMAP_RES = 1024
RGBM_POWER = 4
FIRES = [("left_3", "Wall torch on pillar, left 3"), ("left_4", "Wall torch on pillar, left 4"),
         ("right_3", "Wall torch on pillar, right 3"), ("right_4", "Wall torch on pillar, right 4")]
KING_SOLID = "Gold king, left 3"
BLOCKER_KINDS = ("floor", "wall", "pillar", "plinth", "ceiling")
BLOCKER_ALBEDO = (0.40, 0.34, 0.27)      # plain warm stone; the last bake takes the hall's own surfaces

# three.js world (x, y up, z) -> Blender world (x, -z, y)
C = Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1)))
CI = C.inverted()


def write_rgbm_pow4_png(rgb_top_first, filepath):
    """Encode float32 (H, W, 3) top-row-first irradiance as Phase 0 RGBM power 4 8-bit RGBA PNG (the bay's packer)."""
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
    return {"peak": peak, "mean": float(rgb.mean()), "nonzero_fraction": float((rgb.max(axis=2) > 1e-6).mean()),
            "bytes_exact": bool(np.array_equal(back8, rgba)),
            "max_abs_err_over_peak": float(np.abs(dec - rgb.astype(np.float64)).max() / peak)}


def king_matrix_three(solid, side="left"):
    """As src/world/gallery/kings.ts places the staging king: soles on the plinth's top, turned to the aisle,
    then tilted about his own forward axis (Euler order YXZ: R = Ry * Rz)."""
    cx, cy, cz = solid["centre"]
    height = solid["size"][1]
    facing = math.pi / 2 if side == "left" else -math.pi / 2
    tilt = math.radians(solid.get("tilt_z_deg", 0.0))
    return Matrix.Translation((cx, cy - height / 2, cz)) @ Matrix.Rotation(facing, 4, "Y") @ Matrix.Rotation(tilt, 4, "Z")


area = load_gallery_layout()
king_solid = next(s for s in area["solids"] if s["name"].startswith(KING_SOLID))
# The lean as contact (the lead's ruling of Dec 3, 07:19 MST): the tilt and the offset that solve_lean.py found,
# the same numbers as KING3_LEAN_CONTACT in the loader. world/layout.json itself is not changed.
CONTACT = json.load(open(os.path.join(HERE, "lean_contact.json")))["contact"]
M3 = Matrix.Translation(CONTACT["offset_m"]) @ king_matrix_three(dict(king_solid, tilt_z_deg=CONTACT["tilt_z_deg"]))
ob = next(o for o in bpy.data.objects if o.type == "MESH" and o.name.startswith("king3"))
me = ob.data
ob.matrix_world = C @ M3 @ CI
bpy.context.view_layer.update()

# ----------------------------------------------------------------------------- the lean, checked by code
n = len(me.vertices)
co = np.empty(n * 3, dtype=np.float64)
me.vertices.foreach_get("co", co)
co = co.reshape(n, 3)
mw = np.array(ob.matrix_world)
wb = co @ mw[:3, :3].T + mw[:3, 3]
w3 = np.stack([wb[:, 0], wb[:, 2], -wb[:, 1]], axis=1)          # back to three.js world


def inside_depth(solid, pts):
    """Depth (metres, > 0 inside) of each point in a layout solid (box or upright cylinder), turn_y ignored when 0."""
    c = np.array(solid["centre"], dtype=float)
    s = np.array(solid["size"], dtype=float)
    d = pts - c
    if solid.get("shape") == "cylinder":
        r = s[0] / 2
        radial = r - np.hypot(d[:, 0], d[:, 2])
        axial = s[1] / 2 - np.abs(d[:, 1])
        return np.minimum(radial, axial)
    return np.min(s / 2 - np.abs(d), axis=1)


lean = {"layout": {"name": king_solid["name"], "centre": king_solid["centre"], "size": king_solid["size"],
                   "tilt_z_deg": king_solid.get("tilt_z_deg", 0.0), "turn_y_deg": king_solid.get("turn_y_deg", 0)},
        "placed": "soles' origin at (x, y - size_y / 2, z), turned +90 deg about y to face the aisle, tilted about his own forward axis "
                  "(the world's x) as the staging king is (src/world/gallery/kings.ts)",
        "figure_bounds_three": {"min": [round(float(v), 3) for v in w3.min(0)], "max": [round(float(v), 3) for v in w3.max(0)]},
        "crown_top_three": [round(float(v), 3) for v in w3[int(np.argmax(w3[:, 1]))]],
        "against": []}
for s in area["solids"]:
    if s is king_solid or s.get("shape") not in ("box", "cylinder"):
        continue
    if s.get("kind") not in BLOCKER_KINDS + ("statue", "prop"):
        continue
    c = s["centre"]
    if abs(c[2] - king_solid["centre"][2]) > 6.0 and s.get("kind") in ("statue", "prop", "pillar", "plinth"):
        continue
    dep = inside_depth(s, w3)
    cnt = int((dep > 0).sum())
    row = {"solid": s["name"], "kind": s.get("kind"), "vertices_inside": cnt,
           "deepest_m": round(float(dep.max()), 3) if cnt else 0.0,
           "clear_by_m": round(float(-dep.max()), 3) if not cnt else 0.0}
    if cnt:
        inside = w3[dep > 0]
        row["inside_bounds_three"] = {"min": [round(float(v), 3) for v in inside.min(0)], "max": [round(float(v), 3) for v in inside.max(0)]}
        row["height_on_figure_m"] = [round(float(co[dep > 0][:, 2].min()), 3), round(float(co[dep > 0][:, 2].max()), 3)]
    if cnt or -dep.max() < 1.0:
        lean["against"].append(row)
# the tilt at which he would only touch the pillar he leans toward (nothing is changed by this: it is a number for the lead)
pillar = next((s for s in area["solids"] if s["name"] == "Painted gilded pillar, left 3"), None)
if pillar is not None:
    touch = None
    for tenth in range(0, 181):
        sol = dict(king_solid, tilt_z_deg=tenth / 10.0)
        m = np.array(C @ king_matrix_three(sol) @ CI)
        p_b = co @ m[:3, :3].T + m[:3, 3]
        p3 = np.stack([p_b[:, 0], p_b[:, 2], -p_b[:, 1]], axis=1)
        if inside_depth(pillar, p3).max() > 0:
            touch = tenth / 10.0
            break
    lean["first_touch_of_pillar_left_3_at_tilt_deg"] = touch
# the face's front (skin and eyes between chin and brow), as world points: measure_world_face.py finds the face in the world still by them
info = json.loads(ob["king3_info"])
Hm = 3.5
part = np.zeros(len(me.polygons), dtype=np.int32)
me.attributes["part"].data.foreach_get("value", part)
fv = set()
for p_ in me.polygons:
    if part[p_.index] in (0, 8):
        fv.update(p_.vertices)
fv = np.array(sorted(fv))
cf = co[fv]
sel = (np.abs(cf[:, 0]) < 0.034 * Hm) & (cf[:, 2] > 0.737 * Hm) & (cf[:, 2] < 0.812 * Hm) & (cf[:, 1] < info["head_c_y"] - 0.03 * Hm)
lean["face_points_three"] = [[round(float(v), 4) for v in q] for q in w3[fv[sel]][:: max(1, int(sel.sum() // 400))]]
json.dump(lean, open(os.path.join(HERE, "lean_check.json"), "w"), indent=1)
print("[king3] lean", json.dumps(lean["against"]))

if "--lean-only" in sys.argv:
    sys.exit(0)

# ----------------------------------------------------------------------------- blockers from the layout
t0 = time.perf_counter()
sc = bpy.context.scene
bmat = bpy.data.materials.new("king3_lm_blocker")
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
print("[king3] blockers", len(blockers))

# hide whatever else the scene holds (camera, lights, ground of the stills)
for o in bpy.data.objects:
    if o is not ob and o not in blockers:
        o.hide_render = True
        o.hide_viewport = True

# ----------------------------------------------------------------------------- the king's bounce material and the bake target
img = bpy.data.images.new("king3_fire_bake", LIGHTMAP_RES, LIGHTMAP_RES, alpha=False, float_buffer=True)
img.colorspace_settings.name = "Linear Rec.709"
me.uv_layers.active = me.uv_layers["UVLightmap"]
mat = bpy.data.materials.new("king3_lm_bounce")
mat.use_nodes = True
nt = mat.node_tree
nt.nodes.clear()
out = nt.nodes.new("ShaderNodeOutputMaterial")
bsdf = nt.nodes.new("ShaderNodeBsdfDiffuse")
nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
uvn = nt.nodes.new("ShaderNodeUVMap")
uvn.uv_map = "UVMap"
ta = nt.nodes.new("ShaderNodeTexImage")
ta.image = bpy.data.images.load(os.path.join(OUT, "maps", "king3_albedo.png"), check_existing=True)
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

world = bpy.data.worlds.new("King3BlackWorld")
world.use_nodes = True
bg = world.node_tree.nodes.get("Background")
bg.inputs["Color"].default_value = (0, 0, 0, 1)
bg.inputs["Strength"].default_value = 0.0
sc.world = world

# The hall's emitter (the lead's mail of Dec 3, 2026, 11:39 MST; MEASURED by the audit, task 15, item 3: these sheets were
# baked with a 260 W point light, the hall's with a flame emitter of 500 W). Copied, not imported, from
# pipeline/blender/gallery/architecture/bake_lightmaps.py on origin/agent/gallery-architecture at 613cd4d (the hall of
# 41f56e5; 613cd4d set the top glow light from 60 W to 24 W): the lamp's colour, 500 W shared over four spheres up the
# flame's height, the reach window (1 - (d / reach)^4)^2 of 10 m, three glow lights up the shaft's aisle side with a
# reach of 1.5 m, and clamp indirect 6.0. KING3_EMITTER=point bakes the older way (260 W, colour 1.0, 0.50, 0.15, clamp 1.0).
EMITTER = os.environ.get("KING3_EMITTER", "flame")
HALL_LIGHT_W, HALL_LIGHT_REACH, HALL_CLAMP = 500.0, 10.0, 6.0
HALL_FLAME = [(-0.03, 0.13, 0.22), (0.14, 0.15, 0.30), (0.31, 0.13, 0.28), (0.47, 0.09, 0.20)]     # (height over the fire point, radius, share of the watts)
HALL_GLOW = [(0.68, 0.12, 260.0), (1.00, 0.12, 150.0), (1.40, 0.12, 24.0)]                         # (height, radius, watts)
HALL_GLOW_REACH, HALL_GLOW_OUT = 1.5, 0.40
LIGHT_COLOR = (1.0, 0.60, 0.27) if EMITTER == "flame" else (1.0, 0.50, 0.15)

sc.render.engine = "CYCLES"
sc.cycles.device = "CPU"
sc.cycles.samples = 64
sc.cycles.use_adaptive_sampling = False
sc.cycles.sample_clamp_indirect = HALL_CLAMP if EMITTER == "flame" else 1.0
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

ldata = bpy.data.lights.new(name="King3Fire", type="POINT")
ldata.color = LIGHT_COLOR
ldata.energy = 260.0
ldata.shadow_soft_size = 0.11
lobj = bpy.data.objects.new(name="King3Fire", object_data=ldata)
sc.collection.objects.link(lobj)
extra_lights = []      # (object, height over the fire point, metres toward the aisle)
if EMITTER == "flame":
    # the hall's emitter, built as bake_lightmaps.py of agent/gallery-architecture builds it (see the constants above)
    def _window(light, reach):
        light.use_nodes = True
        nt = light.node_tree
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

    _window(ldata, HALL_LIGHT_REACH)
    ldata.energy = HALL_LIGHT_W * HALL_FLAME[0][2]
    ldata.shadow_soft_size = HALL_FLAME[0][1]
    for dy, rad, share in HALL_FLAME[1:]:
        l2 = ldata.copy()
        l2.energy = HALL_LIGHT_W * share
        l2.shadow_soft_size = rad
        o2 = bpy.data.objects.new("King3Fire", l2)
        sc.collection.objects.link(o2)
        extra_lights.append((o2, dy, 0.0))
    for dy, rad, watts in HALL_GLOW:
        gl = bpy.data.lights.new("King3FireGlow", "POINT")
        gl.color = LIGHT_COLOR
        gl.energy = watts
        gl.shadow_soft_size = rad
        _window(gl, HALL_GLOW_REACH)
        go = bpy.data.objects.new("King3FireGlow", gl)
        sc.collection.objects.link(go)
        extra_lights.append((go, dy, HALL_GLOW_OUT))

entries = []
layers = []
baked = []
_tp = os.path.join(os.path.dirname(os.path.abspath(__file__)), "tiny_islands.json")
TINY = json.load(open(_tp))["islands"] if os.path.exists(_tp) else []
HIDDEN_SUM = float(os.environ.get("KING3_HIDDEN_SUM", "0.03"))      # the four layers' sum below which a texel is closed off from all light (open texels hold 0.1 and more)
FILL_REACH = int(os.environ.get("KING3_FILL_REACH", "6"))         # texels
HIDDEN_GROW = int(os.environ.get("KING3_HIDDEN_GROW", "2"))       # texels: the denoiser carries the dark this far over a rim
RAW_DIR = os.path.join(REPO, "out", "work", "king3")          # the raw layers, kept as working files (git ignores them)
FROM_RAW = os.environ.get("KING3_LIGHT_FROM_RAW") == "1"
for fire_id, fire_name in FIRES:
    f = next(x for x in area["fires"] if x["name"] == fire_name)
    px, py, pz = f["p"]
    lobj.location = (px, -pz, py + (HALL_FLAME[0][0] if EMITTER == "flame" else 0.08))
    for o2, dy, out_ in extra_lights:
        o2.location = (px - out_ * (1.0 if px > 0 else -1.0), -pz, py + dy)      # out_: metres toward the aisle
    bpy.context.view_layer.update()
    bpy.ops.object.select_all(action="DESELECT")
    ob.select_set(True)
    bpy.context.view_layer.objects.active = ob
    t1 = time.perf_counter()
    raw_path = os.path.join(RAW_DIR, f"fire_raw_{fire_id}.npy")
    if FROM_RAW and os.path.exists(raw_path):
        rgb = np.load(raw_path)                       # working only: the mend below tried again without a new bake
    else:
        bpy.ops.object.bake(type="DIFFUSE")
        raw = np.empty(LIGHTMAP_RES * LIGHTMAP_RES * 4, dtype=np.float32)
        img.pixels.foreach_get(raw)
        rgb = np.flipud(raw.reshape((LIGHTMAP_RES, LIGHTMAP_RES, 4))[..., :3]).copy()
        os.makedirs(RAW_DIR, exist_ok=True)
        np.save(raw_path, rgb)
    # small faces that lie alone in the sheet (finish_king3.py, tiny_islands.json; the dark speck by the mouth): each takes
    # the light of the largest face beside it on the mesh
    for t_ in TINY:
        x0, y0, x1, y1 = [int(math.floor(v * LIGHTMAP_RES)) for v in t_["bbox_uv"]]
        sx = min(LIGHTMAP_RES - 1, int(t_["from_uv"][0] * LIGHTMAP_RES))
        sy = min(LIGHTMAP_RES - 1, int(t_["from_uv"][1] * LIGHTMAP_RES))
        r0, r1 = LIGHTMAP_RES - 1 - y1, LIGHTMAP_RES - 1 - y0          # the layer's rows run from the top
        t_.setdefault("light_before", {})[fire_id] = round(float(rgb[max(0, r0):r1 + 1, max(0, x0):x1 + 1].max(axis=2).mean()), 3)
        t_.setdefault("light_after", {})[fire_id] = round(float(rgb[LIGHTMAP_RES - 1 - sy, sx].max()), 3)
        rgb[max(0, r0 - 1):r1 + 2, max(0, x0 - 1):x1 + 2] = rgb[LIGHTMAP_RES - 1 - sy, sx]
    baked.append((fire_id, fire_name, f, rgb, time.perf_counter() - t1))

# ----------------------------------------------------------------------------- closed-off texels at a rim, mended
# Found Dec 3, 2026 (two dark smudges at the neck's base in the world still; measure_neck.py): faces of the skin that run
# on under the collar's rim. Their texels below the rim are closed off from every fire and every bounce and hold nothing in
# any of the four layers; the sheet is read with linear filtering (and the bake's denoiser works across the rim), so that
# dark came up over the rim onto the open neck. Mended here on the raw layers: a texel that holds less than HIDDEN_SUM in
# the four layers together is closed off; the closed-off texels, grown by HIDDEN_GROW texels, take the mean of their open neighbours,
# FILL_REACH texels deep. What lies deeper stays dark and is never seen.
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
print("[king3] closed-off texels at rims filled: %d (closed off and grown: %d of %d)" % (filled, int(hidden.sum()), hidden.size))

for fire_id, fire_name, f, rgb, bake_s in baked:
    t1 = time.perf_counter() - bake_s
    png = os.path.join(OUT, f"fires_{fire_id}.png")
    stats = write_rgbm_pow4_png(rgb, png)
    meta = {"group": "fires", "fireId": fire_id, "fireIndex": [x["name"] for x in area["fires"]].index(fire_name),
            "firePosition": list(f["p"]), "encoding": "rgbm_pow4", "power": RGBM_POWER, "range": stats["peak"],
            "premultiplyAlpha": False, "width": LIGHTMAP_RES, "height": LIGHTMAP_RES, "cyclesSamples": 64,
            "emitter": EMITTER, "lightWatts": HALL_LIGHT_W if EMITTER == "flame" else 260.0, "lightColor": list(LIGHT_COLOR),
            "indirectClamp": HALL_CLAMP if EMITTER == "flame" else 1.0,
            "diffuseBounces": 4, "bakeSeconds": round(time.perf_counter() - t1, 2),
            "blockers": "world/layout.json Area 7: floor, walls, pillars, plinths, ceiling and beams as plain diffuse boxes and cylinders",
            "kingPlaced": "as the layout has him: tilt_z_deg %.1f" % king_solid.get("tilt_z_deg", 0.0),
            "closedOffTexelsFilled": {"sumBelow": HIDDEN_SUM, "grownTexels": HIDDEN_GROW, "reachTexels": FILL_REACH, "texels": filled}, "stats": stats}
    jpath = os.path.join(OUT, f"fires_{fire_id}.json")
    with open(jpath, "w", encoding="utf-8") as fh:
        json.dump(meta, fh, indent=2)
        fh.write("\n")
    layers.append(meta)
    print("[king3] baked", fire_id, "peak %.3f mean %.4f in %.1f s" % (stats["peak"], stats["mean"], time.perf_counter() - t1))
    for path, kind in ((png, "lightmap"), (jpath, "lightmap_meta")):
        b = open(path, "rb").read()
        e = {"path": os.path.relpath(path, REPO).replace(os.sep, "/"), "partId": "ramp.wall-torches-in-holders", "kind": kind,
             "group": "fires", "fireId": fire_id, "bytes": len(b), "sha256": hashlib.sha256(b).hexdigest()}
        if kind == "lightmap":
            e.update({"encoding": "rgbm_pow4", "colorSpace": "linear", "width": LIGHTMAP_RES, "height": LIGHTMAP_RES})
        entries.append(e)

mpath = os.path.join(OUT, "manifest.json")
man = json.load(open(mpath))
man["files"] = [e for e in man["files"] if not e["kind"].startswith("lightmap")] + entries
man["lightGroup"] = "fires"
json.dump(man, open(mpath, "w"), indent=1)
print("[king3] light layers done in %.1f s" % (time.perf_counter() - t0))
