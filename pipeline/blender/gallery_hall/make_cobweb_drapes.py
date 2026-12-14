"""Makes the hall's hung webs (parts row gallery.cobweb-drapes) as a model and two maps, in Blender.

  blender -b --factory-startup --python pipeline/blender/gallery_hall/make_cobweb_drapes.py -- OUT_DIR [--samples 16] [--scratch DIR]

Writes
  OUT_DIR/cobweb_drapes.glb                   22 triangles: 14 sheets (8 four-cornered, 6 three-cornered), positions in the
                                              world's own metres (glTF axes, y up), one UV set into the maps
  OUT_DIR/maps/cobweb_drapes_albedo.png       2048 x 1024, RGB the thread's colour, A how much thread lies in the texel
                                              (a run of strands: 255 = THREAD_FULL; a low net or fan: 255 = 1)
  OUT_DIR/maps/cobweb_drapes_film.png         2048 x 1024, grey: the dusty film hung between the threads (255 = FILM_FULL)

What it is. Lead's order of turn 478 (Dec 14 2026): until now these webs were 22 triangles whose threads were drawn by a
formula in the page (src/world/gallery/polish.ts, WEB_FRAG), a stand-in by Rule 55. Here every thread is a modelled ribbon
in Blender (a strip of faces with its own width in metres and its own strength), the dusty film between the threads is a
fine sheet of faces, and the whole is baked to the maps by Cycles through an orthographic camera standing over the sheets
laid out flat (rendered at 4096 x 2048, then averaged down). The page draws the 22 triangles with those maps; nothing of
the threads' shape or of the film's pattern is left in the page's code.

Where the sheets hang is the hall as it stands at e6c4c40e67197273f744923abffbc75b75a82ace (the corners below were read
from the page's own mesh, MEASURED Dec 14): per side three runs of strands between the capitals of Bays 1-3, one low net in
the corner behind the Bay 1 plinth, two fans from the Bay 1 plinth's corners to the columns and one low fan from the Bay 2
plinth.

Widths. The formula's threads were as wide as the picture's pixels, which no made thing can be: a made thread has one
width. A strand between the capitals is made fine - 0.005 of its sheet's height to one side (about 5 mm), the width the
formula gave it from the nearest the eye comes - and carries the whole of the light the formula gave a strand (its core
and its halo are the page's two soft readings of this one thread: how a fine thread glints and glows, not where it
hangs). In the thread map these fine strands are written at a quarter of their strength (THREAD_FULL), so that bunched
strands keep their sum. The low nets and fans, which the formula drew a fixed count of pixels wide however large the
picture, are given one width between the two judged picture sizes' (cores of about 11 mm) and are written at full
strength. Round every run of strands the map is left empty for about two thirds of the run's height, so that a soft
reading never takes in a neighbour. Texel of the thread map: 3.8 mm along a run of strands, 6.9 mm down it.
"""
import math
import os
import sys

import bpy
import numpy as np

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
if not argv:
    raise SystemExit('usage: blender -b --factory-startup --python make_cobweb_drapes.py -- OUT_DIR [--samples N] [--scratch DIR]')
OUT = os.path.abspath(argv[0])
SAMPLES = int(argv[argv.index('--samples') + 1]) if '--samples' in argv else 16
SCRATCH = os.path.abspath(argv[argv.index('--scratch') + 1]) if '--scratch' in argv else OUT
W, H = 4096, 2048
GUTTER = 24  # texels left empty round every low net and fan, so no sheet's thread shows in its neighbour when the map is drawn small
HIGH_GUTTER = (260, 104)  # the same round a run of strands (along, down): room for the page's soft readings
THREAD_FULL = 4.0  # a run of strands: the thread strength that the thread map writes as 255
THREAD_RGB = (0xE6 / 255.0, 0xB8 / 255.0, 0x72 / 255.0)
FILM_FULL = 0.6  # the film's amount that the film map writes as 255
LOW_WIDE = 1.3  # the low nets' and fans' threads: their width against the film picture's (see Widths)

