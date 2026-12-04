# Side Treasury (layout area "4a"): arched doorway, chests, gilded vessels and urns, offering table, wall sconce.
# Run: blender -b --python pipeline/blender/pillars_treasury/build_treasury.py -- [atlas px, default 2048] [AO samples]
import bpy, sys, os, math
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ptlib import *  # noqa

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
S = int(argv[0]) if argv else 2048
k = S / 2048.0
P = lambda v: int(round(v * k))
bpy.ops.wm.read_factory_settings(use_empty=True)
A = Atlas(S)
WOOD = np.array((0.44, 0.33, 0.22))                                        # round 2: weathered, greyer boards that take the light
GOLD = np.array((0.95, 0.74, 0.28))                                        # round 2: brighter leaf; the room's one fire is orange

# ------------------------------------------------------------------ painters

def bronze_fill(alb, hgt, rgh, met, m, seed, lift=0.003):
    h, w = hgt.shape
    n = fbm(h, w, 40, 40, seed, 4)
    c = BRONZE * (0.75 + 0.5 * n)[..., None]; v = sstep(0.62, 0.72, fbm(h, w, 24, 24, seed + 1, 4))
    c = c * (1 - v[..., None]) + VERD * v[..., None]
    alb[m] = c[m]; hgt[m] += lift; rgh[m] = (0.48 + 0.4 * v)[m]; met[m] = (0.35 * (1 - v))[m]


def paint_wood(views, seed, mx, my, straps, rim=True, lock=False):
    alb, hgt, rgh, met = views; h, w = hgt.shape; px, py = w / mx, h / my
    Y, X = np.meshgrid((np.arange(h) + 0.5) / py, (np.arange(w) + 0.5) / px, indexing='ij')
    rng = np.random.default_rng(seed)
    grain = fbm(h, w, max(4, int(my * 60)), max(2, int(mx * 4)), seed, 4)
    pl = np.floor(Y / 0.085); tint = 0.8 + 0.4 * rng.random(int(pl.max()) + 2)[pl.astype(int)]
    alb[:] = WOOD * (tint * (0.7 + 0.6 * grain))[..., None]
    gap = (Y / 0.085 - pl) < 0.06
    alb[gap] *= 0.35; hgt[:] = (grain - 0.5) * 0.002; hgt[gap] -= 0.004
    rgh[:] = 0.78; met[:] = 0
    cracks(alb, hgt, seed + 3, 5, 200 * k, 0.004)
    m = np.zeros((h, w), bool)
    for sx in straps:
        m |= np.abs(X - sx * mx) < 0.028
    if rim:
        m |= (Y < 0.03) | (Y > my - 0.03)
    if lock:
        m |= (np.abs(X - mx / 2) < 0.05) & (Y > my - 0.14)
    bronze_fill(alb, hgt, rgh, met, m, seed + 5)
    for sx in straps:                                                      # rivets
        for yy in np.arange(0.05, my, 0.085):
            d = np.hypot(X - sx * mx, Y - yy) < 0.011
            hgt[d] += 0.003; alb[d] *= 1.25


def paint_gold(views, seed):
    alb, hgt, rgh, met = views; h, w = hgt.shape
    T = ((np.arange(h) + 0.5) / h)[:, None] * np.ones((1, w))
    n = fbm(h, w, 60, 60, seed, 3, True)
    alb[:] = GOLD * (0.78 + 0.4 * fbm(h, w, 6, 6, seed + 1, 4, True))[..., None]
    hgt[:] = (n - 0.5) * 0.0022                                            # hammered dimples
    for t in (0.18, 0.2, 0.62, 0.64, 0.86):
        e = np.abs(T - t) < 0.004; hgt[e] -= 0.0015; alb[e] *= 0.62
    tar = sstep(0.66, 0.78, fbm(h, w, 14, 14, seed + 2, 4, True))          # tarnish and dust
    alb[:] = alb * (1 - 0.5 * tar[..., None]) + (STONE * 0.55) * 0.5 * tar[..., None]
    rgh[:] = 0.30 + 0.45 * tar; met[:] = 0.3 * (1 - 0.6 * tar)                           # 0.3: the treasury has no room capture for metal to mirror


