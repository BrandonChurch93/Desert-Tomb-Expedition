"""Makes the gallery's torch light fans (the catch of torchlight in the hall's air beside each wall torch, drawn under
parts row gallery.wall-torches-in-holders): the two cards they are drawn on, as a model, and the map of a fan's body,
in Blender.

  blender -b --factory-startup --python pipeline/blender/gallery_hall/make_torch_fan.py -- OUT_DIR [--samples 256] [--scratch DIR]

Writes
  OUT_DIR/torch_fan_cards.glb       2 cards of 2 triangles each, hanging from their top edge's middle (the torch's
                                    flame): gallery_torch_fan_near, 3.8 m wide and 4.4 m long (the first pair of
                                    torches), and gallery_torch_fan_mid, 4.4 m wide and 5.4 m long (the others). One
                                    UV set (as the page reads the file: 0..1 across, 1 at the top edge to 0 at the
                                    foot) and the card's facing
  OUT_DIR/maps/torch_fan_body.png   grey, 8 bit, 64 x 128: the body of a fan. Across, from the fan's middle line (the
                                    left column) out to twice its half-spread (the right column), where it is gone;
                                    down, from the torch (the top row) to the fan's foot (the bottom row). A texel
                                    holds the square root of the light there, 255 the brightest (FULL below): the
                                    faint outer body and the long tail keep their steps fine

What it is. Lead's Ruling 512c items 5 and 8 (Dec 15 2026). Until now a fan was two planes written in the page
(src/world/gallery/fire/litAir.ts, createGalleryLitAir: PlaneGeometry(3.8, 4.4) and PlaneGeometry(4.4, 5.4)) and its
body one formula in the page (FAN_FRAG: a feathered wedge with a long soft tail): a stand-in by Rule 56 (no exported
model, no image map). Here the cards are a Blender model, and the body is laid down in Blender as a flat sheet of
small faces, one face to a texel, each face glowing with the light that lies there, and baked to the map by Cycles
through an orthographic camera standing over the sheet. The page hangs no plane of its own and holds nothing of the
body's shape; it keeps how each torch's fan is spread and leans (its own width and wander), where in the hall it may
show, how it thins seen edge-on and close to the eye, its faint rays and drifting dust, and the torch's flicker. The
map is synthesised by this script: no photograph and no scan is in it.

The light falls where it fell: the amounts are the page's own formula as it stood at
350a1386dc9617f97e91dd2cdaff5ba94496072b (read Dec 15 2026), the part of it that hangs on the fan alone:
  across (dx, in half-spreads)   exp(-1.15 dx^2) * smoothstep(2, 0, dx)
  down (0 at the torch, 1 at the foot)
                                 smoothstep(0, 0.3, down) * 0.9 * smoothstep(0.08, 0.6, down) * exp(-0.42 down)
                                   * (1 - smoothstep(0.3, 0.92, down))
The cards' corners are the page's planes' own numbers, to the last bit (a plane of the page's, moved down by half
its length, as 32-bit numbers). Both are held to the page by src/world/gallery/torchFanModel.test.ts.
"""
import math
import os
import sys

import bpy
import numpy as np

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
if not argv:
    raise SystemExit('usage: blender -b --factory-startup --python make_torch_fan.py -- OUT_DIR [--samples N] [--scratch DIR]')
OUT = os.path.abspath(argv[0])
SAMPLES = int(argv[argv.index('--samples') + 1]) if '--samples' in argv else 256
SCRATCH = os.path.abspath(argv[argv.index('--scratch') + 1]) if '--scratch' in argv else os.path.join(OUT, 'scratch')

W, H = 64, 128  # texels across (dx 0 .. 2) and down (down 0 .. 1)
DX_FULL = 2.0  # the right column's dx: the body is gone there
CARDS = [('gallery_torch_fan_near', 3.8, 4.4), ('gallery_torch_fan_mid', 4.4, 5.4)]  # name, wide, long (m)


def sstep(e0, e1, x):
    t = np.clip((x - e0) / (e1 - e0), 0.0, 1.0)
    return t * t * (3.0 - 2.0 * t)


def across(dx):
    return np.exp(-dx * dx * 1.15) * sstep(2.0, 0.0, dx)


def along(down):
    return (sstep(0.0, 0.3, down) * 0.9 * sstep(0.08, 0.6, down) * np.exp(-down * 0.42)
            * (1.0 - sstep(0.3, 0.92, down)))


