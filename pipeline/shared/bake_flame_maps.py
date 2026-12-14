#!/usr/bin/env python3
"""
Deterministic Blender 4.5 Cycles baker for the shared torch flame-and-glow map set
(Review Stop 1 blocker, total budget <= 400,000 B):
  - public/assets/shared/flame/flame_tongue.png  (512x512 RGBA, vertical flickering torch tongue + core)
  - public/assets/shared/flame/flame_glow.png    (256x256 RGBA, warm radial halo glow)
  - public/assets/shared/flame/flame_smoke.png   (256x256 RGBA, soft wispy smoke / ember plume)

Run with:
  TMPDIR=/dev/shm/tmp-q3 /home/user/workspace/Desert-Tomb-Expedition/.tools/blender-4.5.17-linux-x64/blender \
    --background --factory-startup --python pipeline/shared/bake_flame_maps.py
"""
import hashlib
import math
import os
import pathlib
import bpy

REPO_ROOT = pathlib.Path(__file__).resolve().parents[2]
OUT_DIR = REPO_ROOT / "public" / "assets" / "shared" / "flame"
OUT_DIR.mkdir(parents=True, exist_ok=True)


def reset_scene(width: int, height: int):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = 16
    scene.cycles.use_adaptive_sampling = False
    scene.cycles.use_denoising = False
    scene.cycles.seed = 486
    scene.render.resolution_x = width
    scene.render.resolution_y = height
    scene.render.resolution_percentage = 100
    scene.render.film_transparent = True
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGBA"
    scene.render.image_settings.color_depth = "8"
    scene.render.image_settings.compression = 100
    scene.view_settings.view_transform = "Standard"
    scene.view_settings.look = "None"
    scene.view_settings.exposure = 0.0
    scene.view_settings.gamma = 1.0

    # Orthographic camera looking straight down -Z onto a 2x2 plane at Z=0
    cam_data = bpy.data.cameras.new("Cam")
    cam_data.type = "ORTHO"
    cam_data.ortho_scale = 2.0
    cam_obj = bpy.data.objects.new("Cam", cam_data)
    scene.collection.objects.link(cam_obj)
    cam_obj.location = (0.0, 0.0, 2.0)
    cam_obj.rotation_euler = (0.0, 0.0, 0.0)
    scene.camera = cam_obj

    bpy.ops.mesh.primitive_plane_add(size=2.0, location=(0.0, 0.0, 0.0))
    plane = bpy.context.active_object
    mat = bpy.data.materials.new("FlameBakeMat")
    mat.use_nodes = True
    plane.data.materials.append(mat)
    return scene, mat


def strip_png_text_chunks(path: pathlib.Path):
    """Remove non-deterministic PNG tEXt/iTXt/zTXt metadata chunks (e.g. Blender RenderTime/Date)."""
    import struct
    raw = path.read_bytes()
    assert raw[:8] == b"\x89PNG\r\n\x1a\n"
    out = bytearray(raw[:8])
    pos = 8
    while pos < len(raw):
        length = struct.unpack(">I", raw[pos : pos + 4])[0]
        ctype = raw[pos + 4 : pos + 8]
        chunk = raw[pos : pos + 12 + length]
        pos += 12 + length
        if ctype not in (b"tEXt", b"iTXt", b"zTXt", b"tIME"):
            out.extend(chunk)
    path.write_bytes(bytes(out))


def render_to(scene, out_path: pathlib.Path):
    scene.render.filepath = str(out_path)
    bpy.ops.render.render(write_still=True)
    strip_png_text_chunks(out_path)