def paint_stone(views, seed, mx, my, course, block, dark=1.0, ncr=6):
    alb, hgt, rgh, met = views; h, w = hgt.shape; px, py = w / mx, h / my
    rng = np.random.default_rng(seed); alb[:] = STONE * dark; hgt[:] = 0
    y = 0.0; row = 0
    while y < my:
        y0, y1 = int(y * py), min(h, int((y + course) * py)); x = -rng.uniform(0, block) if row % 2 else 0.0
        while x < mx:
            x0, x1 = max(0, int(x * px)), min(w, int((x + block) * px))
            if x1 > x0:
                alb[y0:y1, x0:x1] = STONE * dark * rng.uniform(0.86, 1.04)
                hgt[y0:y1, x0:min(w, x0 + 2)] -= 0.005; hgt[y0:min(h, y0 + 2), x0:x1] -= 0.005
                alb[y0:y1, x0:min(w, x0 + 2)] *= 0.6; alb[y0:min(h, y0 + 2), x0:x1] *= 0.6
            x += block
        y += course; row += 1
    alb *= (0.8 + 0.4 * fbm(h, w, max(2, int(my * 8)), max(2, int(mx * 8)), seed + 1, 4))[..., None]
    hgt += (fbm(h, w, max(4, int(my * 60)), max(4, int(mx * 60)), seed + 2, 3) - 0.5) * 0.004   # chisel tooth
    rgh[:] = 0.88; met[:] = 0
    cracks(alb, hgt, seed + 3, ncr, 220 * k, 0.005)


def paint_table_top(views, seed):
    alb, hgt, rgh, met = views; h, w = hgt.shape
    paint_stone(views, seed, 1.0, 0.5, 9.0, 9.0, 1.05, 3)
    Y, X = np.meshgrid((np.arange(h) + 0.5) / h * 0.5, (np.arange(w) + 0.5) / w * 1.0, indexing='ij')
    e = (np.abs(np.abs(X - 0.5) - 0.44) < 0.008) | (np.abs(np.abs(Y - 0.25) - 0.2) < 0.008)
    hgt[e] -= 0.004; alb[e] *= 0.6
    for cx in (0.2, 0.5, 0.8):                                             # carved offering loaves and a spout channel
        r = np.hypot(X - cx, Y - 0.25); d = r < 0.09
        hgt[d] += 0.006 * np.sqrt(np.clip(1 - (r[d] / 0.09) ** 2, 0, 1)); ring = np.abs(r - 0.1) < 0.006; hgt[ring] -= 0.004; alb[ring] *= 0.6


def paint_bronze(views, seed):
    alb, hgt, rgh, met = views; h, w = hgt.shape
    bronze_fill(alb, hgt, rgh, met, np.ones((h, w), bool), seed, 0.0)
    hgt += (fbm(h, w, 50, 50, seed + 7, 3) - 0.5) * 0.002
    soot = sstep(0.55, 1.0, ((np.arange(h) + 0.5) / h))[:, None] * np.ones((1, w))
    alb *= (1 - 0.6 * soot)[..., None]


def carve(alb, hgt, m, depth=0.006, dark=0.58, tint=None):
    hgt[m] -= depth
    alb[m] = alb[m] * dark if tint is None else alb[m] * 0.4 + np.asarray(tint) * 0.6


def scorpion_mask(DX, DY, s):
    DY = -DY                                                               # claws up, tail curling below
    m = np.hypot(DX / (0.17 * s), DY / (0.34 * s)) < 1
    m |= (np.abs(np.hypot(DX - 0.24 * s, DY - 0.42 * s) - 0.24 * s) < 0.05 * s) & (DY > 0.36 * s)
    m |= np.hypot(DX - 0.48 * s, DY - 0.33 * s) < 0.075 * s
    for sg in (-1, 1):
        m |= (np.abs(np.hypot(DX - sg * 0.27 * s, DY + 0.36 * s) - 0.2 * s) < 0.045 * s) & (DY < -0.33 * s)
        m |= np.hypot((DX - sg * 0.47 * s) / (0.08 * s), (DY + 0.27 * s) / (0.14 * s)) < 1
        for j in range(4):
            m |= (np.abs(DY - (-0.2 + j * 0.13) * s) < 0.022 * s) & (sg * DX > 0.15 * s) & (sg * DX < 0.42 * s)
    return m