dx = np.arange(W, dtype=np.float64) * DX_FULL / (W - 1)
down = np.arange(H, dtype=np.float64) / (H - 1)
light = along(down)[:, None] * across(dx)[None, :]  # rows from the torch down, columns from the middle line out
# the brightest the map can write, as the page has it (GALLERY_TORCH_FAN.full): the tail's own greatest, found on a
# fine rule, rounded up to 4 places so the page and the script write the same number
FULL = math.ceil(float(along(np.linspace(0.0, 1.0, 200001)).max()) * 1e4) / 1e4
want = np.sqrt(light / FULL)
if want.max() > 1.0 or want[:, -1].max() != 0.0 or want[0].max() != 0.0:
    raise SystemExit('the fan body does not fit its map')

# ---- the body as one Blender mesh: a face to every texel that holds any light, glowing with its amount
ys, xs = np.nonzero(want > 0.0)
n = len(xs)
UNIT = 1024.0
x0, x1 = xs / UNIT, (xs + 1) / UNIT
y0, y1 = (H - 1 - ys) / UNIT, (H - ys) / UNIT  # Blender's y runs up
co = np.empty((n, 4, 3), dtype=np.float64)
co[:, 0, 0], co[:, 0, 1] = x0, y0
co[:, 1, 0], co[:, 1, 1] = x1, y0
co[:, 2, 0], co[:, 2, 1] = x1, y1
co[:, 3, 0], co[:, 3, 1] = x0, y1
co[:, :, 2] = 0.0
laid = bpy.data.meshes.new('torch_fan_body_laid_out')
laid.vertices.add(4 * n)
laid.vertices.foreach_set('co', co.ravel())
laid.loops.add(4 * n)
laid.loops.foreach_set('vertex_index', np.arange(4 * n))
laid.polygons.add(n)
laid.polygons.foreach_set('loop_start', np.arange(n) * 4)
try:
    laid.polygons.foreach_set('loop_total', np.full(n, 4))
except Exception:
    pass  # newer Blender reads a face's corner count from the starts alone
laid.update()
laid.attributes.new('amount', 'FLOAT', 'FACE').data.foreach_set('value', want[ys, xs])
del co
print(f'TORCH FAN body laid out: {n} faces on a sheet of {W}x{H} texels, full {FULL}')

scene = bpy.context.scene
for o in list(scene.objects):
    bpy.data.objects.remove(o, do_unlink=True)
mat = bpy.data.materials.new('torch_fan_body_glow')
mat.use_nodes = True
nt = mat.node_tree
nt.nodes.clear()
attr = nt.nodes.new('ShaderNodeAttribute')
attr.attribute_name = 'amount'
emit = nt.nodes.new('ShaderNodeEmission')
emit.inputs['Strength'].default_value = 1.0
out = nt.nodes.new('ShaderNodeOutputMaterial')
nt.links.new(attr.outputs['Fac'], emit.inputs['Color'])
nt.links.new(emit.outputs['Emission'], out.inputs['Surface'])
laid.materials.append(mat)
lob = bpy.data.objects.new('torch_fan_body_laid_out', laid)
scene.collection.objects.link(lob)

cam = bpy.data.cameras.new('over_the_fan')
cam.type = 'ORTHO'
cam.sensor_fit = 'HORIZONTAL'
cam.ortho_scale = W / UNIT
cam.clip_start, cam.clip_end = 0.1, 20.0
cob = bpy.data.objects.new('over_the_fan', cam)
cob.location = (W / UNIT / 2, H / UNIT / 2, 5.0)
scene.collection.objects.link(cob)
scene.camera = cob
world = bpy.data.worlds.new('dark')
world.use_nodes = True
world.node_tree.nodes['Background'].inputs['Color'].default_value = (0, 0, 0, 1)
world.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.0
scene.world = world
scene.render.engine = 'CYCLES'
scene.cycles.device = 'CPU'
scene.cycles.samples = SAMPLES
scene.cycles.use_adaptive_sampling = False
scene.cycles.use_denoising = False
scene.cycles.max_bounces = 0
scene.cycles.pixel_filter_type = 'BOX'  # a texel is its own face and nothing of its neighbours
scene.cycles.seed = 7
scene.render.resolution_x, scene.render.resolution_y, scene.render.resolution_percentage = W, H, 100
scene.render.film_transparent = False
scene.render.image_settings.file_format = 'OPEN_EXR'
scene.render.image_settings.color_mode = 'RGB'
scene.render.image_settings.color_depth = '32'
scene.render.image_settings.exr_codec = 'ZIP'
os.makedirs(SCRATCH, exist_ok=True)
exr = os.path.join(SCRATCH, 'torch_fan_body_bake.exr')
scene.render.filepath = exr
bpy.ops.render.render(write_still=True)
baked = bpy.data.images.load(exr)
ch = baked.channels
px = np.empty(W * H * ch, dtype=np.float32)
baked.pixels.foreach_get(px)
got = px.reshape(H, W, ch)[::-1, :, 0].astype(np.float64)  # rows counted down from the top again
del px
bpy.data.images.remove(baked)
os.remove(exr)
off = np.abs(got - want)
print(f'TORCH FAN bake against what was laid down: greatest difference {off.max():.6f}, mean {off.mean():.7f}')
if off.max() > 0.5 / 255.0:
    raise SystemExit(f'the bake does not hold what was laid down ({int((off > 0.5 / 255.0).sum())} texels more than half a level off)')

