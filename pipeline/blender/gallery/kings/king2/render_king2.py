"""Stills of King 2 from the sheet's own angle (front, level), framed as the figure stands on its sheet.

  blender --background --python pipeline/blender/gallery/kings/king2/render_king2.py -- clay|maps [out.png] [samples] [close|walk [zoom]]
Reads out/work/k2/king2_build.blend (build_king2.py); in the mode "maps", out/work/k2/king2_baked.blend (bake_king2.py).
The clay still keeps one fixed camera (the figure in the middle of the frame); the still with maps stands the figure
at the sheet's own column. Draws nothing on the picture.
"""
import math, os, sys
import bpy
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, "..", "..", "..", "..", ".."))
WORK = os.path.join(REPO, "out", "work", "k2")
argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
mode = argv[0] if argv else "clay"
out = argv[1] if len(argv) > 1 else os.path.join(WORK, f"king2_{mode}_front.png")
samples = int(argv[2]) if len(argv) > 2 else 48
close = len(argv) > 3 and argv[3] == "close"

bpy.ops.wm.open_mainfile(filepath=os.path.join(WORK, "king2_baked.blend" if mode == "maps" else os.environ.get("K2_BLEND", "king2_build.blend")))
sc = bpy.context.scene
ob = bpy.data.objects["king_right2"]
H = ob["k2_H"]
base = ob.matrix_world.translation.copy()
fwd = Vector((-1.0, 0.0, 0.0))  # the king faces the aisle

# Sheet framing: H is 1164 px of 1530, soles at row 1365 of 1530 (measure_sheet.py).
W, Hh = 2720, 1530
sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = W, Hh, 100
m_per_px = H / 1164.0
dist = 16.0
cam_d = bpy.data.cameras.new("cam"); cam = bpy.data.objects.new("cam", cam_d); sc.collection.objects.link(cam)
cam_d.sensor_width = 36.0
view_w = W * m_per_px
cz = base.z + (1365 - 765) * m_per_px
if close:
    view_w *= 0.42; cz = base.z + 0.80 * H
if len(argv) > 3 and argv[3] == "front":   # follow-up 14: the head from the sheet's own view, front and level with the eyes (a working look)
    view_w *= 0.16; cz = base.z + 0.8995 * H
cam_d.lens = 36.0 * dist / view_w
cam.location = base + fwd * dist; cam.location.z = cz
look = Vector((base.x, base.y, cz)) - cam.location
cam.rotation_euler = look.to_track_quat("-Z", "Y").to_euler()
sc.camera = cam
if len(argv) > 3 and argv[3] == "walk":
    # the walker's view of the world's close still (engine.ts, gallery.king2.close): from the aisle, low, a little to
    # the side: camera [0.0, -1.90, -76.6], target [3.85, -1.12, -78.90], 52 degrees upright, in three.js's space
    cam.location = base + Vector((-3.85, -2.30, 0.90))
    cam.rotation_euler = ((base + Vector((0.0, 0.0, 1.68))) - cam.location).to_track_quat("-Z", "Y").to_euler()
    cam_d.sensor_fit = "VERTICAL"; cam_d.sensor_height = 24.0; cam_d.lens = 12.0 / math.tan(math.radians(26.0))
    if len(argv) > 4:   # the head alone, from the same place
        cam.rotation_euler = ((base + Vector((0.0, 0.0, 0.90 * H))) - cam.location).to_track_quat("-Z", "Y").to_euler()
        cam_d.lens *= float(argv[4])
if len(argv) > 3 and argv[3] == "face":
    # the world's face still (engine.ts, gallery.king2.face): camera [0.0, -1.90, -78.30], target [3.85, 0.15, -78.90],
    # 24 degrees upright, in three.js's space
    cam.location = base + Vector((-3.85, -0.60, 0.90))
    cam.rotation_euler = ((base + Vector((0.0, 0.0, 2.95))) - cam.location).to_track_quat("-Z", "Y").to_euler()
    cam_d.sensor_fit = "VERTICAL"; cam_d.sensor_height = 24.0; cam_d.lens = 12.0 / math.tan(math.radians(12.0))
    if len(argv) > 4:   # the head alone, from the same place (a working look, not a still of the report)
        cam.rotation_euler = ((base + Vector((0.0, 0.0, float(os.environ.get("K2_AIM", "0.885")) * H))) - cam.location).to_track_quat("-Z", "Y").to_euler()
        cam_d.lens *= float(argv[4])