def paint_twall(views, seed):
    """Carved wall tile, 3.0 x 2.6 m: dado, four sunk panels with a scorpion and a sign each, cornice. One panel keeps its paint."""
    alb, hgt, rgh, met = views; h, w = hgt.shape; mx, my = 3.0, 2.6; px, py = w / mx, h / my
    paint_stone(views, seed, mx, my, 0.52, 1.5, 1.08, 5)
    Y, X = np.meshgrid((np.arange(h) + 0.5) / py, (np.arange(w) + 0.5) / px, indexing='ij')
    band = ((Y > 0.70) & (Y < 0.80)) | ((Y > 2.28) & (Y < 2.40))
    hgt[band] += 0.012; alb[band] *= 1.1
    under = ((Y > 0.66) & (Y <= 0.70)) | ((Y > 2.24) & (Y <= 2.28)); alb[under] *= 0.55
    field = (Y > 0.80) & (Y < 2.24)
    lu = (X / 0.75) % 1.0
    groove = field & ((lu < 0.02) | (lu > 0.98)); carve(alb, hgt, groove, 0.008, 0.5)
    inner = field & (np.abs(lu - 0.5) < 0.43) & (Y > 0.88) & (Y < 2.16)
    rim = field & ~inner & ~groove; hgt[rim] += 0.004
    wash = sstep(0.35, 0.62, fbm(h, w, 20, 24, seed + 5, 3))
    for i in range(4):
        cx = 0.375 + 0.75 * i; DX = X - cx
        if i == 1:
            pm = inner & (np.abs(DX) < 0.3) & (Y > 0.95) & (Y < 1.85)
            alb[pm] = (alb * (1 - 0.6 * wash[..., None]) + BLUE * 1.5 * 0.6 * wash[..., None])[pm]
        carve(alb, hgt, scorpion_mask(DX, Y - 1.36, 0.36) & inner, 0.006, 0.58, GOLD * 0.85 if i == 1 else None)
        if i % 2 == 0:
            m = star_mask(DX, Y - 1.98, 0.11)
        else:
            r = np.hypot(DX, Y - 1.99); m = (np.abs(r - 0.09) < 0.018) | ((np.abs(np.hypot(DX, Y - 1.93) - 0.14) < 0.016) & (Y < 1.90))
        carve(alb, hgt, m & inner)
    alb *= (0.9 + 0.2 * fbm(h, w, 8, 10, seed + 7, 3))[..., None]


def paint_tfloor(views, seed):
    """Flagstone tile, 3.0 x 2.5 m, sand in the joints and in drifts. Joints fall on the tile's own edge, so tiles meet on a joint."""
    alb, hgt, rgh, met = views; h, w = hgt.shape; mx, my = 3.0, 2.5; px, py = w / mx, h / my
    rng = np.random.default_rng(seed); joint = np.zeros((h, w)); alb[:] = STONE
    y = 0.0
    for d, ws in ((0.85, (1.1, 0.9, 1.0)), (0.80, (0.7, 1.2, 1.1)), (0.85, (1.0, 1.25, 0.75))):
        x = 0.0; y0, y1 = int(y * py), min(h, int((y + d) * py))
        for wd in ws:
            x0, x1 = int(x * px), min(w, int((x + wd) * px))
            alb[y0:y1, x0:x1] = STONE * rng.uniform(0.9, 1.08) * np.array((1, rng.uniform(0.97, 1.02), rng.uniform(0.92, 1.0)))
            joint[y0:y1, x0:x0 + 3] = 1; joint[y0:y0 + 3, x0:x1] = 1
            x += wd
        y += d
    alb *= (0.86 + 0.28 * fbm(h, w, 14, 16, seed + 1, 4))[..., None]
    hgt[:] = -0.010 * joint + (fbm(h, w, 60, 70, seed + 2, 2) - 0.5) * 0.002
    alb *= (1 - 0.5 * joint)[..., None]
    n = fbm(h, w, 6, 7, seed + 3, 5)
    sand = np.clip(sstep(0.50, 0.64, n) * 0.8 + joint * 0.55, 0, 1)
    scol = SAND * (0.88 + 0.24 * fbm(h, w, 40, 46, seed + 4, 3))[..., None]
    alb[:] = alb * (1 - sand[..., None]) + scol * sand[..., None]
    hgt += sand * 0.006
    rgh[:] = 0.8 + 0.15 * sand; met[:] = 0
    ys = rng.integers(1, h - 2, 260); xs = rng.integers(1, w - 2, 260)
    for yy, xx in zip(ys, xs):
        alb[yy:yy + 2, xx:xx + 2] *= rng.uniform(0.5, 0.8); hgt[yy:yy + 2, xx:xx + 2] += 0.005
    cracks(alb, hgt, seed + 5, 4, 260 * k, 0.006)


