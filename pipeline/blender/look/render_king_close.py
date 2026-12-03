"""Render an unmarked 2720x1530 Cycles close-up still of Hero King 1 at arm's length in the aisle.

Note: `views` in `config/showcase.json` names no view for the close king still (only `gallery.test`
and `gallery.look`), so this script defines an explicit arm's-length aisle camera looking at King 1
(face, crown, collar, hands, sceptres, and upper chevron sheath) and prints its exact Three.js and
Blender camera numbers.

Output:
  out/work/bay1_king_left1_close_2720x1530.png

Run via:
  .tools/blender-4.5.17-linux-x64/blender --background --python pipeline/blender/look/render_king_close.py
"""
import hashlib
import math
import os
import sys
import time

import bpy
from mathutils import Vector

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "gallery")))
sys.path.insert(0, os.path.abspath(os.path.dirname(__file__)))
from common import OUT_WORK_DIR, load_gallery_layout, three_to_blender
from render_bay1_still import PARTS, add_torch_flame_mesh, bind_baked_pbr

# Arm's-length aisle camera in Three.js coordinates (facing King 1 at (-4.15, -2.60..+0.90, -75.60))
CAM_POS_THREE = (-1.90, -0.05, -74.30)
CAM_TARGET_THREE = (-4.15, -0.08, -75.60)
VFOV_DEG = 48.0


def main():
    t0 = time.time()
    area = load_gallery_layout()
    fire_three = area["fires"][0]["p"]
    fire_bl = three_to_blender(fire_three[0], fire_three[1], fire_three[2])

    blend_path = os.path.join(OUT_WORK_DIR, "bay1_scene.blend")
    bpy.ops.wm.open_mainfile(filepath=blend_path)

    for obj in list(bpy.data.objects):
        if obj.name.endswith("_high"):
            bpy.data.objects.remove(obj, do_unlink=True)
        elif obj.type in ("LIGHT", "CAMERA"):
            bpy.data.objects.remove(obj, do_unlink=True)

    for pname in PARTS:
        obj = bpy.data.objects.get(pname)
        if obj is not None:
            bind_baked_pbr(obj)

    # Lit by the bay's own torch (areas[7].fires[0]) + a soft warm reflected bounce from the aisle torch
    # (no unmotivated fill; just Torch Left 2 + subtle warm floor/wall bounce represented by Cycles bounces)
    light_data = bpy.data.lights.new(name="TorchLeft2Point", type="POINT")
    light_data.energy = 1100.0
    light_data.color = (1.0, 0.56, 0.21)
    light_data.shadow_soft_size = 0.22
    light_obj = bpy.data.objects.new(name="TorchLeft2Point", object_data=light_data)
    bpy.context.scene.collection.objects.link(light_obj)
    light_obj.location = (fire_bl.x, fire_bl.y, fire_bl.z + 0.14)
    add_torch_flame_mesh(fire_bl)

    cam_pos = three_to_blender(*CAM_POS_THREE)
    cam_tgt = three_to_blender(*CAM_TARGET_THREE)
    cam_data = bpy.data.cameras.new(name="KingCloseCam")
    cam_data.sensor_fit = "VERTICAL"
    cam_data.sensor_height = 24.0
    cam_data.lens = cam_data.sensor_height / (2.0 * math.tan(math.radians(VFOV_DEG) * 0.5))
    cam_data.clip_start = 0.05
    cam_data.clip_end = 100.0
    cam_obj = bpy.data.objects.new(name="KingCloseCam", object_data=cam_data)
    bpy.context.scene.collection.objects.link(cam_obj)
    cam_obj.location = cam_pos
    direction = (cam_tgt - cam_pos).normalized()
    cam_obj.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
    bpy.context.scene.camera = cam_obj

    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = 64
    scene.cycles.use_adaptive_sampling = True
    scene.cycles.adaptive_threshold = 0.02
    scene.cycles.use_denoising = True
    scene.cycles.max_bounces = 6
    scene.cycles.diffuse_bounces = 3
    scene.cycles.glossy_bounces = 3

    scene.render.resolution_x = 2720
    scene.render.resolution_y = 1530
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGB"
    scene.render.image_settings.color_depth = "8"

    if not scene.world:
        scene.world = bpy.data.worlds.new("World")
    scene.world.use_nodes = True
    bg = scene.world.node_tree.nodes.get("Background")
    if bg:
        bg.inputs["Color"].default_value = (0.008, 0.004, 0.0015, 1.0)
        bg.inputs["Strength"].default_value = 0.35

    scene.view_settings.view_transform = "AgX"
    scene.view_settings.look = "None"
    scene.view_settings.exposure = 0.65

    out_path = os.path.join(OUT_WORK_DIR, "bay1_king_left1_close_2720x1530.png")
    scene.render.filepath = out_path
    bpy.ops.render.render(write_still=True)

    with open(out_path, "rb") as f:
        sha = hashlib.sha256(f.read()).hexdigest()
    dt = time.time() - t0
    print(f"Rendered {out_path} in {dt:.1f}s ({dt / 60.0:.2f} min)")
    print(f"Camera Three.js: pos={CAM_POS_THREE}, target={CAM_TARGET_THREE}, vfov_deg={VFOV_DEG}, lens_mm={cam_data.lens:.2f}")
    print(f"SHA256: {sha}")


if __name__ == "__main__":
    main()