# ---- where the sheets hang (world metres, y up). kind 0: p0 top near, p1 foot near, p2 foot far, p3 top far.
# kind 1: apex, upper end, lower end.
SHEETS = []
for side, rows in ((-1, [
    (0, [(-3.38, 2.29094, -74.15), (-3.28636, 1.14589, -74.15), (-3.28636, 1.14589, -77.05), (-3.38, 2.29094, -77.05)]),
    (0, [(-3.38, 2.24599, -77.65), (-3.37393, 1.26726, -77.65), (-3.37393, 1.26726, -80.55), (-3.38, 2.24599, -80.55)]),
    (0, [(-3.38, 2.18705, -81.15), (-3.24354, 1.09949, -81.15), (-3.24354, 1.09949, -84.05), (-3.38, 2.18705, -84.05)]),
    (0, [(-3.46, -2.87, -76.03), (-3.2, -3.45, -76.03), (-3.2, -3.45, -76.97), (-3.46, -2.87, -76.97)]),
    (1, [(-4.218, -2.87, -74.79), (-3.75, -2.9, -74.13), (-3.85, -3.44, -74.13)]),
    (1, [(-2.682, -2.87, -76.0), (-3.5, -2.9, -77.05), (-3.5, -3.44, -77.05)]),
    (1, [(-4.218, -2.87, -78.29), (-3.52, -2.9, -77.65), (-3.56, -3.44, -77.65)]),
]), (1, [
    (0, [(3.38, 2.19509, -74.15), (3.28636, 1.23292, -74.15), (3.28636, 1.23292, -77.05), (3.38, 2.19509, -77.05)]),
    (0, [(3.38, 2.18167, -77.65), (3.37393, 1.17319, -77.65), (3.37393, 1.17319, -80.55), (3.38, 2.18167, -80.55)]),
    (0, [(3.38, 2.20718, -81.15), (3.24354, 1.12643, -81.15), (3.24354, 1.12643, -84.05), (3.38, 2.20718, -84.05)]),
    (0, [(3.46, -2.87, -76.03), (3.2, -3.45, -76.03), (3.2, -3.45, -76.97), (3.46, -2.87, -76.97)]),
    (1, [(4.218, -2.87, -74.79), (3.75, -2.9, -74.13), (3.85, -3.44, -74.13)]),
    (1, [(2.682, -2.87, -76.0), (3.5, -2.9, -77.05), (3.5, -3.44, -77.05)]),
    (1, [(4.218, -2.87, -78.29), (3.52, -2.9, -77.65), (3.56, -3.44, -77.65)]),
])):
    for n, (kind, corners) in enumerate(rows):
        SHEETS.append({'side': side, 'kind': kind, 'corners': corners, 'high': kind == 0 and corners[0][1] > 0.5, 'n': n})

# ---- each sheet's place in the map (texels, y up): the six runs of strands two abreast, the nets and fans in a row above
for s in SHEETS:
    col = 0 if s['side'] < 0 else 1
    if s['high']:
        s['cell'] = (col * 2048, s['n'] * 512, 2048, 512)
    else:
        s['cell'] = ((col * 4 + s['n'] - 3) * 512, 1536, 512, 512)


def to_map(s, pu, pv):
    """A point of the sheet (pu along, pv up, both 0..1) in texels of the map."""
    x0, y0, w, h = s['cell']
    gx, gy = HIGH_GUTTER if s['high'] else (GUTTER, GUTTER)
    return x0 + gx + np.clip(pu, 0.0, 1.0) * (w - 2 * gx), y0 + gy + np.clip(pv, 0.0, 1.0) * (h - 2 * gy)


# ---- the seed's chance (the hash and soft noise of the hall's air as the pictures' renderer gives them, so the webs fall
# where they fell)
_CHANCE = np.load(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'cobweb_drapes_seed_chance.npz'))
_GRID = _CHANCE['grid'].astype(np.float64) / 65535.0
_GX0, _GY0 = (int(q) for q in _CHANCE['origin'])
_AT = {(round(float(x), 6), round(float(y), 6)): float(v) / 65535.0 for (x, y), v in zip(_CHANCE['points'], _CHANCE['values'])}