# atlas rooms (2048 base): the props in the top band, the room shell under it
paint_wood(A.region('chest_side', 0, 0, P(832), P(384), 1.0, 0.45), 51, 1.0, 0.45, (0.07, 0.36, 0.64, 0.93), True, True)
paint_wood(A.region('chest_lid', 0, P(384), P(832), P(384), 1.0, 0.6), 52, 1.0, 0.6, (0.07, 0.36, 0.64, 0.93), False)
paint_wood(A.region('chest_end', P(832), 0, P(448), P(384), 0.5, 0.45), 53, 0.5, 0.45, (0.08, 0.92), True)
paint_gold(A.region('gold', P(1280), 0, P(768), P(768), 0.9, 0.6), 61)
paint_stone(A.region('arch', P(1056), P(384), P(224), P(384), 1.2, 1.0), 71, 1.2, 1.0, 0.34, 0.6, 0.92)
paint_stone(A.region('plain', P(832), P(384), P(224), P(384), 0.8, 0.7), 91, 0.8, 0.7, 9.0, 9.0, 0.98, 5)
paint_twall(A.region('twall', 0, P(768), P(1152), P(1024), 3.0, 2.6), 101)
paint_tfloor(A.region('tfloor', P(1152), P(768), P(896), P(1024), 3.0, 2.5), 111)
paint_stone(A.region('tceil', 0, P(1792), P(768), P(256), 3.0, 2.5), 121, 3.0, 2.5, 1.25, 1.5, 0.55, 3)
_sv = A.region('tsand', P(768), P(1792), P(384), P(256), 2.0, 1.4)             # drifted sand for the heap under the vessels
_sh, _sw = _sv[1].shape
_sv[0][:] = SAND * (0.84 + 0.3 * fbm(_sh, _sw, 9, 14, 131, 4, True))[..., None]
_sv[1][:] = (fbm(_sh, _sw, 5, 8, 132, 3, True) - 0.5) * 0.02 + 0.004 * np.sin(np.arange(_sh)[:, None] * (2 * math.pi * 8 / _sh)) * np.ones((1, _sw))
_sv[2][:] = 0.93; _sv[3][:] = 0
paint_table_top(A.region('table', P(1152), P(1792), P(512), P(256), 1.0, 0.5), 81)
paint_bronze(A.region('bronze', P(1664), P(1792), P(384), P(256), 0.5, 0.5), 95)
rside, rlid, rend, rgold, rarch, rtab, rplain, rbr = (A.rects[n] for n in ('chest_side', 'chest_lid', 'chest_end', 'gold', 'arch', 'table', 'plain', 'bronze'))
rwall, rfloor, rceil, rsand = (A.rects[n] for n in ('twall', 'tfloor', 'tceil', 'tsand'))

b = Builder()
T4 = AREA['4a']

