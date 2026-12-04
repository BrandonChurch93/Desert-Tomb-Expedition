"""Stills of King 3 from one fixed camera: front, level, 2720x1530, the figure centred as it stands on its sheet.

  blender -b <file.blend> --python render_king3.py -- clay|maps|face <out.png> [samples] [percent]

clay: one grey matte material on everything. maps: the figure's own materials, neutral light.
face: the maps' materials and the same white lights, the camera close on the face, front and level.
No mark, no label, no composite. The plinth under the feet is a plain staging block and is not exported.
"""
import math
import os
import sys

import bpy
from mathutils import Vector

argv = sys.argv[sys.argv.index("--") + 1:]
mode, out = argv[0], argv[1]
samples = int(argv[2]) if len(argv) > 2 else 48
percent = int(argv[3]) if len(argv) > 3 else 100   # working previews only; every still that is sent is 100
H = 3.5
sc = bpy.context.scene
ob = next(o for o in bpy.data.objects if o.type == "MESH" and o.name.startswith("king3"))

# plain staging plinth (the sheet's figure stands on a stone block)
bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0, 0.02, -0.19))
pl = bpy.context.active_object
pl.scale = (1.42, 1.05, 0.38)
pl.name = "staging_plinth"
bpy.ops.mesh.primitive_plane_add(size=60, location=(0, 0, -0.38))
floor = bpy.context.active_object
bpy.ops.mesh.primitive_plane_add(size=60, location=(0, 2.2, 5), rotation=(math.radians(90), 0, 0))
wall = bpy.context.active_object


def mat(name, col, rough=0.8, metal=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*col, 1)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    return m


grey = mat("stage_grey", (0.035, 0.035, 0.037), 0.95)
stone = mat("stage_stone", (0.09, 0.09, 0.092), 0.9)
for o, m in ((pl, stone), (floor, grey), (wall, grey)):
    o.data.materials.clear()
    o.data.materials.append(m)
if mode == "clay":
    clay = mat("clay", (0.20, 0.20, 0.20), 0.8)
    ob.data.materials.clear()
    ob.data.materials.append(clay)
    for p in ob.data.polygons:
        p.material_index = 0

# the one fixed camera: front, level, at half the figure's height
cam_d = bpy.data.cameras.new("cam")
cam = bpy.data.objects.new("cam", cam_d)
sc.collection.objects.link(cam)
dist = 16.0
cam.location = (0.0, -dist, 0.5 * H)
cam.rotation_euler = (math.radians(90), 0, 0)
cam_d.sensor_fit = "VERTICAL"
cam_d.sensor_height = 24.0
frame_h = H / 0.856           # on the sheet the figure fills 1309 of 1530 px
cam_d.lens = 24.0 * dist / frame_h
if mode == "face":
    # round 18 (the lead's mail of 14:43 MST, point 6): the face from the front, level, in this scene, white light, with the
    # figure's own materials: the camera at the eyes' height, the frame 0.21 H high (crown's base to the collar)
    cam.location = (0.0, -dist, 0.795 * H)
    cam_d.lens = 24.0 * dist / (0.21 * H)
sc.camera = cam
sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = 2720, 1530, percent

# neutral light: a broad key from the upper left front, a fill, a soft top, grey world
def area(name, loc, energy, size, col=(1, 1, 1)):
    d = bpy.data.lights.new(name, "AREA")
    d.energy, d.size, d.color = energy, size, col
    o = bpy.data.objects.new(name, d)
    sc.collection.objects.link(o)
    o.location = loc
    v = Vector((0, 0, (0.795 if mode == "face" else 0.55) * H)) - Vector(loc)
    o.rotation_euler = v.to_track_quat("-Z", "Y").to_euler()
    return o


area("key", (-5.5, -7.5, 6.0), 900, 9.0)
area("fill", (6.5, -6.0, 2.5), 420, 9.0)
area("top", (0.0, -2.5, 8.5), 300, 8.0)
w = bpy.data.worlds.new("w")
w.use_nodes = True
w.node_tree.nodes["Background"].inputs[0].default_value = (0.06, 0.06, 0.062, 1)
w.node_tree.nodes["Background"].inputs[1].default_value = 1.0
sc.world = w
sc.render.engine = "CYCLES"
sc.cycles.device = "CPU"
sc.cycles.samples = samples
sc.cycles.use_denoising = True
sc.cycles.max_bounces = 4
sc.render.threads_mode = "FIXED"
sc.render.threads = 4
sc.view_settings.view_transform = "Standard"
sc.view_settings.look = "None"
sc.render.image_settings.file_format = "PNG"
sc.render.image_settings.color_mode = "RGB"
# working diagnosis only (round 21: what the gold's reading follows): KING3_DIAG_NM = the normal map's strength,
# KING3_DIAG_ROUGH = "mul,add" on the roughness. The stills sent are made without them.
_dn, _dr = os.environ.get("KING3_DIAG_NM"), os.environ.get("KING3_DIAG_ROUGH")
if mode != "clay" and (_dn or _dr):
    for _m in bpy.data.materials:
        if not _m.use_nodes:
            continue
        _nt = _m.node_tree
        for _n in _nt.nodes:
            if _n.type == "NORMAL_MAP" and _dn:
                _n.inputs["Strength"].default_value = float(_dn)
        _bs = _nt.nodes.get("Principled BSDF")
        if _dr and _bs is not None and _bs.inputs["Roughness"].is_linked:
            _src = _bs.inputs["Roughness"].links[0].from_socket
            _a = _nt.nodes.new("ShaderNodeMath")
            _a.operation, _a.use_clamp = "MULTIPLY_ADD", True
            _a.inputs[1].default_value, _a.inputs[2].default_value = [float(x) for x in _dr.split(",")]
            _nt.links.new(_src, _a.inputs[0])
            _nt.links.new(_a.outputs[0], _bs.inputs["Roughness"])
_b = os.environ.get("KING3_BORDER")   # working previews only (a measure on one part of the frame): "x0,x1,y0,y1" of the frame, y from below; the rest stays empty
if _b:
    sc.render.use_border, sc.render.use_crop_to_border = True, False
    sc.render.border_min_x, sc.render.border_max_x, sc.render.border_min_y, sc.render.border_max_y = (float(v) for v in _b.split(","))
sc.render.filepath = out
bpy.ops.render.render(write_still=True)
print("[king3] still", out)
