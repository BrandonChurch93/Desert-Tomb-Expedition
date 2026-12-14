#!/usr/bin/env python3
"""
Blender 4.5.17 LTS Cycles generator for the Escape exterior night-sky dome map.

Renders an equirectangular upper-hemisphere (theta in [0, 0.56*PI]) panoramic desert
night sky with a true 3D volumetric Cycles Milky Way galactic shell (silver-blue star
clouds, warm golden-amber core knots, and absorbing 3D dark cosmic dust rifts) plus
3D galactic background star-dust clusters.

Outputs (under public/assets/escape/):
  - night_sky_dome.png           (1024x256 RGB PNG, <= 200,000 B)
  - night_sky_dome_manifest.json

Usage:
  blender --background --python-exit-code 1 --python pipeline/blender/escape/build_night_sky_dome_map.py
"""

import hashlib
import json
import math
import os
import random
import bpy
from mathutils import Vector

REPO_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", ".."))
OUT_DIR = os.path.join(REPO_ROOT, "public", "assets", "escape")
os.makedirs(OUT_DIR, exist_ok=True)

# Exact right-handed Three.js -> Blender mapping (bx=-dz, by=dx, bz=dy)
MW_NORMAL = Vector((0.3518944, 0.6777965, -0.6458061)).normalized()
MW_ALONG = Vector((-0.3843675, -0.5255025, -0.7607274)).normalized()


def reset_scene(res_x: int = 1024, res_y: int = 256, samples: int = 48) -> bpy.types.Scene:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = samples
    scene.cycles.use_denoising = False
    scene.cycles.max_bounces = 2
    scene.cycles.diffuse_bounces = 0
    scene.cycles.glossy_bounces = 0
    scene.cycles.volume_bounces = 0
    scene.cycles.volume_step_rate = 0.5
    scene.cycles.volume_max_steps = 128
    scene.cycles.seed = 48613

    scene.render.resolution_x = res_x
    scene.render.resolution_y = res_y
    scene.render.resolution_percentage = 100
    scene.render.film_transparent = False
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGB"
    scene.render.image_settings.color_depth = "8"
    scene.render.image_settings.compression = 100

    # Standard sRGB transform so dark desert sky values match MeshBasicMaterial(toneMapped: false)
    scene.view_settings.view_transform = "Standard"
    scene.view_settings.look = "None"
    scene.view_settings.exposure = 0.0
    return scene


def setup_pano_camera(scene: bpy.types.Scene):
    cam_data = bpy.data.cameras.new("SkyDomePanoCam")
    cam_data.type = "PANO"
    cam_data.panorama_type = "EQUIRECTANGULAR"
    # Match Three.js SphereGeometry(190, ..., phiStart=0, phiLen=2*PI, thetaStart=0, thetaLen=0.56*PI)
    cam_data.latitude_max = math.pi * 0.5
    cam_data.latitude_min = math.pi * 0.5 - math.pi * 0.56
    cam_data.longitude_min = -math.pi
    cam_data.longitude_max = math.pi
    cam_data.clip_start = 0.1
    cam_data.clip_end = 200.0

    cam_obj = bpy.data.objects.new("SkyDomePanoCam", cam_data)
    scene.collection.objects.link(cam_obj)
    cam_obj.location = (0.0, 0.0, 0.0)
    cam_obj.rotation_euler = (math.pi * 0.5, 0.0, 0.0)
    scene.camera = cam_obj
    return cam_obj


