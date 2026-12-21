#!/usr/bin/env python3
"""
Blender 4.5.17 LTS Cycles generator for Area 9 (Escape) tileable sand-flood PBR maps.

Produces seamless 512x512 Cycles-baked textures for `escape_desert_sand_flood`
(`escape_sand_flood_interior`, `escape_sand_flood_ramp`, and `escape_desert_sand_cone`
fallback), replacing the procedural canvas sand-flood textures in src/world/escape/textures.ts:
  - public/assets/escape/maps/sand_flood_albedo.png    (sRGB RGB, warm weathered tomb sand)
  - public/assets/escape/maps/sand_flood_roughness.png (Linear 8-bit grayscale)
  - public/assets/escape/maps/sand_flood_bump.png      (Linear 8-bit grayscale height for bumpMap)
  - public/assets/escape/sand_flood_maps_manifest.json

Seamless tiling is guaranteed mathematically by mapping UV (u, v) onto a 4D flat torus:
  (cos(2*pi*u), sin(2*pi*u), cos(2*pi*v), sin(2*pi*v))
and feeding that into Blender 4.5 4D Noise Texture nodes + periodic wave ripples.

Run:
  blender --background --factory-startup --python pipeline/blender/escape/build_sand_flood_maps.py
"""

import hashlib
import json
import math
import os
import sys

import bpy

REPO_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", ".."))
OUT_MAPS_DIR = os.path.join(REPO_ROOT, "public", "assets", "escape", "maps")
MANIFEST_PATH = os.path.join(REPO_ROOT, "public", "assets", "escape", "sand_flood_maps_manifest.json")

TEX_SIZE = 512
TWO_PI = 2.0 * math.pi


def sha256_file(path: str) -> str:
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(65536), b""):
            h.update(chunk)
    return h.hexdigest()


def reset_scene() -> None:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = 16
    scene.cycles.use_denoising = False
    scene.cycles.max_bounces = 1
    scene.render.bake.margin = 0
    scene.render.bake.use_clear = True
    scene.view_settings.view_transform = "Standard"
    scene.view_settings.look = "None"
    scene.view_settings.exposure = 0.0
    scene.view_settings.gamma = 1.0


def create_bake_plane() -> bpy.types.Object:
    bpy.ops.mesh.primitive_plane_add(size=2.0, location=(0.0, 0.0, 0.0))
    obj = bpy.context.active_object
    obj.name = "SandFloodBakePlane"
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    return obj


def add_math(nodes, op: str, val0=None, val1=None, clamp: bool = False):
    n = nodes.new("ShaderNodeMath")
    n.operation = op
    n.use_clamp = clamp
    if val0 is not None:
        n.inputs[0].default_value = val0
    if val1 is not None:
        n.inputs[1].default_value = val1
    return n


def build_seamless_torus_coords(nodes, links, uv_out, radius: float = 1.0):
    """Map UV (u, v) -> 3D Vector (r*cos(2pi u), r*sin(2pi u), r*cos(2pi v)) and W = r*sin(2pi v)."""
    sep = nodes.new("ShaderNodeSeparateXYZ")
    links.new(uv_out, sep.inputs["Vector"])

    u_ang = add_math(nodes, "MULTIPLY", val1=TWO_PI)
    links.new(sep.outputs["X"], u_ang.inputs[0])

    v_ang = add_math(nodes, "MULTIPLY", val1=TWO_PI)
    links.new(sep.outputs["Y"], v_ang.inputs[0])

    cos_u = add_math(nodes, "COSINE")
    links.new(u_ang.outputs[0], cos_u.inputs[0])
    sin_u = add_math(nodes, "SINE")
    links.new(u_ang.outputs[0], sin_u.inputs[0])

    cos_v = add_math(nodes, "COSINE")
    links.new(v_ang.outputs[0], cos_v.inputs[0])
    sin_v = add_math(nodes, "SINE")
    links.new(v_ang.outputs[0], sin_v.inputs[0])

    r_cos_u = add_math(nodes, "MULTIPLY", val1=radius)
    links.new(cos_u.outputs[0], r_cos_u.inputs[0])
    r_sin_u = add_math(nodes, "MULTIPLY", val1=radius)
    links.new(sin_u.outputs[0], r_sin_u.inputs[0])
    r_cos_v = add_math(nodes, "MULTIPLY", val1=radius)
    links.new(cos_v.outputs[0], r_cos_v.inputs[0])
    r_sin_v = add_math(nodes, "MULTIPLY", val1=radius)
    links.new(sin_v.outputs[0], r_sin_v.inputs[0])

    comb = nodes.new("ShaderNodeCombineXYZ")
    links.new(r_cos_u.outputs[0], comb.inputs["X"])
    links.new(r_sin_u.outputs[0], comb.inputs["Y"])
    links.new(r_cos_v.outputs[0], comb.inputs["Z"])

    return comb.outputs["Vector"], r_sin_v.outputs[0], sep.outputs["X"], sep.outputs["Y"]


