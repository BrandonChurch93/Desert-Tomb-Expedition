"""Stills of King 7 in Blender, from the sheet's own angle (front, level), framed as the figure stands on its sheet.

  blender -b out/work/king7/king7.blend --python pipeline/blender/gallery/kings/king7/render_king7.py -- clay out/work/king7/king7_clay_front.png [scale%] [samples]
  blender -b out/work/king7/king7_baked.blend --python .../render_king7.py -- maps out/work/king7/king7_maps_front.png

No mark, label or line is put on the still. The camera is level; the figure's height in the frame and the
row of its soles are the sheet's (sheet_measure.json), so the still and the sheet can lie side by side.
"""
import json
import math
import os
import sys

import bpy
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
args = sys.argv[sys.argv.index("--") + 1:]
mode, out = args[0], args[1]
pct = int(args[2]) if len(args) > 2 else 100
samples = int(args[3]) if len(args) > 3 else 64
framing = args[4] if len(args) > 4 else ("centre" if mode == "clay" else "sheet")  # centre: the figure in the frame's middle; sheet: as it stands on its sheet
S = json.load(open(os.path.join(HERE, "sheet_measure.json")))
obj = bpy.data.objects["king7"]
base = Vector(obj["king7_base_blender"])
zs = [v.co.z for v in obj.data.vertices]
Hm = max(zs) - min(zs)
scene = bpy.context.scene
scene.render.engine = "CYCLES"
scene.cycles.device = "CPU"
scene.cycles.samples = samples
scene.cycles.use_denoising = True
scene.render.threads_mode = "FIXED"
scene.render.threads = 4
W, Hh = 2720, 1530
scene.render.resolution_x, scene.render.resolution_y, scene.render.resolution_percentage = W, Hh, pct
scene.render.film_transparent = False
scene.view_settings.view_transform = "Standard"
scene.view_settings.look = "None"

# camera: level, in front of the figure (the figure faces -X), long lens as on the sheet
dist = 16.0
cam_d = bpy.data.cameras.new("cam")
cam_d.sensor_fit = "HORIZONTAL"
cam_d.sensor_width = 36.0
# frame height in metres at the figure: H_px of the sheet spans Hm
frame_h = Hm * Hh / S["H_px"]
frame_w = frame_h * W / Hh
cam_d.lens = 36.0 * dist / frame_w
cam = bpy.data.objects.new("cam", cam_d)
scene.collection.objects.link(cam)
# the sheet's soles row and axis column, kept: shift the lens instead of tilting the camera
soles_from_bottom = (Hh - 1 - S["soles_row_px"]) / Hh * frame_h
cam_z = base.z + Hm * 0.5
centre_z = base.z - soles_from_bottom + frame_h * 0.5
axis_off = (S["axis_col_px"] - W / 2) / W * frame_w
cam.location = Vector((base.x - dist, base.y, cam_z))
cam.rotation_euler = (math.radians(90.0), 0.0, math.radians(-90.0))
if framing == "sheet":
    cam_d.shift_y = (centre_z - cam_z) / frame_w
    cam_d.shift_x = -axis_off / frame_w
else:  # one fixed camera, level, at the figure's mid height, the figure centred and 86 % of the frame's height
    frame_h = Hm / 0.86
    frame_w = frame_h * W / Hh
    cam_d.lens = 36.0 * dist / frame_w
scene.camera = cam

# the sheet's backdrop: a plain grey wall behind and a stone-grey floor at the soles
def plane(name, verts, colour, rough=0.9):
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], [(0, 1, 2, 3)])
    o = bpy.data.objects.new(name, me)
    scene.collection.objects.link(o)
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*colour, 1)
    b.inputs["Roughness"].default_value = rough
    me.materials.append(m)
    return o
bx, by, bz = base
plane("wall", [(bx + 2.2, by - 30, bz - 1), (bx + 2.2, by + 30, bz - 1), (bx + 2.2, by + 30, bz + 12), (bx + 2.2, by - 30, bz + 12)], (0.10, 0.095, 0.09))
plane("floor", [(bx - 40, by - 30, bz), (bx + 2.2, by - 30, bz), (bx + 2.2, by + 30, bz), (bx - 40, by + 30, bz)], (0.16, 0.15, 0.14))

world = bpy.data.worlds.new("w")
world.use_nodes = True
world.node_tree.nodes["Background"].inputs["Color"].default_value = (0.5, 0.5, 0.5, 1)
world.node_tree.nodes["Background"].inputs["Strength"].default_value = 0.35 if mode == "clay" else 0.6
scene.world = world

def area(name, loc, size, power, colour=(1, 1, 1)):
    ld = bpy.data.lights.new(name, "AREA")
    ld.shape = "RECTANGLE"
    ld.size, ld.size_y = size
    ld.energy = power
    ld.color = colour
    o = bpy.data.objects.new(name, ld)
    scene.collection.objects.link(o)
    o.location = loc
    d = Vector((bx, by, bz + Hm * 0.55)) - Vector(loc)
    o.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
# neutral light: a broad key high on the viewer's left, a fill on the right, a low front bounce
area("key", (bx - 7.0, by + 5.0, bz + 6.5), (5.0, 5.0), 420)
area("fill", (bx - 7.0, by - 6.0, bz + 3.0), (6.0, 6.0), 160)
area("front", (bx - 9.0, by, bz + 1.5), (8.0, 4.0), 110)

if mode == "clay":
    clay = bpy.data.materials.new("clay")
    clay.use_nodes = True
    b = clay.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (0.62, 0.60, 0.57, 1)
    b.inputs["Roughness"].default_value = 0.62
    obj.data.materials.clear()
    obj.data.materials.append(clay)
    for p in obj.data.polygons:
        p.material_index = 0
scene.render.image_settings.file_format = "PNG"
scene.render.image_settings.color_mode = "RGB"
scene.render.filepath = out
bpy.ops.render.render(write_still=True)
print("[king7] still written", out)
