"""Path-trace the fixed lightmap for Bay Left 1's single torch (areas[7].fires[0]) in Cycles.

Follows Phase 0 measured settings (pipeline/blender/test/report/report.md & encode.py):
  - Cycles CPU, black world, max_bounces=4, diffuse_bounces=4, glossy_bounces=0
  - 64 samples, use_adaptive_sampling=False, sample_clamp_indirect=1.0
  - DIFFUSE pass (direct + indirect, use_pass_color=False) -> linear irradiance
  - Encoded as 8-bit RGBA PNG, RGBM power 4, unassociated alpha, top row first
  - JSON metadata beside it with peak range, fire position, and light group 'fires'

Also writes public/assets/gallery/bay1/manifest.json with part ids, tris/dimensions, and sha256.

Run via:
  .tools/blender-4.5.17-linux-x64/blender --background --python pipeline/blender/look/bake_bay1_lightmap.py
"""
import hashlib
import json
import os
import sys
import time

import bpy
import numpy as np
import OpenImageIO as oiio

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "gallery")))
from common import (
    OUT_WORK_DIR,
    PUBLIC_BAY1_DIR,
    PUBLIC_MAPS_DIR,
    load_gallery_layout,
    three_to_blender,
)

LIGHTMAP_RES = 1024
RGBM_POWER = 4

PART_IDS = {
    "king_left1": "gallery.gold-kings-eight-designs",
    "plinth_left1": "gallery.plinths-under-the-kings",
    "pillar_left2": "pillars.painted-gilded-columns-and-pillars",
    "torch_left2": "ramp.wall-torches-in-holders",
    "wall_left_bay1": "gallery.painted-side-walls-of-the-gallery",
    "floor_bay1": "ramp.stone-floor-slabs",
}


def sha256_file(path):
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(65536), b""):
            h.update(chunk)
    return h.hexdigest()


def write_rgbm_pow4_png(rgb_top_first, filepath):
    """Encode float32 (H, W, 3) top-row-first irradiance as Phase 0 RGBM power 4 8-bit RGBA PNG."""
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

    # Verify round-trip error numerically (never open lightmap PNG as a picture!)
    cfg = oiio.ImageSpec()
    cfg.attribute("oiio:UnassociatedAlpha", 1)
    inp = oiio.ImageInput.open(filepath, cfg)
    back8 = np.asarray(inp.read_image(0, 0, 0, 4, "uint8")).reshape(h, w, 4)
    inp.close()
    dec = (
        back8[..., :3].astype(np.float64)
        / 255.0
        * ((back8[..., 3:4].astype(np.float64) / 255.0) ** RGBM_POWER)
        * peak
    )
    abs_err = np.abs(dec - rgb.astype(np.float64)).max()
    return {
        "peak": peak,
        "mean": float(rgb.mean()),
        "nonzero_fraction": float((rgb.max(axis=2) > 1e-6).mean()),
        "bytes_exact": bool(np.array_equal(back8, rgba)),
        "max_abs_err_over_peak": float(abs_err / peak),
    }


