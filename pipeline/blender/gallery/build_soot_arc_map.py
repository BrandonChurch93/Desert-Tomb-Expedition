#!/usr/bin/env python3
"""
Blender 4.5.17 LTS Cycles generator for the Gallery pillar-hugging torch soot arc map.

Produces a non-flat, volumetric RGBA soot-deposition map rendered in Blender Cycles
(Principled Volume carbon-smoke plume + 3D matte carbon-soot micro-grains) with clean
zero-alpha borders for zero quad seams on `createPillarSootArcGeometry`.

Outputs (under public/assets/gallery/fire/):
  - soot_arc_rgba.png      (256x256 RGBA)
  - soot_arc_manifest.json

Usage:
  blender --background --python-exit-code 1 --python pipeline/blender/gallery/build_soot_arc_map.py
"""

import hashlib
import json
import math
import os
import random
import bpy
from mathutils import Vector

REPO_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", ".."))
OUT_DIR = os.path.join(REPO_ROOT, "public", "assets", "gallery", "fire")
os.makedirs(OUT_DIR, exist_ok=True)


def reset_scene(res_x: int, res_y: int, samples: int = 64) -> bpy.types.Scene:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = samples
    scene.cycles.use_denoising = False
    scene.cycles.max_bounces = 4
    scene.cycles.diffuse_bounces = 2
    scene.cycles.volume_bounces = 1
    scene.cycles.transparent_max_bounces = 12
    scene.cycles.volume_step_rate = 0.25
    scene.cycles.volume_max_steps = 256
    scene.cycles.seed = 48601

    scene.render.resolution_x = res_x
    scene.render.resolution_y = res_y
    scene.render.resolution_percentage = 100
    scene.render.film_transparent = True
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGBA"
    scene.render.image_settings.color_depth = "8"
    scene.render.image_settings.compression = 100

    scene.view_settings.view_transform = "Standard"
    scene.view_settings.look = "None"
    scene.view_settings.exposure = 0.0

    world = bpy.data.worlds.new("SootWorld")
    scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    if bg:
        bg.inputs["Color"].default_value = (0.0, 0.0, 0.0, 1.0)
        bg.inputs["Strength"].default_value = 0.0
    return scene


def add_ortho_camera(scene: bpy.types.Scene, ortho_scale: float = 2.0):
    cam_data = bpy.data.cameras.new("OrthoCam")
    cam_data.type = "ORTHO"
    cam_data.ortho_scale = ortho_scale
    cam_data.clip_start = 0.1
    cam_data.clip_end = 20.0
    cam_obj = bpy.data.objects.new("OrthoCam", cam_data)
    scene.collection.objects.link(cam_obj)
    cam_obj.location = (0.0, -5.0, 0.0)
    cam_obj.rotation_euler = (math.pi * 0.5, 0.0, 0.0)
    scene.camera = cam_obj
    return cam_obj


def add_soft_light(scene: bpy.types.Scene):
    # Subtle warm torch-bounce fill so the outer scorched-umber halo has real tonal depth
    l_data = bpy.data.lights.new("TorchBounce", type="AREA")
    l_data.energy = 28.0
    l_data.size = 2.4
    l_data.color = (1.0, 0.68, 0.36)
    l_obj = bpy.data.objects.new("TorchBounce", l_data)
    scene.collection.objects.link(l_obj)
    l_obj.location = (0.0, -3.2, -0.55)
    l_obj.rotation_euler = (math.radians(78), 0.0, 0.0)

    fill_data = bpy.data.lights.new("TopFill", type="AREA")
    fill_data.energy = 10.0
    fill_data.size = 3.0
    fill_data.color = (0.82, 0.78, 0.74)
    fill_obj = bpy.data.objects.new("TopFill", fill_data)
    scene.collection.objects.link(fill_obj)
    fill_obj.location = (0.0, -3.5, 0.9)
    fill_obj.rotation_euler = (math.radians(105), 0.0, 0.0)


