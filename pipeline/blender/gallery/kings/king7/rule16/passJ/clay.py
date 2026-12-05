import os
"""Clay stills of King 7 (pass I): no marks, no grid. a = T-E's frame, b = the close view's place, c = the look view's place.
Usage: blender -b <blend> --python clay.py -- <outprefix> [a|b|c|abc|n]  (n: the mesh only, no picture)"""
import bpy, sys, math
from mathutils import Vector
args = sys.argv[sys.argv.index("--") + 1:]
out, which = args[0], (args[1] if len(args) > 1 else "ab")
obj = bpy.data.objects["king7"]
sc = bpy.context.scene
for o in list(bpy.data.objects):
    if o.name != "king7":
        bpy.data.objects.remove(o)
m = bpy.data.materials.new("clay"); m.use_nodes = True
bs = m.node_tree.nodes["Principled BSDF"]
bs.inputs["Base Color"].default_value = (0.46, 0.42, 0.37, 1.0); bs.inputs["Roughness"].default_value = 0.55
obj.data.materials.clear(); obj.data.materials.append(m)
for p in obj.data.polygons:
    p.material_index = 0
ws = [obj.matrix_world @ v.co for v in obj.data.vertices]
xs, ys, zs = [p.x for p in ws], [p.y for p in ws], [p.z for p in ws]
z0, z1 = min(zs), max(zs); H = z1 - z0
low = [p for p in ws if p.z < z0 + 0.3 * H]
cx = sorted(p.x for p in low)[len(low) // 2]; cy = sorted(p.y for p in low)[len(low) // 2]
import numpy as np
obj.data.calc_loop_triangles()
np.savez(out + "_verts.npz", v=np.array([p[:] for p in ws], dtype=np.float32), f=np.array([t.vertices[:] for t in obj.data.loop_triangles], dtype=np.int32))
print("CLAY bounds", min(xs), max(xs), min(ys), max(ys), z0, z1, "centre", cx, cy)
w = bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True
w.node_tree.nodes["Background"].inputs[0].default_value = (0.012, 0.012, 0.013, 1.0); w.node_tree.nodes["Background"].inputs[1].default_value = 1.0
def light(name, loc, energy, size, col=(1, 1, 1)):
    l = bpy.data.lights.new(name, "AREA"); l.energy = energy; l.size = size; l.color = col
    o = bpy.data.objects.new(name, l); sc.collection.objects.link(o); o.location = loc
    d = Vector((cx, cy, z0 + 0.6 * H)) - Vector(loc); o.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
    return o
# the figure faces -x. key from the upper left of the viewer in front (as T-E is lit), a low fill, a rim from behind
if os.environ.get("K7_CLAY_SOFT", "1") == "1":  # pass L: a broader key nearer the front and a fuller fill, as T-E is lit (the hard side key cast the nose's shadow across the mouth)
    light("key", (cx - 6.5, cy + 2.4, z0 + 5.0), 420, 4.5)
    light("fill", (cx - 6.0, cy - 4.0, z0 + 1.8), 130, 5.0)
else:
    light("key", (cx - 6.0, cy + 3.5, z0 + 5.5), 420, 2.0)
    light("fill", (cx - 6.0, cy - 5.0, z0 + 1.5), 60, 5.0)
light("rim", (cx + 3.0, cy - 5.0, z0 + 4.5), 260, 3.0)
sc.render.engine = "CYCLES"; sc.cycles.device = "CPU"; sc.cycles.samples = 48; sc.cycles.use_denoising = True
sc.render.threads_mode = "FIXED"; sc.render.threads = 4
sc.view_settings.view_transform = "Standard"; sc.render.film_transparent = False
sc.render.image_settings.file_format = "PNG"
def cam(name, loc, tgt, lens=None, fov_v=None, res=(730, 1530)):
    c = bpy.data.cameras.new(name); o = bpy.data.objects.new(name, c); sc.collection.objects.link(o)
    o.location = loc; o.rotation_euler = (Vector(tgt) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    sc.render.resolution_x, sc.render.resolution_y = res; sc.render.resolution_percentage = 100
    c.sensor_fit = "VERTICAL"
    if fov_v: c.angle_y = math.radians(fov_v)
    if lens: c.lens = lens
    c.clip_start, c.clip_end = 0.05, 200
    sc.camera = o
    return o
if "a" in which:
    # T-E's frame of him: 730 x 1530, the figure 1210 px tall, its top at row 140, on the picture's middle column
    D = 14.0
    fov = 2 * math.degrees(math.atan((H * 1530 / 1210) / 2 / D))
    zc = z0 + H * (1350 - 765) / 1210.0  # the height that falls on the picture's middle row
    cam("a", (cx - D, cy, zc), (cx, cy, zc), fov_v=fov)
    sc.render.filepath = out + "_a.png"; bpy.ops.render.render(write_still=True)
if "b" in which:
    # the close view's place (src/core/engine.ts gallery.king7.close): eye [-0.90,-1.75,-74.50] to [3.65,-0.95,-75.40], 50 degrees,
    # the king at x 3.71, z -75.4, soles at y -2.8 (world metres; glb z = -Blender y)
    # the baked scene stands in the world's own metres (x the same, Blender y = -world z, Blender z = world y)
    loc = (-0.90, 74.50, -1.75)
    tgt = (3.65, 75.40, -0.95)
    cam("b", loc, tgt, fov_v=50.0, res=(2720, 1530))
    # only the part of the frame he stands in is rendered (columns 950 to 1650, rows 100 to 1530 of the film still)
    sc.render.use_border, sc.render.use_crop_to_border = True, True
    sc.render.border_min_x, sc.render.border_max_x, sc.render.border_min_y, sc.render.border_max_y = 950 / 2720, 1650 / 2720, 0.0, 1.0 - 100 / 1530
    sc.render.filepath = out + "_b.png"; bpy.ops.render.render(write_still=True)
if "c" in which:
    # the look view's place (src/core/engine.ts gallery.look): eye [0.047,-1.911,-70.048] to [-0.011,-1.001,-80.006], 56.35 degrees
    cam("c", (0.047, 70.048, -1.911), (-0.011, 80.006, -1.001), fov_v=56.35, res=(2720, 1530))
    # only the part of the frame he stands in is rendered (columns 2040 to 2720, rows 150 to 1300 of the film still)
    sc.render.use_border, sc.render.use_crop_to_border = True, True
    sc.render.border_min_x, sc.render.border_max_x, sc.render.border_min_y, sc.render.border_max_y = 2040 / 2720, 1.0, 1.0 - 1300 / 1530, 1.0 - 150 / 1530
    sc.render.filepath = out + "_c.png"; bpy.ops.render.render(write_still=True)
if "f" in which:
    # the head as the close view's eye sees it (same place, a narrow lens on the head), and level from the front as T-E shows it
    sc.render.use_border, sc.render.use_crop_to_border = False, False
    cam("f", (-0.90, 74.50, -1.75), (cx, cy, z0 + 0.865 * H), fov_v=9.5, res=(900, 1000))
    sc.render.filepath = out + "_f.png"; bpy.ops.render.render(write_still=True)
    cam("g", (cx - 14.0, cy, z0 + 0.865 * H), (cx, cy, z0 + 0.865 * H), fov_v=3.3, res=(900, 1000))
    sc.render.filepath = out + "_g.png"; bpy.ops.render.render(write_still=True)
if "h" in which:
    # the crossed arms and fists: as the close view's eye sees them, and level from the front as T-E shows them
    sc.render.use_border, sc.render.use_crop_to_border = False, False
    cam("h", (-0.90, 74.50, -1.75), (cx, cy, z0 + 0.645 * H), fov_v=17.0, res=(1100, 900))
    sc.render.filepath = out + "_h.png"; bpy.ops.render.render(write_still=True)
    cam("i", (cx - 14.0, cy, z0 + 0.645 * H), (cx, cy, z0 + 0.645 * H), fov_v=5.6, res=(1100, 900))
    sc.render.filepath = out + "_i.png"; bpy.ops.render.render(write_still=True)
if "G" in which:
    # pass O, step 1 (frames.py): the head in T-E's own frame (camera a, level with the picture's middle row), only the head's
    # part of the frame rendered at four times the size: T-E's crop 262..472 x 190..420. The old view g stood level with the head
    # and showed the face's front 0.007 H lower than T-E's frame does.
    D = 14.0
    fov = 2 * math.degrees(math.atan((H * 1530 / 1210) / 2 / D))
    zc = z0 + H * (1350 - 765) / 1210.0
    cam("G", (cx - D, cy, zc), (cx, cy, zc), fov_v=fov)
    sc.render.resolution_percentage = 400
    sc.render.use_border, sc.render.use_crop_to_border = True, True
    sc.render.border_min_x, sc.render.border_max_x, sc.render.border_min_y, sc.render.border_max_y = 262 / 730, 472 / 730, 1.0 - 420 / 1530, 1.0 - 190 / 1530
    sc.render.filepath = out + "_G.png"; bpy.ops.render.render(write_still=True)
    sc.render.resolution_percentage = 100
if "q" in which:
    # pass O: the head three-quarter, level, from the side the hall's look view stands on (45 degrees off the front)
    sc.render.use_border, sc.render.use_crop_to_border = False, False
    cam("q", (cx - 9.9, cy - 9.9, z0 + 0.865 * H), (cx, cy, z0 + 0.865 * H), fov_v=3.5, res=(900, 1000))
    sc.render.filepath = out + "_q.png"; bpy.ops.render.render(write_still=True)
if "p" in which:
    # pass T: the head in profile, level, from the side the hall's look view stands on (90 degrees off the front)
    sc.render.use_border, sc.render.use_crop_to_border = False, False
    cam("p", (cx, cy - 14.0, z0 + 0.865 * H), (cx, cy, z0 + 0.865 * H), fov_v=3.5, res=(900, 1000))
    sc.render.filepath = out + "_p.png"; bpy.ops.render.render(write_still=True)
if "F" in which:
    # pass O: the crossed arms and fists in T-E's own frame (camera a), four times the size: T-E's crop 173..561 x 382..721
    D = 14.0
    fov = 2 * math.degrees(math.atan((H * 1530 / 1210) / 2 / D))
    zc = z0 + H * (1350 - 765) / 1210.0
    cam("F", (cx - D, cy, zc), (cx, cy, zc), fov_v=fov)
    sc.render.resolution_percentage = 300
    sc.render.use_border, sc.render.use_crop_to_border = True, True
    sc.render.border_min_x, sc.render.border_max_x, sc.render.border_min_y, sc.render.border_max_y = 173 / 730, 561 / 730, 1.0 - 721 / 1530, 1.0 - 382 / 1530
    sc.render.filepath = out + "_F.png"; bpy.ops.render.render(write_still=True)
    sc.render.resolution_percentage = 100
if "A" in which:
    # pass O: the front view as clay, full frame 2720 x 1530: T-E's level frame (camera a), the same height in the picture
    sc.render.use_border, sc.render.use_crop_to_border = False, False
    D = 14.0
    fov = 2 * math.degrees(math.atan((H * 1530 / 1210) / 2 / D))
    zc = z0 + H * (1350 - 765) / 1210.0
    cam("A", (cx - D, cy, zc), (cx, cy, zc), fov_v=fov, res=(2720, 1530))
    sc.render.filepath = out + "_A.png"; bpy.ops.render.render(write_still=True)
if "B" in which:
    # pass O: the close view as clay, full frame 2720 x 1530 (the close view's own eye, target and field)
    sc.render.use_border, sc.render.use_crop_to_border = False, False
    cam("B", (-0.90, 74.50, -1.75), (3.65, 75.40, -0.95), fov_v=50.0, res=(2720, 1530))
    sc.render.filepath = out + "_B.png"; bpy.ops.render.render(write_still=True)
if "C" in which:
    # pass O: head and fists close, as clay, full frame 2720 x 1530: level camera 14 m before the axis, aimed at 0.775 H,
    # the picture's height 0.50 H (from 0.525 H to 1.025 H)
    sc.render.use_border, sc.render.use_crop_to_border = False, False
    D = 14.0
    fov = 2 * math.degrees(math.atan((H * 0.50) / 2 / D))
    zc = z0 + H * 0.775
    cam("C", (cx - D, cy, zc), (cx, cy, zc), fov_v=fov, res=(2720, 1530))
    sc.render.filepath = out + "_C.png"; bpy.ops.render.render(write_still=True)
print("CLAY-END")
if "L" in which:
    # pass P: the shoulder as the look view sees it now (gallery.look: eye (0.000,-2.014,-71.277) to (0.000,-0.918,-81.217), 61.84 degrees),
    # only columns 2440..2720, rows 150..450 of the 2720x1530 frame, three times the size. No mark.
    sc.render.use_border, sc.render.use_crop_to_border = False, False
    cam("L", (0.0, 71.277, -2.014), (0.0, 81.217, -0.918), fov_v=61.84, res=(2720, 1530))
    sc.render.resolution_percentage = 300
    sc.render.use_border, sc.render.use_crop_to_border = True, True
    sc.render.border_min_x, sc.render.border_max_x, sc.render.border_min_y, sc.render.border_max_y = 2440 / 2720, 1.0, 1.0 - 450 / 1530, 1.0 - 150 / 1530
    sc.render.filepath = out + "_L.png"; bpy.ops.render.render(write_still=True)
    sc.render.resolution_percentage = 100
