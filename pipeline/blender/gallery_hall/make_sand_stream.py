"""Makes the card the gallery's falling sand stream is drawn on, as a model, in Blender.

  blender -b --factory-startup --python pipeline/blender/gallery_hall/make_sand_stream.py -- OUT_DIR

Writes
  OUT_DIR/sand_stream.glb    2 triangles: one four-cornered upright card, 1.8 m wide and 6.2 m high, with one UV set
                             (as the page reads the file: 0..1 across, 0 at the foot to 1 at the top); the model's own place is where the sand
                             falls: from the crack in the ceiling (y 3.0) down onto the top of the sand cone (y -3.2),
                             on the hall's middle line at z -85.0 (the world's own metres, glTF axes, y up)

What it is. Lead's Ruling 504c (Dec 15 2026): the sand stream of the parts row "The long crack in the gallery ceiling,
with its sand stream and sand cone" was still a plane written in the page (src/world/gallery/polish.ts,
createGalleryCeilingOpening: PlaneGeometry(1.8, streamTall)), a stand-in by Rule 56 (no exported model). Here the card is
a Blender model; the page hangs nothing of its own. The sand on it was already made in Blender: the shared falling-sand
maps (public/assets/shared/falling_sand, pipeline/blender/shared/build_falling_sand_maps.py). How the sand slides down
the card and how the torches light it is how it is seen, and stays with the page.

The numbers are the hall's own (src/world/gallery/spec.ts GALLERY_SAND_CONE: centre (0, -3.4, -85.0), height 0.2;
public/assets/gallery/architecture/placement.json, part ceiling_crack: y 3.0), held to them by
src/world/gallery/sandStreamModel.test.ts.
"""
import os
import sys

import bpy

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
if not argv:
    raise SystemExit('usage: blender -b --factory-startup --python make_sand_stream.py -- OUT_DIR')
OUT = os.path.abspath(argv[0])
WIDE = 1.8
TOP = 3.0  # the crack: the ceiling's height
FOOT = -3.4 + 0.2  # the top of the sand cone
HIGH = TOP - FOOT
MID = (0.0, TOP - HIGH / 2, -85.0)  # world metres, y up

scene = bpy.context.scene
for o in list(scene.objects):
    bpy.data.objects.remove(o, do_unlink=True)

os.makedirs(OUT, exist_ok=True)

# the card round its own middle: top left, top right, foot left, foot right, seen from the hall's entrance
# (glTF (x, y up, z) is Blender (x, -z, y))
own = [(-WIDE / 2, HIGH / 2), (WIDE / 2, HIGH / 2), (-WIDE / 2, -HIGH / 2), (WIDE / 2, -HIGH / 2)]
# the page's shader reads v 1 at the crack and 0 at the cone (as it did on its own plane); the exporter writes glTF's v
# as 1 less Blender's, and the page reads glTF's v as it stands, so here the top corners carry v 0 and the foot v 1
uvs = [(0.0, 0.0), (1.0, 0.0), (0.0, 1.0), (1.0, 1.0)]
model = bpy.data.meshes.new('sand_stream')
model.from_pydata([(x, 0.0, y) for x, y in own], [], [(0, 2, 1), (2, 3, 1)])
layer = model.uv_layers.new(name='UVMap')
for loop in model.loops:
    layer.data[loop.index].uv = uvs[loop.vertex_index]
model.update()
mob = bpy.data.objects.new('sand_stream', model)
mob.location = (MID[0], -MID[2], MID[1])
scene.collection.objects.link(mob)
for o in scene.objects:
    o.select_set(o is mob)
bpy.context.view_layer.objects.active = mob
bpy.ops.export_scene.gltf(
    filepath=os.path.join(OUT, 'sand_stream.glb'), export_format='GLB', use_selection=True, export_yup=True,
    export_apply=True, export_normals=False, export_tangents=False, export_materials='NONE', export_animations=False,
    export_cameras=False, export_lights=False, export_extras=False,
)
print(f'SAND STREAM model: 4 corners, 2 triangles, {WIDE} x {HIGH} m at {MID} -> {OUT}')