# ------------------------------------------------------------------ arched doorway (door opening from the layout)
door = T4['openings'][0]; dz = door['centre'][2]; dw = door['width']; dh = door['height']; fy = T4['floor_level']
rise = 0.25; Rr = ((dw / 2) ** 2 + rise ** 2) / (2 * rise); cyA = fy + dh + rise - Rr; half = math.asin((dw / 2) / Rr); thick = 0.27
for (xw, sd) in ((5.6, 1), (5.0, -1)):                                     # treasury face, then hall face
    xo = xw + 0.11 * sd
    for s in (-1, 1):                                                      # jambs
        b.box(((xw + xo) / 2, fy + dh / 2, dz + s * (dw / 2 + 0.14)), (0.11, dh, 0.28), rarch, mu=1.2, mv=1.0, so=0.1 + 0.2 * (s > 0), to=0.0, skip=('y-',))
        b.box(((xw + xo) / 2 + 0.015 * sd, fy + dh + 0.05, dz + s * (dw / 2 + 0.14)), (0.14, 0.10, 0.34), rplain, mu=0.8, mv=0.7)   # impost
    nv = 7
    for i in range(nv):                                                    # voussoirs, the keystone a little proud
        a0 = -half + 2 * half * i / nv + 0.006; a1 = -half + 2 * half * (i + 1) / nv - 0.006
        key = 0.03 if i == nv // 2 else 0.0; c8 = []
        for j in range(8):
            x = (xo + key * sd) if j & 1 else xw; rr = (Rr + thick + key) if j & 2 else Rr + 0.10; a = a1 if j & 4 else a0
            c8.append((x, cyA + rr * math.cos(a), dz + rr * math.sin(a)))
        b.hexa(c8, rarch, mu=1.2, mv=1.0, so=0.08 * i, to=0.1 * (i % 3))
    # the field between the door head and the arch: a plain slab
    b.box((xw + 0.02 * sd, fy + dh + 0.07, dz), (0.04, 0.34, dw), rplain, mu=0.8, mv=0.7, skip=('y-',))

# ------------------------------------------------------------------ chests (4 layout solids + 3 support chests of the stand-in spec)
chests = [(s['centre'], s['size'], 0.0, 'Open chest' in s['name']) for s in T4['solids'] if s['name'].lower().startswith(('chest', 'open chest'))]
chests += [((10.85, -3.275, -39.962), (0.54, 0.45, 1.04), 0.0, False), ((10.65, -3.275, -41.35), (0.5, 0.45, 0.86), 8.0, False),
           ((10.95, -3.275, -38.65), (0.5, 0.45, 0.82), -6.0, False)]
for ci, (c, sz, turn, hero) in enumerate(chests):
    M = rot_y(turn, c); sx, sy, szz = sz; hx, hz = sx / 2, szz / 2
    bh = sy * 0.72; y0 = -sy / 2; y1 = y0 + bh
    fu = min(1.0, szz / 1.0)
    side_uv = [R(rside, 0.5 - fu / 2, 0), R(rside, 0.5 + fu / 2, 0), R(rside, 0.5 + fu / 2, bh / 0.45 * 0 + 0.72), R(rside, 0.5 - fu / 2, 0.72)]
    end_uv = [R(rend, 0, 0), R(rend, 1, 0), R(rend, 1, 0.72), R(rend, 0, 0.72)]
    for sg in (-1, 1):
        b.face([(sg * hx, y0, -hz), (sg * hx, y0, hz), (sg * hx, y1, hz), (sg * hx, y1, -hz)], side_uv, (sg, 0, 0), M)
        b.face([(-hx, y0, sg * hz), (hx, y0, sg * hz), (hx, y1, sg * hz), (-hx, y1, sg * hz)], end_uv, (0, 0, sg), M)
    if hero:                                                               # open box: inner walls, rim and a floor under the cloth
        t = 0.03; yf = y0 + bh * 0.35
        for sg in (-1, 1):
            b.face([(sg * (hx - t), yf, -hz + t), (sg * (hx - t), yf, hz - t), (sg * (hx - t), y1, hz - t), (sg * (hx - t), y1, -hz + t)], side_uv, (-sg, 0, 0), M)
            b.face([(-hx + t, yf, sg * (hz - t)), (hx - t, yf, sg * (hz - t)), (hx - t, y1, sg * (hz - t)), (-hx + t, y1, sg * (hz - t))], end_uv, (0, 0, -sg), M)
            b.face([(sg * hx, y1, -hz), (sg * hx, y1, hz), (sg * (hx - t), y1, hz - t), (sg * (hx - t), y1, -hz + t)], [R(rlid, 0, 0), R(rlid, 1, 0), R(rlid, 1, 0.05), R(rlid, 0, 0.05)], (0, 1, 0), M)
            b.face([(-hx, y1, sg * hz), (hx, y1, sg * hz), (hx - t, y1, sg * (hz - t)), (-hx + t, y1, sg * (hz - t))], [R(rlid, 0, 0), R(rlid, 0.5, 0), R(rlid, 0.5, 0.05), R(rlid, 0, 0.05)], (0, 1, 0), M)
        b.face([(-hx + t, yf, -hz + t), (hx - t, yf, -hz + t), (hx - t, yf, hz - t), (-hx + t, yf, hz - t)], [R(rend, 0.2, 0.2), R(rend, 0.8, 0.2), R(rend, 0.8, 0.8), R(rend, 0.2, 0.8)], (0, 1, 0), M)
        continue
    ns = 8; lh = sy - bh; arc = []
    for i in range(ns + 1):
        a = math.pi * i / ns; arc.append((-(hx + 0.008) * math.cos(a), y1 + lh * math.sin(a) ** 0.8))
    for i in range(ns):
        (xa, ya), (xb, yb) = arc[i], arc[i + 1]
        b.face([(xa, ya, -hz - 0.008), (xa, ya, hz + 0.008), (xb, yb, hz + 0.008), (xb, yb, -hz - 0.008)],
               [R(rlid, 0.5 - fu / 2, i / ns), R(rlid, 0.5 + fu / 2, i / ns), R(rlid, 0.5 + fu / 2, (i + 1) / ns), R(rlid, 0.5 - fu / 2, (i + 1) / ns)],
               (xa + xb, 1.0, 0), M)
    for sg in (-1, 1):                                                     # lid ends
        b.face([(x, y, sg * (hz + 0.008)) for x, y in arc], [R(rend, 0.5 + x / sx, 0.72 + 0.28 * (y - y1) / lh) for x, y in arc], (0, 0, sg), M)
    b.face([(-hx - 0.008, y1, -hz - 0.008), (hx + 0.008, y1, -hz - 0.008), (hx + 0.008, y1, hz + 0.008), (-hx - 0.008, y1, hz + 0.008)],
           [R(rend, 0, 0), R(rend, 1, 0), R(rend, 1, 0.1), R(rend, 0, 0.1)], (0, -1, 0), M)