def g_hash(px, py):
    """The air's hash at a point. Read from the table (see read_seed_chance.mjs): the page's hash hangs on the graphics chip's
    own sine, and the webs are hung where the renderer of the judged pictures put them. A point the table lacks is refused."""
    px, py = np.broadcast_arrays(np.asarray(px, dtype=np.float64), np.asarray(py, dtype=np.float64))
    if px.ndim == 0 and (float(px) != math.floor(float(px)) or float(py) != math.floor(float(py))):
        return np.float64(_AT[(round(float(px), 6), round(float(py), 6))])
    ix, iy = np.floor(px).astype(np.int64), np.floor(py).astype(np.int64)
    if np.any(ix != px) or np.any(iy != py):
        raise ValueError('g_hash: a point that is neither whole nor in the table')
    gx, gy = ix - _GX0, iy - _GY0
    if gx.min() < 0 or gy.min() < 0 or gx.max() >= _GRID.shape[1] or gy.max() >= _GRID.shape[0]:
        raise ValueError(f'g_hash: outside the table: x {ix.min()}..{ix.max()}, y {iy.min()}..{iy.max()}')
    return _GRID[gy, gx]


def g_noise(px, py):
    px = np.asarray(px, dtype=np.float64)
    py = np.asarray(py, dtype=np.float64)
    px, py = np.broadcast_arrays(px, py)
    ix, iy = np.floor(px), np.floor(py)
    fx, fy = px - ix, py - iy
    fx = fx * fx * (3.0 - 2.0 * fx)
    fy = fy * fy * (3.0 - 2.0 * fy)
    a = g_hash(ix, iy) * (1 - fx) + g_hash(ix + 1, iy) * fx
    b = g_hash(ix, iy + 1) * (1 - fx) + g_hash(ix + 1, iy + 1) * fx
    return a * (1 - fy) + b * fy


def g_fbm(px, py):
    px = np.asarray(px, dtype=np.float64)
    py = np.asarray(py, dtype=np.float64)
    return 0.55 * g_noise(px, py) + 0.3 * g_noise(px * 2.1 + 3.7, py * 2.1 + 3.7) + 0.15 * g_noise(px * 4.3 + 9.1, py * 4.3 + 9.1)


def sstep(e0, e1, x):
    t = np.clip((np.asarray(x, dtype=np.float64) - e0) / (e1 - e0), 0.0, 1.0)
    return t * t * (3.0 - 2.0 * t)


def sheet_seed(s):
    zs = [c[2] for c in s['corners']]
    return math.floor(0.5 * (min(zs) + max(zs)) * 0.31) + (17.0 if s['side'] > 0 else 0.0)


# ---- the made faces: strips of four-cornered faces, each corner with its place in the map and its strength
STRIPS = []  # (x texels [n, m], y texels [n, m], strength [n, m], film: True for the dusty film, False for a thread)


def add_strip(x, y, strength, film=False):
    if float(np.max(strength)) <= 0.0:
        return
    STRIPS.append((np.asarray(x, dtype=np.float64), np.asarray(y, dtype=np.float64), np.asarray(strength, dtype=np.float64), film))


def whole(u, v, seed):
    """Whole lengths gone, the web thin in patches: one measure for every thread and the film of a run."""
    return (sstep(0.28, 0.6, g_fbm(u * 6.0 + seed, v * 4.0) + 0.2)
            * sstep(0.2, 0.42, g_noise(u * 2.3 + seed * 1.7, seed)) * (0.6 + 0.4 * float(g_hash(seed, 7.0))))


