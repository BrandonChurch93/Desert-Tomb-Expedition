"""Makes the hall's floor mist (parts row gallery.floor-mist) as a model and two maps, in Blender.

  blender -b --factory-startup --python pipeline/blender/gallery_hall/make_floor_mist.py -- OUT_DIR [--samples 512] [--scratch DIR]

Writes
  OUT_DIR/floor_mist.glb                 46 cards (5 flat sheets, 34 billows, 7 banks), 92 triangles, each card its own
                                         named mesh, corners in the world's own metres (glTF axes, y up), one UV set
                                         (the card's own 0..1). Each card carries, as extras, where its two tiles lie in
                                         the maps and how its mist drifts (see Extras)
  OUT_DIR/maps/floor_mist_shape.png      grey: every card's still shape (its body and torn rim, soft to nothing at every
                                         edge)
  OUT_DIR/maps/floor_mist_density.png    grey: every card's mist, a strip that the card's window slides along as the
                                         mist drifts; the strip's two ends are woven into each other, so it goes round

What it is. Lead's order of turns 478-479 (Dec 14 2026): until now this mist was 46 cards whose mist was drawn by three
formulas in the page (src/world/gallery/polish.ts: MIST_FRAG, PUFF_FRAG, BANK_FRAG), a stand-in by Rule 55. Here each
card's mist is laid down in Blender as a flat sheet of small faces, one face to a texel, each face glowing with the
amount of mist that lies there, and baked to the two maps by Cycles through an orthographic camera standing over the
sheets. The page draws the 46 cards with those maps; nothing of the mist's pattern is left in the page's code, only how
it drifts (the window sliding along the strip), how it thins with distance and how the torches light it.

Where the cards stand and what seed each has: floor_mist_cards.json, read from the page's own meshes at
e6c4c40e67197273f744923abffbc75b75a82ace (MEASURED Dec 14 2026). The mist falls where it fell: the amounts are worked
out with the hall's own hash as the pictures' renderer gives it (floor_mist_seed_chance.npz, read by read_seed_chance.mjs
with -32 -240 704 736; see that file for why), at the page clock's 0, where every still stands.

What moved before and what moves now. Before, the pattern of a sheet flowed down the hall at 16 mm a second through a
slowly changing swirl; a billow's and a bank's inner mist slid sideways (3.7 thousandths of its half-width, and 8 mm, a
second) while its torn rim and top slowly changed. Now each card's mist slides at those same speeds along its strip; the
swirl, the rim and the bank's top stand as they were at the clock's 0.

Extras of a card (three.js: userData). kind: sheet, billow or bank. shapeAt, densityAt: x, y, width, height of its tile
in each map, as shares of the map (y from the map's top row, as the page reads a map). along: start, per u, per v, per
second - how far along the strip (0..1, going round) a point of the card reads; across: start, per u, per v - how far
across it. full: the amount of mist the density map writes as 255. z: where the card stands along the hall.
"""
import json
import math
import os
import sys

import bpy
import numpy as np

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
if not argv:
    raise SystemExit('usage: blender -b --factory-startup --python make_floor_mist.py -- OUT_DIR [--samples N] [--scratch DIR]')
OUT = os.path.abspath(argv[0])
SAMPLES = int(argv[argv.index('--samples') + 1]) if '--samples' in argv else 512  # one ray in some 40,000 lands on the texel beside its own: at 512 a stray one weighs under half a level
SCRATCH = os.path.abspath(argv[argv.index('--scratch') + 1]) if '--scratch' in argv else os.path.join(OUT, 'scratch')
HERE = os.path.dirname(os.path.abspath(__file__))

CARDS = json.load(open(os.path.join(HERE, 'floor_mist_cards.json')))['cards']
T0 = 0.0  # the page's clock at which the mist is laid down (every still stands there)