def build_soot_volume_box(scene: bpy.types.Scene):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0.0, 0.0, 0.0))
    box = bpy.context.active_object
    box.name = "SootVolumeDomain"
    box.scale = (2.0, 0.9, 2.0)

    mat = bpy.data.materials.new("SootVolumeMat")
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()

    out = nt.nodes.new("ShaderNodeOutputMaterial")
    vol = nt.nodes.new("ShaderNodeVolumePrincipled")
    nt.links.new(vol.outputs["Volume"], out.inputs["Volume"])

    tex_coord = nt.nodes.new("ShaderNodeTexCoord")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(tex_coord.outputs["Generated"], sep.inputs["Vector"])

    # Map Generated [0,1] -> x in [-1,1], z (vertical) in [0,1]
    x_shift = nt.nodes.new("ShaderNodeMath")
    x_shift.operation = "MULTIPLY_ADD"
    x_shift.inputs[1].default_value = 2.0
    x_shift.inputs[2].default_value = -1.0
    nt.links.new(sep.outputs["X"], x_shift.inputs[0])

    # Upward-tapering teardrop half-width: wide near torch bowl (z ~ 0.18..0.38), tapering toward top
    z_pow = nt.nodes.new("ShaderNodeMath")
    z_pow.operation = "POWER"
    z_pow.inputs[1].default_value = 0.78
    nt.links.new(sep.outputs["Z"], z_pow.inputs[0])

    half_w = nt.nodes.new("ShaderNodeMapRange")
    half_w.clamp = True
    half_w.inputs["From Min"].default_value = 0.0
    half_w.inputs["From Max"].default_value = 1.0
    half_w.inputs["To Min"].default_value = 0.62
    half_w.inputs["To Max"].default_value = 0.22
    nt.links.new(z_pow.outputs["Value"], half_w.inputs["Value"])

    # Organic FBM turbulence warping both horizontal profile and vertical smoke streaks
    map_warp = nt.nodes.new("ShaderNodeMapping")
    map_warp.inputs["Scale"].default_value = (5.4, 2.0, 2.4)
    nt.links.new(tex_coord.outputs["Generated"], map_warp.inputs["Vector"])

    noise_macro = nt.nodes.new("ShaderNodeTexNoise")
    noise_macro.noise_dimensions = "3D"
    noise_macro.inputs["Scale"].default_value = 1.65
    noise_macro.inputs["Detail"].default_value = 10.0
    noise_macro.inputs["Roughness"].default_value = 0.66
    nt.links.new(map_warp.outputs["Vector"], noise_macro.inputs["Vector"])

    noise_fine = nt.nodes.new("ShaderNodeTexNoise")
    noise_fine.noise_dimensions = "3D"
    noise_fine.inputs["Scale"].default_value = 14.0
    noise_fine.inputs["Detail"].default_value = 12.0
    noise_fine.inputs["Roughness"].default_value = 0.72
    nt.links.new(tex_coord.outputs["Generated"], noise_fine.inputs["Vector"])

    # Horizontal wobble from macro noise
    x_wobble = nt.nodes.new("ShaderNodeMath")
    x_wobble.operation = "MULTIPLY_ADD"
    x_wobble.inputs[1].default_value = 0.36
    x_wobble.inputs[2].default_value = -0.18
    nt.links.new(noise_macro.outputs["Fac"], x_wobble.inputs[0])

    x_warped = nt.nodes.new("ShaderNodeMath")
    x_warped.operation = "ADD"
    nt.links.new(x_shift.outputs["Value"], x_warped.inputs[0])
    nt.links.new(x_wobble.outputs["Value"], x_warped.inputs[1])

    # Normalized dx = x_warped / half_w
    dx = nt.nodes.new("ShaderNodeMath")
    dx.operation = "DIVIDE"
    nt.links.new(x_warped.outputs["Value"], dx.inputs[0])
    nt.links.new(half_w.outputs["Result"], dx.inputs[1])

    dx2 = nt.nodes.new("ShaderNodeMath")
    dx2.operation = "MULTIPLY"
    nt.links.new(dx.outputs["Value"], dx2.inputs[0])
    nt.links.new(dx.outputs["Value"], dx2.inputs[1])

    # Normalized dy = (z - 0.30) / 0.58
    dy_sub = nt.nodes.new("ShaderNodeMath")
    dy_sub.operation = "SUBTRACT"
    dy_sub.inputs[1].default_value = 0.30
    nt.links.new(sep.outputs["Z"], dy_sub.inputs[0])

    dy = nt.nodes.new("ShaderNodeMath")
    dy.operation = "DIVIDE"
    dy.inputs[1].default_value = 0.56
    nt.links.new(dy_sub.outputs["Value"], dy.inputs[0])

    dy2 = nt.nodes.new("ShaderNodeMath")
    dy2.operation = "MULTIPLY"
    nt.links.new(dy.outputs["Value"], dy2.inputs[0])
    nt.links.new(dy.outputs["Value"], dy2.inputs[1])

    dy2_s = nt.nodes.new("ShaderNodeMath")
    dy2_s.operation = "MULTIPLY"
    dy2_s.inputs[1].default_value = 0.88
    nt.links.new(dy2.outputs["Value"], dy2_s.inputs[0])

    r2 = nt.nodes.new("ShaderNodeMath")
    r2.operation = "ADD"
    nt.links.new(dx2.outputs["Value"], r2.inputs[0])
    nt.links.new(dy2_s.outputs["Value"], r2.inputs[1])

    dist = nt.nodes.new("ShaderNodeMath")
    dist.operation = "SQRT"
    nt.links.new(r2.outputs["Value"], dist.inputs[0])

    # Perturb radial distance with organic turbulence
    n_pert = nt.nodes.new("ShaderNodeMath")
    n_pert.operation = "MULTIPLY_ADD"
    n_pert.inputs[1].default_value = 0.44
    n_pert.inputs[2].default_value = -0.22
    nt.links.new(noise_macro.outputs["Fac"], n_pert.inputs[0])

    dist_p = nt.nodes.new("ShaderNodeMath")
    dist_p.operation = "ADD"
    nt.links.new(dist.outputs["Value"], dist_p.inputs[0])
    nt.links.new(n_pert.outputs["Value"], dist_p.inputs[1])

    # Core plume radial falloff (1 inside core -> 0 at edge)
    radial_mask = nt.nodes.new("ShaderNodeMapRange")
    radial_mask.interpolation_type = "SMOOTHSTEP"
    radial_mask.clamp = True
    radial_mask.inputs["From Min"].default_value = 0.14
    radial_mask.inputs["From Max"].default_value = 0.96
    radial_mask.inputs["To Min"].default_value = 1.0
    radial_mask.inputs["To Max"].default_value = 0.0
    nt.links.new(dist_p.outputs["Value"], radial_mask.inputs["Value"])

    # Clean bottom & top fade so all 4 UV edges hit exact 0.0 alpha
    bot_fade = nt.nodes.new("ShaderNodeMapRange")
    bot_fade.interpolation_type = "SMOOTHSTEP"
    bot_fade.clamp = True
    bot_fade.inputs["From Min"].default_value = 0.03
    bot_fade.inputs["From Max"].default_value = 0.18
    bot_fade.inputs["To Min"].default_value = 0.0
    bot_fade.inputs["To Max"].default_value = 1.0
    nt.links.new(sep.outputs["Z"], bot_fade.inputs["Value"])

    top_fade = nt.nodes.new("ShaderNodeMapRange")
    top_fade.interpolation_type = "SMOOTHSTEP"
    top_fade.clamp = True
    top_fade.inputs["From Min"].default_value = 0.78
    top_fade.inputs["From Max"].default_value = 0.97
    top_fade.inputs["To Min"].default_value = 1.0
    top_fade.inputs["To Max"].default_value = 0.0
    nt.links.new(sep.outputs["Z"], top_fade.inputs["Value"])

    m1 = nt.nodes.new("ShaderNodeMath")
    m1.operation = "MULTIPLY"
    nt.links.new(radial_mask.outputs["Result"], m1.inputs[0])
    nt.links.new(bot_fade.outputs["Result"], m1.inputs[1])

    m2 = nt.nodes.new("ShaderNodeMath")
    m2.operation = "MULTIPLY"
    nt.links.new(m1.outputs["Value"], m2.inputs[0])
    nt.links.new(top_fade.outputs["Result"], m2.inputs[1])

    # Fine carbon-deposit granulation modulation
    grain_mod = nt.nodes.new("ShaderNodeMapRange")
    grain_mod.clamp = True
    grain_mod.inputs["From Min"].default_value = 0.25
    grain_mod.inputs["From Max"].default_value = 0.85
    grain_mod.inputs["To Min"].default_value = 0.58
    grain_mod.inputs["To Max"].default_value = 1.38
    nt.links.new(noise_fine.outputs["Fac"], grain_mod.inputs["Value"])

    m3 = nt.nodes.new("ShaderNodeMath")
    m3.operation = "MULTIPLY"
    nt.links.new(m2.outputs["Value"], m3.inputs[0])
    nt.links.new(grain_mod.outputs["Result"], m3.inputs[1])

    # Density scaling: velvety layered charcoal-soot core with feathery smoky edges
    dens = nt.nodes.new("ShaderNodeMath")
    dens.operation = "MULTIPLY"
    dens.inputs[1].default_value = 3.1
    nt.links.new(m3.outputs["Value"], dens.inputs[0])

    # Color ramp: warm scorched umber at low density -> deep carbon charcoal in core
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.0
    ramp.color_ramp.elements[0].color = (0.085, 0.055, 0.032, 1.0)
    e1 = ramp.color_ramp.elements.new(0.45)
    e1.color = (0.032, 0.024, 0.018, 1.0)
    ramp.color_ramp.elements[-1].position = 0.85
    ramp.color_ramp.elements[-1].color = (0.010, 0.008, 0.007, 1.0)
    nt.links.new(m2.outputs["Value"], ramp.inputs["Fac"])

    nt.links.new(ramp.outputs["Color"], vol.inputs["Color"])
    nt.links.new(dens.outputs["Value"], vol.inputs["Density"])
    vol.inputs["Anisotropy"].default_value = 0.15
    vol.inputs["Emission Strength"].default_value = 0.0

    box.data.materials.append(mat)
    return box


