# Hall of Pillars (layout area "4"): painted gilded columns, cracked lintels, sand-drifted flagstone floor, wall reliefs.
# Run: blender -b --python pipeline/blender/pillars_treasury/build_hall.py -- [atlas px, default 2048]
import bpy, sys, os, math
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ptlib import *  # noqa

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
S = int(argv[0]) if argv else 2048
k = S / 2048.0
bpy.ops.wm.read_factory_settings(use_empty=True)

A = Atlas(S)
GOLD = np.array((0.95, 0.76, 0.30)); GOLD_D = np.array((0.62, 0.44, 0.15))     # round 2: brighter, warmer leaf (the trough light is orange)
P = lambda v: int(round(v * k))
COL_T = 4.75            # top of the capital (world y); the column solid runs -3.0 .. 5.5
COL_H = COL_T + 3.0
CIRC = 5.4

# ------------------------------------------------------------------ painters

def bands(col, pig, rel, mask, s, table):
    lo = 0.0
    for lim, c, p in table:
        m = mask & (s >= lo) & (s < lim)
        col[m] = c; pig[m] = p
        if p == 0:
            rel[m] += 0.0015
        lo = lim


def paint_column(views, seed=11):
    alb, hgt, rgh, met = views; h, w = hgt.shape
    TT, UU = np.meshgrid((np.arange(h) + 0.5) / h, (np.arange(w) + 0.5) / w, indexing='ij')
    col = np.zeros((h, w, 3)); col[:] = GOLD; pig = np.zeros((h, w)); rel = np.zeros((h, w))
    band = lambda a, b: (TT >= a) & (TT < b)

    def leaves(m, tt, N, front, back):
        tt = np.clip(tt, 0, 2)
        col[m] = GOLD_D * 0.8; pig[m] = 0
        lu2 = ((UU * N + 0.5) % 1) - 0.5; s2 = np.abs(lu2) * 2 + (tt * 0.78) ** 1.3
        bands(col, pig, rel, m & (s2 < 1), s2, back)
        lu = ((UU * N) % 1) - 0.5; s1 = np.abs(lu) * 2 + tt ** 1.3
        bands(col, pig, rel, m & (s1 < 1), s1, front)

    # base: tall overlapping leaves
    leaves(band(0, 0.20), TT / 0.20, 6,
           [(0.30, BLUE, 1), (0.37, GOLD, 0), (0.60, RED, 1), (0.67, GOLD, 0), (0.92, GREEN, 1), (1.0, GOLD, 0)],
           [(0.55, GREEN * 0.8, 1), (0.63, GOLD, 0), (0.90, RED * 0.8, 1), (1.0, GOLD, 0)])
    # row of red dots
    m = band(0.20, 0.225); col[m] = GOLD; pig[m] = 0
    N = 14; dx = (((UU * N) % 1) - 0.5) * CIRC / N; dy = (TT - 0.2125) * COL_H
    d = m & (np.hypot(dx, dy) < 0.055); col[d] = RED; pig[d] = 1
    # fish scales
    m = band(0.225, 0.30); N = 22; rows = 5; rt = 0.075 / rows
    ri = np.floor((TT - 0.225) / rt); v = 1 - ((TT - 0.225) / rt - ri)
    lu = ((UU * N + 0.5 * (ri % 2)) % 1) - 0.5; dd = np.hypot(lu * 2, v)
    col[m] = GOLD * 0.72; pig[m] = 0
    ins = m & (dd < 0.82); col[ins] = (GOLD * (0.85 + 0.25 * (1 - dd[..., None])))[ins]; rel[ins] += (0.002 * (1 - dd))[ins]
    edg = m & (dd >= 0.82) & (dd < 1.0); col[edg] = GOLD_D
    # star bands
    for t0, t1 in ((0.30, 0.34), (0.62, 0.66)):
        m = band(t0, t1); col[m] = BLUE; pig[m] = 1
        N = 10; dx = (((UU * N) % 1) - 0.5) * CIRC / N; dy = (TT - (t0 + t1) / 2) * COL_H
        st = m & star_mask(dx, dy, 0.10); col[st] = GOLD; pig[st] = 0; rel[st] += 0.002
        for te in (t0, t1):
            e = np.abs(TT - te) < 0.004; col[e] = GOLD; pig[e] = 0; rel[e] += 0.003
    # plain gold shaft with block joints
    for tj in (0.43, 0.525):
        e = np.abs(TT - tj) < 0.0009; col[e] = GOLD_D * 0.7; rel[e] -= 0.004
    # coloured bars
    m = band(0.66, 0.75); N = 24; idx = np.floor(UU * N).astype(int); lu = (UU * N) % 1
    for i, c in enumerate((RED, BLUE, GREEN)):
        mm = m & (idx % 3 == i); col[mm] = c; pig[mm] = 1
    g = m & ((lu < 0.16) | (np.abs(TT - 0.66) < 0.005) | (np.abs(TT - 0.75) < 0.005)); col[g] = GOLD; pig[g] = 0; rel[g] += 0.002
    # stripes
    for i, (c, p) in enumerate(((GREEN, 1), (GOLD, 0), (RED, 1), (GOLD, 0), (BLUE, 1))):
        m = band(0.75 + i * 0.014, 0.75 + (i + 1) * 0.014); col[m] = c; pig[m] = p
    # capital petals
    leaves(band(0.82, 0.985), (TT - 0.82) / 0.165, 8,
           [(0.30, RED, 1), (0.38, GOLD, 0), (0.62, BLUE, 1), (0.70, GOLD, 0), (0.92, GREEN, 1), (1.0, GOLD, 0)],
           [(0.60, BLUE * 0.9, 1), (0.68, GOLD, 0), (0.92, RED * 0.85, 1), (1.0, GOLD, 0)])
    m = band(0.985, 1.01); col[m] = GOLD; pig[m] = 0

    tone = 0.88 + 0.28 * fbm(h, w, 10, 3, seed, 4, True)
    col *= tone[..., None]
    rel += (fbm(h, w, 160, 50, seed + 1, 2, True) - 0.5) * 0.0016          # hammer marks
    n1 = fbm(h, w, 30, 9, seed + 2, 4, True)
    chip = np.where(pig > 0.5, sstep(0.64, 0.70, n1), sstep(0.72, 0.76, n1))
    chip = np.maximum(chip, sstep(0.05, 0.0, TT) * 0.8)                   # scuffed foot
    stone = STONE * (0.85 + 0.3 * fbm(h, w, 40, 12, seed + 3, 3, True))[..., None]
    col = col * (1 - chip[..., None]) + stone * chip[..., None]
    rel -= 0.003 * chip
    soot = sstep(0.12, 0.0, TT) * 0.35
    col *= (1 - soot)[..., None]
    alb[:] = col; hgt[:] = rel
    rgh[:] = np.where(pig > 0.5, 0.62, 0.40) * (1 - chip) + 0.9 * chip
    met[:] = np.where(pig > 0.5, 0.0, 0.25) * (1 - chip)      # 0.25: the hall has no room capture for metal to mirror
    cracks(alb, hgt, seed + 4, 12, 500 * k, 0.004)