# ---- the map: 8-bit grey, read back
os.makedirs(os.path.join(OUT, 'maps'), exist_ok=True)
rgba = np.empty((H, W, 4), dtype=np.float32)
rgba[:, :, 0] = rgba[:, :, 1] = rgba[:, :, 2] = np.clip(got[::-1], 0.0, 1.0)  # an image's rows run up in Blender
rgba[:, :, 3] = 1.0
img = bpy.data.images.new('torch_fan_body', W, H, alpha=False, float_buffer=False, is_data=True)
img.pixels.foreach_set(rgba.ravel())
path = os.path.join(OUT, 'maps', 'torch_fan_body.png')
fmt = scene.render.image_settings
fmt.file_format, fmt.color_mode, fmt.color_depth, fmt.compression = 'PNG', 'BW', '8', 100
img.save_render(path, scene=scene)
back = bpy.data.images.load(path)
back.colorspace_settings.name = 'Non-Color'
q = np.empty(W * H * back.channels, dtype=np.float32)
back.pixels.foreach_get(q)
worst = float(np.abs(q.reshape(H, W, back.channels)[:, :, 0] - rgba[:, :, 0]).max())
bpy.data.images.remove(back)
bpy.data.images.remove(img)
if worst > 0.51 / 255.0:
    raise SystemExit(f'torch_fan_body.png does not hold the numbers as they stand (off by {worst:.5f})')
print(f'TORCH FAN torch_fan_body.png: {W}x{H}, {os.path.getsize(path)} bytes, read back within {worst * 255.0:.2f} of a level')

# ---- the two cards
bpy.data.objects.remove(lob, do_unlink=True)
bpy.data.objects.remove(cob, do_unlink=True)
cards = []
for name, wide, long in CARDS:
    # the page's plane as it stood: corners at +-wide/2 and +-long/2 as 32-bit numbers, then moved down by long/2
    half = float(np.float32(wide / 2))
    top = float(np.float32(np.float64(np.float32(long / 2)) - long / 2))
    foot = float(np.float32(np.float64(np.float32(-long / 2)) - long / 2))
    # top left, top right, foot left, foot right, seen from in front (glTF (x, y up, z) is Blender (x, -z, y)); the
    # card faces glTF +z (Blender -y)
    own = [(-half, top), (half, top), (-half, foot), (half, foot)]
    # the page reads v 1 at the card's top edge and 0 at its foot; the exporter writes glTF's v as 1 less Blender's,
    # and the page reads glTF's v as it stands, so here the top corners carry v 0, the foot v 1
    uvs = [(0.0, 0.0), (1.0, 0.0), (0.0, 1.0), (1.0, 1.0)]
    model = bpy.data.meshes.new(name)
    model.from_pydata([(x, 0.0, y) for x, y in own], [], [(0, 2, 1), (2, 3, 1)])
    layer = model.uv_layers.new(name='UVMap')
    for loop in model.loops:
        layer.data[loop.index].uv = uvs[loop.vertex_index]
    model.update()
    card = bpy.data.objects.new(name, model)
    scene.collection.objects.link(card)
    cards.append(card)
for o in scene.objects:
    o.select_set(o in cards)
bpy.context.view_layer.objects.active = cards[0]
bpy.ops.export_scene.gltf(
    filepath=os.path.join(OUT, 'torch_fan_cards.glb'), export_format='GLB', use_selection=True, export_yup=True,
    export_apply=False, export_normals=True, export_tangents=False, export_materials='NONE', export_animations=False,
    export_cameras=False, export_lights=False, export_extras=False,
)
print(f'TORCH FAN cards: {[(n_, w_, l_) for n_, w_, l_ in CARDS]} -> {OUT}; map {W}x{H}, full {FULL}, dx to {DX_FULL}')