def write_manifest(low_objs, only_king1=False):
    """Write public/assets/gallery/bay1/manifest.json listing every shipping file, part id, tris/px, and sha256."""
    tri_map = {
        o.name: sum(max(0, len(p.vertices) - 2) for p in o.data.polygons)
        for o in low_objs
    }
    part_items = [("king_left1", PART_IDS["king_left1"])] if only_king1 else list(PART_IDS.items())
    files = []

    # 1. GLB models
    for name, part_id in part_items:
        rel = f"{name}.glb"
        full = os.path.join(PUBLIC_BAY1_DIR, rel)
        files.append({
            "path": f"public/assets/gallery/bay1/{rel}",
            "partId": part_id,
            "kind": "model",
            "triangles": tri_map[name],
            "bytes": os.path.getsize(full),
            "sha256": sha256_file(full),
        })

    # 2. Baked PBR maps
    for name, part_id in part_items:
        for suffix, cs in [("albedo", "sRGB"), ("normal", "linear"), ("orm", "linear")]:
            rel = f"maps/{name}_{suffix}.png"
            full = os.path.join(PUBLIC_BAY1_DIR, rel)
            inp = oiio.ImageInput.open(full)
            spec = inp.spec()
            w, h = spec.width, spec.height
            inp.close()
            files.append({
                "path": f"public/assets/gallery/bay1/{rel}",
                "partId": part_id,
                "kind": f"map_{suffix}",
                "colorSpace": cs,
                "width": w,
                "height": h,
                "bytes": os.path.getsize(full),
                "sha256": sha256_file(full),
            })

    # 3. Baked lightmaps + metadata JSON (group: fires)
    lm_entries = [
        ("fires_left2_king1", "gallery.gold-kings-eight-designs"),
        ("fires_left3_king1", "gallery.gold-kings-eight-designs"),
        ("fires_left4_king1", "gallery.gold-kings-eight-designs"),
        ("fires_right2_king1", "gallery.gold-kings-eight-designs"),
        ("fires_right3_king1", "gallery.gold-kings-eight-designs"),
    ]
    if not only_king1:
        lm_entries.insert(0, ("fires_left2", "ramp.wall-torches-in-holders"))
    for lm_stem, lm_part in lm_entries:
        lm_png = os.path.join(PUBLIC_BAY1_DIR, f"{lm_stem}.png")
        lm_json = os.path.join(PUBLIC_BAY1_DIR, f"{lm_stem}.json")
        if not (os.path.exists(lm_png) and os.path.exists(lm_json)):
            continue
        inp = oiio.ImageInput.open(lm_png)
        spec = inp.spec()
        lm_w, lm_h = spec.width, spec.height
        inp.close()
        files.append({
            "path": f"public/assets/gallery/bay1/{lm_stem}.png",
            "partId": lm_part,
            "kind": "lightmap",
            "group": "fires",
            "encoding": "rgbm_pow4",
            "colorSpace": "linear",
            "width": lm_w,
            "height": lm_h,
            "bytes": os.path.getsize(lm_png),
            "sha256": sha256_file(lm_png),
        })
        files.append({
            "path": f"public/assets/gallery/bay1/{lm_stem}.json",
            "partId": lm_part,
            "kind": "lightmap_meta",
            "group": "fires",
            "bytes": os.path.getsize(lm_json),
            "sha256": sha256_file(lm_json),
        })
    sheets_json = os.path.join(PUBLIC_BAY1_DIR, "sheets.json")
    if os.path.exists(sheets_json):
        files.append({
            "path": "public/assets/gallery/bay1/sheets.json",
            "partId": "gallery.gold-kings-eight-designs",
            "kind": "lightmap_index",
            "group": "fires",
            "bytes": os.path.getsize(sheets_json),
            "sha256": sha256_file(sheets_json),
        })

    manifest = {
        "unit": "gallery",
        "bay": "bay_left_1",
        "areaId": "7",
        "kingDesign": "King 1 (T-D)",
        "lightGroup": "fires",
        "textureFormatNote": "PNG fallback used (toktx/ktx not installed on build host); albedo sRGB, normal/orm/lightmap linear.",
        "files": files,
    }
    mpath = os.path.join(PUBLIC_BAY1_DIR, "manifest.json")
    with open(mpath, "w", encoding="utf-8") as f:
        json.dump(manifest, f, indent=2)
        f.write("\n")
    print(f"Wrote {mpath} ({len(files)} entries)")