def paint_floor(views, seed=21):
    alb, hgt, rgh, met = views; h, w = hgt.shape
    rng = np.random.default_rng(seed); ppm = h / 25.0
    joint = np.zeros((h, w)); alb[:] = STONE * 0.9
    z = 0.0
    while z < 25.0:
        d = rng.uniform(1.0, 1.9); x = -rng.uniform(0.0, 1.5)
        y0, y1 = int(z * ppm), min(h, int((z + d) * ppm))
        while x < 10.0:
            wd = rng.uniform(1.3, 2.6); x0, x1 = max(0, int(x * w / 10.0)), min(w, int((x + wd) * w / 10.0))
            if x1 > x0 and y1 > y0:
                alb[y0:y1, x0:x1] = STONE * rng.uniform(0.80, 1.0) * np.array((1, rng.uniform(0.96, 1.02), rng.uniform(0.9, 1.0)))
                joint[y0:y1, x0:min(w, x0 + 2)] = 1; joint[y0:min(h, y0 + 2), x0:x1] = 1
            x += wd
        z += d
    alb *= (0.85 + 0.3 * fbm(h, w, 60, 24, seed + 1, 4))[..., None]
    hgt[:] = -0.010 * joint + (fbm(h, w, 200, 80, seed + 2, 2) - 0.5) * 0.002
    alb *= (1 - 0.55 * joint)[..., None]
    X = (np.arange(w) + 0.5) / w * 10.0 - 5.0
    edge = sstep(2.9, 4.6, np.abs(X))[None, :] * np.ones((h, 1))
    n = fbm(h, w, 22, 9, seed + 3, 5)
    sand = np.clip(sstep(0.47, 0.60, n) * 0.85 + edge + joint * 0.5, 0, 1)
    scol = SAND * (0.86 + 0.28 * fbm(h, w, 120, 48, seed + 4, 3))[..., None]
    alb[:] = alb * (1 - sand[..., None]) + scol * sand[..., None]
    hgt += sand * (0.006 + 0.004 * np.sin(n * 60.0))
    rgh[:] = 0.78 + 0.17 * sand; met[:] = 0
    ys = rng.integers(1, h - 2, 900); xs = rng.integers(1, w - 2, 900)
    for yy, xx in zip(ys, xs):                                             # grit and small stones
        alb[yy:yy + 2, xx:xx + 2] *= rng.uniform(0.45, 0.8); hgt[yy:yy + 2, xx:xx + 2] += 0.006
    cracks(alb, hgt, seed + 5, 14, 300 * k, 0.006)