# ---- the tiles (texels). A density strip is STRIP long; the card's window on it is the share WINDOW of that.
STRIP = 192  # (every tile at half the size it was first made at: the mist is soft, and the maps weigh a quarter)
WOVEN = 0.125  # the strip's last eighth is woven into what lies before its start
GUT = 2  # texels round every tile: the strip's ends carried round, every other edge carried out
KINDS = {
    #          shape tile (u, v)  density across  window  full   strip's length in the kind's own measure
    'sheet': {'shape': (32, 80), 'across': 48, 'window': 0.5, 'full': 1.4},  # 42 m down the hall
    'billow': {'shape': (48, 48), 'across': 48, 'window': 0.25, 'full': 1.0},  # 8 half-widths
    'bank': {'shape': (80, 64), 'across': 32, 'window': 1.0 / 2.4, 'full': 1.0},  # 18.24 m across the aisle
}
DENSITY_W, SHAPE_W = 1024, 512

# ---- the seed's chance (the hall's hash as the pictures' renderer gives it)
_CHANCE = np.load(os.path.join(HERE, 'floor_mist_seed_chance.npz'))
_GRID = _CHANCE['grid'].astype(np.float64) / 65535.0
_GX0, _GY0 = (int(q) for q in _CHANCE['origin'])


def g_hash(ix, iy):
    """The air's hash at whole-number points, from the table. A point the table lacks is refused."""
    gx, gy = ix.astype(np.int64) - _GX0, iy.astype(np.int64) - _GY0
    if gx.min() < 0 or gy.min() < 0 or gx.max() >= _GRID.shape[1] or gy.max() >= _GRID.shape[0]:
        raise ValueError(f'g_hash: outside the table: x {int(ix.min())}..{int(ix.max())}, y {int(iy.min())}..{int(iy.max())}')
    return _GRID[gy, gx]


def g_noise(px, py):
    px, py = np.broadcast_arrays(np.asarray(px, dtype=np.float64), np.asarray(py, dtype=np.float64))
    ix, iy = np.floor(px), np.floor(py)
    fx, fy = px - ix, py - iy
    fx = fx * fx * (3.0 - 2.0 * fx)
    fy = fy * fy * (3.0 - 2.0 * fy)
    a = g_hash(ix, iy) * (1 - fx) + g_hash(ix + 1, iy) * fx
    b = g_hash(ix, iy + 1) * (1 - fx) + g_hash(ix + 1, iy + 1) * fx
    return a * (1 - fy) + b * fy


def g_fbm(px, py):
    px, py = np.asarray(px, dtype=np.float64), np.asarray(py, dtype=np.float64)
    return 0.55 * g_noise(px, py) + 0.3 * g_noise(px * 2.1 + 3.7, py * 2.1 + 3.7) + 0.15 * g_noise(px * 4.3 + 9.1, py * 4.3 + 9.1)


def sstep(e0, e1, x):
    t = np.clip((np.asarray(x, dtype=np.float64) - e0) / (e1 - e0), 0.0, 1.0)
    return t * t * (3.0 - 2.0 * t)


def centres(n):
    """The middles of n texels across 0..1."""
    return (np.arange(n) + 0.5) / n


def woven(amount, n):
    """A strip that goes round: amount(s) for s the share along the strip (it may be asked below 0), its last WOVEN woven
    into what lies before its start."""
    s = centres(n)
    own = amount(s)
    w = sstep(1.0 - WOVEN, 1.0, s)
    end = w > 0.0
    own[:, end] = own[:, end] * (1.0 - w[end])[None, :] + amount(s[end] - 1.0) * w[end][None, :]
    return own