def make_run(s):
    """Strands hung from end to end, each with its own sag; short filaments between them; a dusty film."""
    seed = sheet_seed(s)
    n = 1100 if s['high'] else 420
    u = np.linspace(0.0, 1.0, n)
    sag = 4.0 * u * (1.0 - u)
    # a strand: core and halo (see Widths)
    if s['high']:
        # the light of the formula's strand: a core of 0.7 over 1.5 pixels and a halo of 0.1 over 6, where a pixel is 0.005
        strand = 0.005 * math.sqrt(2.0 * math.pi) * (0.7 * 1.5 + 0.1 * 6.0)
        seen = 1.0 + (0.1 * 6.0) / (0.7 * 1.5)  # the page reads the thread twice: once for the core, 0.571 times for the halo
        core, core_amp, halo, halo_amp = 0.005, strand / seen / (0.005 * math.sqrt(2.0 * math.pi)) / THREAD_FULL, 0.02, 0.0
    else:
        core, core_amp, halo, halo_amp = 0.014 * LOW_WIDE, 0.7, 0.05 * LOW_WIDE, 0.1
    o_core = core * np.array([-3.0, -2.0, -1.2, -0.6, 0.0, 0.6, 1.2, 2.0, 3.0])
    o_halo = halo * np.array([-3.0, -2.0, -1.0, 0.0, 1.0, 2.0, 3.0])
    for j in range(9):
        fj = j / 8.0
        h = float(g_hash(fj * 13.0, seed))
        vj = (0.04 + 0.1 * fj + (0.1 + 0.5 * fj) * sag * (0.75 + 0.5 * h) + 0.012 * np.sin(u * 31.0 + h * 40.0)
              + 0.035 * sag * np.sin(u * 6.3 + h * 20.0) + 0.02 * np.sin(u * 13.0 + h * 9.0 + seed))
        broken = sstep(0.3, 0.55, g_noise(u * 9.0 + h * 50.0, fj * 7.0 + seed)) * (0.45 + 0.55 * h)
        for offs, sigma, amp in ((o_core, core, core_amp), (o_halo, halo, halo_amp)):
            vv = vj[:, None] + offs[None, :]
            uu = np.repeat(u[:, None], len(offs), axis=1)
            inside = ((vv >= 0.0) & (vv <= 1.0)).astype(np.float64)
            st = amp * np.exp(-0.5 * (offs[None, :] / sigma) ** 2) * broken[:, None] * whole(uu, vv, seed) * inside
            st[:, 0] = 0.0
            st[:, -1] = 0.0
            x, y = to_map(s, uu, 1.0 - vv)
            add_strip(x, y, st)
    # the short filaments between the strands. From anywhere the eye comes they stand closer than the picture can part
    # (90 to a run), so each is made as the faint band it is seen as, one ninetieth of the run wide, and goes with the film
    for cell in range(90):
        if float(g_hash(float(cell), seed + 3.0)) < 0.62:
            continue
        uc = np.array([cell, cell + 0.5, cell + 1.0]) / 90.0
        sg = 4.0 * uc * (1.0 - uc)
        top = 0.04 + 0.1 * sg
        low = 0.14 + 0.6 * sg * float(g_hash(float(cell), seed + 5.0))
        if float(np.max(low - top)) <= 0.0:
            continue
        t = np.linspace(0.0, 1.0, 40)
        vv = top[:, None] + np.maximum(low - top, 0.0)[:, None] * t[None, :]
        uu = np.repeat(uc[:, None], len(t), axis=1)
        st = 0.22 * (1.0 - sstep(low[:, None] - 0.08, low[:, None], vv)) * whole(uu, vv, seed)
        x, y = to_map(s, uu, 1.0 - vv)
        add_strip(x, y, st, film=True)
    # the dusty film hung between the strands
    nu, nv = (420, 110) if s['high'] else (130, 110)
    uu, vv = np.meshgrid(np.linspace(0.0, 1.0, nu), np.linspace(0.0, 1.0, nv), indexing='ij')
    sg = 4.0 * uu * (1.0 - uu)
    top = 0.04 + 0.1 * sg
    st = (0.34 * sstep(0.3, 0.62, g_fbm(uu * 19.0 + seed, vv * 15.0) + 0.12) * sstep(top, top + 0.09, vv)
          * (1.0 - sstep(0.08 + 0.3 * sg, 0.14 + 0.58 * sg, vv)) * g_fbm(uu * 11.0 + seed, vv * 7.0) * whole(uu, vv, seed))
    x, y = to_map(s, uu, 1.0 - vv)
    add_strip(x, y, st, film=True)


def fan_sp0(sp, r, seed):
    """Where across the fan (0..1 between its two long edges) the thread numbered sp lies at the distance r from the corner."""
    sp0 = np.array(sp, dtype=np.float64) * np.ones_like(r)
    for _ in range(40):
        sp0 = sp - 0.09 * r * r - 0.07 * r * np.sin(r * 6.5 + seed * 1.3 + sp0 * 4.0)
    return sp0