def glyph(alb, hgt, cx, cy, s, kind, px, py, tint=None):
    h, w = hgt.shape
    x0, x1 = max(0, int((cx - s) * px)), min(w, int((cx + s) * px)); y0, y1 = max(0, int((cy - s) * py)), min(h, int((cy + s) * py))
    if x1 <= x0 or y1 <= y0:
        return
    DY, DX = np.meshgrid((np.arange(y0, y1) + 0.5) / py - cy, (np.arange(x0, x1) + 0.5) / px - cx, indexing='ij')
    r = np.hypot(DX, DY)
    if kind == 0:
        m = np.abs(r - 0.36 * s) < 0.08 * s
    elif kind == 1:
        m = (np.abs(np.abs(DY) - 0.17 * s) < 0.07 * s) & (np.abs(DX) < 0.42 * s)
    elif kind == 2:
        tri = np.abs(((DX / s * 3) % 1) - 0.5) * 2 - 0.5
        m = (np.abs(DY - 0.16 * s * tri) < 0.06 * s) & (np.abs(DX) < 0.45 * s)
    elif kind == 3:
        m = (np.abs(np.hypot(DX, DY - 0.25 * s) - 0.17 * s) < 0.06 * s) | ((np.abs(DX) < 0.06 * s) & (DY < 0.08 * s) & (DY > -0.45 * s)) | ((np.abs(DY + 0.02 * s) < 0.06 * s) & (np.abs(DX) < 0.3 * s))
    elif kind == 4:
        e = np.hypot(DX / (0.45 * s), DY / (0.22 * s)); m = (np.abs(e - 1) < 0.22) | (r < 0.09 * s)
    elif kind == 5:
        m = (DY > -0.35 * s) & (DY < 0.4 * s - np.abs(DX) * 1.9)
    elif kind == 6:
        m = (np.hypot(DX / (0.33 * s), (DY + 0.02 * s) / (0.17 * s)) < 1) | (np.hypot(DX - 0.27 * s, DY - 0.2 * s) < 0.11 * s) | ((np.abs(np.abs(DX) - 0.08 * s) < 0.035 * s) & (DY < -0.1 * s) & (DY > -0.42 * s))
    else:
        m = star_mask(DX, DY, 0.42 * s)
    hgt[y0:y1, x0:x1][m] -= 0.007
    a = alb[y0:y1, x0:x1]
    a[m] = a[m] * 0.48 if tint is None else a[m] * 0.35 + np.asarray(tint) * 0.65