# ---- each kind's mist: (shape [v, u], density [across, along], along, across), all at the clock's T0
def sheet(c):
    """A flat sheet over the floor: wisps flowing down the hall, thinning to the sides and to both ends."""
    seed, (mid, spread) = c['seed'], c['mid']
    (xa, _, za), (xb, _, _), (_, _, zc), _ = c['corners']  # uv (0,0) at xa, za; u towards xb; v towards zc
    length = (zc - za) / KINDS['sheet']['window']  # the strip: twice the sheet, on from its far end (signed like v)

    def wisp(x, z):
        wx = g_fbm(x * 0.33 + seed * 5.0 + T0 * 0.012, z * 0.33 + seed * 5.0)
        wy = g_fbm(x * 0.33 + seed * 9.0 + 4.0, z * 0.33 + seed * 9.0 + 4.0)
        n = g_fbm(x * 0.75 + wx * 2.4 + seed * 13.0, z * 0.5 + wy * 2.4 + seed * 13.0 + T0 * 0.008)
        return sstep(0.3, 0.7, n) * (0.6 + 0.8 * sstep(0.5, 0.85, n))

    # the strip starts at the sheet's v = 1 end (the far end, lesser z) and runs towards greater z: the page's pattern
    # at the clock's t is the pattern of 0 moved 0.016 t towards lesser z
    z_far = zc
    step = -length  # metres of z along the whole strip (positive: towards greater z)
    xs = xa + centres(KINDS['sheet']['across']) * (xb - xa)
    density = woven(lambda s: wisp(xs[:, None], z_far + s[None, :] * step), STRIP)
    u, v = np.meshgrid(centres(KINDS['sheet']['shape'][0]), centres(KINDS['sheet']['shape'][1]))
    x, z = xa + u * (xb - xa), za + v * (zc - za)
    shape = ((1.0 - sstep(1.3, 3.0, np.abs(x))) * np.exp(-((z - mid) / spread) ** 2)
             * sstep(0.0, 0.15, v) * sstep(1.0, 0.85, v) * sstep(0.0, 0.12, u) * sstep(1.0, 0.88, u))
    w = KINDS['sheet']['window']
    return shape, density, (w, 0.0, -w, 0.016 / step), (0.0, 1.0, 0.0)


def billow(c):
    """A billow standing on the floor: a soft round body with a torn rim, its inner mist sliding sideways."""
    seed = c['seed']
    u, v = np.meshgrid(centres(KINDS['billow']['shape'][0]), centres(KINDS['billow']['shape'][1]))
    cx, cy = (u - 0.5) * 2.0, (v - 0.5) * 2.0
    r = np.hypot(cx, cy * 1.3 + 0.15)
    torn = g_fbm(cx * 2.3 + seed * 7.0 + T0 * 0.02, cy * 2.3 + seed * 7.0 - T0 * 0.006) - 0.5
    body = 1.0 - sstep(0.1, 0.92, r + 0.7 * torn)
    shape = body * (0.35 + 0.65 * body) * (1.0 - sstep(0.8, 1.0, np.abs(cx))) * (1.0 - sstep(0.8, 1.0, np.abs(cy)))
    w = KINDS['billow']['window']
    span = 2.0 / w  # the strip in half-widths
    ys = (centres(KINDS['billow']['across']) - 0.5) * 2.0
    density = woven(lambda s: 0.55 + 0.45 * g_fbm((-1.0 + s[None, :] * span) * 4.1 + seed * 3.0 - T0 * 0.015, ys[:, None] * 4.1 + seed * 3.0), STRIP)
    return shape, density, (0.0, w, 0.0, -0.015 / 4.1 / span), (0.0, 0.0, 1.0)


def bank(c):
    """A bank rolling across the aisle: dense at the floor, a torn billowing top, its inner mist sliding sideways."""
    seed = c['seed']
    (xa, _, _), (xb, _, _), _, _ = c['corners']
    u, v = np.meshgrid(centres(KINDS['bank']['shape'][0]), centres(KINDS['bank']['shape'][1]))
    x = xa + u * (xb - xa)
    top = 0.28 + 0.62 * g_fbm(x * 0.55 + seed * 7.0 + T0 * 0.014, np.full_like(x, seed * 3.0))
    shape = (1.0 - sstep(top * 0.25, top, v)) * (1.0 - sstep(2.4, 3.7, np.abs(x))) * sstep(0.0, 0.05, v)
    w = KINDS['bank']['window']
    span = (xb - xa) / w  # the strip in metres
    vs = centres(KINDS['bank']['across'])
    density = woven(lambda s: 0.45 + 0.55 * g_fbm((xa + s[None, :] * span) * 1.2 + seed * 11.0 - T0 * 0.01, vs[:, None] * 3.4 + seed), STRIP)
    return shape, density, (0.0, w, 0.0, -0.01 / 1.2 / span), (0.0, 0.0, 1.0)


MAKERS = {'sheet': sheet, 'billow': billow, 'bank': bank}

# ---- lay the tiles out: shelves, left to right, top to bottom (y here counts down from the map's top row)
def shelves(sizes, width):
    x = y = row = 0
    at = []
    for w, h in sizes:
        w, h = w + 2 * GUT, h + 2 * GUT
        if x + w > width:
            x, y, row = 0, y + row, 0
        at.append((x + GUT, y + GUT))
        x, row = x + w, max(row, h)
    return at, y + row