def fan_hold(sp, r, seed):
    torn = sstep(0.36, 0.66, g_fbm(sp * 5.0 + seed, r * 6.0) + 0.14) * (0.65 + 0.35 * float(g_hash(seed, 11.0)))
    hold = (sstep(0.06, 0.22, r) * (1.0 - sstep(0.62, 0.96, r + 0.25 * g_noise(sp * 9.0, seed)))
            * sstep(0.0, 0.14, sp) * sstep(1.0, 0.86, sp))
    return torn * hold


def make_fan(s):
    """A torn fan of threads from a corner, a few sagging arcs across it, fading out before any edge."""
    seed = sheet_seed(s)
    r = np.linspace(0.03, 1.0, 320)
    offs = np.array([-0.016, -0.006, 0.0, 0.006, 0.016]) * 2.6 * LOW_WIDE
    wgt = np.array([0.0, 1.0, 1.0, 1.0, 0.0])
    for k in range(1, 15):
        if float(g_hash(float(k), seed)) < 0.3:
            continue
        sp = k / 15.0
        sp0 = fan_sp0(sp, r, seed)
        ok = ((sp0 > 0.0) & (sp0 < 1.0)).astype(np.float64)
        st = 0.6 * fan_hold(np.full_like(r, sp), r, seed) * ok
        yy = 0.5 + (np.clip(sp0, 0.0, 1.0) - 0.5) * r
        x, y = to_map(s, np.repeat(r[:, None], 5, axis=1), yy[:, None] + offs[None, :] * np.maximum(r[:, None], 0.25))
        add_strip(x, y, st[:, None] * wgt[None, :])
    o_arc = np.array([-0.009, -0.003, 0.0, 0.003, 0.009]) * 2.6 * LOW_WIDE
    for q in range(0, 20):
        for sector in range(15):
            if float(g_hash(float(q), sector + seed)) < 0.45:
                continue
            sp = np.linspace(sector / 15.0, (sector + 1) / 15.0, 22)
            rr = (q + 0.5 - 0.5 * np.sin(sp * 9.0 + seed)) / (17.0 * (1.0 + 0.2 * np.abs(np.sin(sp * 15.0 * math.pi))))
            ok = ((rr > 0.03) & (rr < 1.0)).astype(np.float64)
            rr = np.clip(rr, 0.03, 1.0)
            sp0 = fan_sp0(sp, rr, seed)
            ok = ok * ((sp0 > 0.0) & (sp0 < 1.0)).astype(np.float64)
            st = 0.42 * fan_hold(sp, rr, seed) * ok
            ru = rr[:, None] + o_arc[None, :]
            yy = 0.5 + (np.clip(sp0, 0.0, 1.0)[:, None] - 0.5) * ru
            x, y = to_map(s, ru, yy)
            add_strip(x, y, st[:, None] * wgt[None, :])
    # the thin film in the fan
    rr, s0 = np.meshgrid(np.linspace(0.03, 1.0, 130), np.linspace(0.0, 1.0, 70), indexing='ij')
    sp = np.clip(s0 + 0.07 * rr * np.sin(rr * 6.5 + seed * 1.3 + s0 * 4.0) + 0.09 * rr * rr, 0.0, 1.0)
    st = 0.18 * g_fbm(sp * 7.0 + seed, rr * 9.0) * fan_hold(sp, rr, seed)
    x, y = to_map(s, rr, 0.5 + (s0 - 0.5) * rr)
    add_strip(x, y, st, film=True)


for s in SHEETS:
    (make_run if s['kind'] == 0 else make_fan)(s)

# ---- the threads as one Blender mesh laid out flat (1 Blender unit = 1024 texels), each strip a hair above the last
UNIT = 1024.0
vx, vy, vz, vs, vf, loops = [], [], [], [], [], []
base = 0
for k, (x, y, st, film) in enumerate(STRIPS):
    n, m = x.shape
    vx.append(x.ravel() / UNIT)
    vy.append(y.ravel() / UNIT)
    vz.append(np.full(n * m, 1e-5 * (k + 1)))
    vs.append(np.zeros(n * m) if film else st.ravel())
    vf.append(st.ravel() / FILM_FULL if film else np.zeros(n * m))
    i, j = np.meshgrid(np.arange(n - 1), np.arange(m - 1), indexing='ij')
    a = (base + i * m + j).ravel()
    loops.append(np.stack([a, a + m, a + m + 1, a + 1], axis=1).ravel())
    base += n * m