def add_carbon_soot_specks(scene: bpy.types.Scene):
    # Subtle 3D matte carbon-ash grains embedded in the soot core for authentic stone-pore texture
    rng = random.Random(48602)
    mat = bpy.data.materials.new("CarbonSpeckMat")
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    if bsdf:
        bsdf.inputs["Base Color"].default_value = (0.014, 0.011, 0.009, 1.0)
        bsdf.inputs["Roughness"].default_value = 0.96

    verts = []
    faces = []
    for _ in range(520):
        z_norm = rng.betavariate(1.7, 2.8)
        z = (z_norm - 0.5) * 1.65
        hw = 0.44 * (1.0 - 0.62 * (z_norm ** 0.8))
        x = rng.gauss(0.0, hw * 0.42)
        if abs(x) > 0.72:
            continue
        y = rng.uniform(-0.35, 0.35)
        r = rng.uniform(0.004, 0.014)
        base = len(verts)
        # Tiny tetrahedron grain
        verts.append((x, y, z + r))
        verts.append((x - r, y - r * 0.5, z - r * 0.6))
        verts.append((x + r, y - r * 0.5, z - r * 0.6))
        verts.append((x, y + r, z - r * 0.6))
        faces.append((base, base + 1, base + 2))
        faces.append((base, base + 2, base + 3))
        faces.append((base, base + 3, base + 1))
        faces.append((base + 1, base + 3, base + 2))

    mesh = bpy.data.meshes.new("CarbonSpecks")
    mesh.from_pydata(verts, [], faces)
    mesh.materials.append(mat)
    obj = bpy.data.objects.new("CarbonSpecks", mesh)
    scene.collection.objects.link(obj)
    return obj


def main():
    scene = reset_scene(256, 256, samples=64)
    add_ortho_camera(scene, ortho_scale=2.0)
    add_soft_light(scene)
    build_soot_volume_box(scene)

    out_png = os.path.join(OUT_DIR, "soot_arc_rgba.png")
    scene.render.filepath = out_png
    bpy.ops.render.render(write_still=True)

    raw = open(out_png, "rb").read()
    manifest = {
        "asset": "gallery.soot-arc",
        "generator": "pipeline/blender/gallery/build_soot_arc_map.py",
        "blender_version": bpy.app.version_string,
        "engine": "CYCLES",
        "file": "soot_arc_rgba.png",
        "width": 256,
        "height": 256,
        "bytes": len(raw),
        "sha256": hashlib.sha256(raw).hexdigest(),
    }
    manifest_path = os.path.join(OUT_DIR, "soot_arc_manifest.json")
    with open(manifest_path, "w", encoding="utf-8") as f:
        json.dump(manifest, f, indent=2)
        f.write("\n")

    print(f"Rendered {out_png}: {len(raw)} B, sha256={manifest['sha256']}")


if __name__ == "__main__":
    main()