def setup_desert_night_world(scene: bpy.types.Scene):
    world = bpy.data.worlds.new("DesertNightWorld")
    scene.world = world
    world.use_nodes = True
    nt = world.node_tree
    nt.nodes.clear()

    out = nt.nodes.new("ShaderNodeOutputWorld")
    bg = nt.nodes.new("ShaderNodeBackground")
    bg.inputs["Strength"].default_value = 1.0
    nt.links.new(bg.outputs["Background"], out.inputs["Surface"])

    tc = nt.nodes.new("ShaderNodeTexCoord")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(tc.outputs["Generated"], sep.inputs["Vector"])

    # Clamp elevation z in [0, 1]
    h_clamp = nt.nodes.new("ShaderNodeClamp")
    h_clamp.inputs["Min"].default_value = 0.0
    h_clamp.inputs["Max"].default_value = 1.0
    nt.links.new(sep.outputs["Z"], h_clamp.inputs["Value"])

    # Deep desert midnight-navy gradient: horizon indigo airglow -> mid navy -> cosmic zenith
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.interpolation = "B_SPLINE"
    ramp.color_ramp.elements[0].position = 0.0
    ramp.color_ramp.elements[0].color = (0.015, 0.032, 0.078, 1.0)
    e1 = ramp.color_ramp.elements.new(0.22)
    e1.color = (0.0048, 0.0120, 0.0350, 1.0)
    ramp.color_ramp.elements[-1].position = 0.78
    ramp.color_ramp.elements[-1].color = (0.0022, 0.0058, 0.0195, 1.0)
    nt.links.new(h_clamp.outputs["Result"], ramp.inputs["Fac"])

    nt.links.new(ramp.outputs["Color"], bg.inputs["Color"])