def add_4d_noise(nodes, links, vec_out, w_out, scale: float, detail: float, roughness: float, w_offset: float = 0.0):
    noise = nodes.new("ShaderNodeTexNoise")
    noise.noise_dimensions = "4D"
    noise.inputs["Scale"].default_value = scale
    noise.inputs["Detail"].default_value = detail
    noise.inputs["Roughness"].default_value = roughness
    links.new(vec_out, noise.inputs["Vector"])
    if w_offset != 0.0:
        w_add = add_math(nodes, "ADD", val1=w_offset)
        links.new(w_out, w_add.inputs[0])
        links.new(w_add.outputs[0], noise.inputs["W"])
    else:
        links.new(w_out, noise.inputs["W"])
    return noise.outputs["Fac"]


def build_sand_flood_material(mode: str) -> bpy.types.Material:
    """
    Build a Cycles EMIT material outputting one of:
      - 'albedo'    : warm weathered tomb-sand ochre (linear values that bake to sRGB matching escape_desert_sand_flood)
      - 'roughness' : linear grayscale roughness (0.88..0.99)
      - 'bump'      : linear grayscale height (0.12..0.95) for Three.js bumpMap
    """
    mat = bpy.data.materials.new(name=f"SandFlood_{mode}")
    mat.use_nodes = True
    nt = mat.node_tree
    nodes = nt.nodes
    links = nt.links
    nodes.clear()

    out = nodes.new("ShaderNodeOutputMaterial")
    emit = nodes.new("ShaderNodeEmission")
    links.new(emit.outputs["Emission"], out.inputs["Surface"])

    tex_coord = nodes.new("ShaderNodeTexCoord")
    torus_vec, torus_w, u_out, v_out = build_seamless_torus_coords(nodes, links, tex_coord.outputs["UV"], radius=1.0)

    # 1. Broad seamless wind-drift undulation (low frequency)
    drift_n = add_4d_noise(nodes, links, torus_vec, torus_w, scale=1.45, detail=4.0, roughness=0.55, w_offset=0.17)

    # 2. Medium seamless ripple-warp field so ripples meander organically
    warp_n = add_4d_noise(nodes, links, torus_vec, torus_w, scale=2.6, detail=5.0, roughness=0.58, w_offset=3.41)
    warp_centered = add_math(nodes, "SUBTRACT", val1=0.5)
    links.new(warp_n, warp_centered.inputs[0])
    warp_amp = add_math(nodes, "MULTIPLY", val1=1.35)
    links.new(warp_centered.outputs[0], warp_amp.inputs[0])

    # 3. Primary asymmetric wind-blown sand ripples along V (12 cycles per tile, seamless because integer cycles + periodic warp)
    v_cycles = add_math(nodes, "MULTIPLY", val1=12.0)
    links.new(v_out, v_cycles.inputs[0])
    phase_v = add_math(nodes, "ADD")
    links.new(v_cycles.outputs[0], phase_v.inputs[0])
    links.new(warp_amp.outputs[0], phase_v.inputs[1])
    phase_rad = add_math(nodes, "MULTIPLY", val1=TWO_PI)
    links.new(phase_v.outputs[0], phase_rad.inputs[0])

    # Asymmetric lee/windward crest profile: sin(phi) + 0.24 * sin(2*phi - 0.55)
    sin1 = add_math(nodes, "SINE")
    links.new(phase_rad.outputs[0], sin1.inputs[0])

    phase2 = add_math(nodes, "MULTIPLY", val1=2.0)
    links.new(phase_rad.outputs[0], phase2.inputs[0])
    phase2_shift = add_math(nodes, "SUBTRACT", val1=0.55)
    links.new(phase2.outputs[0], phase2_shift.inputs[0])
    sin2 = add_math(nodes, "SINE")
    links.new(phase2_shift.outputs[0], sin2.inputs[0])
    sin2_w = add_math(nodes, "MULTIPLY", val1=0.24)
    links.new(sin2.outputs[0], sin2_w.inputs[0])

    rip_sum = add_math(nodes, "ADD")
    links.new(sin1.outputs[0], rip_sum.inputs[0])
    links.new(sin2_w.outputs[0], rip_sum.inputs[1])
    # Map roughly [-1.24, 1.24] -> [0, 1]
    rip_mul = add_math(nodes, "MULTIPLY", val1=0.40)
    links.new(rip_sum.outputs[0], rip_mul.inputs[0])
    ripple = add_math(nodes, "ADD", val1=0.50, clamp=True)
    links.new(rip_mul.outputs[0], ripple.inputs[0])

    # 4. Secondary cross-grain dust streaks & fine quartz/sand grains (seamless 4D)
    fine_n = add_4d_noise(nodes, links, torus_vec, torus_w, scale=9.5, detail=6.0, roughness=0.62, w_offset=7.83)
    grain_n = add_4d_noise(nodes, links, torus_vec, torus_w, scale=34.0, detail=4.0, roughness=0.70, w_offset=12.19)
    pebble_n = add_4d_noise(nodes, links, torus_vec, torus_w, scale=22.0, detail=2.0, roughness=0.45, w_offset=19.61)

    # Sparse tiny limestone/quartz grit specks (pebble_n > 0.78)
    pebble_ramp = nodes.new("ShaderNodeValToRGB")
    pebble_ramp.color_ramp.elements[0].position = 0.76
    pebble_ramp.color_ramp.elements[0].color = (0.0, 0.0, 0.0, 1.0)
    pebble_ramp.color_ramp.elements[1].position = 0.86
    pebble_ramp.color_ramp.elements[1].color = (1.0, 1.0, 1.0, 1.0)
    links.new(pebble_n, pebble_ramp.inputs["Fac"])

    if mode == "bump":
        # Height = 0.16 + 0.56 * ripple + 0.14 * drift + 0.10 * grain + 0.06 * pebble
        t1 = add_math(nodes, "MULTIPLY", val1=0.56)
        links.new(ripple.outputs[0], t1.inputs[0])
        t2 = add_math(nodes, "MULTIPLY", val1=0.14)
        links.new(drift_n, t2.inputs[0])
        t3 = add_math(nodes, "MULTIPLY", val1=0.10)
        links.new(grain_n, t3.inputs[0])
        t4 = add_math(nodes, "MULTIPLY", val1=0.06)
        links.new(pebble_ramp.outputs["Color"], t4.inputs[0])

        s1 = add_math(nodes, "ADD", val1=0.16)
        links.new(t1.outputs[0], s1.inputs[0])
        s2 = add_math(nodes, "ADD")
        links.new(s1.outputs[0], s2.inputs[0])
        links.new(t2.outputs[0], s2.inputs[1])
        s3 = add_math(nodes, "ADD")
        links.new(s2.outputs[0], s3.inputs[0])
        links.new(t3.outputs[0], s3.inputs[1])
        h_out = add_math(nodes, "ADD", clamp=True)
        links.new(s3.outputs[0], h_out.inputs[0])
        links.new(t4.outputs[0], h_out.inputs[1])

        links.new(h_out.outputs[0], emit.inputs["Color"])

    elif mode == "roughness":
        # Roughness = 0.87 + 0.08 * (1 - ripple) + 0.04 * grain - 0.05 * pebble (slight quartz glint)
        inv_rip = add_math(nodes, "SUBTRACT", val0=1.0)
        links.new(ripple.outputs[0], inv_rip.inputs[1])
        r1 = add_math(nodes, "MULTIPLY", val1=0.08)
        links.new(inv_rip.outputs[0], r1.inputs[0])
        r2 = add_math(nodes, "MULTIPLY", val1=0.04)
        links.new(grain_n, r2.inputs[0])
        r3 = add_math(nodes, "MULTIPLY", val1=-0.05)
        links.new(pebble_ramp.outputs["Color"], r3.inputs[0])

        rs1 = add_math(nodes, "ADD", val1=0.87)
        links.new(r1.outputs[0], rs1.inputs[0])
        rs2 = add_math(nodes, "ADD")
        links.new(rs1.outputs[0], rs2.inputs[0])
        links.new(r2.outputs[0], rs2.inputs[1])
        r_out = add_math(nodes, "ADD", clamp=True)
        links.new(rs2.outputs[0], r_out.inputs[0])
        links.new(r3.outputs[0], r_out.inputs[1])

        links.new(r_out.outputs[0], emit.inputs["Color"])

    else:  # albedo
        # Combine ripple, drift, fine dust, and grain into a warm weathered tomb-sand tone
        # Matching escape_desert_sand_flood sRGB ~ (126..182, 110..158, 88..128)
        # In linear space:
        #   trough sRGB (126, 108, 84)  -> linear (0.209, 0.150, 0.089)
        #   mid    sRGB (156, 136, 108) -> linear (0.332, 0.246, 0.150)
        #   crest  sRGB (184, 162, 130) -> linear (0.479, 0.361, 0.223)
        #   grit   sRGB (202, 184, 154) -> linear (0.591, 0.479, 0.323)
        w_rip = add_math(nodes, "MULTIPLY", val1=0.52)
        links.new(ripple.outputs[0], w_rip.inputs[0])
        w_drift = add_math(nodes, "MULTIPLY", val1=0.22)
        links.new(drift_n, w_drift.inputs[0])
        w_fine = add_math(nodes, "MULTIPLY", val1=0.14)
        links.new(fine_n, w_fine.inputs[0])
        w_grain = add_math(nodes, "MULTIPLY", val1=0.12)
        links.new(grain_n, w_grain.inputs[0])

        a1 = add_math(nodes, "ADD")
        links.new(w_rip.outputs[0], a1.inputs[0])
        links.new(w_drift.outputs[0], a1.inputs[1])
        a2 = add_math(nodes, "ADD")
        links.new(a1.outputs[0], a2.inputs[0])
        links.new(w_fine.outputs[0], a2.inputs[1])
        tone = add_math(nodes, "ADD", clamp=True)
        links.new(a2.outputs[0], tone.inputs[0])
        links.new(w_grain.outputs[0], tone.inputs[1])

        ramp = nodes.new("ShaderNodeValToRGB")
        cr = ramp.color_ramp
        cr.elements[0].position = 0.15
        cr.elements[0].color = (0.205, 0.148, 0.088, 1.0)
        e_mid = cr.elements.new(0.52)
        e_mid.color = (0.335, 0.248, 0.152, 1.0)
        cr.elements[-1].position = 0.88
        cr.elements[-1].color = (0.482, 0.365, 0.226, 1.0)
        links.new(tone.outputs[0], ramp.inputs["Fac"])

        # Mix in pale limestone dust/quartz grit specks
        mix_grit = nodes.new("ShaderNodeMix")
        mix_grit.data_type = "RGBA"
        mix_grit.inputs["B"].default_value = (0.585, 0.475, 0.320, 1.0)
        grit_fac = add_math(nodes, "MULTIPLY", val1=0.45)
        links.new(pebble_ramp.outputs["Color"], grit_fac.inputs[0])
        links.new(grit_fac.outputs[0], mix_grit.inputs["Factor"])
        links.new(ramp.outputs["Color"], mix_grit.inputs["A"])

        links.new(mix_grit.outputs["Result"], emit.inputs["Color"])

    return mat