def paint_stone(views, seed, mx, my, course=0.5, block=1.05, dark=1.0, ncr=8):
    alb, hgt, rgh, met = views; h, w = hgt.shape; px, py = w / mx, h / my
    rng = np.random.default_rng(seed)
    alb[:] = STONE * dark; hgt[:] = 0
    y = 0.0; row = 0
    while y < my:
        y0, y1 = int(y * py), min(h, int((y + course) * py)); x = -rng.uniform(0, block) if row % 2 else 0.0
        while x < mx:
            x0, x1 = max(0, int(x * px)), min(w, int((x + block) * px))
            if x1 > x0:
                alb[y0:y1, x0:x1] = STONE * dark * rng.uniform(0.86, 1.04)
                hgt[y0:y1, x0:min(w, x0 + 2)] -= 0.006; hgt[y0:min(h, y0 + 2), x0:x1] -= 0.006
                alb[y0:y1, x0:min(w, x0 + 2)] *= 0.55; alb[y0:min(h, y0 + 2), x0:x1] *= 0.55
            x += block
        y += course; row += 1
    alb *= (0.82 + 0.36 * fbm(h, w, max(2, int(my * 6)), max(2, int(mx * 6)), seed + 1, 4))[..., None]
    hgt += (fbm(h, w, max(4, int(my * 40)), max(4, int(mx * 40)), seed + 2, 3) - 0.5) * 0.004
    rgh[:] = 0.88; met[:] = 0
    cracks(alb, hgt, seed + 3, ncr, 260 * k, 0.006)


def paint_panel(views, seed=31):
    alb, hgt, rgh, met = views; h, w = hgt.shape; mx, my = 4.2, 5.0; px, py = w / mx, h / my
    paint_stone(views, seed, mx, my, 0.5, 1.05, 1.04, 6)
    rng = np.random.default_rng(seed + 9)
    Y, X = np.meshgrid((np.arange(h) + 0.5) / py, (np.arange(w) + 0.5) / px, indexing='ij')
    frame = (X < 0.16) | (X > mx - 0.16) | (Y < 0.16) | (Y > my - 0.16)
    hgt[frame] += 0.006; alb[frame] *= 1.16
    for yy in (1.55, 4.25):                                                # register lines
        e = np.abs(Y - yy) < 0.02; hgt[e & ~frame] -= 0.005; alb[e & ~frame] *= 0.6
    top = (Y > 4.27) & (Y < my - 0.16) & ~frame                            # star frieze on faded blue
    wash = sstep(0.35, 0.6, fbm(h, w, 30, 12, seed + 5, 3))
    alb[top] = (alb * (1 - 0.55 * wash[..., None]) + BLUE * 1.3 * 0.55 * wash[..., None])[top]
    for i in range(8):
        glyph(alb, hgt, 0.45 + i * 0.47, 4.55, 0.2, 7, px, py, GOLD * 0.8)
    cxs, cys = mx / 2, 2.95                                                # the sun disc and its rays
    r = np.hypot(X - cxs, Y - cys); th = np.arctan2(Y - cys, X - cxs)
    disc = r < 0.5; hgt[disc] += 0.008 * np.sqrt(np.clip(1 - (r[disc] / 0.5) ** 2, 0, 1)) + 0.004
    ochre = np.array((0.74, 0.50, 0.18))
    alb[disc] = alb[disc] * 0.45 + ochre * 0.55
    ray = (r > 0.6) & (r < 1.15 - 0.2 * (np.floor(th / (2 * math.pi / 20)) % 2)) & (np.abs(((th + 10) % (2 * math.pi / 20)) - math.pi / 20) < 0.085 / np.maximum(r, 0.3) * 0.9)
    hgt[ray] -= 0.005; alb[ray] = alb[ray] * 0.5 + ochre * 0.4
    ring = np.abs(r - 0.56) < 0.018; hgt[ring] -= 0.005; alb[ring] *= 0.6
    tints = [None, None, BLUE * 1.4, RED, None, ochre]
    for cx0 in (0.5, 3.7):                                                 # glyph columns beside the sun
        for j in range(7):
            glyph(alb, hgt, cx0, 1.78 + j * 0.37, 0.17, int(rng.integers(0, 7)), px, py, tints[int(rng.integers(0, 6))])
        e = (np.abs(X - (cx0 + (0.3 if cx0 < 2 else -0.3))) < 0.012) & (Y > 1.57) & (Y < 4.23); hgt[e] -= 0.004; alb[e] *= 0.6
    for i in range(9):                                                     # lower register: glyph grid
        for j in range(3):
            glyph(alb, hgt, 0.42 + i * 0.42, 0.42 + j * 0.4, 0.17, int(rng.integers(0, 8)), px, py, tints[int(rng.integers(0, 6))])
    alb *= (0.9 + 0.2 * fbm(h, w, 12, 5, seed + 7, 3))[..., None]