vx, vy, vz, vs, vf, loops = (np.concatenate(q) for q in (vx, vy, vz, vs, vf, loops))
faces = len(loops) // 4
threads = bpy.data.meshes.new('cobweb_drapes_threads')
threads.vertices.add(len(vx))
threads.vertices.foreach_set('co', np.stack([vx, vy, vz], axis=1).ravel())
threads.loops.add(len(loops))
threads.loops.foreach_set('vertex_index', loops)
threads.polygons.add(faces)
threads.polygons.foreach_set('loop_start', np.arange(faces) * 4)
try:
    threads.polygons.foreach_set('loop_total', np.full(faces, 4))
except Exception:
    pass  # newer Blender reads a face's corner count from the starts alone
threads.update()
threads.attributes.new('strength', 'FLOAT', 'POINT').data.foreach_set('value', vs)
threads.attributes.new('film', 'FLOAT', 'POINT').data.foreach_set('value', vf)
print(f'DRAPES threads: {len(STRIPS)} strips, {len(vx)} corners, {faces} faces')

scene = bpy.context.scene
for o in list(scene.objects):
    bpy.data.objects.remove(o, do_unlink=True)
mat = bpy.data.materials.new('cobweb_drapes_thread_glow')
mat.use_nodes = True
nt = mat.node_tree
nt.nodes.clear()
attr = nt.nodes.new('ShaderNodeAttribute')
attr.attribute_name = 'strength'
attr_film = nt.nodes.new('ShaderNodeAttribute')
attr_film.attribute_name = 'film'
both = nt.nodes.new('ShaderNodeCombineColor')  # red: thread, green: film; the two are told apart again after the bake
both.inputs[2].default_value = 0.0
emit = nt.nodes.new('ShaderNodeEmission')
emit.inputs['Strength'].default_value = 1.0
clear = nt.nodes.new('ShaderNodeBsdfTransparent')
add = nt.nodes.new('ShaderNodeAddShader')
out = nt.nodes.new('ShaderNodeOutputMaterial')
nt.links.new(attr.outputs['Fac'], both.inputs[0])
nt.links.new(attr_film.outputs['Fac'], both.inputs[1])
nt.links.new(both.outputs[0], emit.inputs['Color'])
nt.links.new(emit.outputs['Emission'], add.inputs[0])
nt.links.new(clear.outputs['BSDF'], add.inputs[1])
nt.links.new(add.outputs['Shader'], out.inputs['Surface'])
threads.materials.append(mat)
tob = bpy.data.objects.new('cobweb_drapes_threads', threads)
scene.collection.objects.link(tob)

cam = bpy.data.cameras.new('over_the_sheets')
cam.type = 'ORTHO'
cam.ortho_scale = W / UNIT
cam.clip_start, cam.clip_end = 0.1, 20.0
cob = bpy.data.objects.new('over_the_sheets', cam)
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
scene.cycles.transparent_max_bounces = 512
scene.cycles.filter_width = 1.2
scene.cycles.seed = 7
scene.render.resolution_x, scene.render.resolution_y, scene.render.resolution_percentage = W, H, 100
scene.render.film_transparent = False
scene.render.image_settings.file_format = 'OPEN_EXR'
scene.render.image_settings.color_mode = 'RGB'
scene.render.image_settings.color_depth = '32'
scene.render.image_settings.exr_codec = 'ZIP'
os.makedirs(SCRATCH, exist_ok=True)
exr = os.path.join(SCRATCH, 'cobweb_drapes_bake.exr')
scene.render.filepath = exr
bpy.ops.render.render(write_still=True)