for c in CARDS:
    c['shape'], c['density'], c['along'], c['across'] = MAKERS[c['kind']](c)
    c['density'] = c['density'] / KINDS[c['kind']]['full']
    for name in ('shape', 'density'):
        if c[name].min() < -1e-9 or c[name].max() > 1.0 + 1e-9:
            raise ValueError(f"{c['name']}: {name} leaves 0..1 ({c[name].min()}, {c[name].max()})")
shape_at, SHAPE_H = shelves([c['shape'].shape[::-1] for c in CARDS], SHAPE_W)
density_at, DENSITY_H = shelves([c['density'].shape[::-1] for c in CARDS], DENSITY_W)
SHAPE_H += SHAPE_H % 2
DENSITY_H += DENSITY_H % 2


def with_gutter(tile, round_x):
    """The tile with GUT texels round it: its edges carried out, or (along a strip) its ends carried round."""
    t = np.pad(tile, ((GUT, GUT), (0, 0)), mode='edge')
    return np.pad(t, ((0, 0), (GUT, GUT)), mode='wrap' if round_x else 'edge')


# both maps on one flat sheet of faces, the density map above the shape map (texel rows counted down from the top)
W, H = max(DENSITY_W, SHAPE_W), DENSITY_H + SHAPE_H
want = np.zeros((H, W), dtype=np.float64)
for c, (sx, sy), (dx, dy) in zip(CARDS, shape_at, density_at):
    t = with_gutter(c['density'], True)
    want[dy - GUT:dy - GUT + t.shape[0], dx - GUT:dx - GUT + t.shape[1]] = t
    # a shape's rows: v = 0 is the card's foot; the page reads a map from its top row, so v runs down the tile
    t = with_gutter(c['shape'], False)
    want[DENSITY_H + sy - GUT:DENSITY_H + sy - GUT + t.shape[0], sx - GUT:sx - GUT + t.shape[1]] = t
    c['shapeAt'] = (sx / SHAPE_W, sy / SHAPE_H, c['shape'].shape[1] / SHAPE_W, c['shape'].shape[0] / SHAPE_H)
    c['densityAt'] = (dx / DENSITY_W, dy / DENSITY_H, c['density'].shape[1] / DENSITY_W, c['density'].shape[0] / DENSITY_H)

# ---- the mist as one Blender mesh: a face to every texel that holds any, glowing with its amount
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
laid = bpy.data.meshes.new('floor_mist_laid_out')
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
print(f'MIST laid out: {n} faces on a sheet of {W}x{H} texels (density {DENSITY_W}x{DENSITY_H} over shape {SHAPE_W}x{SHAPE_H})')

scene = bpy.context.scene
for o in list(scene.objects):
    bpy.data.objects.remove(o, do_unlink=True)
mat = bpy.data.materials.new('floor_mist_glow')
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
lob = bpy.data.objects.new('floor_mist_laid_out', laid)
scene.collection.objects.link(lob)

cam = bpy.data.cameras.new('over_the_mist')
cam.type = 'ORTHO'
cam.sensor_fit = 'HORIZONTAL'
cam.ortho_scale = W / UNIT
cam.clip_start, cam.clip_end = 0.1, 20.0
cob = bpy.data.objects.new('over_the_mist', cam)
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
exr = os.path.join(SCRATCH, 'floor_mist_bake.exr')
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
print(f'MIST bake against what was laid down: greatest difference {off.max():.6f}, mean {off.mean():.7f}')
if off.max() > 0.5 / 255.0:
    by, bx = np.nonzero(off > 0.5 / 255.0)
    print(f'MIST texels more than half a level off: {len(bx)}; x {bx.min()}..{bx.max()}, y {by.min()}..{by.max()}')
    for k in range(min(len(bx), 12)):
        y, x = by[k], bx[k]
        print(f'MIST   ({x}, {y}): laid {want[y, x]:.6f} baked {got[y, x]:.6f}; beside it laid {want[y, max(x - 1, 0)]:.4f} {want[y, min(x + 1, W - 1)]:.4f} {want[max(y - 1, 0), x]:.4f} {want[min(y + 1, H - 1), x]:.4f}')
    raise SystemExit('the bake does not hold what was laid down')


