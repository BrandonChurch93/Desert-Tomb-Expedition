"""Render unmarked 2720x1530 golden-hour beauty showcase of `desert_horizon.glb`.

Outputs:
  - out/work/exterior/exterior_horizon_beauty_r1.png
"""

import math
from pathlib import Path

import bpy
from mathutils import Vector

REPO_ROOT = Path(__file__).resolve().parents[3]
WORK_DIR = REPO_ROOT / "out" / "work" / "exterior"
WORK_DIR.mkdir(parents=True, exist_ok=True)


def three_to_blender(x: float, y: float, z: float) -> Vector:
    return Vector((x, -z, y))


def setup_world_sky(scene: bpy.types.Scene):
    world = bpy.data.worlds.new("DesertGoldenHourWorld")
    scene.world = world
    world.use_nodes = True
    nt = world.node_tree
    nt.nodes.clear()

    out = nt.nodes.new("ShaderNodeOutputWorld")
    bg = nt.nodes.new("ShaderNodeBackground")
    bg.inputs["Strength"].default_value = 1.0

    # Physical Nishita golden-hour desert sky (elevation 11.5 deg matching config/look.json)
    sky = nt.nodes.new("ShaderNodeTexSky")
    sky.sky_type = "NISHITA"
    sky.sun_disc = True
    sky.sun_size = math.radians(1.2)
    sky.sun_intensity = 0.85
    sky.sun_elevation = math.radians(11.5)
    sky.sun_rotation = math.radians(235.0)
    sky.altitude = 120.0
    sky.air_density = 1.35
    sky.dust_density = 2.8
    sky.ozone_density = 1.1

    nt.links.new(sky.outputs["Color"], bg.inputs["Color"])
    nt.links.new(bg.outputs["Background"], out.inputs["Surface"])


def main():
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = 24
    scene.cycles.use_adaptive_sampling = True
    scene.cycles.use_denoising = True
    scene.render.resolution_x = 2720
    scene.render.resolution_y = 1530
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "PNG"

    scene.view_settings.view_transform = "AgX"
    scene.view_settings.look = "AgX - Punchy"
    scene.view_settings.exposure = -0.35

    setup_world_sky(scene)

    # Add a subtle sand floor disc bridging the camp center for the standalone beauty render
    bpy.ops.mesh.primitive_cylinder_add(
        vertices=64,
        radius=74.0,
        depth=1.0,
        location=three_to_blender(14.0, -1.7, 46.0),
    )
    floor = bpy.context.active_object
    floor.name = "showcase_valley_floor"
    fmat = bpy.data.materials.new("mat_showcase_floor")
    fmat.use_nodes = True
    bsdf = fmat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (0.58, 0.34, 0.14, 1.0)
    bsdf.inputs["Roughness"].default_value = 0.90
    bsdf.inputs["Specular IOR Level"].default_value = 0.14
    floor.data.materials.append(fmat)

    # Camera elevated above Dig Camp looking across sweeping golden dunes toward the NW/W terraced mesas & spires
    cam_data = bpy.data.cameras.new("HorizonBeautyCam")
    cam_data.lens = 26.0
    cam_data.clip_start = 0.5
    cam_data.clip_end = 500.0
    cam_obj = bpy.data.objects.new("HorizonBeautyCam", cam_data)
    scene.collection.objects.link(cam_obj)
    scene.camera = cam_obj

    cam_pos = three_to_blender(24.0, 7.5, 52.0)
    look_at = three_to_blender(-78.0, 12.5, 92.0)
    cam_obj.location = cam_pos
    direction = look_at - cam_pos
    cam_obj.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()

    out_path = WORK_DIR / "exterior_horizon_beauty_r1.png"
    scene.render.filepath = str(out_path)
    bpy.ops.render.render(write_still=True)
    print(f"[exterior showcase] rendered beauty: {out_path}")


if __name__ == "__main__":
    main()