def build_milky_way_volume_shell(scene: bpy.types.Scene):
    # True 3D spherical volume shell (radius 18..30 m) emitting structured silver-blue +
    # warm amber galactic star clouds while a 3D dark cosmic dust rift absorbs light inside it.
    bpy.ops.mesh.primitive_uv_sphere_add(segments=48, ring_count=24, radius=30.0, location=(0.0, 0.0, 0.0))
    shell = bpy.context.active_object
    shell.name = "MilkyWayVolumeShell"

    mat = bpy.data.materials.new("MilkyWayVolumeMat")
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()

    out = nt.nodes.new("ShaderNodeOutputMaterial")
    vol = nt.nodes.new("ShaderNodeVolumePrincipled")
    nt.links.new(vol.outputs["Volume"], out.inputs["Volume"])

    geom = nt.nodes.new("ShaderNodeNewGeometry")
    # Normalized direction from camera (origin)
    dir_norm = nt.nodes.new("ShaderNodeVectorMath")
    dir_norm.operation = "NORMALIZE"
    nt.links.new(geom.outputs["Position"], dir_norm.inputs[0])

    # Distance from origin so shell only occupies r in [18, 29]
    rad_len = nt.nodes.new("ShaderNodeVectorMath")
    rad_len.operation = "LENGTH"
    nt.links.new(geom.outputs["Position"], rad_len.inputs[0])

    inner_fade = nt.nodes.new("ShaderNodeMapRange")
    inner_fade.interpolation_type = "SMOOTHSTEP"
    inner_fade.clamp = True
    inner_fade.inputs["From Min"].default_value = 17.5
    inner_fade.inputs["From Max"].default_value = 21.0
    nt.links.new(rad_len.outputs["Value"], inner_fade.inputs["Value"])

    outer_fade = nt.nodes.new("ShaderNodeMapRange")
    outer_fade.interpolation_type = "SMOOTHSTEP"
    outer_fade.clamp = True
    outer_fade.inputs["From Min"].default_value = 26.5
    outer_fade.inputs["From Max"].default_value = 29.8
    outer_fade.inputs["To Min"].default_value = 1.0
    outer_fade.inputs["To Max"].default_value = 0.0
    nt.links.new(rad_len.outputs["Value"], outer_fade.inputs["Value"])

    shell_mask = nt.nodes.new("ShaderNodeMath")
    shell_mask.operation = "MULTIPLY"
    nt.links.new(inner_fade.outputs["Result"], shell_mask.inputs[0])
    nt.links.new(outer_fade.outputs["Result"], shell_mask.inputs[1])

    # Elevation mask (fade smoothly near horizon)
    sep_d = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(dir_norm.outputs["Vector"], sep_d.inputs["Vector"])

    horiz_fade = nt.nodes.new("ShaderNodeMapRange")
    horiz_fade.interpolation_type = "SMOOTHSTEP"
    horiz_fade.clamp = True
    horiz_fade.inputs["From Min"].default_value = 0.015
    horiz_fade.inputs["From Max"].default_value = 0.12
    nt.links.new(sep_d.outputs["Z"], horiz_fade.inputs["Value"])

    # Dot product with galactic plane normal & galactic core axis
    dot_n = nt.nodes.new("ShaderNodeVectorMath")
    dot_n.operation = "DOT_PRODUCT"
    dot_n.inputs[1].default_value = (MW_NORMAL.x, MW_NORMAL.y, MW_NORMAL.z)
    nt.links.new(dir_norm.outputs["Vector"], dot_n.inputs[0])

    dot_a = nt.nodes.new("ShaderNodeVectorMath")
    dot_a.operation = "DOT_PRODUCT"
    dot_a.inputs[1].default_value = (MW_ALONG.x, MW_ALONG.y, MW_ALONG.z)
    nt.links.new(dir_norm.outputs["Vector"], dot_a.inputs[0])

    # 3D multi-octave FBM noise for galactic star-cloud knots & nebula filaments
    noise_warp = nt.nodes.new("ShaderNodeTexNoise")
    noise_warp.noise_dimensions = "3D"
    noise_warp.inputs["Scale"].default_value = 5.5
    noise_warp.inputs["Detail"].default_value = 6.0
    noise_warp.inputs["Roughness"].default_value = 0.58
    nt.links.new(dir_norm.outputs["Vector"], noise_warp.inputs["Vector"])

    noise_clouds = nt.nodes.new("ShaderNodeTexNoise")
    noise_clouds.noise_dimensions = "3D"
    noise_clouds.inputs["Scale"].default_value = 14.5
    noise_clouds.inputs["Detail"].default_value = 10.0
    noise_clouds.inputs["Roughness"].default_value = 0.64
    nt.links.new(dir_norm.outputs["Vector"], noise_clouds.inputs["Vector"])

    noise_rift = nt.nodes.new("ShaderNodeTexNoise")
    noise_rift.noise_dimensions = "3D"
    noise_rift.inputs["Scale"].default_value = 11.0
    noise_rift.inputs["Detail"].default_value = 9.0
    noise_rift.inputs["Roughness"].default_value = 0.68
    nt.links.new(dir_norm.outputs["Vector"], noise_rift.inputs["Vector"])

    # Warp signed distance from galactic plane
    warp_off = nt.nodes.new("ShaderNodeMath")
    warp_off.operation = "MULTIPLY_ADD"
    warp_off.inputs[1].default_value = 0.11
    warp_off.inputs[2].default_value = -0.055
    nt.links.new(noise_warp.outputs["Fac"], warp_off.inputs[0])

    w_dist = nt.nodes.new("ShaderNodeMath")
    w_dist.operation = "ADD"
    nt.links.new(dot_n.outputs["Value"], w_dist.inputs[0])
    nt.links.new(warp_off.outputs["Value"], w_dist.inputs[1])

    w_abs = nt.nodes.new("ShaderNodeMath")
    w_abs.operation = "ABSOLUTE"
    nt.links.new(w_dist.outputs["Value"], w_abs.inputs[0])

    # Outer soft indigo halo + inner Milky Way band
    halo_band = nt.nodes.new("ShaderNodeMapRange")
    halo_band.interpolation_type = "SMOOTHSTEP"
    halo_band.clamp = True
    halo_band.inputs["From Min"].default_value = 0.0
    halo_band.inputs["From Max"].default_value = 0.34
    halo_band.inputs["To Min"].default_value = 1.0
    halo_band.inputs["To Max"].default_value = 0.0
    nt.links.new(w_abs.outputs["Value"], halo_band.inputs["Value"])

    core_band = nt.nodes.new("ShaderNodeMapRange")
    core_band.interpolation_type = "SMOOTHSTEP"
    core_band.clamp = True
    core_band.inputs["From Min"].default_value = 0.0
    core_band.inputs["From Max"].default_value = 0.165
    core_band.inputs["To Min"].default_value = 1.0
    core_band.inputs["To Max"].default_value = 0.0
    nt.links.new(w_abs.outputs["Value"], core_band.inputs["Value"])

    # Along-band galactic core concentration (centered at dot_a = -0.07)
    a_shift = nt.nodes.new("ShaderNodeMath")
    a_shift.operation = "ADD"
    a_shift.inputs[1].default_value = 0.07
    nt.links.new(dot_a.outputs["Value"], a_shift.inputs[0])

    a_abs = nt.nodes.new("ShaderNodeMath")
    a_abs.operation = "ABSOLUTE"
    nt.links.new(a_shift.outputs["Value"], a_abs.inputs[0])

    core_along = nt.nodes.new("ShaderNodeMapRange")
    core_along.interpolation_type = "SMOOTHSTEP"
    core_along.clamp = True
    core_along.inputs["From Min"].default_value = 0.0
    core_along.inputs["From Max"].default_value = 0.42
    core_along.inputs["To Min"].default_value = 1.0
    core_along.inputs["To Max"].default_value = 0.0
    nt.links.new(a_abs.outputs["Value"], core_along.inputs["Value"])

    # Cloud knots modulation
    knots = nt.nodes.new("ShaderNodeMapRange")
    knots.interpolation_type = "SMOOTHSTEP"
    knots.clamp = True
    knots.inputs["From Min"].default_value = 0.36
    knots.inputs["From Max"].default_value = 0.78
    knots.inputs["To Min"].default_value = 0.25
    knots.inputs["To Max"].default_value = 1.35
    nt.links.new(noise_clouds.outputs["Fac"], knots.inputs["Value"])

    # Emission strength = shell_mask * horiz_fade * (halo * 0.008 + core_band * knots * (0.022 + 0.024 * core_along))
    core_boost = nt.nodes.new("ShaderNodeMath")
    core_boost.operation = "MULTIPLY_ADD"
    core_boost.inputs[1].default_value = 0.024
    core_boost.inputs[2].default_value = 0.020
    nt.links.new(core_along.outputs["Result"], core_boost.inputs[0])

    cb_k = nt.nodes.new("ShaderNodeMath")
    cb_k.operation = "MULTIPLY"
    nt.links.new(core_band.outputs["Result"], cb_k.inputs[0])
    nt.links.new(knots.outputs["Result"], cb_k.inputs[1])

    cb_em = nt.nodes.new("ShaderNodeMath")
    cb_em.operation = "MULTIPLY"
    nt.links.new(cb_k.outputs["Value"], cb_em.inputs[0])
    nt.links.new(core_boost.outputs["Value"], cb_em.inputs[1])

    h_em = nt.nodes.new("ShaderNodeMath")
    h_em.operation = "MULTIPLY"
    h_em.inputs[1].default_value = 0.0075
    nt.links.new(halo_band.outputs["Result"], h_em.inputs[0])

    tot_em = nt.nodes.new("ShaderNodeMath")
    tot_em.operation = "ADD"
    nt.links.new(cb_em.outputs["Value"], tot_em.inputs[0])
    nt.links.new(h_em.outputs["Value"], tot_em.inputs[1])

    em_m1 = nt.nodes.new("ShaderNodeMath")
    em_m1.operation = "MULTIPLY"
    nt.links.new(tot_em.outputs["Value"], em_m1.inputs[0])
    nt.links.new(horiz_fade.outputs["Result"], em_m1.inputs[1])

    em_final = nt.nodes.new("ShaderNodeMath")
    em_final.operation = "MULTIPLY"
    nt.links.new(em_m1.outputs["Value"], em_final.inputs[0])
    nt.links.new(shell_mask.outputs["Value"], em_final.inputs[1])

    # Emission color: silver-blue outer clouds -> warm golden-amber galactic core
    warm_fac = nt.nodes.new("ShaderNodeMath")
    warm_fac.operation = "MULTIPLY"
    nt.links.new(core_band.outputs["Result"], warm_fac.inputs[0])
    nt.links.new(core_along.outputs["Result"], warm_fac.inputs[1])

    em_col = nt.nodes.new("ShaderNodeMix")
    em_col.data_type = "RGBA"
    em_col.inputs["A"].default_value = (0.16, 0.25, 0.52, 1.0)
    em_col.inputs["B"].default_value = (0.72, 0.48, 0.30, 1.0)
    nt.links.new(warm_fac.outputs["Value"], em_col.inputs["Factor"])

    # True 3D absorbing dark cosmic dust rift carving through the galactic core!
    # Placed slightly closer (r in [17.5, 22.5]) so Cycles volume ray-marching physically
    # attenuates the glowing Milky Way behind it.
    rift_rad = nt.nodes.new("ShaderNodeMapRange")
    rift_rad.interpolation_type = "SMOOTHSTEP"
    rift_rad.clamp = True
    rift_rad.inputs["From Min"].default_value = 21.0
    rift_rad.inputs["From Max"].default_value = 23.5
    rift_rad.inputs["To Min"].default_value = 1.0
    rift_rad.inputs["To Max"].default_value = 0.0
    nt.links.new(rad_len.outputs["Value"], rift_rad.inputs["Value"])

    rift_off = nt.nodes.new("ShaderNodeMath")
    rift_off.operation = "MULTIPLY_ADD"
    rift_off.inputs[1].default_value = 0.085
    rift_off.inputs[2].default_value = -0.050
    nt.links.new(noise_rift.outputs["Fac"], rift_off.inputs[0])

    rift_d = nt.nodes.new("ShaderNodeMath")
    rift_d.operation = "ADD"
    nt.links.new(dot_n.outputs["Value"], rift_d.inputs[0])
    nt.links.new(rift_off.outputs["Value"], rift_d.inputs[1])

    rift_abs = nt.nodes.new("ShaderNodeMath")
    rift_abs.operation = "ABSOLUTE"
    nt.links.new(rift_d.outputs["Value"], rift_abs.inputs[0])

    rift_band = nt.nodes.new("ShaderNodeMapRange")
    rift_band.interpolation_type = "SMOOTHSTEP"
    rift_band.clamp = True
    rift_band.inputs["From Min"].default_value = 0.0
    rift_band.inputs["From Max"].default_value = 0.055
    rift_band.inputs["To Min"].default_value = 1.0
    rift_band.inputs["To Max"].default_value = 0.0
    nt.links.new(rift_abs.outputs["Value"], rift_band.inputs["Value"])

    d1 = nt.nodes.new("ShaderNodeMath")
    d1.operation = "MULTIPLY"
    nt.links.new(rift_band.outputs["Result"], d1.inputs[0])
    nt.links.new(rift_rad.outputs["Result"], d1.inputs[1])

    d2 = nt.nodes.new("ShaderNodeMath")
    d2.operation = "MULTIPLY"
    nt.links.new(d1.outputs["Value"], d2.inputs[0])
    nt.links.new(inner_fade.outputs["Result"], d2.inputs[1])

    d3 = nt.nodes.new("ShaderNodeMath")
    d3.operation = "MULTIPLY"
    nt.links.new(d2.outputs["Value"], d3.inputs[0])
    nt.links.new(horiz_fade.outputs["Result"], d3.inputs[1])

    dust_dens = nt.nodes.new("ShaderNodeMath")
    dust_dens.operation = "MULTIPLY"
    dust_dens.inputs[1].default_value = 0.34
    nt.links.new(d3.outputs["Value"], dust_dens.inputs[0])

    vol.inputs["Color"].default_value = (0.015, 0.012, 0.020, 1.0)
    nt.links.new(dust_dens.outputs["Value"], vol.inputs["Density"])
    nt.links.new(em_col.outputs["Result"], vol.inputs["Emission Color"])
    nt.links.new(em_final.outputs["Value"], vol.inputs["Emission Strength"])

    shell.data.materials.append(mat)
    return shell