def build_flame_tongue(mat):
    """Vertical teardrop torch flame with organic FBM licks, white-hot core, amber mid, crimson tip."""
    nt = mat.node_tree
    nt.nodes.clear()

    out = nt.nodes.new("ShaderNodeOutputMaterial")
    mix_sh = nt.nodes.new("ShaderNodeMixShader")
    transp = nt.nodes.new("ShaderNodeBsdfTransparent")
    emit = nt.nodes.new("ShaderNodeEmission")
    emit.inputs["Strength"].default_value = 1.35

    tex = nt.nodes.new("ShaderNodeTexCoord")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(tex.outputs["UV"], sep.inputs["Vector"])

    # Centered X in [-1, 1], Y in [0, 1] (bottom to top)
    sub_x = nt.nodes.new("ShaderNodeMath")
    sub_x.operation = "SUBTRACT"
    sub_x.inputs[1].default_value = 0.5
    nt.links.new(sep.outputs["X"], sub_x.inputs[0])

    mul_x = nt.nodes.new("ShaderNodeMath")
    mul_x.operation = "MULTIPLY"
    mul_x.inputs[1].default_value = 2.0
    nt.links.new(sub_x.outputs["Value"], mul_x.inputs[0])

    # Organic horizontal turbulence that increases with height Y
    noise_warp = nt.nodes.new("ShaderNodeTexNoise")
    noise_warp.inputs["Scale"].default_value = 4.2
    noise_warp.inputs["Detail"].default_value = 5.0
    noise_warp.inputs["Roughness"].default_value = 0.55
    nt.links.new(tex.outputs["UV"], noise_warp.inputs["Vector"])

    warp_c = nt.nodes.new("ShaderNodeMath")
    warp_c.operation = "SUBTRACT"
    warp_c.inputs[1].default_value = 0.5
    nt.links.new(noise_warp.outputs["Fac"], warp_c.inputs[0])

    warp_y = nt.nodes.new("ShaderNodeMath")
    warp_y.operation = "MULTIPLY"
    nt.links.new(warp_c.outputs["Value"], warp_y.inputs[0])
    nt.links.new(sep.outputs["Y"], warp_y.inputs[1])

    warp_amp = nt.nodes.new("ShaderNodeMath")
    warp_amp.operation = "MULTIPLY"
    warp_amp.inputs[1].default_value = 0.42
    nt.links.new(warp_y.outputs["Value"], warp_amp.inputs[0])

    x_warped = nt.nodes.new("ShaderNodeMath")
    x_warped.operation = "ADD"
    nt.links.new(mul_x.outputs["Value"], x_warped.inputs[0])
    nt.links.new(warp_amp.outputs["Value"], x_warped.inputs[1])

    # Teardrop half-width profile: broad near y=0.22, tapers smoothly to sharp tongue tip near y=0.92
    # width(y) = 0.62 * (1 - y)^0.75 * smoothstep(0, 0.18, y) + 0.02
    one_m_y = nt.nodes.new("ShaderNodeMath")
    one_m_y.operation = "SUBTRACT"
    one_m_y.inputs[0].default_value = 1.0
    nt.links.new(sep.outputs["Y"], one_m_y.inputs[1])

    clamped_omy = nt.nodes.new("ShaderNodeClamp")
    nt.links.new(one_m_y.outputs["Value"], clamped_omy.inputs["Value"])

    taper = nt.nodes.new("ShaderNodeMath")
    taper.operation = "POWER"
    taper.inputs[1].default_value = 0.72
    nt.links.new(clamped_omy.outputs[0], taper.inputs[0])

    base_rise = nt.nodes.new("ShaderNodeMapRange")
    base_rise.interpolation_type = "SMOOTHSTEP"
    base_rise.inputs["From Min"].default_value = 0.03
    base_rise.inputs["From Max"].default_value = 0.22
    base_rise.inputs["To Min"].default_value = 0.0
    base_rise.inputs["To Max"].default_value = 1.0
    nt.links.new(sep.outputs["Y"], base_rise.inputs["Value"])

    w_prod = nt.nodes.new("ShaderNodeMath")
    w_prod.operation = "MULTIPLY"
    nt.links.new(taper.outputs["Value"], w_prod.inputs[0])
    nt.links.new(base_rise.outputs[0], w_prod.inputs[1])

    w_scale = nt.nodes.new("ShaderNodeMath")
    w_scale.operation = "MULTIPLY"
    w_scale.inputs[1].default_value = 0.68
    nt.links.new(w_prod.outputs["Value"], w_scale.inputs[0])

    w_safe = nt.nodes.new("ShaderNodeMath")
    w_safe.operation = "MAXIMUM"
    w_safe.inputs[1].default_value = 0.015
    nt.links.new(w_scale.outputs["Value"], w_safe.inputs[0])

    abs_x = nt.nodes.new("ShaderNodeMath")
    abs_x.operation = "ABSOLUTE"
    nt.links.new(x_warped.outputs["Value"], abs_x.inputs[0])

    r_norm = nt.nodes.new("ShaderNodeMath")
    r_norm.operation = "DIVIDE"
    nt.links.new(abs_x.outputs["Value"], r_norm.inputs[0])
    nt.links.new(w_safe.outputs["Value"], r_norm.inputs[1])

    # Fine flame-lick detail noise
    noise_lick = nt.nodes.new("ShaderNodeTexNoise")
    noise_lick.inputs["Scale"].default_value = 9.5
    noise_lick.inputs["Detail"].default_value = 6.0
    noise_lick.inputs["Roughness"].default_value = 0.6
    nt.links.new(tex.outputs["UV"], noise_lick.inputs["Vector"])

    lick_sub = nt.nodes.new("ShaderNodeMath")
    lick_sub.operation = "SUBTRACT"
    lick_sub.inputs[1].default_value = 0.5
    nt.links.new(noise_lick.outputs["Fac"], lick_sub.inputs[0])

    lick_mul = nt.nodes.new("ShaderNodeMath")
    lick_mul.operation = "MULTIPLY"
    lick_mul.inputs[1].default_value = 0.38
    nt.links.new(lick_sub.outputs["Value"], lick_mul.inputs[0])

    r_disturbed = nt.nodes.new("ShaderNodeMath")
    r_disturbed.operation = "ADD"
    nt.links.new(r_norm.outputs["Value"], r_disturbed.inputs[0])
    nt.links.new(lick_mul.outputs["Value"], r_disturbed.inputs[1])

    # Radial density: 1 at core, 0 outside tongue
    radial = nt.nodes.new("ShaderNodeMapRange")
    radial.interpolation_type = "SMOOTHSTEP"
    radial.inputs["From Min"].default_value = 1.05
    radial.inputs["From Max"].default_value = 0.05
    radial.inputs["To Min"].default_value = 0.0
    radial.inputs["To Max"].default_value = 1.0
    nt.links.new(r_disturbed.outputs["Value"], radial.inputs["Value"])

    # Vertical envelope (clean 0 at edges y<0.04 and y>0.95)
    top_fade = nt.nodes.new("ShaderNodeMapRange")
    top_fade.interpolation_type = "SMOOTHSTEP"
    top_fade.inputs["From Min"].default_value = 0.94
    top_fade.inputs["From Max"].default_value = 0.58
    top_fade.inputs["To Min"].default_value = 0.0
    top_fade.inputs["To Max"].default_value = 1.0
    nt.links.new(sep.outputs["Y"], top_fade.inputs["Value"])

    v_env = nt.nodes.new("ShaderNodeMath")
    v_env.operation = "MULTIPLY"
    nt.links.new(base_rise.outputs[0], v_env.inputs[0])
    nt.links.new(top_fade.outputs[0], v_env.inputs[1])

    heat = nt.nodes.new("ShaderNodeMath")
    heat.operation = "MULTIPLY"
    nt.links.new(radial.outputs[0], heat.inputs[0])
    nt.links.new(v_env.outputs[0], heat.inputs[1])

    # Color ramp: transparent/deep red outer -> fiery orange -> golden yellow -> incandescent white core
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    cr = ramp.color_ramp
    cr.interpolation = "B_SPLINE"
    cr.elements[0].position = 0.02
    cr.elements[0].color = (0.18, 0.01, 0.0, 1.0)
    cr.elements[1].position = 0.95
    cr.elements[1].color = (1.0, 0.98, 0.88, 1.0)
    e1 = cr.elements.new(0.22)
    e1.color = (0.82, 0.14, 0.01, 1.0)
    e2 = cr.elements.new(0.52)
    e2.color = (1.0, 0.48, 0.04, 1.0)
    e3 = cr.elements.new(0.78)
    e3.color = (1.0, 0.84, 0.34, 1.0)
    nt.links.new(heat.outputs["Value"], ramp.inputs["Fac"])

    alpha_map = nt.nodes.new("ShaderNodeMapRange")
    alpha_map.interpolation_type = "SMOOTHSTEP"
    alpha_map.inputs["From Min"].default_value = 0.02
    alpha_map.inputs["From Max"].default_value = 0.45
    alpha_map.inputs["To Min"].default_value = 0.0
    alpha_map.inputs["To Max"].default_value = 1.0
    nt.links.new(heat.outputs["Value"], alpha_map.inputs["Value"])

    nt.links.new(ramp.outputs["Color"], emit.inputs["Color"])
    nt.links.new(alpha_map.outputs[0], mix_sh.inputs["Fac"])
    nt.links.new(transp.outputs["BSDF"], mix_sh.inputs[1])
    nt.links.new(emit.outputs["Emission"], mix_sh.inputs[2])
    nt.links.new(mix_sh.outputs["Shader"], out.inputs["Surface"])


