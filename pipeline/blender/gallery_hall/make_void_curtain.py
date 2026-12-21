"""Makes the far void's curtain (parts row gallery.void-curtain) as a model and a map, in Blender.

  blender -b --factory-startup --python pipeline/blender/gallery_hall/make_void_curtain.py -- OUT_DIR

Writes
  OUT_DIR/void_curtain.glb                 2 triangles: one four-cornered cloth, 9.6 m wide and 6.6 m high, with one UV
                                           set; the model's own place is where it hangs: across the hall's far end at
                                           z -96, its middle 0.25 m below the world's zero height (the world's own
                                           metres, glTF axes, y up)
  OUT_DIR/maps/void_curtain_albedo.png     16 x 16, the cloth's colour: the dark of the scene's own background (0x020203)

What it is. Lead's order of turn 478 (Dec 14 2026): until now this curtain was a plane and a colour written in the page
(src/world/gallery/polish.ts, createGalleryAir), a stand-in by Rule 55. Here the cloth is a Blender model and its colour is
a map; the page hangs nothing of its own. How the curtain closes with distance (clear nearer than 16 m, shut from 24 m) is
how it is seen, and stays with the page's light and air.
"""
import os
import sys

import bpy
import numpy as np

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
if not argv:
    raise SystemExit('usage: blender -b --factory-startup --python make_void_curtain.py -- OUT_DIR')
OUT = os.path.abspath(argv[0])
WIDE, HIGH = 9.6, 6.6
MID = (0.0, -0.25, -96.0)  # world metres, y up
DARK = (0x02 / 255.0, 0x02 / 255.0, 0x03 / 255.0)
SIZE = 16

scene = bpy.context.scene
for o in list(scene.objects):
    bpy.data.objects.remove(o, do_unlink=True)

os.makedirs(os.path.join(OUT, 'maps'), exist_ok=True)
rgba = np.empty((SIZE, SIZE, 4), dtype=np.float32)
rgba[:, :, 0], rgba[:, :, 1], rgba[:, :, 2] = DARK
rgba[:, :, 3] = 1.0
img = bpy.data.images.new('void_curtain_albedo', SIZE, SIZE, alpha=False, float_buffer=False)
img.colorspace_settings.name = 'sRGB'
img.pixels.foreach_set(rgba.ravel())
img.file_format = 'PNG'
img.filepath_raw = os.path.join(OUT, 'maps', 'void_curtain_albedo.png')
img.save()

# the cloth round its own middle: top left, top right, foot left, foot right, seen from the hall
# (glTF (x, y up, z) is Blender (x, -z, y))
own = [(-WIDE / 2, HIGH / 2), (WIDE / 2, HIGH / 2), (-WIDE / 2, -HIGH / 2), (WIDE / 2, -HIGH / 2)]
uvs = [(0.0, 1.0), (1.0, 1.0), (0.0, 0.0), (1.0, 0.0)]
model = bpy.data.meshes.new('void_curtain')
model.from_pydata([(x, 0.0, y) for x, y in own], [], [(0, 2, 1), (2, 3, 1)])
layer = model.uv_layers.new(name='UVMap')
for loop in model.loops:
    layer.data[loop.index].uv = uvs[loop.vertex_index]
model.update()
mob = bpy.data.objects.new('void_curtain', model)
mob.location = (MID[0], -MID[2], MID[1])
scene.collection.objects.link(mob)
for o in scene.objects:
    o.select_set(o is mob)
bpy.context.view_layer.objects.active = mob
bpy.ops.export_scene.gltf(
    filepath=os.path.join(OUT, 'void_curtain.glb'), export_format='GLB', use_selection=True, export_yup=True,
    export_apply=True, export_normals=False, export_tangents=False, export_materials='NONE', export_animations=False,
    export_cameras=False, export_lights=False, export_extras=False,
)
print(f'CURTAIN model: 4 corners, 2 triangles, {WIDE} x {HIGH} m at {MID}; map {SIZE}x{SIZE} {DARK} -> {OUT}')
