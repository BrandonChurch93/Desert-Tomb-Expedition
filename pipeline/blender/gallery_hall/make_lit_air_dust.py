"""Makes the map of the hall's lit dust, motes and embers (five parts rows: gallery.rolling-floor-dust,
gallery.floor-dust-bank, gallery.shaped-haze-veil, gallery.lit-air-motes, gallery.near-field-embers) and the map of the
dust the falling sand throws up round the mound under the ceiling crack (mesh gallery_sand_mound_dust, parts row
gallery.the-long-crack-in-the-gallery-ceiling-with-its-s), in Blender.

  blender -b --factory-startup --python pipeline/blender/gallery_hall/make_lit_air_dust.py -- OUT_DIR [--samples 512] [--scratch DIR]

Writes
  OUT_DIR/maps/lit_air_dust.png   grey, 8 bit: 39 tiles, each with a gutter of 2 texels round it
                                    18 density strips (3 floor sheets, 10 banks, 5 veils): the dust in each card, a strip
                                       the card's window slides along as the dust drifts; the strip's two ends are woven
                                       into each other, so it goes round
                                    18 shape tiles (same cards): the card's still shape (thicker at the pillars' feet,
                                       soft to nothing at its edges, the torn top of a bank or a veil)
                                    3 spark tiles: a mote's soft body, an ember's core, an ember's halo
  OUT_DIR/maps/sand_mound_dust.png  grey, 8 bit: 2 tiles, gutter 2: the puff's dust (a strip that goes round, 192 x 48)
                                    over its still shape (a soft round body with a torn rim, 48 x 48)

What it is. Ruling 486 item 6 and Ruling 488 (d) (lead, Dec 14 2026): until now the dust of these cards was drawn by one
formula in the page (src/world/gallery/fire/litAir.ts, dustBillow() and the fades round it in ROLLING_DUST_FRAG), and a
mote and an ember by a formula each (MOTE_FRAG, EMBER_FRAG): stand-ins. Here each card's dust is laid down in Blender
as a flat sheet of small faces, one face to a texel, each face glowing with the amount of dust that lies there, and
baked to the map by Cycles through an orthographic camera standing over the sheet. The page draws the same 18 cards
and the same points with this map; nothing of the dust's pattern is left in the page's code, only how it drifts (the
window sliding along the strip), how it thins seen edge-on and close to the eye, and how the torches light and colour
it. The map is synthesised by this script: no photograph and no scan is in it.

Where the cards stand: the page's own numbers in createGalleryLitAir() at a0aa055298bbf02f9de729458da153b6d14b4671
(read Dec 14 2026), for the hall's seed of record, 1 (GALLERY_DEFAULT_SEED). The dust falls where it fell: the amounts
are the page's own formula at the page clock's 0, where every still stands.

What moved before and what moves now. Before, a card's pattern flowed through the hall at 152 mm a second across the
aisle and 286 mm a second along it while two slow swirls changed it, and the torn top of a bank or veil changed with
it. Now a floor sheet's dust slides along the hall at 286 mm a second and a bank's or veil's across the aisle at 152 mm
a second, each along its own strip; the swirls and the torn tops stand as they were at the clock's 0.

The mound's puff. Until now it was drawn by the page's formula for a standing billow (src/world/gallery/polish.ts,
PUFF_FRAG, with the seed 4.37). Its dust falls where it fell: that formula's hash hangs on the graphics chip's own sine,
so the amounts are worked out with the hash as the pictures' renderer gives it, read into
sand_mound_dust_seed_chance.npz (whole-number points x 0..191, y 8..153) by read_seed_chance.mjs with 0 8 192 146 and
packed by make_seed_chance_table.py, both kept in this folder; a point the table lacks is refused. Before, its inner
dust slid sideways at 3.7 thousandths of its half-width a second while its torn rim slowly changed; now the dust slides
at that speed along its strip and the rim stands as it was at the clock's 0.

Layout (the page works it out again from the same few numbers; see GALLERY_LIT_AIR_MAP in litAir.ts): the tiles in the
order density strips, shape tiles, spark tiles, each kind sheets, banks, veils, laid on shelves left to right, top to
bottom, in a map 208 texels wide.
"""
import math
import os
import sys

import bpy
import numpy as np

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
if not argv:
    raise SystemExit('usage: blender -b --factory-startup --python make_lit_air_dust.py -- OUT_DIR [--samples N] [--scratch DIR]')
OUT = os.path.abspath(argv[0])
SAMPLES = int(argv[argv.index('--samples') + 1]) if '--samples' in argv else 512
SCRATCH = os.path.abspath(argv[argv.index('--scratch') + 1]) if '--scratch' in argv else os.path.join(OUT, 'scratch')

