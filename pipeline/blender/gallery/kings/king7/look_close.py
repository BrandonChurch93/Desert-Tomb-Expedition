"""King 7: a quick close look at one part, unmarked (Cycles, clay, a few samples; some seconds). Not a still for a report.

blender -b <king7.blend> --python look_close.py -- <out.png> <across_frac_H> <height_frac_H> <half_frac_H> <azimuth_deg> <elevation_deg> [px]
The view looks at the point (across, height) on the figure's front; azimuth 0 is straight from the aisle.
"""
import math
import sys

import bpy
from mathutils import Vector

H = 3.5
a = sys.argv[sys.argv.index("--") + 1:]
out, ac, hf, half, az, el = a[0], float(a[1]), float(a[2]), float(a[3]), math.radians(float(a[4])), math.radians(float(a[5]))
px = int(a[6]) if len(a) > 6 else 900
obj = bpy.data.objects["king7"]
base = Vector(obj["king7_base_blender"])
# the figure faces -X; across is along Y
front_x = min((obj.matrix_world @ v.co).x for v in obj.data.vertices if abs((obj.matrix_world @ v.co).z - (base.z + hf * H)) < 0.03 * H)
target = Vector((front_x + 0.02 * H, base.y + ac * H, base.z + hf * H))
d = Vector((-math.cos(el) * math.cos(az), math.cos(el) * math.sin(az), math.sin(el)))
cam_d = bpy.data.cameras.new("look")
cam_d.type = "ORTHO"
cam_d.ortho_scale = 2 * half * H
cam = bpy.data.objects.new("look", cam_d)
bpy.context.scene.collection.objects.link(cam)
cam.location = target + d * 6.0
cam.rotation_euler = (target - cam.location).to_track_quat("-Z", "Y").to_euler()
s = bpy.context.scene
s.camera = cam
s.render.engine = "CYCLES"  # Workbench needs a display; Cycles on the CPU with a few samples does not
s.cycles.device = "CPU"
s.cycles.samples = 12
s.cycles.use_denoising = False
s.render.threads_mode = "FIXED"
s.render.threads = 4
clay = bpy.data.materials.new("look_clay")
clay.use_nodes = True
clay.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (0.62, 0.60, 0.56, 1.0)
clay.node_tree.nodes["Principled BSDF"].inputs["Roughness"].default_value = 0.6
bpy.context.view_layer.material_override = clay
w = bpy.data.worlds.new("look")
w.use_nodes = True
w.node_tree.nodes["Background"].inputs["Color"].default_value = (0.5, 0.5, 0.5, 1.0)
w.node_tree.nodes["Background"].inputs["Strength"].default_value = 0.55
s.world = w
for o in [o for o in bpy.data.objects if o.type == "LIGHT"]:
    bpy.data.objects.remove(o, do_unlink=True)
sun_d = bpy.data.lights.new("look_sun", "SUN")
sun_d.energy = 3.0
sun_d.angle = math.radians(12.0)
sun = bpy.data.objects.new("look_sun", sun_d)
s.collection.objects.link(sun)
sun.rotation_euler = (Vector((0.55, 0.35, -0.75))).to_track_quat("-Z", "Y").to_euler()
s.render.resolution_x = s.render.resolution_y = px
s.render.resolution_percentage = 100
s.render.filepath = out
s.render.image_settings.file_format = "PNG"
bpy.ops.render.render(write_still=True)