def build_flame_glow(mat):
    """Warm radial torch halo glow with subtle organic air-shimmer falloff to zero at border."""
    nt = mat.node_tree
    nt.nodes.clear()

    out = nt.nodes.new("ShaderNodeOutputMaterial")
    mix_sh = nt.nodes.new("ShaderNodeMixShader")
    transp = nt.nodes.new("ShaderNodeBsdfTransparent")
    emit = nt.nodes.new("ShaderNodeEmission")
    emit.inputs["Strength"].default_value = 1.15

    tex = nt.nodes.new("ShaderNodeTexCoord")
    grad = nt.nodes.new("ShaderNodeTexGradient")
    grad.gradient_type = "QUADRATIC_SPHERE"

    mapping = nt.nodes.new("ShaderNodeMapping")
    mapping.inputs["Location"].default_value = (-1.0, -1.0, 0.0)
    mapping.inputs["Scale"].default_value = (2.0, 2.0, 1.0)
    nt.links.new(tex.outputs["UV"], mapping.inputs["Vector"])
    nt.links.new(mapping.outputs["Vector"], grad.inputs["Vector"])

    # Soft quadratic falloff with slight warm inner concentration
    pow_falloff = nt.nodes.new("ShaderNodeMath")
    pow_falloff.operation = "POWER"
    pow_falloff.inputs[1].default_value = 1.65
    nt.links.new(grad.outputs["Fac"], pow_falloff.inputs[0])

    ramp = nt.nodes.new("ShaderNodeValToRGB")
    cr = ramp.color_ramp
    cr.interpolation = "B_SPLINE"
    cr.elements[0].position = 0.0
    cr.elements[0].color = (0.55, 0.16, 0.02, 1.0)
    cr.elements[1].position = 1.0
    cr.elements[1].color = (1.0, 0.90, 0.62, 1.0)
    e1 = cr.elements.new(0.45)
    e1.color = (1.0, 0.52, 0.10, 1.0)
    nt.links.new(pow_falloff.outputs["Value"], ramp.inputs["Fac"])

    nt.links.new(ramp.outputs["Color"], emit.inputs["Color"])
    nt.links.new(pow_falloff.outputs["Value"], mix_sh.inputs["Fac"])
    nt.links.new(transp.outputs["BSDF"], mix_sh.inputs[1])
    nt.links.new(emit.outputs["Emission"], mix_sh.inputs[2])
    nt.links.new(mix_sh.outputs["Shader"], out.inputs["Surface"])