# ---- the hall's own numbers (src/world/gallery/fire/litAir.ts, src/world/gallery/spec.ts)
SEED = 1  # GALLERY_DEFAULT_SEED
FLOOR_Y = -3.5  # GALLERY_BOUNDS.floorLevel
T0 = 0.0  # the page's clock at which the dust is laid down (every still stands there)
DRIFT_X, DRIFT_Z = 0.085 / 0.56, 0.16 / 0.56  # metres a second the pattern's reading point moves, across and along

# ---- the tiles (texels)
MAP_W = 208
GUT = 2  # texels round every tile: a strip's ends carried round, every other edge carried out
WOVEN = 0.125  # the strip's last eighth is woven into what lies before its start
WINDOW = 2.0 / 3.0  # the card's window is this share of its strip
SHAPE_FULL = 1.6  # the shape the map writes as 255 (the dust is up to 1.6 times thicker at the pillars' feet)
SPARK = 24
HERE = os.path.dirname(os.path.abspath(__file__))

# ---- the mound's puff (src/world/gallery/polish.ts: the mesh gallery_sand_mound_dust)
MOUND_SEED = 4.37
MOUND_W = 196
MOUND_STRIP, MOUND_ACROSS, MOUND_SHAPE = 192, 48, 48
MOUND_WINDOW = 0.25  # the card's window is this share of its strip: the strip is 8 half-widths long
MOUND_DRIFT = 0.015 / 4.1  # half-widths a second the inner dust slides
_CHANCE = np.load(os.path.join(HERE, 'sand_mound_dust_seed_chance.npz'))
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
KINDS = {
    #         how many, card (m): across the aisle, the other way; density (along, across); shape (u, v)
    'sheet': {'n': 3, 'size': (7.2, 24.0), 'density': (108, 24), 'shape': (16, 40), 'mode': 0, 'seed': 11.3},
    'bank': {'n': 10, 'size': (7.6, 1.55), 'density': (96, 16), 'shape': (64, 32), 'mode': 1, 'seed': 14.9},
    'veil': {'n': 5, 'size': (7.4, 1.46), 'density': (96, 16), 'shape': (64, 32), 'mode': 2, 'seed': 19.7},
}
SHEET_Z, SHEET_HEIGHTS = -81.5, [0.06, 0.24, 0.46]
BANK_ZS = [-73.2, -75.0, -76.8, -78.6, -80.4, -82.2, -84.0, -85.8, -87.6, -89.2]
VEIL_ZS = [-78.5, -80.5, -82.5, -84.5, -86.5]


def sstep(e0, e1, x):
    t = np.clip((np.asarray(x, dtype=np.float64) - e0) / (e1 - e0), 0.0, 1.0)
    return t * t * (3.0 - 2.0 * t)


def centres(n):
    """The middles of n texels across 0..1."""
    return (np.arange(n) + 0.5) / n


def raw_dust(x, y, z, u_seed, phase):
    """The page's dustBillow() before its two shapings, at the clock's T0."""
    t = T0
    px = x * 0.56 + t * 0.085 + u_seed * 0.31
    py = z * 0.56 + t * 0.16 + phase * 2.17
    qx = px + np.sin(py * 1.7 + y * 1.4 - t * 0.21 + phase) * 0.85
    qy = py + np.cos(px * 1.9 - y * 1.6 + t * 0.18) * 0.85
    w1 = np.sin(qx * 2.1 + np.cos(qy * 1.8 - t * 0.24) + y * 1.35)
    w2 = np.cos(qy * 2.6 - np.sin(qx * 2.3 + t * 0.19) - y * 1.75)
    w3 = np.sin((qx + qy * 0.85) * 4.1 - t * 0.31 + y * 2.4)
    w4 = np.cos((qx * 1.3 - qy) * 6.2 + t * 0.27)
    return 0.48 + 0.26 * w1 + 0.17 * w2 + 0.06 * w3 + 0.03 * w4


def billow_shape(raw, mode):
    if mode == 2:
        return 0.22 + 0.78 * sstep(0.22, 0.84, raw) ** 1.30
    return 0.32 + 0.68 * sstep(0.20, 0.84, raw) ** 1.10


def pillar_roll(x, mode):
    if mode == 2:
        return 1.05 + 0.25 * sstep(0.6, 3.2, np.abs(x))
    return 0.88 + 0.72 * sstep(0.80, 3.35, np.abs(x)) ** 1.15


def woven(amount, n):
    """A strip that goes round: amount(s) for s the share along the strip (it may be asked below 0), its last WOVEN
    woven into what lies before its start."""
    s = centres(n)
    own = amount(s)
    w = sstep(1.0 - WOVEN, 1.0, s)
    end = w > 0.0
    own[:, end] = own[:, end] * (1.0 - w[end])[None, :] + amount(s[end] - 1.0) * w[end][None, :]
    return own


