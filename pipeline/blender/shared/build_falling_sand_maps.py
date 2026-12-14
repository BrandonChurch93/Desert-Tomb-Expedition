#!/usr/bin/env python3
"""
Committed Blender 4.5.17 LTS script to render the shared falling-sand map set.

Outputs under public/assets/shared/falling_sand/ (total <= 200,000 B):
  1. curtain_rgba.png (160x320, RGBA, vertically seamless V, feathered U edges)
     - Cycles CPU render of a dual-octave vertically-periodic 3D Principled Volume
       pouring sand veil + 4,000 ultra-fine faceted 3D sand grains with downward
       Cycles motion blur under 3-point warm desert sunlight.
  2. grains_rgba.png  (160x160, RGBA, seamlessly tileable U & V)
     - Cycles CPU render of 1,100 fine faceted 3D quartz/ochre sand grains with
       periodic X/Z tiling and downward Cycles motion blur.
  3. plume_rgba.png   (160x160, RGBA, radial feathered edges)
     - Cycles CPU render of a 3D Principled Volume billowing sunlit sand-dust cloud.
  4. manifest.json    (file list, pixel sizes, byte sizes, sha256, script path)

Run:
  <blender> -b -noaudio --python pipeline/blender/shared/build_falling_sand_maps.py
"""

from __future__ import annotations

import hashlib
import json
import math
import random
import sys
from pathlib import Path

import bpy
import bmesh
from mathutils import Matrix, Vector

REPO_ROOT = Path(__file__).resolve().parents[3]
OUT_DIR = REPO_ROOT / "public" / "assets" / "shared" / "falling_sand"
CAP_BYTES = 200_000


def reset_scene() -> bpy.types.Scene:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = 40
    scene.cycles.use_adaptive_sampling = True
    scene.cycles.adaptive_threshold = 0.025
    scene.cycles.use_denoising = True
    try:
        scene.cycles.denoiser = "OPENIMAGEDENOISE"
    except Exception:
        pass
    scene.cycles.max_bounces = 4
    scene.cycles.diffuse_bounces = 2
    scene.cycles.glossy_bounces = 1
    scene.cycles.volume_bounces = 2
    scene.cycles.transparent_max_bounces = 8
    scene.render.film_transparent = True
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGBA"
    scene.render.image_settings.color_depth = "8"
    scene.render.image_settings.compression = 100
    scene.view_settings.view_transform = "Standard"
    scene.view_settings.look = "None"
    scene.view_settings.exposure = 0.20
    scene.view_settings.gamma = 1.0

    world = bpy.data.worlds.new("SandWorld")
    scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    if bg:
        bg.inputs["Color"].default_value = (0.0, 0.0, 0.0, 1.0)
        bg.inputs["Strength"].default_value = 0.0
    return scene


def setup_ortho_camera(scene: bpy.types.Scene, res_x: int, res_y: int, ortho_scale: float) -> bpy.types.Object:
    cam_data = bpy.data.cameras.new("OrthoCam")
    cam_data.type = "ORTHO"
    cam_data.ortho_scale = ortho_scale
    cam_data.clip_start = 0.1
    cam_data.clip_end = 20.0
    cam_obj = bpy.data.objects.new("OrthoCam", cam_data)
    scene.collection.objects.link(cam_obj)
    cam_obj.location = (0.0, -3.0, 0.0)
    cam_obj.rotation_euler = (math.radians(90.0), 0.0, 0.0)
    scene.camera = cam_obj
    scene.render.resolution_x = res_x
    scene.render.resolution_y = res_y
    scene.render.resolution_percentage = 100
    return cam_obj


def add_desert_lights(scene: bpy.types.Scene) -> None:
    def make_sun(name: str, rot_deg: tuple[float, float, float], color: tuple[float, float, float], energy: float, angle_deg: float = 8.0):
        ldata = bpy.data.lights.new(name, type="SUN")
        ldata.color = color
        ldata.energy = energy
        ldata.angle = math.radians(angle_deg)
        lobj = bpy.data.objects.new(name, ldata)
        scene.collection.objects.link(lobj)
        lobj.rotation_euler = tuple(math.radians(a) for a in rot_deg)

    # Warm desert key from upper-front-right
    make_sun("KeySun", (48.0, 18.0, -24.0), (1.0, 0.92, 0.74), 5.2, 10.0)
    # Warm golden rim/backlight from behind-left to ignite outer sand wisps
    make_sun("RimSun", (128.0, -14.0, 32.0), (1.0, 0.80, 0.48), 4.0, 16.0)
    # Soft warm ochre fill from below-front
    make_sun("BounceSun", (-52.0, 0.0, 10.0), (0.94, 0.72, 0.42), 1.8, 30.0)