# atlas rooms (2048 base): column 640 x 2048 | floor 820 x 2048 | panel 588 x 1400 over stone 588 x 648
paint_column(A.region('column', 0, 0, P(640), S, CIRC, COL_H))
paint_floor(A.region('floor', P(640), 0, P(820), S, 10.0, 25.0))
paint_stone(A.region('stone', P(1460), 0, S - P(1460), P(648), 2.6, 1.3), 41, 2.6, 1.3, 0.65, 1.3, 0.95, 10)
paint_panel(A.region('panel', P(1460), P(648), S - P(1460), S - P(648), 4.2, 5.0))

# ------------------------------------------------------------------ geometry from world/layout.json
b = Builder()
rc, rf, rs, rp = (A.rects[n] for n in ('column', 'floor', 'stone', 'panel'))
cols = [s for s in AREA['4']['solids'] if s['kind'] == 'pillar']
blocks = [s for s in AREA['4']['solids'] if s['kind'] == 'plinth']
tv = lambda y: (y + 3.0) / COL_H
prof = [(0.92, -3.0), (0.955, -2.75), (0.95, -2.3), (0.90, -1.45), (0.875, -0.3), (0.86, 1.2), (0.855, 2.9),
        (0.86, 3.25), (0.90, 3.3), (0.90, 3.36), (0.86, 3.42), (0.87, 3.6), (0.93, 4.0), (1.06, 4.35), (1.22, 4.6), (1.28, COL_T - 0.08)]
prof = [(r, y, tv(y)) for r, y in prof] + [(1.26, COL_T, 0.992), (0.7, COL_T, 1.0)]
for i, c in enumerate(cols):
    cx, _, cz = c['centre']
    M = rot_y(37.0 * i, (cx, 0, cz))
    b.lathe(prof, rc, M, segs=36, dup=i > 0)
    b.box((cx, COL_T + 0.125, cz), (1.6, 0.25, 1.6), rs, dup=i > 0, mu=2.6, mv=1.3, so=0.05, to=0.3)      # abacus
for i, p in enumerate(blocks):                                              # the column blocks, a touch proud of the stand-in's
    cx, cy, cz = p['centre']; sx, sy, sz = p['size']
    b.lathe([(0.0, cy - sy / 2 + 0.02), (sx / 2 + 0.03, cy - sy / 2 + 0.02), (sx / 2 + 0.05, cy + sy / 2 - 0.06),
             (sx / 2 + 0.0, cy + sy / 2 + 0.012), (0.8, cy + sy / 2 + 0.012)], rs, trans(cx, 0, cz), segs=28, dup=i > 0)

# cracked lintels over each row: one beam per bay, broken in two, the halves sagging toward the break
rng = np.random.default_rng(5)
zs = sorted({c['centre'][2] for c in cols}, reverse=True)
spans = [(-28.0, zs[0])] + [(zs[i], zs[i + 1]) for i in range(len(zs) - 1)] + [(zs[-1], -53.0)]
n = 0
for side in (-3.9, 3.9):
    for (za, zb) in spans:
        f = rng.uniform(0.35, 0.65); zm = za + (zb - za) * f; sag = rng.uniform(0.02, 0.06); gap = 0.02; skew = rng.uniform(-0.12, 0.12)
        for (z0, z1, s0, s1) in ((za, zm + gap, 0.0, sag), (zm - gap, zb, sag * rng.uniform(0.3, 1.0), 0.0)):
            x0, x1 = side - 0.6, side + 0.6; y0, y1 = COL_T + 0.25, 5.5
            c8 = []
            for i in range(8):
                x = x1 if i & 1 else x0; top = bool(i & 2); far = bool(i & 4)
                z = z1 if far else z0; drop = s1 if far else s0
                zz = z + ((skew if x == x1 else -skew) if abs(z - zm) < 0.05 else 0.0)
                c8.append((x, (y1 - drop * 0.4) if top else (y0 - drop), zz))
            b.hexa(c8, rs, dup=n > 0, mu=2.6, mv=1.3, so=float(rng.uniform(0, 0.2)), to=float(rng.uniform(0, 0.4)))
            n += 1