def main():
    t0 = time.perf_counter()
    blend_path = os.path.join(OUT_WORK_DIR, "bay1_scene.blend")
    bpy.ops.wm.open_mainfile(filepath=blend_path)
    area = load_gallery_layout()
    fire_three = area["fires"][0]["p"]  # [-3.4, -1.0, -77.35]
    fire_bl = three_to_blender(fire_three[0], fire_three[1], fire_three[2])

    # Hide high-poly collection; show only the 6 low-poly bay objects for lightmap baking
    low_objs = [bpy.data.objects[name] for name in PART_IDS.keys()]
    for o in bpy.data.objects:
        vis = o in low_objs
        o.hide_viewport = not vis
        o.hide_render = not vis

    # Attach baked albedo maps onto the low-poly meshes so Cycles indirect diffuse bounce
    # carries the real warm gold, lapis blue, terracotta, and sandstone bounce colour!
    img_lm = bpy.data.images.new("fires_left2_bake", LIGHTMAP_RES, LIGHTMAP_RES, alpha=False, float_buffer=True)
    img_lm.colorspace_settings.name = "Linear Rec.709"

    for obj in low_objs:
        obj.data.uv_layers.active = obj.data.uv_layers["UVLightmap"]
        mat = bpy.data.materials.new(name=f"__lm_bounce_{obj.name}__")
        mat.use_nodes = True
        nt = mat.node_tree
        nt.nodes.clear()
        out = nt.nodes.new("ShaderNodeOutputMaterial")
        bsdf = nt.nodes.new("ShaderNodeBsdfDiffuse")
        nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])

        # Load baked sRGB albedo using UVMap for physically accurate indirect bounce color
        uv_pbr = nt.nodes.new("ShaderNodeUVMap")
        uv_pbr.uv_map = "UVMap"
        tex_alb = nt.nodes.new("ShaderNodeTexImage")
        alb_img = bpy.data.images.load(os.path.join(PUBLIC_MAPS_DIR, f"{obj.name}_albedo.png"), check_existing=True)
        alb_img.colorspace_settings.name = "sRGB"
        tex_alb.image = alb_img
        nt.links.new(uv_pbr.outputs["UV"], tex_alb.inputs["Vector"])
        nt.links.new(tex_alb.outputs["Color"], bsdf.inputs["Color"])

        # Active target node for lightmap bake
        target = nt.nodes.new("ShaderNodeTexImage")
        target.image = img_lm
        for n in nt.nodes:
            n.select = False
        target.select = True
        nt.nodes.active = target

        obj.data.materials.clear()
        obj.data.materials.append(mat)

    # Black world (no sky / ambient light; only the bay's own torch!)
    scene = bpy.context.scene
    world = bpy.data.worlds.new("Bay1BlackWorld")
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    if bg:
        bg.inputs["Color"].default_value = (0.0, 0.0, 0.0, 1.0)
        bg.inputs["Strength"].default_value = 0.0
    scene.world = world

    # Hall's exact 500 W flame emitter from agent/gallery-architecture (41f56e5):
    #   emitter="flame", 500.0 W, lightColor=(1.0, 0.60, 0.27), lightReach=10.0 m, indirectClamp=6.0, bounces=4
    LIGHT_COLOR = (1.0, 0.60, 0.27)
    LIGHT_W = 500.0
    LIGHT_REACH = 10.0
    INDIRECT_CLAMP = 6.0
    FLAME = [(-0.03, 0.13, 0.22), (0.14, 0.15, 0.30), (0.31, 0.13, 0.28), (0.47, 0.09, 0.20)]
    GLOW = [(0.68, 0.12, 260.0), (1.00, 0.12, 150.0), (1.40, 0.12, 60.0)]
    GLOW_REACH = 1.5
    GLOW_OUT = 0.40

    def _make_windowed_point(name, energy, radius, reach):
        ld = bpy.data.lights.new(name=name, type="POINT")
        ld.color = LIGHT_COLOR
        ld.energy = energy
        ld.shadow_soft_size = radius
        ld.use_nodes = True
        nt = ld.node_tree
        em = next(n for n in nt.nodes if n.type == "EMISSION")
        lp = nt.nodes.new("ShaderNodeLightPath")
        def mnode(op, a, b=None):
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
        q = mnode("POWER", mnode("DIVIDE", lp.outputs["Ray Length"], reach), 4.0)
        wdw = mnode("POWER", mnode("MAXIMUM", mnode("SUBTRACT", 1.0, q), 0.0), 2.0)
        nt.links.new(wdw, em.inputs["Strength"])
        lo = bpy.data.objects.new(name=name, object_data=ld)
        scene.collection.objects.link(lo)
        return lo

    emitter_nodes = []
    for idx_f, (dy, rad, share) in enumerate(FLAME):
        emitter_nodes.append((_make_windowed_point(f"Flame_{idx_f}", LIGHT_W * share, rad, LIGHT_REACH), dy, 0.0))
    for idx_g, (dy, rad, watts) in enumerate(GLOW):
        emitter_nodes.append((_make_windowed_point(f"Glow_{idx_g}", watts, rad, GLOW_REACH), dy, GLOW_OUT))

    # Cycles lightmap settings matching agent/gallery-architecture (41f56e5)
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = 64
    scene.cycles.use_adaptive_sampling = False
    scene.cycles.sample_clamp_indirect = INDIRECT_CLAMP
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

    only_king1 = os.environ.get("ONLY_KING1") == "1"
    bake_objs = [o for o in low_objs if o.name == "king_left1"] if only_king1 else low_objs

    # Determine King 1 world-space center (Three.js coords) to find every torch within LIGHT_REACH = 10.0 m
    king_obj = bpy.data.objects["king_left1"]
    k_pts = np.array([king_obj.matrix_world @ v.co for v in king_obj.data.vertices])
    k_center_three = np.array([
        float(0.5 * (k_pts[:, 0].min() + k_pts[:, 0].max())),
        float(0.5 * (k_pts[:, 2].min() + k_pts[:, 2].max())),
        float(-0.5 * (k_pts[:, 1].min() + k_pts[:, 1].max())),
    ])

    torches_to_bake = []
    if only_king1:
        for fi, fire_entry in enumerate(area["fires"]):
            fp = fire_entry["p"]
            dist = float(np.linalg.norm(np.array(fp) - k_center_three))
            if dist <= LIGHT_REACH:
                # Parse side & pillar number from name e.g. "Wall torch, left 2"
                parts = fire_entry["name"].split(", ")[-1].split(" ")
                side, num = parts[0], parts[1]
                torches_to_bake.append((fi, f"{side}_{num}", f"fires_{side}{num}_king1", fp, round(dist, 2)))
    else:
        torches_to_bake.append((0, "left_2", "fires_left2", fire_three, 1.44))

    king1_sheets = []
    for fi, fire_id, out_stem, fp_three, dist_m in torches_to_bake:
        t_start = time.perf_counter()
        fp_bl = three_to_blender(fp_three[0], fp_three[1], fp_three[2])
        inward_sign = -1.0 if fp_three[0] > 0 else 1.0
        for lo, dy, out_m in emitter_nodes:
            lo.location = (fp_bl.x + inward_sign * out_m, fp_bl.y, fp_bl.z + dy)

        img_lm.pixels.foreach_set(np.zeros(LIGHTMAP_RES * LIGHTMAP_RES * 4, dtype=np.float32))
        bpy.ops.object.select_all(action="DESELECT")
        for obj in bake_objs:
            obj.select_set(True)
        bpy.context.view_layer.objects.active = bake_objs[0]

        bpy.ops.object.bake(type="DIFFUSE")

        raw = np.empty(LIGHTMAP_RES * LIGHTMAP_RES * 4, dtype=np.float32)
        img_lm.pixels.foreach_get(raw)
        rgb_bottom_first = raw.reshape((LIGHTMAP_RES, LIGHTMAP_RES, 4))[..., :3]
        rgb_top_first = np.flipud(rgb_bottom_first)

        lm_png_path = os.path.join(PUBLIC_BAY1_DIR, f"{out_stem}.png")
        stats = write_rgbm_pow4_png(rgb_top_first, lm_png_path)
        elapsed = time.perf_counter() - t_start

        meta = {
            "group": "fires",
            "fireId": fire_id,
            "fireIndex": fi,
            "target": "king_left1" if only_king1 else "bay1_all",
            "firePosition": list(fp_three),
            "distanceToKingM": dist_m,
            "emitter": "flame",
            "watts": LIGHT_W,
            "lightColor": list(LIGHT_COLOR),
            "lightReach": LIGHT_REACH,
            "indirectClamp": INDIRECT_CLAMP,
            "encoding": "rgbm_pow4",
            "power": RGBM_POWER,
            "range": stats["peak"],
            "premultiplyAlpha": False,
            "width": LIGHTMAP_RES,
            "height": LIGHTMAP_RES,
            "cyclesSamples": 64,
            "diffuseBounces": 4,
            "bakeSeconds": round(elapsed, 2),
            "stats": stats,
        }
        lm_json_path = os.path.join(PUBLIC_BAY1_DIR, f"{out_stem}.json")
        with open(lm_json_path, "w", encoding="utf-8") as f:
            json.dump(meta, f, indent=2)
            f.write("\n")

        king1_sheets.append({
            "file": f"{out_stem}.png",
            "fireId": fire_id,
            "torchIndex": fi,
            "range": stats["peak"],
            "distanceToKingM": dist_m,
        })
        print(
            f"Baked {out_stem}.png ({LIGHTMAP_RES}x{LIGHTMAP_RES}, flame {LIGHT_W:.0f}W, d={dist_m:.2f}m) in {elapsed:.1f}s: "
            f"peak={stats['peak']:.4f}, mean={stats['mean']:.5f}, "
            f"coverage={stats['nonzero_fraction']*100:.1f}%, "
            f"exact={stats['bytes_exact']}, max_err/peak={stats['max_abs_err_over_peak']:.6f}"
        )

    if only_king1 and king1_sheets:
        glb_path = os.path.join(PUBLIC_BAY1_DIR, "king_left1.glb")
        sheets_doc = {
            "what": "King 1's own baked light, one sheet per torch within 10 m, baked on his current mesh with the hall's 500 W flame emitter.",
            "target": "king_left1",
            "model": "public/assets/gallery/bay1/king_left1.glb",
            "modelSha256": sha256_file(glb_path) if os.path.exists(glb_path) else "",
            "emitter": "flame",
            "watts": LIGHT_W,
            "lightColor": list(LIGHT_COLOR),
            "lightReach": LIGHT_REACH,
            "indirectClamp": INDIRECT_CLAMP,
            "encoding": "rgbm_pow4",
            "power": RGBM_POWER,
            "width": LIGHTMAP_RES,
            "height": LIGHTMAP_RES,
            "sheets": king1_sheets,
        }
        sheets_path = os.path.join(PUBLIC_BAY1_DIR, "sheets.json")
        with open(sheets_path, "w", encoding="utf-8") as f:
            json.dump(sheets_doc, f, indent=2)
            f.write("\n")
        print(f"Wrote {sheets_path} ({len(king1_sheets)} sheets)")

    write_manifest(low_objs, only_king1=only_king1)


if __name__ == "__main__":
    main()