def make_sand_vertex_color_material(name: str, roughness: float = 0.62, coat: float = 0.22) -> bpy.types.Material:
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    vcol = nt.nodes.new("ShaderNodeVertexColor")
    vcol.layer_name = "Col"
    bsdf.inputs["Roughness"].default_value = roughness
    if "Specular IOR Level" in bsdf.inputs:
        bsdf.inputs["Specular IOR Level"].default_value = 0.48
    if "Coat Weight" in bsdf.inputs:
        bsdf.inputs["Coat Weight"].default_value = coat
    if "Subsurface Weight" in bsdf.inputs:
        bsdf.inputs["Subsurface Weight"].default_value = 0.28
    nt.links.new(vcol.outputs["Color"], bsdf.inputs["Base Color"])
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    return mat


def sand_grain_color(rng: random.Random, core_factor: float) -> tuple[float, float, float, float]:
    pick = rng.random()
    if pick < 0.22:
        # Sunlit ivory-gold quartz glint
        r = rng.uniform(0.94, 1.00)
        g = rng.uniform(0.84, 0.94)
        b = rng.uniform(0.60, 0.74)
    elif pick < 0.78:
        # Warm golden desert ochre
        r = rng.uniform(0.80, 0.94)
        g = rng.uniform(0.62, 0.78)
        b = rng.uniform(0.34, 0.50)
    else:
        # Warm sienna shadow grain
        r = rng.uniform(0.56, 0.74)
        g = rng.uniform(0.40, 0.56)
        b = rng.uniform(0.20, 0.34)
    boost = 0.88 + 0.24 * core_factor
    return (min(1.0, r * boost), min(1.0, g * boost), min(1.0, b * boost), 1.0)