if mode == "maps" and not close and len(argv) <= 3:
    # framed as the figure stands on its sheet: its middle at column 1065 of 2720 (measure_sheet.py)
    cam_d.shift_x = (1360.0 - 1065.0) / 2720.0

def mat(name, col, metal, rough):
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*col, 1); b.inputs["Metallic"].default_value = metal; b.inputs["Roughness"].default_value = rough
    return m

if mode == "clay":
    clay = mat("clay", (0.62, 0.60, 0.57), 0.0, 0.75)
    for i in range(len(ob.data.materials)):
        ob.data.materials[i] = clay
elif mode == "flat":
    cols = [((0.83, 0.61, 0.22), 1.0, 0.32), ((0.45, 0.07, 0.05), 0.0, 0.45), ((0.05, 0.27, 0.16), 0.0, 0.45), ((0.07, 0.09, 0.36), 0.0, 0.45),
            ((0.10, 0.12, 0.40), 0.0, 0.6), ((0.62, 0.63, 0.66), 1.0, 0.3), ((0.30, 0.33, 0.48), 0.0, 0.6)]
    for i, (c, me_, r) in enumerate(cols):
        ob.data.materials[i] = mat("flat%d" % i, c, me_, r)

# A plain stone block under the feet and a plain grey wall behind, as the sheet stands its kings.
bpy.ops.mesh.primitive_cube_add(size=1.0, location=(base.x - 0.4, base.y, base.z - 0.35)); blk = bpy.context.object; blk.scale = (1.6, 1.2, 0.7)
blk.data.materials.append(mat("block", (0.33, 0.33, 0.33), 0.0, 0.9))
bpy.ops.mesh.primitive_plane_add(size=40.0, location=(base.x + 1.6, base.y, base.z + 2.0), rotation=(0, math.radians(90), 0)); wall = bpy.context.object
wall.data.materials.append(mat("wall", (0.16, 0.15, 0.14), 0.0, 0.9))
bpy.ops.mesh.primitive_plane_add(size=40.0, location=(base.x, base.y, base.z - 0.7)); fl = bpy.context.object
fl.data.materials.append(mat("floor", (0.20, 0.18, 0.16), 0.0, 0.9))

def area(loc, energy, size, col=(1, 1, 1)):
    d = bpy.data.lights.new("L", "AREA"); d.energy = energy; d.size = size; d.color = col
    o = bpy.data.objects.new("L", d); sc.collection.objects.link(o); o.location = loc
    o.rotation_euler = (Vector((base.x, base.y, base.z + 0.6 * H)) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
# Neutral light: a large key from the front-left above, a fill from the right, a rim. White, no amber.
if mode == "maps":   # the sheet's light is soft and frontal: the key stands lower, so the face under the cap is lit
    area((base.x - 7.0, base.y - 3.5, base.z + 3.6), 360, 6.0)
else:
    area((base.x - 6.0, base.y - 4.0, base.z + 6.0), 330, 5.0)
area((base.x - 6.0, base.y + 5.0, base.z + 2.5), 110, 6.0)
area((base.x - 1.0, base.y + 6.0, base.z + 5.0), 70, 3.0)
w = bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True
w.node_tree.nodes["Background"].inputs[0].default_value = (0.5, 0.5, 0.5, 1); w.node_tree.nodes["Background"].inputs[1].default_value = 0.30 if mode == "maps" else 0.12

sc.render.engine = "CYCLES"
sc.cycles.device = "CPU"; sc.cycles.samples = samples; sc.cycles.use_denoising = True
sc.cycles.max_bounces = 4
sc.render.threads_mode = "FIXED"; sc.render.threads = int(os.environ.get("K2_THREADS", "2"))
sc.render.resolution_percentage = int(os.environ.get("K2_PCT", "100"))
sc.view_settings.view_transform = "Standard"
sc.render.image_settings.file_format = "PNG"
sc.render.filepath = out
bpy.ops.render.render(write_still=True)
print("K2 still", out)