# ------------------------------------------------------------------ gilded vessels and urns on the sand heap
BOWL = [(0, 0), (0.08, 0), (0.17, 0.05), (0.21, 0.11), (0.215, 0.115), (0.205, 0.11), (0.165, 0.057), (0.07, 0.02), (0, 0.018)]
EWER = [(0, 0), (0.05, 0), (0.055, 0.02), (0.03, 0.05), (0.10, 0.14), (0.12, 0.22), (0.09, 0.30), (0.035, 0.40), (0.03, 0.50), (0.06, 0.56), (0.052, 0.558), (0.022, 0.50), (0, 0.49)]
GOBLET = [(0, 0), (0.06, 0), (0.02, 0.03), (0.018, 0.10), (0.07, 0.16), (0.08, 0.24), (0.074, 0.24), (0.06, 0.17), (0, 0.135)]
URN = [(0, 0), (0.09, 0), (0.10, 0.02), (0.16, 0.14), (0.18, 0.26), (0.14, 0.38), (0.08, 0.44), (0.10, 0.47), (0.10, 0.49), (0.04, 0.52), (0.02, 0.56), (0.035, 0.585), (0, 0.61)]
DISH = [(0, 0), (0.10, 0), (0.24, 0.035), (0.245, 0.04), (0.235, 0.038), (0.10, 0.012), (0, 0.012)]
heap = solid('4a', 'Gold vessels in a heap on drifted sand (about 12)'); hx0, hy0, hz0 = heap['centre']; top = hy0 + heap['size'][1] / 2
items = [(BOWL, -0.35, 0.02, 0.25, 0, 0, 1.0), (BOWL, 0.10, -0.06, 0.42, 14, 0, 1.15), (BOWL, 0.45, -0.10, -0.30, -10, 1, 0.9),
         (EWER, -0.05, 0.04, -0.35, 0, 0, 1.0), (EWER, 0.30, -0.05, 0.05, 78, 2, 0.95), (EWER, -0.60, -0.05, -0.20, 0, 0, 0.8),
         (GOBLET, 0.62, -0.10, 0.30, 0, 0, 1.0), (GOBLET, 0.15, -0.04, -0.15, 84, 0, 1.0), (URN, -0.62, -0.06, 0.40, 0, 0, 1.0),
         (URN, 0.70, -0.14, -0.42, 6, 2, 0.85), (DISH, -0.25, 0.0, -0.05, 9, 0, 1.0), (DISH, 0.40, -0.12, 0.45, -6, 2, 0.8)]