def build_curtain_map(out_path: Path) -> None:
    scene = reset_scene()
    setup_ortho_camera(scene, 160, 320, ortho_scale=2.0)
    add_desert_lights(scene)
    rng = random.Random(48611)

    # 1. Dual-octave vertically-periodic 3D Principled Volume pouring sand veil
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0.0, 0.04, 0.0))
    vol_obj = bpy.context.active_object
    vol_obj.name = "SandVeilVolume"
    vol_obj.scale = (0.94, 0.28, 2.40)

    vmat = bpy.data.materials.new("SandVeilVolMat")
    vmat.use_nodes = True
    nt = vmat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    pvol = nt.nodes.new("ShaderNodeVolumePrincipled")
    pvol.inputs["Color"].default_value = (0.94, 0.78, 0.50, 1.0)
    pvol.inputs["Anisotropy"].default_value = 0.42
    if "Emission Strength" in pvol.inputs:
        pvol.inputs["Emission Color"].default_value = (0.98, 0.85, 0.58, 1.0)
        pvol.inputs["Emission Strength"].default_value = 0.32

    geom = nt.nodes.new("ShaderNodeNewGeometry")
    gsep = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(geom.outputs["Position"], gsep.inputs["Vector"])

    # Exact V periodicity over Z in [-1, 1] -> circle (cos(pi*z), sin(pi*z))
    mul_pi = nt.nodes.new("ShaderNodeMath")
    mul_pi.operation = "MULTIPLY"
    mul_pi.inputs[1].default_value = math.pi
    nt.links.new(gsep.outputs["Z"], mul_pi.inputs[0])

    cos_z = nt.nodes.new("ShaderNodeMath")
    cos_z.operation = "COSINE"
    nt.links.new(mul_pi.outputs["Value"], cos_z.inputs[0])

    sin_z = nt.nodes.new("ShaderNodeMath")
    sin_z.operation = "SINE"
    nt.links.new(mul_pi.outputs["Value"], sin_z.inputs[0])

    # Fine silky vertical filament coordinate (high X frequency, low Z frequency)
    scale_x_fine = nt.nodes.new("ShaderNodeMath")
    scale_x_fine.operation = "MULTIPLY"
    scale_x_fine.inputs[1].default_value = 18.0
    nt.links.new(gsep.outputs["X"], scale_x_fine.inputs[0])

    comb_fine = nt.nodes.new("ShaderNodeCombineXYZ")
    nt.links.new(scale_x_fine.outputs["Value"], comb_fine.inputs["X"])
    nt.links.new(cos_z.outputs["Value"], comb_fine.inputs["Y"])
    nt.links.new(sin_z.outputs["Value"], comb_fine.inputs["Z"])

    noise_fine = nt.nodes.new("ShaderNodeTexNoise")
    noise_fine.inputs["Scale"].default_value = 2.0
    noise_fine.inputs["Detail"].default_value = 7.0
    noise_fine.inputs["Roughness"].default_value = 0.65
    noise_fine.inputs["Distortion"].default_value = 0.35
    nt.links.new(comb_fine.outputs["Vector"], noise_fine.inputs["Vector"])

    # Coarse billowing sand-stream envelope (wider vertical curtains)
    scale_x_coarse = nt.nodes.new("ShaderNodeMath")
    scale_x_coarse.operation = "MULTIPLY"
    scale_x_coarse.inputs[1].default_value = 6.5
    nt.links.new(gsep.outputs["X"], scale_x_coarse.inputs[0])

    comb_coarse = nt.nodes.new("ShaderNodeCombineXYZ")
    nt.links.new(scale_x_coarse.outputs["Value"], comb_coarse.inputs["X"])
    nt.links.new(cos_z.outputs["Value"], comb_coarse.inputs["Y"])
    nt.links.new(sin_z.outputs["Value"], comb_coarse.inputs["Z"])

    noise_coarse = nt.nodes.new("ShaderNodeTexNoise")
    noise_coarse.inputs["Scale"].default_value = 1.6
    noise_coarse.inputs["Detail"].default_value = 5.0
    noise_coarse.inputs["Roughness"].default_value = 0.58
    nt.links.new(comb_coarse.outputs["Vector"], noise_coarse.inputs["Vector"])

    # Horizontal Gaussian-like envelope reaching strict 0 before |x| = 0.45
    abs_x = nt.nodes.new("ShaderNodeMath")
    abs_x.operation = "ABSOLUTE"
    nt.links.new(gsep.outputs["X"], abs_x.inputs[0])

    div_x = nt.nodes.new("ShaderNodeMath")
    div_x.operation = "DIVIDE"
    div_x.inputs[1].default_value = 0.45
    nt.links.new(abs_x.outputs["Value"], div_x.inputs[0])

    sq_x = nt.nodes.new("ShaderNodeMath")
    sq_x.operation = "POWER"
    sq_x.inputs[1].default_value = 2.0
    nt.links.new(div_x.outputs["Value"], sq_x.inputs[0])

    inv_x = nt.nodes.new("ShaderNodeMath")
    inv_x.operation = "SUBTRACT"
    inv_x.use_clamp = True
    inv_x.inputs[0].default_value = 1.0
    nt.links.new(sq_x.outputs["Value"], inv_x.inputs[1])

    env_outer = nt.nodes.new("ShaderNodeMath")
    env_outer.operation = "POWER"
    env_outer.inputs[1].default_value = 1.65
    nt.links.new(inv_x.outputs["Value"], env_outer.inputs[0])

    env_core = nt.nodes.new("ShaderNodeMath")
    env_core.operation = "POWER"
    env_core.inputs[1].default_value = 3.6
    nt.links.new(inv_x.outputs["Value"], env_core.inputs[0])

    # Blend fine silky filaments + coarse dust veil
    ramp_fine = nt.nodes.new("ShaderNodeValToRGB")
    ramp_fine.color_ramp.elements[0].position = 0.28
    ramp_fine.color_ramp.elements[0].color = (0.05, 0.05, 0.05, 1.0)
    ramp_fine.color_ramp.elements[1].position = 0.78
    ramp_fine.color_ramp.elements[1].color = (1.0, 1.0, 1.0, 1.0)
    nt.links.new(noise_fine.outputs["Fac"], ramp_fine.inputs["Fac"])

    ramp_coarse = nt.nodes.new("ShaderNodeValToRGB")
    ramp_coarse.color_ramp.elements[0].position = 0.24
    ramp_coarse.color_ramp.elements[0].color = (0.14, 0.14, 0.14, 1.0)
    ramp_coarse.color_ramp.elements[1].position = 0.76
    ramp_coarse.color_ramp.elements[1].color = (1.0, 1.0, 1.0, 1.0)
    nt.links.new(noise_coarse.outputs["Fac"], ramp_coarse.inputs["Fac"])

    core_mul = nt.nodes.new("ShaderNodeMath")
    core_mul.operation = "MULTIPLY"
    nt.links.new(env_core.outputs["Value"], core_mul.inputs[0])
    nt.links.new(ramp_fine.outputs["Color"], core_mul.inputs[1])

    outer_mul = nt.nodes.new("ShaderNodeMath")
    outer_mul.operation = "MULTIPLY"
    nt.links.new(env_outer.outputs["Value"], outer_mul.inputs[0])
    nt.links.new(ramp_coarse.outputs["Color"], outer_mul.inputs[1])

    outer_w = nt.nodes.new("ShaderNodeMath")
    outer_w.operation = "MULTIPLY"
    outer_w.inputs[1].default_value = 0.55
    nt.links.new(outer_mul.outputs["Value"], outer_w.inputs[0])

    sum_d = nt.nodes.new("ShaderNodeMath")
    sum_d.operation = "ADD"
    nt.links.new(core_mul.outputs["Value"], sum_d.inputs[0])
    nt.links.new(outer_w.outputs["Value"], sum_d.inputs[1])

    scale_dens = nt.nodes.new("ShaderNodeMath")
    scale_dens.operation = "MULTIPLY"
    scale_dens.inputs[1].default_value = 7.2
    nt.links.new(sum_d.outputs["Value"], scale_dens.inputs[0])

    nt.links.new(scale_dens.outputs["Value"], pvol.inputs["Density"])
    nt.links.new(pvol.outputs["Volume"], out.inputs["Volume"])
    vol_obj.data.materials.append(vmat)

    # 2. 4,000 ultra-fine faceted 3D sand grains streaked downward by Cycles motion blur
    bm = bmesh.new()
    col_layer = bm.loops.layers.color.new("Col")

    def add_grain(center: Vector, rx: float, ry: float, rz: float, color: tuple[float, float, float, float]):
        res = bmesh.ops.create_icosphere(bm, subdivisions=1, radius=1.0)
        verts = res["verts"]
        rot = Matrix.Rotation(rng.uniform(0, math.tau), 4, "Z") @ Matrix.Rotation(rng.uniform(0, math.tau), 4, "X")
        for v in verts:
            p = Vector((v.co.x * rx, v.co.y * ry, v.co.z * rz))
            p = rot @ p
            v.co = center + p
        for v in verts:
            for f in v.link_faces:
                for loop in f.loops:
                    loop[col_layer] = color

    for _ in range(4000):
        x = rng.gauss(0.0, 0.145)
        if abs(x) > 0.40:
            continue
        y = rng.uniform(-0.12, 0.08)
        z = rng.uniform(-1.0, 1.0)
        core_f = max(0.0, 1.0 - abs(x) / 0.41)
        r = rng.uniform(0.0014, 0.0040) * (0.75 + 0.40 * core_f)
        rx = r * rng.uniform(0.75, 1.15)
        ry = r * rng.uniform(0.75, 1.15)
        rz = r * rng.uniform(1.8, 3.6)
        col = sand_grain_color(rng, core_f)
        add_grain(Vector((x, y, z)), rx, ry, rz, col)
        if z > 0.85:
            add_grain(Vector((x, y, z - 2.0)), rx, ry, rz, col)
        elif z < -0.85:
            add_grain(Vector((x, y, z + 2.0)), rx, ry, rz, col)

    mesh = bpy.data.meshes.new("SandCurtainGrains")
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new("SandCurtainGrains", mesh)
    scene.collection.objects.link(obj)
    obj.data.materials.append(make_sand_vertex_color_material("SandCurtainMat", roughness=0.58, coat=0.25))

    # Downward Cycles motion blur streaks grains into silky falling sand threads
    scene.render.use_motion_blur = True
    scene.render.motion_blur_shutter = 0.55
    scene.frame_set(1)
    obj.location = (0.0, 0.0, 0.0)
    obj.keyframe_insert(data_path="location", frame=1)
    scene.frame_set(2)
    obj.location = (0.0, 0.0, -0.085)
    obj.keyframe_insert(data_path="location", frame=2)
    scene.frame_set(1)

    scene.render.filepath = str(out_path)
    bpy.ops.render.render(write_still=True)