def add_galactic_stardust_clusters(scene: bpy.types.Scene):
    # Subtle faint 3D emissive star-cluster pinpoints strictly inside the Milky Way band
    rng = random.Random(48614)
    mat_blue = bpy.data.materials.new("StarDustBlue")
    mat_blue.use_nodes = True
    bsdf = mat_blue.node_tree.nodes.get("Principled BSDF")
    if bsdf:
        bsdf.inputs["Base Color"].default_value = (0.0, 0.0, 0.0, 1.0)
        bsdf.inputs["Emission Color"].default_value = (0.72, 0.85, 1.0, 1.0)
        bsdf.inputs["Emission Strength"].default_value = 0.55

    mat_warm = bpy.data.materials.new("StarDustWarm")
    mat_warm.use_nodes = True
    bsdf_w = mat_warm.node_tree.nodes.get("Principled BSDF")
    if bsdf_w:
        bsdf_w.inputs["Base Color"].default_value = (0.0, 0.0, 0.0, 1.0)
        bsdf_w.inputs["Emission Color"].default_value = (1.0, 0.86, 0.68, 1.0)
        bsdf_w.inputs["Emission Strength"].default_value = 0.65

    for tag, mat, count in [("Blue", mat_blue, 700), ("Warm", mat_warm, 320)]:
        verts = []
        faces = []
        placed = 0
        while placed < count:
            u = rng.random()
            v = rng.random()
            phi = u * math.tau
            theta = math.acos(max(-0.15, min(1.0, 1.0 - v * 1.08)))
            d = Vector((math.sin(theta) * math.cos(phi), math.sin(theta) * math.sin(phi), math.cos(theta)))
            if d.z < 0.04:
                continue
            if abs(d.dot(MW_NORMAL)) > 0.14:
                continue
            pos = d * 42.0
            r = rng.uniform(0.055, 0.115)
            base = len(verts)
            verts.append((pos.x, pos.y, pos.z + r))
            verts.append((pos.x - r, pos.y - r * 0.5, pos.z - r * 0.6))
            verts.append((pos.x + r, pos.y - r * 0.5, pos.z - r * 0.6))
            verts.append((pos.x, pos.y + r, pos.z - r * 0.6))
            faces.append((base, base + 1, base + 2))
            faces.append((base, base + 2, base + 3))
            faces.append((base, base + 3, base + 1))
            faces.append((base + 1, base + 3, base + 2))
            placed += 1

        mesh = bpy.data.meshes.new(f"GalacticStardust_{tag}")
        mesh.from_pydata(verts, [], faces)
        mesh.materials.append(mat)
        obj = bpy.data.objects.new(f"GalacticStardust_{tag}", mesh)
        scene.collection.objects.link(obj)