# the drift itself: a low mound on the layout solid's footprint, squeezed so it stops short of the wall
MOUND = [(1.4, 0.0), (1.2, 0.10), (0.95, 0.24), (0.7, 0.34), (0.45, 0.40), (0.2, 0.415), (0.0, 0.42)]
b.lathe(MOUND, rsand, trans(hx0, fy, hz0) @ np.diag([1.0, 1.0, 0.6, 1.0]), segs=28)
for n, (prof, ox, oy, oz, tilt, ax, sc) in enumerate(items):
    M = trans(hx0 + ox, top + oy + (0.07 if tilt > 45 else 0.0), hz0 + oz) @ rot_y(47.0 * n) @ rot_axis(ax, tilt)
    b.lathe([(r * sc, y * sc) for r, y in prof], rgold, M, segs=24)

# ------------------------------------------------------------------ offering table (place CHOSEN: against the back wall, off the walker's path)
tx, tz = 11.3, -40.62
b.box((tx, -2.79, tz), (0.5, 0.08, 0.66), rtab, mu=None, mv=None)
for s in (-1, 1):
    b.box((tx, -3.165, tz + s * 0.24), (0.42, 0.67, 0.08), rplain, mu=0.8, mv=0.7, skip=('y-',))
b.lathe([(r * 0.8, y * 0.8) for r, y in URN], rgold, trans(tx + 0.02, -2.75, tz - 0.15), segs=24)
b.lathe([(r * 0.7, y * 0.7) for r, y in BOWL], rgold, trans(tx - 0.03, -2.75, tz + 0.16), segs=24)

# ------------------------------------------------------------------ wall sconce: stone corbel, bronze arm and bowl under the stand-in's flame
bx, by, bz = 5.95, -2.1, -38.6; fxp, fyp = 6.02, -1.72           # src/world/treasury/spec.ts TREASURY_SCONCE
b.box((5.615, -1.95, bz), (0.03, 0.80, 0.46), rplain, mu=0.8, mv=0.7)                  # back plate
b.box((5.70, by - 0.02, bz), (0.20, 0.16, 0.24), rplain, mu=0.8, mv=0.7, so=0.3)      # corbel, two steps
b.box((5.66, by - 0.16, bz), (0.12, 0.12, 0.18), rplain, mu=0.8, mv=0.7, so=0.5)
b.box((5.88, by + 0.08, bz), (0.26, 0.035, 0.05), rbr, mu=0.5, mv=0.5)                # arm
b.lathe([(0, 0), (0.035, 0), (0.03, 0.03), (0.07, 0.07), (0.115, 0.13), (0.12, 0.135), (0.108, 0.13), (0.06, 0.075), (0, 0.06)],
        rbr, trans(fxp, by + 0.10, bz), segs=20)

# ------------------------------------------------------------------ room shell (bounds and door from the layout): carved walls, flagstones, rock ceiling
(x0, _y0, z0), (x1, cy1, z1) = T4['bounds']['min'], T4['bounds']['max']
xm, zm = (x0 + x1) / 2, (z0 + z1) / 2
Q = lambda r, s0, t0, s1, t1: [R(r, s0, t0), R(r, s1, t0), R(r, s1, t1), R(r, s0, t1)]
for i, (xa, xb) in enumerate(((x0, xm), (xm, x1))):
    for j, (za, zb) in enumerate(((z0, zm), (zm, z1))):
        first = (i == 0 and j == 1)                                        # the bare tile by the door carries the baked occlusion
        b.face([(xa, fy, za), (xb, fy, za), (xb, fy, zb), (xa, fy, zb)], Q(rfloor, 0, 0, 1, 1), (0, 1, 0), None, not first)
        b.face([(xa, cy1, za), (xb, cy1, za), (xb, cy1, zb), (xa, cy1, zb)], Q(rceil, 0, 0, 1, 1), (0, -1, 0), None, not first)
    # the long carved walls (z = z0, the one the walker reads, and z = z1)
    b.face([(xa, fy, z0), (xb, fy, z0), (xb, cy1, z0), (xa, cy1, z0)], Q(rwall, 0, 0, 1, 1), (0, 0, 1), None, i != 1)
    b.face([(xb, fy, z1), (xa, fy, z1), (xa, cy1, z1), (xb, cy1, z1)], Q(rwall, 0, 0, 1, 1), (0, 0, -1), None, True)