def build_grains_map(out_path: Path) -> None:
    scene = reset_scene()
    setup_ortho_camera(scene, 160, 160, ortho_scale=1.0)
    add_desert_lights(scene)
    rng = random.Random(48612)

    bm = bmesh.new()
    col_layer = bm.loops.layers.color.new("Col")

    def add_grain(center: Vector, rx: float, ry: float, rz: float, color: tuple[float, float, float, float]):
        res = bmesh.ops.create_icosphere(bm, subdivisions=1, radius=1.0)
        verts = res["verts"]
        rot = Matrix.Rotation(rng.uniform(0, math.tau), 4, "Z") @ Matrix.Rotation(rng.uniform(0, math.tau), 4, "Y")
        for v in verts:
            p = Vector((v.co.x * rx, v.co.y * ry, v.co.z * rz))
            p = rot @ p
            v.co = center + p
        for v in verts:
            for f in v.link_faces:
                for loop in f.loops:
                    loop[col_layer] = color

    # 1,100 fine seamlessly-tiled 3D sand grains across X, Z in [-0.5, +0.5]
    for _ in range(1100):
        x = rng.uniform(-0.5, 0.5)
        y = rng.uniform(-0.10, 0.10)
        z = rng.uniform(-0.5, 0.5)
        r = rng.uniform(0.0022, 0.0062)
        rx = r * rng.uniform(0.75, 1.25)
        ry = r * rng.uniform(0.75, 1.25)
        rz = r * rng.uniform(1.25, 2.35)
        col = sand_grain_color(rng, rng.uniform(0.3, 1.0))

        dx_list = [0.0]
        if x > 0.44:
            dx_list.append(-1.0)
        elif x < -0.44:
            dx_list.append(1.0)
        dz_list = [0.0]
        if z > 0.44:
            dz_list.append(-1.0)
        elif z < -0.44:
            dz_list.append(1.0)
        for dx in dx_list:
            for dz in dz_list:
                add_grain(Vector((x + dx, y, z + dz)), rx, ry, rz, col)

    mesh = bpy.data.meshes.new("SandGrainsGeom")
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new("SandGrainsGeom", mesh)
    scene.collection.objects.link(obj)
    obj.data.materials.append(make_sand_vertex_color_material("SandGrainsMat", roughness=0.56, coat=0.30))

    scene.render.use_motion_blur = True
    scene.render.motion_blur_shutter = 0.35
    scene.frame_set(1)
    obj.location = (0.0, 0.0, 0.0)
    obj.keyframe_insert(data_path="location", frame=1)
    scene.frame_set(2)
    obj.location = (0.0, 0.0, -0.026)
    obj.keyframe_insert(data_path="location", frame=2)
    scene.frame_set(1)

    scene.render.filepath = str(out_path)
    bpy.ops.render.render(write_still=True)


