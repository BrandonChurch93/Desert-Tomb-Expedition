"""Makes the cards the gallery's floor dust banks are drawn on (parts row gallery.floor-dust-bank), as a model, in Blender.

  blender -b --factory-startup --python pipeline/blender/gallery_hall/make_floor_dust_bank.py -- OUT_DIR

Writes
  OUT_DIR/floor_dust_bank.glb    10 upright cards across the aisle, gallery_floor_dust_bank_0 .. _9, each 2 triangles,
                                 7.6 m wide and 1.55 m high, standing on the floor (y -3.5) on the hall's middle line,
                                 at z -73.2, -75.0, -76.8, -78.6, -80.4, -82.2, -84.0, -85.8, -87.6 and -89.2 (the
                                 world's own metres, glTF axes, y up). The ten are one mesh hung ten times: one shape,
                                 ten places. One UV set (as the page reads the file: 0..1 across, 0 at the floor to 1
                                 at the top) and the card's facing (towards the hall's entrance)

What it is. Lead's Ruling 512c item 5 (Dec 15 2026): the floor dust banks were ten planes written in the page
(src/world/gallery/fire/litAir.ts, createGalleryLitAir: PlaneGeometry(7.6, 1.55)), a stand-in by Rule 56 (no exported
model). Here the cards are a Blender model; the page hangs no plane of its own. The dust on them was already made in
Blender: the lit dust map (public/assets/gallery/air/maps/lit_air_dust.png, make_lit_air_dust.py beside this file),
20 of its 39 tiles: a dust strip and a still shape for each bank. How the dust slides across a card, how it thins near
the eye and seen edge-on, and how the torches light it is how it is seen, and stays with the page.

The numbers are the hall's own (src/world/gallery/fire/litAir.ts: GALLERY_LIT_AIR_MAP.kinds.bank.size and
GALLERY_FLOOR_DUST_BANK; src/world/gallery/spec.ts GALLERY_BOUNDS.floorLevel -3.5), held to them by
src/world/gallery/floorDustBankModel.test.ts.
"""
import os
import sys

import bpy

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
if not argv:
    raise SystemExit('usage: blender -b --factory-startup --python make_floor_dust_bank.py -- OUT_DIR')
OUT = os.path.abspath(argv[0])
WIDE = 7.6
HIGH = 1.55
FLOOR = -3.5
ALONG = [-73.2, -75.0, -76.8, -78.6, -80.4, -82.2, -84.0, -85.8, -87.6, -89.2]  # world z of each card

scene = bpy.context.scene
for o in list(scene.objects):
    bpy.data.objects.remove(o, do_unlink=True)

os.makedirs(OUT, exist_ok=True)

# the card from its own foot's middle: top left, top right, foot left, foot right, seen from the hall's entrance
# (glTF (x, y up, z) is Blender (x, -z, y)); it faces the entrance (glTF +z, Blender -y)
own = [(-WIDE / 2, HIGH), (WIDE / 2, HIGH), (-WIDE / 2, 0.0), (WIDE / 2, 0.0)]
# the page's shader reads v 1 at the card's top and 0 at the floor (as it did on its own plane); the exporter writes
# glTF's v as 1 less Blender's, and the page reads glTF's v as it stands, so here the top corners carry v 0, the foot v 1
uvs = [(0.0, 0.0), (1.0, 0.0), (0.0, 1.0), (1.0, 1.0)]
model = bpy.data.meshes.new('floor_dust_bank')
model.from_pydata([(x, 0.0, y) for x, y in own], [], [(0, 2, 1), (2, 3, 1)])
layer = model.uv_layers.new(name='UVMap')
for loop in model.loops:
    layer.data[loop.index].uv = uvs[loop.vertex_index]
model.update()
cards = []
for k, z in enumerate(ALONG):
    card = bpy.data.objects.new(f'gallery_floor_dust_bank_{k}', model)  # the one mesh, hung again
    card.location = (0.0, -z, FLOOR)
    scene.collection.objects.link(card)
    cards.append(card)
for o in scene.objects:
    o.select_set(o in cards)
bpy.context.view_layer.objects.active = cards[0]
bpy.ops.export_scene.gltf(
    filepath=os.path.join(OUT, 'floor_dust_bank.glb'), export_format='GLB', use_selection=True, export_yup=True,
    export_apply=False, export_normals=True, export_tangents=False, export_materials='NONE', export_animations=False,
    export_cameras=False, export_lights=False, export_extras=False,
)
print(f'FLOOR DUST BANK model: {len(cards)} cards of 2 triangles, {WIDE} x {HIGH} m, on y {FLOOR} at z {ALONG} -> {OUT}')