def card(kind, k):
    """One card's (density [across, along], shape [v, u])."""
    K = KINDS[kind]
    mode, (wide, other) = K['mode'], K['size']
    u_seed = (SEED % 1000) * 0.7319 + K['seed']
    n_along, n_across = K['density']
    u, v = np.meshgrid(centres(K['shape'][0]), centres(K['shape'][1]))
    x = (u - 0.5) * wide
    edge_x = sstep(0.0, 0.18, u) * sstep(1.0, 0.82, u)
    if kind == 'sheet':
        phase = k * 2.37 + 0.5
        y = FLOOR_Y + SHEET_HEIGHTS[k]
        # the card's v = 1 edge is its far end (lesser z); the strip starts there and runs towards greater z
        z_far, length = SHEET_Z - other / 2.0, other / WINDOW
        xs = (centres(n_across) - 0.5) * wide
        density = woven(lambda s: billow_shape(raw_dust(xs[:, None], y, z_far + s[None, :] * length, u_seed, phase), mode), n_along)
        shape = pillar_roll(x, mode) * edge_x * sstep(0.0, 0.16, v) * sstep(1.0, 0.84, v)
        return density, shape
    if kind == 'bank':
        phase, z, y0 = k * 1.93 + 0.8, BANK_ZS[k], FLOOR_Y
    else:
        phase, z, y0 = k * 3.11 + 1.4, VEIL_ZS[k], FLOOR_Y  # the veil stands 0.73 m up, its foot on the floor
    length = wide / WINDOW
    ys = y0 + centres(n_across) * other
    density = woven(lambda s: billow_shape(raw_dust(-wide / 2.0 + s[None, :] * length, ys[:, None], z, u_seed, phase), mode), n_along)
    billows = billow_shape(raw_dust(x, y0 + v * other, z, u_seed, phase), mode) * pillar_roll(x, mode)
    if kind == 'bank':
        top = 1.0 - sstep(0.10, np.maximum(0.32, 0.28 + billows * 0.56), v)
        shape = pillar_roll(x, mode) * edge_x * top * sstep(0.0, 0.06, v)
    else:
        top = 1.0 - sstep(0.12, np.maximum(0.36, 0.34 + billows * 0.66), v)
        far_void = 1.0 - sstep(-84.0, -88.0, z) * sstep(2.0, 0.4, np.abs(x)) * sstep(0.30, 0.75, v)
        shape = pillar_roll(x, mode) * edge_x * sstep(0.0, 0.12, v) * top * far_void
    return density, shape


def sparks():
    """A mote's soft body, an ember's core and an ember's halo: each over the square -1..1, nothing outside the disc."""
    c = (centres(SPARK) - 0.5) * 2.0
    r2 = c[None, :] ** 2 + c[:, None] ** 2
    inside = r2 <= 1.0
    return [np.exp(-r2 * 3.6) * inside, np.exp(-r2 * 5.0) * inside, np.exp(-r2 * 2.9) * (1.0 - sstep(0.55, 1.0, r2)) * inside]


def mound_puff():
    """The mound's puff (density [across, along], shape [v, u]): a soft round body with a torn rim, its inner dust
    sliding sideways. The page's PUFF_FRAG at the clock's T0."""
    seed = MOUND_SEED
    u, v = np.meshgrid(centres(MOUND_SHAPE), centres(MOUND_SHAPE))
    cx, cy = (u - 0.5) * 2.0, (v - 0.5) * 2.0
    r = np.hypot(cx, cy * 1.3 + 0.15)
    torn = g_fbm(cx * 2.3 + seed * 7.0 + T0 * 0.02, cy * 2.3 + seed * 7.0 - T0 * 0.006) - 0.5
    body = 1.0 - sstep(0.1, 0.92, r + 0.7 * torn)
    shape = body * (0.35 + 0.65 * body) * (1.0 - sstep(0.8, 1.0, np.abs(cx))) * (1.0 - sstep(0.8, 1.0, np.abs(cy)))
    span = 2.0 / MOUND_WINDOW  # the strip in half-widths
    ys = (centres(MOUND_ACROSS) - 0.5) * 2.0
    density = woven(lambda s: 0.55 + 0.45 * g_fbm((-1.0 + s[None, :] * span) * 4.1 + seed * 3.0 - T0 * 0.015, ys[:, None] * 4.1 + seed * 3.0), MOUND_STRIP)
    return density, shape


# ---- lay the tiles out: shelves, left to right, top to bottom (y counts down from the map's top row)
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


def with_gutter(tile, round_x):
    """The tile with GUT texels round it: its edges carried out, or (along a strip) its ends carried round."""
    t = np.pad(tile, ((GUT, GUT), (0, 0)), mode='edge')
    return np.pad(t, ((0, 0), (GUT, GUT)), mode='wrap' if round_x else 'edge')