def build_plume_map(out_path: Path) -> None:
    scene = reset_scene()
    setup_ortho_camera(scene, 128, 128, ortho_scale=1.0)
    add_desert_lights(scene)
    scene.cycles.samples = 40

    bpy.ops.mesh.primitive_uv_sphere_add(segments=32, ring_count=16, radius=0.45, location=(0.0, 0.0, 0.0))
    sph = bpy.context.active_object
    sph.name = "SandPlumeVolume"

    mat = bpy.data.materials.new("SandPlumeVolMat")
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    pvol = nt.nodes.new("ShaderNodeVolumePrincipled")
    pvol.inputs["Color"].default_value = (0.92, 0.75, 0.48, 1.0)
    pvol.inputs["Anisotropy"].default_value = 0.42
    if "Emission Strength" in pvol.inputs:
        pvol.inputs["Emission Color"].default_value = (0.98, 0.82, 0.55, 1.0)
        pvol.inputs["Emission Strength"].default_value = 0.14

    geom = nt.nodes.new("ShaderNodeNewGeometry")

    vlen = nt.nodes.new("ShaderNodeVectorMath")
    vlen.operation = "LENGTH"
    nt.links.new(geom.outputs["Position"], vlen.inputs[0])

    div_r = nt.nodes.new("ShaderNodeMath")
    div_r.operation = "DIVIDE"
    div_r.inputs[1].default_value = 0.44
    nt.links.new(vlen.outputs["Value"], div_r.inputs[0])

    sq_r = nt.nodes.new("ShaderNodeMath")
    sq_r.operation = "POWER"
    sq_r.inputs[1].default_value = 2.0
    nt.links.new(div_r.outputs["Value"], sq_r.inputs[0])

    inv_r = nt.nodes.new("ShaderNodeMath")
    inv_r.operation = "SUBTRACT"
    inv_r.use_clamp = True
    inv_r.inputs[0].default_value = 1.0
    nt.links.new(sq_r.outputs["Value"], inv_r.inputs[1])

    falloff = nt.nodes.new("ShaderNodeMath")
    falloff.operation = "POWER"
    falloff.inputs[1].default_value = 1.65
    nt.links.new(inv_r.outputs["Value"], falloff.inputs[0])

    noise1 = nt.nodes.new("ShaderNodeTexNoise")
    noise1.inputs["Scale"].default_value = 4.2
    noise1.inputs["Detail"].default_value = 7.0
    noise1.inputs["Roughness"].default_value = 0.62
    noise1.inputs["Distortion"].default_value = 0.55
    nt.links.new(geom.outputs["Position"], noise1.inputs["Vector"])

    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.30
    ramp.color_ramp.elements[0].color = (0.04, 0.04, 0.04, 1.0)
    ramp.color_ramp.elements[1].position = 0.75
    ramp.color_ramp.elements[1].color = (1.0, 1.0, 1.0, 1.0)
    nt.links.new(noise1.outputs["Fac"], ramp.inputs["Fac"])

    mul_d = nt.nodes.new("ShaderNodeMath")
    mul_d.operation = "MULTIPLY"
    nt.links.new(falloff.outputs["Value"], mul_d.inputs[0])
    nt.links.new(ramp.outputs["Color"], mul_d.inputs[1])

    scale_d = nt.nodes.new("ShaderNodeMath")
    scale_d.operation = "MULTIPLY"
    scale_d.inputs[1].default_value = 4.8
    nt.links.new(mul_d.outputs["Value"], scale_d.inputs[0])

    nt.links.new(scale_d.outputs["Value"], pvol.inputs["Density"])
    nt.links.new(pvol.outputs["Volume"], out.inputs["Volume"])
    sph.data.materials.append(mat)

    scene.render.filepath = str(out_path)
    bpy.ops.render.render(write_still=True)