def bake_pass(obj: bpy.types.Object, mode: str, out_path: str, is_srgb: bool) -> None:
    mat = build_sand_flood_material(mode)
    if obj.data.materials:
        obj.data.materials[0] = mat
    else:
        obj.data.materials.append(mat)

    img = bpy.data.images.new(name=f"sand_flood_{mode}", width=TEX_SIZE, height=TEX_SIZE, alpha=False, float_buffer=False)
    img.colorspace_settings.name = "sRGB" if is_srgb else "Non-Color"

    nt = mat.node_tree
    tex_node = nt.nodes.new("ShaderNodeTexImage")
    tex_node.image = img
    nt.nodes.active = tex_node

    bpy.ops.object.bake(type="EMIT")

    img.filepath_raw = out_path
    img.file_format = "WEBP"
    bpy.context.scene.render.image_settings.file_format = "WEBP"
    bpy.context.scene.render.image_settings.color_mode = "RGB"
    bpy.context.scene.render.image_settings.quality = 88
    img.save_render(out_path)
    bpy.data.images.remove(img)
    bpy.data.materials.remove(mat)


def main() -> None:
    os.makedirs(OUT_MAPS_DIR, exist_ok=True)
    reset_scene()
    plane = create_bake_plane()

    outputs = [
        ("albedo", os.path.join(OUT_MAPS_DIR, "sand_flood_albedo.webp"), True),
        ("roughness", os.path.join(OUT_MAPS_DIR, "sand_flood_roughness.webp"), False),
        ("bump", os.path.join(OUT_MAPS_DIR, "sand_flood_bump.webp"), False),
    ]

    for mode, out_path, is_srgb in outputs:
        bake_pass(plane, mode, out_path, is_srgb)

    manifest = {
        "partId": "escape.sand-streams",
        "generator": "pipeline/blender/escape/build_sand_flood_maps.py",
        "blenderVersion": bpy.app.version_string,
        "resolution": [TEX_SIZE, TEX_SIZE],
        "tileable": True,
        "repeat": [5, 10],
        "files": {},
        "totalMapBytes": 0,
    }
    total_bytes = 0
    for mode, out_path, _ in outputs:
        rel = os.path.relpath(out_path, REPO_ROOT)
        sz = os.path.getsize(out_path)
        total_bytes += sz
        manifest["files"][mode] = {
            "path": rel,
            "bytes": sz,
            "sha256": sha256_file(out_path),
        }
    manifest["totalMapBytes"] = total_bytes

    with open(MANIFEST_PATH, "w", encoding="utf-8") as f:
        json.dump(manifest, f, indent=2)
        f.write("\n")

    print(json.dumps(manifest, indent=2))


if __name__ == "__main__":
    main()