tiles = []  # (name, numbers, goes round)
made = {kind: [card(kind, k) for k in range(KINDS[kind]['n'])] for kind in KINDS}
for kind in KINDS:
    for k, (density, _) in enumerate(made[kind]):
        tiles.append((f'{kind}_{k}_density', density, True))
for kind in KINDS:
    for k, (_, shape) in enumerate(made[kind]):
        tiles.append((f'{kind}_{k}_shape', shape / SHAPE_FULL, False))
for name, tile in zip(('mote', 'ember_core', 'ember_halo'), sparks()):
    tiles.append((name, tile, False))
for name, tile, _ in tiles:
    if tile.min() < -1e-9 or tile.max() > 1.0 + 1e-9:
        raise ValueError(f'{name}: leaves 0..1 ({tile.min()}, {tile.max()})')
    if tile.max() - tile.min() < 0.1:
        raise ValueError(f'{name}: nearly flat ({tile.min()}..{tile.max()}): a flat map does not count')
at, DUST_H = shelves([t.shape[::-1] for _, t, _ in tiles], MAP_W)
DUST_H += DUST_H % 2
# the mound's two tiles, on a map of their own: the strip over the shape
m_density, m_shape = mound_puff()
m_tiles = [('mound_density', m_density, True), ('mound_shape', m_shape, False)]
for name, tile, _ in m_tiles:
    if tile.min() < -1e-9 or tile.max() > 1.0 + 1e-9:
        raise ValueError(f'{name}: leaves 0..1 ({tile.min()}, {tile.max()})')
    if tile.max() - tile.min() < 0.1:
        raise ValueError(f'{name}: nearly flat ({tile.min()}..{tile.max()}): a flat map does not count')
m_at, MOUND_H = shelves([t.shape[::-1] for _, t, _ in m_tiles], MOUND_W)
MOUND_H += MOUND_H % 2
# both maps on one flat sheet of faces, the dust map above the mound's (texel rows counted down from the top)
W, H = max(MAP_W, MOUND_W), DUST_H + MOUND_H
want = np.zeros((H, W), dtype=np.float64)
for group, where, y_off in ((tiles, at, 0), (m_tiles, m_at, DUST_H)):
    for (name, tile, round_x), (tx, ty) in zip(group, where):
        t = with_gutter(tile, round_x)
        want[y_off + ty - GUT:y_off + ty - GUT + t.shape[0], tx - GUT:tx - GUT + t.shape[1]] = t
        print(f'DUST tile {name}: x {tx} y {ty} w {tile.shape[1]} h {tile.shape[0]}; {tile.min():.3f}..{tile.max():.3f}')

# ---- the dust as one Blender mesh: a face to every texel that holds any, glowing with its amount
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
laid = bpy.data.meshes.new('lit_air_dust_laid_out')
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
print(f'DUST laid out: {n} faces on a sheet of {W}x{H} texels, {len(tiles)} + {len(m_tiles)} tiles')

scene = bpy.context.scene
for o in list(scene.objects):
    bpy.data.objects.remove(o, do_unlink=True)
mat = bpy.data.materials.new('lit_air_dust_glow')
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
lob = bpy.data.objects.new('lit_air_dust_laid_out', laid)
scene.collection.objects.link(lob)

cam = bpy.data.cameras.new('over_the_dust')
cam.type = 'ORTHO'
cam.sensor_fit = 'HORIZONTAL'
cam.ortho_scale = W / UNIT
cam.clip_start, cam.clip_end = 0.1, 20.0
cob = bpy.data.objects.new('over_the_dust', cam)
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
exr = os.path.join(SCRATCH, 'lit_air_dust_bake.exr')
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
print(f'DUST bake against what was laid down: greatest difference {off.max():.6f}, mean {off.mean():.7f}')
if off.max() > 0.5 / 255.0:
    raise SystemExit(f'the bake does not hold what was laid down ({int((off > 0.5 / 255.0).sum())} texels more than half a level off)')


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
    print(f'DUST {name}.png: {w}x{h}, {os.path.getsize(path)} bytes, read back within {worst * 255.0:.2f} of a level')


os.makedirs(os.path.join(OUT, 'maps'), exist_ok=True)
save('lit_air_dust', got[:DUST_H, :MAP_W])
save('sand_mound_dust', got[DUST_H:, :MOUND_W])
print(f'DUST maps: lit air {MAP_W}x{DUST_H}, mound {MOUND_W}x{MOUND_H}; woven {WOVEN}, window {WINDOW:.4f}, gutter {GUT}, shape full {SHAPE_FULL}; drift {DRIFT_X:.4f} m/s across, {DRIFT_Z:.4f} m/s along')