# floor: a 0.5 m mesh, 15 mm over the layout floor, heaped with sand toward the walls
def drift(x, z):
    return 0.015 + 0.10 * float(sstep(3.6, 5.0, abs(x))) + 0.02 * (0.5 + 0.5 * math.sin(x * 1.7 + z * 0.9)) * float(sstep(2.9, 4.2, abs(x)))
nx, nz = 20, 50
for i in range(nx):
    for j in range(nz):
        xa, xb = -5 + i * 0.5, -5 + (i + 1) * 0.5; za, zb = -28 - j * 0.5, -28 - (j + 1) * 0.5
        pts = [(xa, -3.5 + drift(xa, za), za), (xb, -3.5 + drift(xb, za), za), (xb, -3.5 + drift(xb, zb), zb), (xa, -3.5 + drift(xa, zb), zb)]
        uv = [R(rf, i / nx, j / nz), R(rf, (i + 1) / nx, j / nz), R(rf, (i + 1) / nx, (j + 1) / nz), R(rf, i / nx, (j + 1) / nz)]
        b.face(pts, uv, (0, 1, 0))

# wall relief panels: 4.2 m by 5.0 m slabs 5 cm proud of the side walls, between the columns; none over the treasury door
panels = [(-1, z) for z in (-34.25, -39.75, -45.25)] + [(1, z) for z in (-34.25, -45.25)]
for i, (sd, zc) in enumerate(panels):
    xw = 5.0 * sd; xf = xw - 0.05 * sd; y0, y1 = -2.2, 2.8; z0, z1 = zc + 2.1 * sd, zc - 2.1 * sd   # u runs left to right as seen
    b.face([(xf, y0, z0), (xf, y0, z1), (xf, y1, z1), (xf, y1, z0)], [R(rp, 0, 0), R(rp, 1, 0), R(rp, 1, 1), R(rp, 0, 1)], (-sd, 0, 0), dup=i > 0)
    for (pa, pb, ua, ub) in (((xf, y0, z0), (xf, y1, z0), (0, 0), (0, 1)), ((xf, y1, z0), (xf, y1, z1), (0, 1), (1, 1)),
                             ((xf, y1, z1), (xf, y0, z1), (1, 1), (1, 0)), ((xf, y0, z1), (xf, y0, z0), (1, 0), (0, 0))):
        qa = (xw, pa[1], pa[2]); qb = (xw, pb[1], pb[2]); mid = np.array(((pa[1] + pb[1]) / 2 - 0.3, (pa[2] + pb[2]) / 2 - zc))
        b.face([pa, pb, qb, qa], [R(rp, *ua), R(rp, *ub), R(rp, *ub), R(rp, *ua)], (0, mid[0], mid[1]), dup=i > 0)

main, dup = b.objects('hall_pillars')
ao = bake_ao(main, S, samples=int(argv[1]) if len(argv) > 1 else 24)
export('hall_pillars', main, dup, A, ao,
       'matte sandstone, pigment and gold leaf: no emissive map, nothing glows of itself',
       ['pillars_gilded_columns', 'pillars_floor_sandstone'],
       {'area': '4', 'layoutSolids': [c['name'] for c in cols] + [p['name'] for p in blocks] + ['Hall floor'],
        'chosen': 'lintels (0.5 m deep under the ceiling), capitals, abacus blocks and wall panels are CHOSEN: world/layout.json lists none of them'})