def main():
    # Keep the 1024x256 dome pure volumetric Milky Way + dark dust rift (zero single-texel
    # bright dots that magnify under s13b's 23 deg telephoto lens; crisp pinpoint stars
    # are rendered by escape_night_stars THREE.Points).
    scene = reset_scene(1024, 256, samples=64)
    setup_pano_camera(scene)
    setup_desert_night_world(scene)
    build_milky_way_volume_shell(scene)

    out_png = os.path.join(OUT_DIR, "night_sky_dome.png")
    scene.render.filepath = out_png
    bpy.ops.render.render(write_still=True)

    raw = open(out_png, "rb").read()
    manifest = {
        "asset": "escape.night-sky-dome",
        "generator": "pipeline/blender/escape/build_night_sky_dome_map.py",
        "blender_version": bpy.app.version_string,
        "engine": "CYCLES",
        "file": "night_sky_dome.png",
        "width": 1024,
        "height": 256,
        "bytes": len(raw),
        "sha256": hashlib.sha256(raw).hexdigest(),
    }
    manifest_path = os.path.join(OUT_DIR, "night_sky_dome_manifest.json")
    with open(manifest_path, "w", encoding="utf-8") as f:
        json.dump(manifest, f, indent=2)
        f.write("\n")

    print(f"Rendered {out_png}: {len(raw)} B, sha256={manifest['sha256']}")


if __name__ == "__main__":
    main()