def sha256_file(p: Path) -> str:
    h = hashlib.sha256()
    with p.open("rb") as f:
        for chunk in iter(lambda: f.read(65536), b""):
            h.update(chunk)
    return h.hexdigest()


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    curtain_path = OUT_DIR / "curtain_rgba.png"
    grains_path = OUT_DIR / "grains_rgba.png"
    plume_path = OUT_DIR / "plume_rgba.png"

    build_curtain_map(curtain_path)
    build_grains_map(grains_path)
    build_plume_map(plume_path)

    files = [
        {"file": "curtain_rgba.png", "width": 160, "height": 320, "wrapS": "clamp", "wrapT": "repeat", "colorSpace": "srgb"},
        {"file": "grains_rgba.png", "width": 160, "height": 160, "wrapS": "repeat", "wrapT": "repeat", "colorSpace": "srgb"},
        {"file": "plume_rgba.png", "width": 128, "height": 128, "wrapS": "clamp", "wrapT": "clamp", "colorSpace": "srgb"},
    ]
    total_png_bytes = 0
    for entry in files:
        p = OUT_DIR / entry["file"]
        sz = p.stat().st_size
        entry["bytes"] = sz
        entry["sha256"] = sha256_file(p)
        total_png_bytes += sz

    manifest = {
        "schemaVersion": 1,
        "setId": "shared.falling_sand",
        "blenderVersion": bpy.app.version_string,
        "script": "pipeline/blender/shared/build_falling_sand_maps.py",
        "capBytes": CAP_BYTES,
        "totalPngBytes": total_png_bytes,
        "files": files,
    }
    manifest_path = OUT_DIR / "manifest.json"
    manifest_path.write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")
    total_all_bytes = total_png_bytes + manifest_path.stat().st_size
    print(f"SHARED_FALLING_SAND_DONE totalPngBytes={total_png_bytes} totalAllBytes={total_all_bytes} cap={CAP_BYTES}")
    for e in files:
        print(f"  {e['file']}: {e['bytes']} B sha256={e['sha256']}")
    if total_all_bytes > CAP_BYTES:
        print(f"WARNING: totalAllBytes ({total_all_bytes}) exceeds cap ({CAP_BYTES})!", file=sys.stderr)
        sys.exit(2)


if __name__ == "__main__":
    main()