baked = bpy.data.images.load(exr)
ch = baked.channels
px = np.empty(W * H * ch, dtype=np.float32)
baked.pixels.foreach_get(px)
both_px = px.reshape(H, W, ch)
bpy.data.images.remove(baked)
os.remove(exr)
# nothing may lie in the gutters
keep = np.zeros((H, W), dtype=bool)
for s in SHEETS:
    x0, y0, w, h = s['cell']
    keep[y0 + 4:y0 + h - 4, x0 + 4:x0 + w - 4] = True


def smaller(a, k):
    """The mean of every k x k texels."""
    return a.reshape(H // k, k, W // k, k).mean(axis=(1, 3))


def save(name, rgba):
    h, w = rgba.shape[:2]
    img = bpy.data.images.new(name, w, h, alpha=True, float_buffer=False)
    img.alpha_mode = 'STRAIGHT'
    img.colorspace_settings.name = 'Non-Color'  # the numbers are written as they stand
    img.pixels.foreach_set(rgba.astype(np.float32).ravel())
    img.file_format = 'PNG'
    img.filepath_raw = os.path.join(OUT, 'maps', name + '.png')
    img.save()


os.makedirs(os.path.join(OUT, 'maps'), exist_ok=True)
amount = smaller(np.where(keep, np.clip(both_px[:, :, 0], 0.0, 1.0), 0.0), 2)
rgba = np.empty(amount.shape + (4,), dtype=np.float32)
rgba[:, :, 0], rgba[:, :, 1], rgba[:, :, 2] = THREAD_RGB
rgba[:, :, 3] = amount
save('cobweb_drapes_albedo', rgba)
film = smaller(np.where(keep, np.clip(both_px[:, :, 1], 0.0, 1.0), 0.0), 2)
save('cobweb_drapes_film', np.stack([film, film, film, np.ones_like(film)], axis=2))
lit = amount > 1.0 / 255.0
print(f'DRAPES thread map: {W // 2}x{H // 2}, texels with thread {int(lit.sum())} ({100.0 * lit.mean():.2f}%), greatest {float(amount.max()):.3f}, mean of all {float(amount.mean()):.4f}')
print(f'DRAPES film map: {W // 2}x{H // 2}, greatest {float(film.max()):.3f} of FILM_FULL {FILM_FULL}, mean of all {float(film.mean()):.4f}')
print(f'DRAPES high sheet: {(512 - 2 * HIGH_GUTTER[1]) / H:.6f} of the map\'s height, {(2048 - 2 * HIGH_GUTTER[0]) / W:.6f} of its width')

# ---- the model: the sheets themselves, in the world's metres, with their UVs into the map
verts, tris, uvs = [], [], []
for s in SHEETS:
    b = len(verts)
    for c in s['corners']:
        verts.append((c[0], -c[2], c[1]))  # glTF (x, y up, z) is Blender (x, -z, y)
    if s['kind'] == 0:
        own = [(0.0, 1.0), (0.0, 0.0), (1.0, 0.0), (1.0, 1.0)]
        tris += [(b, b + 1, b + 2), (b, b + 2, b + 3)]
    else:
        own = [(0.0, 0.5), (1.0, 0.0), (1.0, 1.0)]
        tris += [(b, b + 1, b + 2)]
    for pu, pv in own:
        x, y = to_map(s, np.float64(pu), np.float64(pv))
        uvs.append((float(x) / W, float(y) / H))
model = bpy.data.meshes.new('cobweb_drapes')
model.from_pydata(verts, [], tris)
layer = model.uv_layers.new(name='UVMap')
for loop in model.loops:
    layer.data[loop.index].uv = uvs[loop.vertex_index]
model.update()
mob = bpy.data.objects.new('cobweb_drapes', model)
scene.collection.objects.link(mob)
for o in scene.objects:
    o.select_set(o is mob)
bpy.context.view_layer.objects.active = mob
bpy.ops.export_scene.gltf(
    filepath=os.path.join(OUT, 'cobweb_drapes.glb'), export_format='GLB', use_selection=True, export_yup=True,
    export_apply=True, export_normals=False, export_tangents=False, export_materials='NONE', export_animations=False,
    export_cameras=False, export_lights=False, export_extras=False,
)
print(f'DRAPES model: {len(SHEETS)} sheets, {len(verts)} corners, {len(tris)} triangles -> {OUT}')
