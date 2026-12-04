"""Render unmarked clay previews (front, side, face/hands close-up) of King 4 form in Cycles CPU.

Run:
  .tools/blender-4.5.17-linux-x64/blender -b out/work/king4/king4_form.blend \
      --python pipeline/blender/king4/render_clay.py
"""
import math
import os
import sys

import bpy
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)
from common import OUT_WORK_DIR

os.makedirs(OUT_WORK_DIR, exist_ok=True)


def setup_clay_material(obj):
    mat = bpy.data.materials.new("clay_mat")
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (0.58, 0.54, 0.49, 1.0)
    bsdf.inputs["Roughness"].default_value = 0.62
    bsdf.inputs["Metallic"].default_value = 0.0
    obj.data.materials.clear()
    obj.data.materials.append(mat)


def add_plinth():
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0.0, 0.0, -0.175))
    pl = bpy.context.active_object
    pl.scale = (1.10, 0.90, 0.35)
    mat = bpy.data.materials.new("plinth_clay")
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (0.30, 0.30, 0.31, 1.0)
    bsdf.inputs["Roughness"].default_value = 0.85
    pl.data.materials.append(mat)
    return pl


def setup_lights():
    # Studio 3-point lighting to show sculptural anatomy & creases clearly
    lights = [
        ("key", "AREA", (-2.6, -3.6, 3.8), (0.0, 0.0, 1.9), 280.0, 2.2, (1.0, 0.95, 0.88)),
        ("fill", "AREA", (3.0, -2.5, 2.2), (0.0, 0.0, 1.7), 90.0, 3.0, (0.85, 0.92, 1.0)),
        ("rim", "AREA", (1.2, 3.2, 3.6), (0.0, 0.0, 2.1), 160.0, 1.8, (1.0, 0.96, 0.90)),
    ]
    for name, ltype, loc, tgt, energy, size, col in lights:
        ld = bpy.data.lights.new(name, type=ltype)
        ld.energy = energy
        ld.size = size
        ld.color = col
        lo = bpy.data.objects.new(name, ld)
        bpy.context.scene.collection.objects.link(lo)
        lo.location = Vector(loc)
        direction = Vector(tgt) - Vector(loc)
        lo.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()


def setup_world():
    world = bpy.data.worlds.new("clay_world")
    bpy.context.scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    bg.inputs["Color"].default_value = (0.14, 0.14, 0.15, 1.0)
    bg.inputs["Strength"].default_value = 0.35


def render_view(cam_obj, loc, target, lens, res_x, res_y, out_path):
    cam_obj.location = Vector(loc)
    direction = Vector(target) - Vector(loc)
    cam_obj.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
    cam_obj.data.lens = lens
    sc = bpy.context.scene
    sc.render.resolution_x = res_x
    sc.render.resolution_y = res_y
    sc.render.filepath = out_path
    bpy.ops.render.render(write_still=True)
    print(f"[king5] rendered {out_path}")


def main():
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    sc.cycles.device = "CPU"
    sc.cycles.samples = 32
    sc.cycles.use_denoising = True
    sc.cycles.max_bounces = 4
    sc.render.image_settings.file_format = "PNG"
    sc.view_settings.view_transform = "AgX"

    king = bpy.data.objects["king5"]
    setup_clay_material(king)
    add_plinth()
    setup_lights()
    setup_world()

    cam_data = bpy.data.cameras.new("clay_cam")
    cam_obj = bpy.data.objects.new("clay_cam", cam_data)
    sc.collection.objects.link(cam_obj)
    sc.camera = cam_obj

    # 1. Full front clay (full height from plinth to crown top with clean margin)
    render_view(cam_obj, (0.0, -7.2, 1.75), (0.0, 0.0, 1.72), 62.0, 960, 1440, os.path.join(OUT_WORK_DIR, "king5_clay_front.png"))
    # 2. Full side clay
    render_view(cam_obj, (-7.2, -0.4, 1.75), (0.0, 0.0, 1.72), 62.0, 960, 1440, os.path.join(OUT_WORK_DIR, "king5_clay_side.png"))
    # 3. Close-up of face, crown, collar, hands, scepter & jar
    render_view(cam_obj, (0.0, -2.75, 2.55), (0.0, 0.0, 2.52), 55.0, 1024, 1280, os.path.join(OUT_WORK_DIR, "king5_clay_upper.png"))


if __name__ == "__main__":
    main()