def save(name, grey):
    """Writes a grey map as an 8-bit grey PNG and reads it back: it must hold the numbers as they stand."""
    h, w = grey.shape
    rgba = np.empty((h, w, 4), dtype=np.float32)
    rgba[:, :, 0] = rgba[:, :, 1] = rgba[:, :, 2] = np.clip(grey[::-1], 0.0, 1.0)  # an image's rows run up in Blender
    rgba[:, :, 3] = 1.0
    img = bpy.data.images.new(name, w, h, alpha=False, float_buffer=False, is_data=True)
    img.pixels.foreach_set(rgba.ravel())
    path = os.path.join(OUT, 'maps', name + '.png')
    fmt = scene.render.image_settings
    fmt.file_format, fmt.color_mode, fmt.color_depth, fmt.compression = 'PNG', 'BW', '8', 100
    img.save_render(path, scene=scene)
    back = bpy.data.images.load(path)
    back.colorspace_settings.name = 'Non-Color'
    q = np.empty(w * h * back.channels, dtype=np.float32)
    back.pixels.foreach_get(q)
    worst = float(np.abs(q.reshape(h, w, back.channels)[:, :, 0] - rgba[:, :, 0]).max())
    bpy.data.images.remove(back)
    bpy.data.images.remove(img)
    if worst > 0.51 / 255.0:
        raise SystemExit(f'{name}.png does not hold the numbers as they stand (off by {worst:.5f})')
    print(f'MIST {name}.png: {w}x{h}, {os.path.getsize(path)} bytes, read back within {worst * 255.0:.2f} of a level')


os.makedirs(os.path.join(OUT, 'maps'), exist_ok=True)
save('floor_mist_density', got[:DENSITY_H, :DENSITY_W])
save('floor_mist_shape', got[DENSITY_H:, :SHAPE_W])
print(f'MIST maps: density {DENSITY_W}x{DENSITY_H}, shape {SHAPE_W}x{SHAPE_H}; strip {STRIP} texels, woven {WOVEN}, gutter {GUT}')

# ---- the model: the 46 cards, in the world's metres, each with its own 0..1 UVs and its extras
bpy.data.objects.remove(lob, do_unlink=True)
made = []
for c in CARDS:
    mesh = bpy.data.meshes.new(c['name'])
    mesh.from_pydata([(x, -z, y) for x, y, z in c['corners']], [], [(0, 1, 2), (0, 2, 3)])  # glTF (x, y up, z) is Blender (x, -z, y)
    layer = mesh.uv_layers.new(name='UVMap')
    own = [(0.0, 0.0), (1.0, 0.0), (1.0, 1.0), (0.0, 1.0)]
    for loop in mesh.loops:
        # glTF's v runs down and the exporter turns it over; the page reads v as it stood in the page's own card (up)
        layer.data[loop.index].uv = (own[loop.vertex_index][0], 1.0 - own[loop.vertex_index][1])
    mesh.update()
    ob = bpy.data.objects.new(c['name'], mesh)
    ob['kind'] = c['kind']
    ob['shapeAt'] = [float(q) for q in c['shapeAt']]
    ob['densityAt'] = [float(q) for q in c['densityAt']]
    ob['along'] = [float(q) for q in c['along']]
    ob['across'] = [float(q) for q in c['across']]
    ob['full'] = float(KINDS[c['kind']]['full'])
    ob['z'] = float(c['z'])
    scene.collection.objects.link(ob)
    made.append(ob)
for o in scene.objects:
    o.select_set(o in made)
bpy.context.view_layer.objects.active = made[0]
bpy.ops.export_scene.gltf(
    filepath=os.path.join(OUT, 'floor_mist.glb'), export_format='GLB', use_selection=True, export_yup=True,
    export_apply=True, export_normals=False, export_tangents=False, export_materials='NONE', export_animations=False,
    export_cameras=False, export_lights=False, export_extras=True,
)
kinds = [c['kind'] for c in CARDS]
print(f"MIST model: {len(CARDS)} cards ({kinds.count('sheet')} sheets, {kinds.count('billow')} billows, {kinds.count('bank')} banks), {2 * len(CARDS)} triangles -> {OUT}")