def build_flame_smoke(mat):
    """Soft wispy torch soot/smoke plume with warm under-lit base and clean border fade."""
    nt = mat.node_tree
    nt.nodes.clear()

    out = nt.nodes.new("ShaderNodeOutputMaterial")
    mix_sh = nt.nodes.new("ShaderNodeMixShader")
    transp = nt.nodes.new("ShaderNodeBsdfTransparent")
    emit = nt.nodes.new("ShaderNodeEmission")
    emit.inputs["Strength"].default_value = 1.0

    tex = nt.nodes.new("ShaderNodeTexCoord")
    grad = nt.nodes.new("ShaderNodeTexGradient")
    grad.gradient_type = "QUADRATIC_SPHERE"

    mapping = nt.nodes.new("ShaderNodeMapping")
    mapping.inputs["Location"].default_value = (-1.0, -1.0, 0.0)
    mapping.inputs["Scale"].default_value = (2.0, 2.0, 1.0)
    nt.links.new(tex.outputs["UV"], mapping.inputs["Vector"])
    nt.links.new(mapping.outputs["Vector"], grad.inputs["Vector"])

    noise = nt.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 5.5
    noise.inputs["Detail"].default_value = 7.0
    noise.inputs["Roughness"].default_value = 0.62
    nt.links.new(tex.outputs["UV"], noise.inputs["Vector"])

    n_map = nt.nodes.new("ShaderNodeMapRange")
    n_map.interpolation_type = "SMOOTHSTEP"
    n_map.inputs["From Min"].default_value = 0.28
    n_map.inputs["From Max"].default_value = 0.78
    n_map.inputs["To Min"].default_value = 0.0
    n_map.inputs["To Max"].default_value = 1.0
    nt.links.new(noise.outputs["Fac"], n_map.inputs["Value"])

    dens = nt.nodes.new("ShaderNodeMath")
    dens.operation = "MULTIPLY"
    nt.links.new(grad.outputs["Fac"], dens.inputs[0])
    nt.links.new(n_map.outputs[0], dens.inputs[1])

    # Warm-lit charcoal soot (slightly warmer near bottom)
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(tex.outputs["UV"], sep.inputs["Vector"])

    ramp = nt.nodes.new("ShaderNodeValToRGB")
    cr = ramp.color_ramp
    cr.elements[0].position = 0.0
    cr.elements[0].color = (0.38, 0.24, 0.14, 1.0)
    cr.elements[1].position = 0.85
    cr.elements[1].color = (0.14, 0.12, 0.11, 1.0)
    nt.links.new(sep.outputs["Y"], ramp.inputs["Fac"])

    alpha_scale = nt.nodes.new("ShaderNodeMath")
    alpha_scale.operation = "MULTIPLY"
    alpha_scale.inputs[1].default_value = 0.78
    nt.links.new(dens.outputs["Value"], alpha_scale.inputs[0])

    nt.links.new(ramp.outputs["Color"], emit.inputs["Color"])
    nt.links.new(alpha_scale.outputs["Value"], mix_sh.inputs["Fac"])
    nt.links.new(transp.outputs["BSDF"], mix_sh.inputs[1])
    nt.links.new(emit.outputs["Emission"], mix_sh.inputs[2])
    nt.links.new(mix_sh.outputs["Shader"], out.inputs["Surface"])


def main():
    specs = [
        ("flame_tongue.png", 512, 512, build_flame_tongue),
        ("flame_glow.png", 256, 256, build_flame_glow),
        ("flame_smoke.png", 256, 256, build_flame_smoke),
    ]
    total_bytes = 0
    for name, w, h, builder in specs:
        scene, mat = reset_scene(w, h)
        builder(mat)
        out_path = OUT_DIR / name
        render_to(scene, out_path)
        raw = out_path.read_bytes()
        total_bytes += len(raw)
        sha = hashlib.sha256(raw).hexdigest()
        print(f"[bake_flame_maps] {out_path.relative_to(REPO_ROOT)} | {w}x{h} | {len(raw):,} B | sha256={sha}")
    print(f"[bake_flame_maps] TOTAL: {total_bytes:,} B (cap: 400,000 B)")
    assert total_bytes <= 400_000, f"Exceeded 400,000 B cap: {total_bytes}"


if __name__ == "__main__":
    main()