fz = (zm - z0) / 3.0
for j, (za, zb) in enumerate(((z0, zm), (zm, z1))):                         # back wall x = x1
    b.face([(x1, fy, za), (x1, fy, zb), (x1, cy1, zb), (x1, cy1, za)], Q(rwall, 0, 0, fz, 1), (-1, 0, 0), None, True)
da, db, dt = dz - dw / 2, dz + dw / 2, fy + dh                             # door wall x = x0, round the opening
hw = cy1 - fy
b.face([(x0, fy, z1), (x0, fy, db), (x0, cy1, db), (x0, cy1, z1)], Q(rwall, 0, 0, (z1 - db) / 3.0, 1), (1, 0, 0), None, True)
b.face([(x0, fy, da), (x0, fy, z0), (x0, cy1, z0), (x0, cy1, da)], Q(rwall, 0.3, 0, 0.3 + (da - z0) / 3.0, 1), (1, 0, 0), None, True)
b.face([(x0, dt, db), (x0, dt, da), (x0, cy1, da), (x0, cy1, db)], Q(rwall, 0.02, dh / hw, 0.02 + dw / 3.0, 1), (1, 0, 0), None, True)
xh = 5.0                                                                   # the hall's wall face: the passage through the 0.6 m wall
for zz, out in ((da, (0, 0, 1)), (db, (0, 0, -1))):
    b.face([(xh, fy, zz), (x0, fy, zz), (x0, dt, zz), (xh, dt, zz)], Q(rplain, 0.05, 0.05, 0.8, 0.95), out, None, True)
b.face([(xh, dt, da), (x0, dt, da), (x0, dt, db), (xh, dt, db)], Q(rplain, 0.05, 0.05, 0.8, 0.95), (0, -1, 0), None, True)
b.face([(xh, fy + 0.002, da), (x0, fy + 0.002, da), (x0, fy + 0.002, db), (xh, fy + 0.002, db)], Q(rfloor, 0.05, 0.05, 0.25, 0.5), (0, 1, 0), None, True)
# the offering pedestal of src/world/treasury/spec.ts TREASURY_PEDESTAL (its sun disc and goblets stay the runtime unit's)
b.box((7.45, fy + 0.475, -38.15), (0.65, 0.95, 0.65), rplain, mu=0.8, mv=0.7, skip=('y-',))
b.box((7.45, fy + 0.93, -38.15), (0.71, 0.06, 0.71), rplain, mu=0.8, mv=0.7, so=0.1, to=0.6)

main, dup = b.objects('treasury')
ao = bake_ao(main, S, samples=int(argv[1]) if len(argv) > 1 else 24, distance=0.6)
export('treasury', main, dup, A, ao,
       'matte stone and wood, bronze and gold leaf: no emissive map; the sconce flame and its light stay the runtime unit\'s',
       ['treasury_chests_wood', 'treasury_chests_bronze', 'treasury_chests_iron', 'treasury_gold_offerings',
        'treasury_floor_limestone', 'treasury_walls_limestone', 'treasury_wall_carved', 'treasury_ceiling_rock', 'treasury_toppled_statue', 'treasury_sand_drifts'],
       {'area': '4a', 'layoutSolids': [s['name'] for s in T4['solids'] if 'hest' in s['name']] + [heap['name'], door['name']],
        'roomShell': 'walls, floor and ceiling stand on the layout bounds of area 4a; the pedestal is the stand-in spec TREASURY_PEDESTAL',
        'chosen': 'the segmental arch over the 1.2 x 2.0 door, the offering table at (11.3, -40.62) and the three support chests are CHOSEN: world/layout.json lists none of them'})
