# Burial chamber (area 8) Round 1: large forms, raked troughs, curved blue star vault,
# irregular worn stone dais & piers, monolithic granite sarcophagus & beveled lid.
# Source-only script kept under out/work/burial_r1/ (never committed to agent/burial-look-r1).
# Writes runtime assets only to public/assets/burial/chamber/ and working .blend to out/work/burial_r1/.
import bpy, bmesh, os, json, math, zlib, struct, hashlib
import numpy as np
from mathutils import Vector

REPO = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..'))
OUT = os.path.join(REPO, 'public', 'assets', 'burial', 'chamber')
WORK = os.path.join(REPO, 'out', 'work', 'burial_r2')
os.makedirs(OUT, exist_ok=True)
os.makedirs(WORK, exist_ok=True)

LAYOUT = json.load(open(os.path.join(REPO, 'world', 'layout.json')))
AREA = next(a for a in LAYOUT['areas'] if a.get('unit') == 'burial')
SOL = {s['name']: s for s in AREA['solids']}

def lo(name):
    s = SOL[name]
    return [s['centre'][i] - s['size'][i] / 2 for i in range(3)]

def hi(name):
    s = SOL[name]
    return [s['centre'][i] + s['size'][i] / 2 for i in range(3)]

XMIN, XMAX = AREA['bounds']['min'][0], AREA['bounds']['max'][0]
ZFAR, ZNEAR = AREA['bounds']['min'][2], AREA['bounds']['max'][2]
FLOOR, CEIL = AREA['bounds']['min'][1], AREA['bounds']['max'][1]
BAND_Y0, BAND_Y1 = lo('Star band round the wall top (back wall part)')[1], hi('Star band round the wall top (back wall part)')[1]
DOOR = AREA['openings'][0]
DOOR_HW = DOOR['width'] / 2
DOOR_TOP = DOOR['centre'][1] + DOOR['height'] / 2
BOX, LID = SOL['Sarcophagus box'], SOL['Sarcophagus lid']
LID_REST = LID['centre']

# CHOSEN: sun discs positioned heroically like S10 (back disc centered cleanly above sarcophagus lid with breathing room)
SUNS = [
    ((0.0, -1.32, ZFAR), (0, 0, 1), (1, 0, 0)),
    ((XMIN, -1.38, -108.55), (1, 0, 0), (0, 0, 1)),
    ((XMAX, -1.38, -108.55), (-1, 0, 0), (0, 0, -1)),
]
BRAZIERS = [(-2.24, FLOOR, -106.15), (2.24, FLOOR, -106.15), (-2.35, FLOOR, -109.25), (2.35, FLOOR, -109.25)]
TORCH_HOLDER = (-1.42, -2.05, -105.08)
BOX_WALL, BOX_BOTTOM = 0.16, 0.14

MATS = ['gold', 'stone', 'granite', 'star', 'trim', 'bronze']
MI = {m: i for i, m in enumerate(MATS)}
TILE = {'stone': 2.4, 'granite': 1.4, 'star': 2.6, 'bronze': 0.5}
PANEL_H = (BAND_Y0 - FLOOR) / 2
PANEL_X = (XMAX - XMIN) / 3
PANEL_Z = (ZNEAR - ZFAR) / 4
ZIG_H = 0.145
ZIG_Y0 = hi('Sarcophagus box')[1] - 0.24

# Deterministic hash helper for subtle irregular stone chiseling
def h01(a, b, c=0.0):
    v = math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453123
    return v - math.floor(v)

def clamp_room(x, y, z):
    return (
        max(XMIN, min(XMAX, x)),
        max(FLOOR, min(CEIL, y)),
        max(ZFAR, min(ZNEAR, z)),
    )

def P(x, y, z):
    return Vector((x, -z, y))  # layout (y up, -z in) -> Blender (z up)

def lay(v):
    return (v.x, v.z, -v.y)

bm = bmesh.new()
uv0 = bm.loops.layers.uv.new('UVMap')
uv1 = bm.loops.layers.uv.new('Lightmap')
partL = bm.faces.layers.int.new('part')
tagL = bm.faces.layers.int.new('tag')

def add_face(pts, mat, part, want, tag=0, smooth=False):
    if part == 0:
        pts = [clamp_room(*p) for p in pts]
    try:
        f = bm.faces.new([bm.verts.new(P(*p)) for p in pts])
    except ValueError:
        return None
    f.normal_update()
    n = lay(f.normal)
    if n[0] * want[0] + n[1] * want[1] + n[2] * want[2] < 0:
        f.normal_flip()
    f.material_index = MI[mat]
    f[partL] = part
    f[tagL] = tag
    f.smooth = smooth
    return f

def loft(cx, cz, secs, mat, part, cap_last=None, cap_first=None, cap_mat=None, ch=0.0):
    def corners(hx, hz, y):
        if ch <= 0:
            return [(cx - hx, y, cz - hz), (cx + hx, y, cz - hz), (cx + hx, y, cz + hz), (cx - hx, y, cz + hz)]
        return [
            (cx - hx + ch, y, cz - hz), (cx + hx - ch, y, cz - hz),
            (cx + hx, y, cz - hz + ch), (cx + hx, y, cz + hz - ch),
            (cx + hx - ch, y, cz + hz), (cx - hx + ch, y, cz + hz),
            (cx - hx, y, cz + hz - ch), (cx - hx, y, cz - hz + ch),
        ]
    for a, b in zip(secs[:-1], secs[1:]):
        ca, cb = corners(*a[:3]), corners(*b[:3])
        n = len(ca)
        hint = (b[3] if len(b) > 3 and b[3] else None) or ('up' if abs(a[2] - b[2]) < 1e-9 else 'out')
        m = (b[4] if len(b) > 4 and b[4] else None) or mat
        tg = b[5] if len(b) > 5 else 0
        for i in range(n):
            j = (i + 1) % n
            if hint == 'up':
                want = (0, 1, 0)
            elif hint == 'down':
                want = (0, -1, 0)
            else:
                d = ((ca[i][0] + ca[j][0]) / 2 - cx, 0, (ca[i][2] + ca[j][2]) / 2 - cz)
                want = d if hint == 'out' else (-d[0], 0, -d[2])
            add_face([ca[i], ca[j], cb[j], cb[i]], m, part, want, tg)
    if cap_last:
        add_face(corners(*secs[-1][:3]), cap_mat or mat, part, (0, 1 if cap_last == 'up' else -1, 0))
    if cap_first:
        add_face(corners(*secs[0][:3]), cap_mat or mat, part, (0, 1 if cap_first == 'up' else -1, 0))

def lathe(c, prof, n, mat, part):
    for (r0, h0), (r1, h1) in zip(prof[:-1], prof[1:]):
        dr, dh = r1 - r0, h1 - h0
        for i in range(n):
            a0, a1 = 2 * math.pi * i / n, 2 * math.pi * (i + 1) / n
            am = (a0 + a1) / 2
            def pt(r, h, a):
                return (c[0] + r * math.cos(a), c[1] + h, c[2] + r * math.sin(a))
            pts = [pt(r0, h0, a0), pt(r1, h1, a0), pt(r1, h1, a1), pt(r0, h0, a1)]
            if r0 < 1e-9:
                pts = pts[:3]
            elif r1 < 1e-9:
                pts = [pts[0], pts[1], pts[3]]
            add_face(pts, mat, part, (dh * math.cos(am), -dr, dh * math.sin(am)), smooth=True)

def add_worn_block(x0, x1, y0, y1, z0, z1, mat, part, seed_id, bevel=0.022, jit=0.006, cap_bottom=False, clamp_top_y=None):
    """Sculpts an irregular hand-dressed stone block with chamfered top/edges and subtle organic jitter."""
    def j(ix, iy, iz, scale=1.0):
        # keep bottom flush on floor/step
        if iy == 0:
            return (0.0, 0.0, 0.0)
        jx = (h01(seed_id * 7.3 + ix, iy * 3.1, iz * 5.7) - 0.5) * 2.0 * jit * scale
        jy = (h01(seed_id * 11.1 + ix, iy * 4.7, iz * 2.3) - 0.5) * 2.0 * jit * 0.7 * scale
        jz = (h01(seed_id * 13.7 + ix, iy * 2.9, iz * 8.1) - 0.5) * 2.0 * jit * scale
        return (jx, jy, jz)

    b = min(bevel, (x1 - x0) * 0.25, (z1 - z0) * 0.25, (y1 - y0) * 0.35)
    # 3 vertical rings: bottom (y0), shoulder (y1 - b), inset top (y1)
    def ring(rx0, rx1, ry, rz0, rz1, iy):
        pts = [(rx0, ry, rz0), (rx1, ry, rz0), (rx1, ry, rz1), (rx0, ry, rz1)]
        out = []
        for idx, (px, py, pz) in enumerate(pts):
            dx, dy, dz = j(idx, iy, seed_id)
            ny = py + dy
            if clamp_top_y is not None and ny > clamp_top_y:
                ny = clamp_top_y
            out.append((px + dx, ny, pz + dz))
        return out

    r0 = ring(x0, x1, y0, z0, z1, 0)
    r1 = ring(x0, x1, y1 - b, z0, z1, 1)
    r2 = ring(x0 + b, x1 - b, y1, z0 + b, z1 - b, 2)
    cx, cz = (x0 + x1) * 0.5, (z0 + z1) * 0.5
    for ra, rb in ((r0, r1), (r1, r2)):
        for i in range(4):
            k = (i + 1) % 4
            mx, mz = (ra[i][0] + ra[k][0]) * 0.5 - cx, (ra[i][2] + ra[k][2]) * 0.5 - cz
            add_face([ra[i], ra[k], rb[k], rb[i]], mat, part, (mx, 0.25 if ra is r1 else 0.0, mz))
    add_face(r2, mat, part, (0, 1, 0))
    if cap_bottom:
        add_face(r0, mat, part, (0, -1, 0))

# ---- 1. HALL SHELL: SUBDIVIDED FLOOR, CURVED MIDNIGHT-BLUE BARREL VAULT & GRAND GOLD WALLS ----
# Subdivided floor (12 x 16) for smooth lightmap gradients around troughs & dais
NX_F, NZ_F = 12, 16
for ix in range(NX_F):
    for iz in range(NZ_F):
        xa = XMIN + (XMAX - XMIN) * ix / NX_F
        xb = XMIN + (XMAX - XMIN) * (ix + 1) / NX_F
        za = ZFAR + (ZNEAR - ZFAR) * iz / NZ_F
        zb = ZFAR + (ZNEAR - ZFAR) * (iz + 1) / NZ_F
        add_face([(xa, FLOOR, zb), (xb, FLOOR, zb), (xb, FLOOR, za), (xa, FLOOR, za)], 'stone', 0, (0, 1, 0))

# Elliptical barrel vault springing from BAND_Y1 (-0.50) at x = +/-3.125 up to CEIL (+0.70) at x = 0
VAULT_N = 32
VAULT_Z = 10
def vault_pt(i):
    t = math.pi * i / VAULT_N
    x = -XMAX * math.cos(t)  # -3.125 -> +3.125
    y = BAND_Y1 + (CEIL - BAND_Y1) * math.sin(t)
    return (x, y)

vpts = [vault_pt(i) for i in range(VAULT_N + 1)]
for iz in range(VAULT_Z):
    za = ZFAR + (ZNEAR - ZFAR) * iz / VAULT_Z
    zb = ZFAR + (ZNEAR - ZFAR) * (iz + 1) / VAULT_Z
    for i in range(VAULT_N):
        x0, y0 = vpts[i]
        x1, y1 = vpts[i + 1]
        mx = (x0 + x1) * 0.5
        my = (y0 + y1) * 0.5
        want = (-mx * 0.35, -1.0, 0.0)
        add_face([(x0, y0, zb), (x1, y1, zb), (x1, y1, za), (x0, y0, za)], 'star', 0, want, smooth=True)

# Grand hammered gold walls with subtle flush lap seams + stepped projecting cornice (BAND_OUT = 0.068)
BAND_OUT = 0.068
BAND_STEP = 0.034
PANEL_OUT, PANEL_BEVEL = 0.006, 0.014

def build_gold_wall(p0, p1, nrm):
    length = math.hypot(p1[0] - p0[0], p1[1] - p0[1])
    ncol = 3 if abs(nrm[2]) > 0.5 else 4
    dx, dz = (p1[0] - p0[0]) / ncol, (p1[1] - p0[1]) / ncol
    ux, uz = dx / (length / ncol), dz / (length / ncol)
    for i in range(ncol):
        for jrow in range(2):
            a = (p0[0] + dx * i, p0[1] + dz * i)
            b = (p0[0] + dx * (i + 1), p0[1] + dz * (i + 1))
            ya, yb = FLOOR + PANEL_H * jrow, FLOOR + PANEL_H * (jrow + 1)
            e = PANEL_BEVEL
            o = (nrm[0] * PANEL_OUT, nrm[2] * PANEL_OUT)
            outer = [(a[0], ya, a[1]), (b[0], ya, b[1]), (b[0], yb, b[1]), (a[0], yb, a[1])]
            inner = [
                (a[0] + ux * e + o[0], ya + e, a[1] + uz * e + o[1]),
                (b[0] - ux * e + o[0], ya + e, b[1] - uz * e + o[1]),
                (b[0] - ux * e + o[0], yb - e, b[1] - uz * e + o[1]),
                (a[0] + ux * e + o[0], yb - e, a[1] + uz * e + o[1]),
            ]
            # subdivide inner panel 2x2 for smooth firelight gradients
            for sx in range(2):
                for sy in range(2):
                    def bilerp(u, v):
                        p_bot = [inner[0][k] * (1 - u) + inner[1][k] * u for k in range(3)]
                        p_top = [inner[3][k] * (1 - u) + inner[2][k] * u for k in range(3)]
                        return tuple(p_bot[k] * (1 - v) + p_top[k] * v for k in range(3))
                    u0, u1 = sx * 0.5, (sx + 1) * 0.5
                    v0, v1 = sy * 0.5, (sy + 1) * 0.5
                    add_face([bilerp(u0, v0), bilerp(u1, v0), bilerp(u1, v1), bilerp(u0, v1)], 'gold', 0, nrm)
            for k in range(4):
                add_face([outer[k], outer[(k + 1) % 4], inner[(k + 1) % 4], inner[k]], 'gold', 0, nrm)
    # Blue star frieze band + stepped projecting Egyptian cornice moulding (vault springs from BAND_Y1)
    ox, oz = nrm[0] * BAND_OUT, nrm[2] * BAND_OUT
    sx_c, sz_c = nrm[0] * BAND_STEP, nrm[2] * BAND_STEP
    yc_bot = BAND_Y0 - 0.045
    # Lower stepped gold astragal ledge below the star frieze
    add_face([(p0[0] + sx_c, yc_bot, p0[1] + sz_c), (p1[0] + sx_c, yc_bot, p1[1] + sz_c),
              (p1[0] + sx_c, BAND_Y0, p1[1] + sz_c), (p0[0] + sx_c, BAND_Y0, p0[1] + sz_c)], 'gold', 0, nrm)
    add_face([(p0[0], yc_bot, p0[1]), (p1[0], yc_bot, p1[1]),
              (p1[0] + sx_c, yc_bot, p1[1] + sz_c), (p0[0] + sx_c, yc_bot, p0[1] + sz_c)], 'gold', 0, (0, -1, 0))
    # Main projecting star frieze face + soffit + top cavetto shelf
    add_face([(p0[0] + ox, BAND_Y0, p0[1] + oz), (p1[0] + ox, BAND_Y0, p1[1] + oz),
              (p1[0] + ox, BAND_Y1, p1[1] + oz), (p0[0] + ox, BAND_Y1, p0[1] + oz)], 'trim', 0, nrm, 1)
    add_face([(p0[0] + sx_c, BAND_Y0, p0[1] + sz_c), (p1[0] + sx_c, BAND_Y0, p1[1] + sz_c),
              (p1[0] + ox, BAND_Y0, p1[1] + oz), (p0[0] + ox, BAND_Y0, p0[1] + oz)], 'trim', 0, (0, -1, 0), 1)
    add_face([(p0[0], BAND_Y1, p0[1]), (p1[0], BAND_Y1, p1[1]),
              (p1[0] + ox, BAND_Y1, p1[1] + oz), (p0[0] + ox, BAND_Y1, p0[1] + oz)], 'trim', 0, (0, 1, 0), 1)

build_gold_wall((XMIN, ZFAR), (XMAX, ZFAR), (0, 0, 1))
build_gold_wall((XMIN, ZNEAR), (XMIN, ZFAR), (1, 0, 0))
build_gold_wall((XMAX, ZNEAR), (XMAX, ZFAR), (-1, 0, 0))

# Arched midnight-blue star tympanum on back wall (z = ZFAR) meeting barrel vault cleanly
for i in range(VAULT_N):
    x0, y0 = vpts[i]
    x1, y1 = vpts[i + 1]
    if abs(y0 - BAND_Y1) < 1e-4 and abs(y1 - BAND_Y1) < 1e-4:
        continue
    if abs(y0 - BAND_Y1) < 1e-4:
        add_face([(x0, BAND_Y1, ZFAR), (x1, BAND_Y1, ZFAR), (x1, y1, ZFAR)], 'star', 0, (0, 0, 1))
    elif abs(y1 - BAND_Y1) < 1e-4:
        add_face([(x0, BAND_Y1, ZFAR), (x1, BAND_Y1, ZFAR), (x0, y0, ZFAR)], 'star', 0, (0, 0, 1))
    else:
        add_face([(x0, BAND_Y1, ZFAR), (x1, BAND_Y1, ZFAR), (x1, y1, ZFAR), (x0, y0, ZFAR)], 'star', 0, (0, 0, 1))

# Near wall (z = ZNEAR outer, ZIN = ZNEAR - 0.02 inner) with arched tympanum
NEAR_T = 0.02
ZIN = ZNEAR - NEAR_T
def near_piece(x0, x1, y0):
    add_face([(x0, y0, ZIN), (x1, y0, ZIN), (x1, BAND_Y0, ZIN), (x0, BAND_Y0, ZIN)], 'gold', 0, (0, 0, -1))
near_piece(XMIN, -DOOR_HW, FLOOR)
near_piece(DOOR_HW, XMAX, FLOOR)
near_piece(-DOOR_HW, DOOR_HW, DOOR_TOP)
add_face([(XMIN, BAND_Y0, ZIN - BAND_OUT), (XMAX, BAND_Y0, ZIN - BAND_OUT),
          (XMAX, BAND_Y1, ZIN - BAND_OUT), (XMIN, BAND_Y1, ZIN - BAND_OUT)], 'trim', 0, (0, 0, -1), 1)
for i in range(VAULT_N):
    x0, y0 = vpts[i]
    x1, y1 = vpts[i + 1]
    if abs(y0 - BAND_Y1) < 1e-4 and abs(y1 - BAND_Y1) < 1e-4:
        continue
    if abs(y0 - BAND_Y1) < 1e-4:
        add_face([(x0, BAND_Y1, ZIN), (x1, BAND_Y1, ZIN), (x1, y1, ZIN)], 'star', 0, (0, 0, -1))
    elif abs(y1 - BAND_Y1) < 1e-4:
        add_face([(x0, BAND_Y1, ZIN), (x1, BAND_Y1, ZIN), (x0, y0, ZIN)], 'star', 0, (0, 0, -1))
    else:
        add_face([(x0, BAND_Y1, ZIN), (x1, BAND_Y1, ZIN), (x1, y1, ZIN), (x0, y0, ZIN)], 'star', 0, (0, 0, -1))

# Outer near-wall face (on ZNEAR) and doorway returns so nothing stands open from the gallery
for (x0, x1, ya) in ((XMIN, -DOOR_HW, FLOOR), (DOOR_HW, XMAX, FLOOR), (-DOOR_HW, DOOR_HW, DOOR_TOP)):
    add_face([(x0, ya, ZNEAR), (x1, ya, ZNEAR), (x1, BAND_Y1, ZNEAR), (x0, BAND_Y1, ZNEAR)], 'stone', 0, (0, 0, 1))
for i in range(VAULT_N):
    x0, y0 = vpts[i]
    x1, y1 = vpts[i + 1]
    if abs(y0 - BAND_Y1) < 1e-4 and abs(y1 - BAND_Y1) < 1e-4:
        continue
    if abs(y0 - BAND_Y1) < 1e-4:
        add_face([(x0, BAND_Y1, ZNEAR), (x1, BAND_Y1, ZNEAR), (x1, y1, ZNEAR)], 'stone', 0, (0, 0, 1))
    elif abs(y1 - BAND_Y1) < 1e-4:
        add_face([(x0, BAND_Y1, ZNEAR), (x1, BAND_Y1, ZNEAR), (x0, y0, ZNEAR)], 'stone', 0, (0, 0, 1))
    else:
        add_face([(x0, BAND_Y1, ZNEAR), (x1, BAND_Y1, ZNEAR), (x1, y1, ZNEAR), (x0, y0, ZNEAR)], 'stone', 0, (0, 0, 1))
for sx in (-1, 1):
    add_face([(sx * DOOR_HW, FLOOR, ZNEAR), (sx * DOOR_HW, FLOOR, ZIN),
              (sx * DOOR_HW, DOOR_TOP, ZIN), (sx * DOOR_HW, DOOR_TOP, ZNEAR)], 'stone', 0, (-sx, 0, 0))
add_face([(-DOOR_HW, DOOR_TOP, ZNEAR), (DOOR_HW, DOOR_TOP, ZNEAR),
          (DOOR_HW, DOOR_TOP, ZIN), (-DOOR_HW, DOOR_TOP, ZIN)], 'stone', 0, (0, -1, 0))

# ---- 2. ROUGH-HEWN IRREGULAR DOORWAY PIERS & LINTEL (S10 silhouette) ----
# 6 varied-height weathered stone courses per side, keeping opening >= 2.20 m clear
COURSE_H = [0.48, 0.41, 0.46, 0.39, 0.45, 0.41]  # sums to 2.60 m (FLOOR -> DOOR_TOP)
PIER_D = 0.30
for s_idx, sx in enumerate((-1, 1)):
    cy = FLOOR
    for k, ch_h in enumerate(COURSE_H):
        # organic variation in outer width and depth, never encroaching inside |x| < DOOR_HW
        w_extra = 0.21 + 0.032 * h01(s_idx * 17 + k, 1.3)
        d_extra = PIER_D + 0.025 * (h01(s_idx * 19 + k, 2.7) - 0.5)
        if sx < 0:
            x0, x1 = -(DOOR_HW + w_extra), -DOOR_HW
        else:
            x0, x1 = DOOR_HW, DOOR_HW + w_extra
        add_worn_block(x0, x1, cy, cy + ch_h - 0.008, ZIN - d_extra, ZIN, 'stone', 0,
                       seed_id=100 + s_idx * 20 + k, bevel=0.024, jit=0.007, cap_bottom=(k == 0))
        cy += ch_h
# Heavy stone lintel over doorway
add_worn_block(-(DOOR_HW + 0.24), DOOR_HW + 0.24, DOOR_TOP, DOOR_TOP + 0.30, ZIN - PIER_D, ZIN,
               'stone', 0, seed_id=160, bevel=0.022, jit=0.006, cap_bottom=True)

# ---- 3. BROKEN, NATURAL IRREGULAR WORN LIMESTONE DAIS (STAGGERED RUNNING BOND, NO GRID OR CENTER SEAM) ----
# Upper platform: x in [-1.875, 1.875], y in [-3.5, -3.0], z in [-111.75, -108.0]
# Lower step:     x in [-1.875, 1.875], y in [-3.5, -3.25], z in [-108.0, -107.5]
pa, pb = lo('Raised floor: platform'), hi('Raised floor: platform')
sa, sb = lo('Raised floor: lower step'), hi('Raised floor: lower step')

# Staggered running-bond courses across Z with tight hairline weathered joints (not dark patio trenches)
PLAT_COURSES = [
    (pa[2], -110.56, [pa[0], -1.04, 0.16, 1.12, pb[0]]),
    (-110.56, -109.26, [pa[0], -1.32, -0.34, 0.62, 1.38, pb[0]]),
    (-109.26, pb[2], [pa[0], -0.96, -0.18, 0.74, pb[0]]),
]
for iz, (za_c, zb_c, xs) in enumerate(PLAT_COURSES):
    for ix in range(len(xs) - 1):
        # subtle hairline slab-to-slab micro-variation (never exceeding pb[1])
        top_y = pb[1] - 0.004 * h01(210 + iz * 11 + ix, 3.7)
        add_worn_block(xs[ix], xs[ix + 1], pa[1], top_y, za_c, zb_c,
                       'stone', 0, seed_id=200 + iz * 17 + ix * 7, bevel=0.009, jit=0.006, clamp_top_y=pb[1])

# Staggered irregular lower step slabs (wider weathered corner blocks flanking the central step)
STEP_X = [sa[0], -1.02, -0.26, 0.42, 1.14, sb[0]]
for ix in range(len(STEP_X) - 1):
    top_y = sb[1] - 0.004 * h01(265 + ix * 9, 2.1)
    add_worn_block(STEP_X[ix], STEP_X[ix + 1], sa[1], top_y, sa[2], sb[2],
                   'stone', 0, seed_id=260 + ix * 5, bevel=0.010, jit=0.006, clamp_top_y=sb[1])

# Low weathered stone grit/chips resting naturally along the dais outer lip & sarcophagus plinth edges
# (breaks up the crisp dais silhouette without cluttering the open negative space)
def add_dais_chip(cx, cy_base, cz, rx, ry, rz, yaw, sid):
    ca, sa_y = math.cos(yaw), math.sin(yaw)
    def rot(lx, ly, lz):
        return (cx + lx * ca - lz * sa_y, cy_base + ly, cz + lx * sa_y + lz * ca)
    b_pts, t_pts = [], []
    for k in range(5):
        ang = 2 * math.pi * k / 5 + (h01(sid, k) - 0.5) * 0.45
        rr = 0.72 + 0.45 * h01(sid + 5, k * 1.9)
        b_pts.append(rot(math.cos(ang) * rx * rr, 0.0, math.sin(ang) * rz * rr))
        t_pts.append(rot(math.cos(ang) * rx * rr * 0.58, ry * (0.65 + 0.45 * h01(sid + 11, k)), math.sin(ang) * rz * rr * 0.58))
    for k in range(5):
        j = (k + 1) % 5
        add_face([b_pts[k], b_pts[j], t_pts[j], t_pts[k]], 'stone', 0, (b_pts[k][0] - cx, 0.45, b_pts[k][2] - cz))
    add_face(t_pts, 'stone', 0, (0, 1, 0))

DAIS_EDGE_CHIPS = [
    # Along front edge of upper platform (-108.08..-108.35) & step risers
    (-1.62, -3.00, -108.16, 0.075, 0.022, 0.055, 0.4),
    (-1.26, -3.00, -108.12, 0.055, 0.018, 0.045, 1.8),
    (-0.48, -3.00, -108.14, 0.048, 0.015, 0.038, 2.3),
    (0.32,  -3.00, -108.11, 0.052, 0.016, 0.042, 0.9),
    (1.34,  -3.00, -108.15, 0.068, 0.020, 0.052, 2.7),
    (1.66,  -3.00, -108.28, 0.060, 0.019, 0.048, 1.1),
    # Along lower step front corners (-107.58..-107.88)
    (-1.54, -3.25, -107.64, 0.070, 0.020, 0.052, 0.6),
    (-0.34, -3.25, -107.62, 0.046, 0.014, 0.036, 2.0),
    (0.46,  -3.25, -107.66, 0.050, 0.015, 0.040, 1.4),
    (1.58,  -3.25, -107.68, 0.066, 0.019, 0.048, 2.9),
    # Broad contact debris right at the sarcophagus plinth corners (grounds the monolith)
    (-0.88, -3.00, -108.58, 0.065, 0.020, 0.050, 0.5),
    (-0.84, -3.00, -109.12, 0.052, 0.016, 0.040, 1.9),
    (0.86,  -3.00, -108.62, 0.062, 0.019, 0.048, 2.4),
    (0.90,  -3.00, -109.40, 0.055, 0.017, 0.042, 0.8),
    (-0.56, -3.00, -108.46, 0.045, 0.014, 0.035, 1.3),
    (0.48,  -3.00, -108.44, 0.048, 0.015, 0.038, 2.6),
]
for idx, (cx_c, cy_c, cz_c, rx_c, ry_c, rz_c, yaw_c) in enumerate(DAIS_EDGE_CHIPS):
    add_dais_chip(cx_c, cy_c, cz_c, rx_c, ry_c, rz_c, yaw_c, 700 + idx * 13)

# ---- 4. RAKED STONE FIRE TROUGHS (PRIORITY #1, S10 SLOPED RAMPS) & BACK FIRE CHANNEL ----
def back_trough(name, rim_x, rim_z, depth=0.10):
    a, b = lo(name), hi(name)
    cx, cz = (a[0] + b[0]) / 2, (a[2] + b[2]) / 2
    hx, hz = (b[0] - a[0]) / 2, (b[2] - a[2]) / 2
    loft(cx, cz, [(hx, hz, a[1]), (hx, hz, b[1]), (hx - rim_x, hz - rim_z, b[1]), (hx - rim_x, hz - rim_z, b[1] - depth, 'in')],
         'stone', 0, cap_last='up', cap_mat='granite')

back_trough('Fire channel along the back wall', 0.02, 0.09)

def raked_short_trough(name, side_sign):
    """Sculpts a sloped/raked stone oil fire trough climbing smoothly from floor (z=-106.60) to dais top (z=-107.50).
    Leaves ~1.60 m of visible weathered stone floor between the near ends and the doorway (z=-105.0), so both
    front end-caps sit cleanly inside the walker frame with visible floor below them, matching S10."""
    a, b = lo(name), hi(name)
    cx = (a[0] + b[0]) * 0.5
    hx = (b[0] - a[0]) * 0.5  # 0.25 m
    z_back, z_front = -107.50, -106.60  # high end flush into dais, low end cleanly inside walker frame with floor ahead
    y_hi = -2.975  # slightly proud of dais top (-3.00), matching S10
    y_lo = -3.410  # low stone curb on floor (-3.50)
    channel_hw = 0.072  # 0.144 m oil slot width
    channel_depth = 0.080
    bev = 0.022
    n_seg = 4  # 4 chunky weathered stone blocks along the raked ramp

    def y_at(z):
        t = (z_front - z) / (z_front - z_back)  # 0 at front -> 1 at dais
        return y_lo + (y_hi - y_lo) * t

    for seg in range(n_seg):
        za = z_front - (z_front - z_back) * seg / n_seg
        zb = z_front - (z_front - z_back) * (seg + 1) / n_seg
        ya, yb = y_at(za), y_at(zb)
        sid = 300 + (0 if side_sign < 0 else 50) + seg * 7
        # subtle organic jitter on outer shoulders
        ja = (h01(sid, 1.1) - 0.5) * 0.010
        jb = (h01(sid + 1, 2.3) - 0.5) * 0.010

        # Build left & right sloped curbs of this stone block segment
        for curb_s in (-1, 1):
            if curb_s < 0:
                ox0, ox1 = cx - hx, cx - channel_hw
                ix0, ix1 = ox0 + bev, ox1 - 0.012
            else:
                ox0, ox1 = cx + channel_hw, cx + hx
                ix0, ix1 = ox0 + 0.012, ox1 - bev
            # 4 bottom pts at FLOOR, 4 shoulder pts, 4 beveled top pts
            b_pts = [(ox0, FLOOR, za), (ox1, FLOOR, za), (ox1, FLOOR, zb), (ox0, FLOOR, zb)]
            s_pts = [(ox0 + ja, ya - bev, za), (ox1, ya - 0.012, za), (ox1, yb - 0.012, zb), (ox0 + jb, yb - bev, zb)]
            t_pts = [(ix0 + ja, ya, za), (ix1, ya, za), (ix1, yb, zb), (ix0 + jb, yb, zb)]
            for ra, rb in ((b_pts, s_pts), (s_pts, t_pts)):
                for i in range(4):
                    k = (i + 1) % 4
                    # outward normal hint
                    if i == 0: want = (0, 0, 1)
                    elif i == 1: want = (1, 0, 0)
                    elif i == 2: want = (0, 0, -1)
                    else: want = (-1, 0, 0)
                    if ra is s_pts:
                        want = (want[0], 0.5, want[2])
                    add_face([ra[i], ra[k], rb[k], rb[i]], 'stone', 0, want)
            add_face(t_pts, 'stone', 0, (0, 1, 0))

        # Recessed sloped blackened oil bed between the two curbs
        bed_ya = max(FLOOR + 0.012, ya - channel_depth)
        bed_yb = max(FLOOR + 0.012, yb - channel_depth)
        add_face([(cx - channel_hw, bed_ya, za), (cx + channel_hw, bed_ya, za),
                  (cx + channel_hw, bed_yb, zb), (cx - channel_hw, bed_yb, zb)], 'granite', 0, (0, 1, 0))
        # Inner trough walls down to bed
        add_face([(cx - channel_hw, bed_ya, za), (cx - channel_hw, bed_yb, zb),
                  (cx - channel_hw, yb, zb), (cx - channel_hw, ya, za)], 'stone', 0, (1, 0, 0))
        add_face([(cx + channel_hw, bed_ya, za), (cx + channel_hw, ya, za),
                  (cx + channel_hw, yb, zb), (cx + channel_hw, bed_yb, zb)], 'stone', 0, (-1, 0, 0))

    # Back end cap closing the high end of the oil channel at the dais
    add_face([(cx - channel_hw, FLOOR, z_back), (cx + channel_hw, FLOOR, z_back),
              (cx + channel_hw, y_hi - 0.02, z_back), (cx - channel_hw, y_hi - 0.02, z_back)], 'stone', 0, (0, 0, -1))

    # ---- NATURAL TAPERED FLOOR FEED TONGUE & IGNITION CATCH BASIN (z = -106.60 -> -105.50) ----
    # Low carved sandstone feed channel running flush on the floor from the raked ramp foot back to the
    # ruled baseline stone lip (z = -105.50), flaring gently into a low ignition catch basin so visible oil
    # (inner edge x = -0.637, z = -105.55) matches/beats the installed reach from [-0.25, -3.5, -105.375]
    # and meets the held torch tip horizontally at the exact ignition tick while keeping the foreground open.
    feed_stations = [
        # (z, outer_hw, channel_hw, rim_y)
        (-106.60, hx,    0.072, y_lo),
        (-106.20, 0.235, 0.125, -3.418),
        (-105.82, 0.250, 0.175, -3.424),
        (-105.50, 0.245, 0.170, -3.430),
    ]
    fbev = 0.015
    for fi in range(len(feed_stations) - 1):
        za, ohw_a, chw_a, ya = feed_stations[fi]
        zb, ohw_b, chw_b, yb = feed_stations[fi + 1]
        for curb_s in (-1, 1):
            if curb_s < 0:
                oa0, oa1 = cx - ohw_a, cx - chw_a
                ob0, ob1 = cx - ohw_b, cx - chw_b
                ia0, ia1 = oa0 + fbev, oa1 - 0.008
                ib0, ib1 = ob0 + fbev, ob1 - 0.008
            else:
                oa0, oa1 = cx + chw_a, cx + ohw_a
                ob0, ob1 = cx + chw_b, cx + ohw_b
                ia0, ia1 = oa0 + 0.008, oa1 - fbev
                ib0, ib1 = ob0 + 0.008, ob1 - fbev
            b_pts = [(oa0, FLOOR, za), (oa1, FLOOR, za), (ob1, FLOOR, zb), (ob0, FLOOR, zb)]
            s_pts = [(oa0, ya - fbev, za), (oa1, ya - 0.008, za), (ob1, yb - 0.008, zb), (ob0, yb - fbev, zb)]
            t_pts = [(ia0, ya, za), (ia1, ya, za), (ib1, yb, zb), (ib0, yb, zb)]
            for ra, rb in ((b_pts, s_pts), (s_pts, t_pts)):
                for i in range(4):
                    k = (i + 1) % 4
                    if i == 0: want = (0, 0, -1)
                    elif i == 1: want = (1, 0, 0)
                    elif i == 2: want = (0, 0, 1)
                    else: want = (-1, 0, 0)
                    if ra is s_pts:
                        want = (want[0], 0.5, want[2])
                    add_face([ra[i], ra[k], rb[k], rb[i]], 'stone', 0, want)
            add_face(t_pts, 'stone', 0, (0, 1, 0))
        # Dark recessed oil bed inside the feed tongue
        bed_y = FLOOR + 0.016
        add_face([(cx - chw_a, bed_y, za), (cx + chw_a, bed_y, za),
                  (cx + chw_b, bed_y, zb), (cx - chw_b, bed_y, zb)], 'granite', 0, (0, 1, 0))
        # Inner feed-tongue walls
        add_face([(cx - chw_a, bed_y, za), (cx - chw_b, bed_y, zb),
                  (cx - chw_b, yb, zb), (cx - chw_a, ya, za)], 'stone', 0, (1, 0, 0))
        add_face([(cx + chw_a, bed_y, za), (cx + chw_a, ya, za),
                  (cx + chw_b, yb, zb), (cx + chw_b, bed_y, zb)], 'stone', 0, (-1, 0, 0))
    # Front carved stone lip closing the ignition catch basin at z = -105.50
    z_lip, ohw_l, chw_l, y_lip = feed_stations[-1]
    z_lip_in = z_lip - 0.055
    add_worn_block(cx - ohw_l, cx + ohw_l, FLOOR, y_lip, z_lip_in, z_lip,
                   'stone', 0, seed_id=390 + (0 if side_sign < 0 else 10), bevel=0.012, jit=0.003, clamp_top_y=y_lip)

raked_short_trough('Short fire trough, left of the steps', -1)
raked_short_trough('Short fire trough, right of the steps', 1)

# ---- 5. FLOOR RUBBLE CHIPS & BROAD CONTACT PATCHES (S10 foreground grit & edge debris) ----
def add_rubble_chip(cx, cz, rx, ry, rz, yaw, mat, sid):
    ca, sa = math.cos(yaw), math.sin(yaw)
    def rot(lx, ly, lz):
        return (cx + lx * ca - lz * sa, FLOOR + ly, cz + lx * sa + lz * ca)
    # 5-sided irregular low stone chunk
    b_pts, t_pts = [], []
    for k in range(5):
        ang = 2 * math.pi * k / 5 + (h01(sid, k) - 0.5) * 0.4
        rr = 0.75 + 0.45 * h01(sid + 3, k * 2.1)
        b_pts.append(rot(math.cos(ang) * rx * rr, 0.0, math.sin(ang) * rz * rr))
        t_pts.append(rot(math.cos(ang) * rx * rr * 0.62, ry * (0.7 + 0.4 * h01(sid + 9, k)), math.sin(ang) * rz * rr * 0.62))
    for k in range(5):
        j = (k + 1) % 5
        add_face([b_pts[k], b_pts[j], t_pts[j], t_pts[k]], mat, 0, (b_pts[k][0] - cx, 0.4, b_pts[k][2] - cz))
    add_face(t_pts, mat, 0, (0, 1, 0))

rng_r = np.random.default_rng(808)
for idx in range(110):
    # Concentrate rubble in foreground floor (z in [-107.4, -105.15]) and along dais/trough bases
    if idx < 75:
        rx_c = float(rng_r.uniform(-2.35, 2.35))
        rz_c = float(rng_r.uniform(-107.42, -105.15))
        # keep clear of the raked trough footprints
        if (0.50 < abs(rx_c) < 1.12) and (-107.55 < rz_c < -105.45):
            continue
    else:
        # banked right along the outer edges of the raked troughs and step corners
        side = -1 if idx % 2 == 0 else 1
        rx_c = side * float(rng_r.uniform(1.08, 1.95))
        rz_c = float(rng_r.uniform(-107.85, -105.55))
    size_r = float(rng_r.uniform(0.025, 0.085))
    h_r = float(rng_r.uniform(0.012, 0.036))
    mat_r = 'granite' if idx % 3 == 0 else 'stone'
    add_rubble_chip(rx_c, rz_c, size_r, h_r, size_r * float(rng_r.uniform(0.65, 1.35)),
                    float(rng_r.uniform(0, math.tau)), mat_r, 500 + idx)

# ---- 6. SUN RELIEFS (LARGER, HEROIC S10 SCALE) & BRAZIERS ----
def sun(idx):
    c, nrm, t = SUNS[idx]
    def pt(r, ang, h):
        return tuple(c[k] + t[k] * r * math.cos(ang) + (r * math.sin(ang) if k == 1 else 0) + nrm[k] * (h + PANEL_OUT) for k in range(3))
    rings = [(0.0, 0.068), (0.12, 0.062), (0.22, 0.044), (0.29, 0.020), (0.32, 0.020), (0.34, 0.004)]
    N = 24
    for (r0, h0), (r1, h1) in zip(rings[:-1], rings[1:]):
        for i in range(N):
            a0, a1 = 2 * math.pi * i / N, 2 * math.pi * (i + 1) / N
            pts = [pt(0, 0, h0), pt(r1, a0, h1), pt(r1, a1, h1)] if r0 == 0 else [pt(r0, a0, h0), pt(r1, a0, h1), pt(r1, a1, h1), pt(r0, a1, h0)]
            add_face(pts, 'gold', 0, nrm, 3 + idx, True)
    for i in range(24):
        a = 2 * math.pi * (i + 0.5) / 24
        long_ray = (i % 2 == 0)
        r0, r1, w = 0.37, (0.80 if long_ray else 0.58), math.radians(4.4 if long_ray else 3.3)
        bl, br, rb, tip = pt(r0, a - w, 0.004), pt(r0, a + w, 0.004), pt(r0, a, 0.032), pt(r1, a, 0.005)
        add_face([bl, rb, tip], 'gold', 0, nrm, 3 + idx)
        add_face([rb, br, tip], 'gold', 0, nrm, 3 + idx)
        add_face([bl, br, rb], 'gold', 0, tuple(c[k] - rb[k] for k in range(3)), 3 + idx)

for i in range(3):
    sun(i)

BRAZ = [
    (0.0, 0.0), (0.17, 0.0), (0.17, 0.03), (0.06, 0.07), (0.03, 0.11), (0.03, 0.50),
    (0.045, 0.53), (0.03, 0.56), (0.03, 0.86), (0.06, 0.91), (0.14, 0.95), (0.22, 1.02),
    (0.25, 1.10), (0.225, 1.10), (0.19, 1.03), (0.0, 0.99),
]
for b in BRAZIERS:
    lathe(b, BRAZ, 14, 'bronze', 0)
th = TORCH_HOLDER
lathe((th[0], th[1] - 0.08, th[2]), [(0.0, 0.0), (0.035, 0.0), (0.05, 0.14), (0.062, 0.16), (0.047, 0.16), (0.032, 0.04), (0.0, 0.04)], 12, 'bronze', 0)
loft(th[0], (th[2] + ZNEAR) / 2, [(0.015, (ZNEAR - th[2]) / 2, th[1] - 0.04), (0.015, (ZNEAR - th[2]) / 2, th[1])], 'bronze', 0, cap_last='up', cap_first='down')

# ---- 7. MONOLITHIC BLACK GRANITE SARCOPHAGUS BASE (part 1) & CLEAN BEVELED LID (part 2) ----
bx, bz = BOX['centre'][0], BOX['centre'][2]
hx, hz = BOX['size'][0] / 2, BOX['size'][2] / 2
y0, y1 = lo('Sarcophagus box')[1], hi('Sarcophagus box')[1]
CH = 0.025

# Monolithic dark granite box: clean lower body (NO distracting gold rectangles), crisp inlaid gold zigzag frieze
loft(bx, bz, [
    (hx + 0.045, hz + 0.045, y0), (hx + 0.045, hz + 0.045, y0 + 0.055), (hx, hz, y0 + 0.085),
    (hx, hz, ZIG_Y0), (hx + 0.006, hz + 0.006, ZIG_Y0, 'down'),
    (hx + 0.006, hz + 0.006, ZIG_Y0 + ZIG_H, None, 'trim', 2), (hx, hz, ZIG_Y0 + ZIG_H, 'up'),
    (hx, hz, y1 - 0.045), (hx + 0.024, hz + 0.024, y1 - 0.020), (hx + 0.024, hz + 0.024, y1),
    (hx - BOX_WALL, hz - BOX_WALL, y1, 'up'), (hx - BOX_WALL, hz - BOX_WALL, y0 + BOX_BOTTOM, 'in'),
], 'granite', 1, cap_last='up', ch=CH)

# Clean monolithic beveled overhanging granite lid (matches S10 & S11, exact layout height 0.25 m, overhang 0.032 <= 0.04)
ly0, ly1 = lo('Sarcophagus lid')[1], hi('Sarcophagus lid')[1]
loft(LID['centre'][0], LID['centre'][2], [
    (hx + 0.032, hz + 0.032, ly0),
    (hx + 0.032, hz + 0.032, ly0 + 0.115),
    (hx - 0.065, hz - 0.065, ly0 + 0.225),
    (hx - 0.085, hz - 0.085, ly1),
], 'granite', 2, cap_last='up', cap_first='down', ch=CH)

# ---- 8. FIRST UV SET ----
for f in bm.faces:
    f.normal_update()
    n = lay(f.normal)
    ax = max(range(3), key=lambda i: abs(n[i]))
    m = MATS[f.material_index]
    tag = f[tagL]
    for lp in f.loops:
        x, y, z = lay(lp.vert.co)
        if tag >= 3:
            c, _, t = SUNS[tag - 3]
            u = 0.5 + ((x - c[0]) * t[0] + (z - c[2]) * t[2]) / 3.0
            v = 0.5 + (y - c[1]) / 3.0
        elif m == 'gold':
            if ax == 0:
                u, v = (z - ZFAR) / PANEL_Z, (y - FLOOR) / PANEL_H
            elif ax == 2:
                u, v = (x - XMIN) / PANEL_X, (y - FLOOR) / PANEL_H
            else:
                u, v = x / 2, z / 2
        elif m == 'trim':
            yb, h, v0 = (BAND_Y0, BAND_Y1 - BAND_Y0, 0.5) if tag == 1 else (ZIG_Y0, ZIG_H, 0.0)
            u = (z if ax == 0 else x) / 0.45
            v = v0 + 0.02 + 0.46 * min(max((y - yb) / h, 0.0), 1.0)
        elif m == 'star':
            if ax == 2:
                # Vertical arched tympanum (z = constant): planar (x, y) unwrap so stars never stretch!
                u, v = x / TILE['star'], y / TILE['star']
            else:
                # Curved barrel vault: unwrap smoothly along arc length and z
                arc = math.atan2(y - BAND_Y1, -x) * 3.125
                u, v = arc / TILE['star'], z / TILE['star']
        else:
            T = TILE[m]
            if ax == 0:
                u, v = z / T, y / T
            elif ax == 1:
                u, v = x / T, z / T
            else:
                u, v = x / T, y / T
        lp[uv0].uv = (u, v)

bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6)
TRIS = {p: sum(len(f.verts) - 2 for f in bm.faces if f[partL] == p) for p in (0, 1, 2)}
print('TRIS', TRIS, sum(TRIS.values()))

# ---- 9. MAP SETS DRAWN BY CODE (NUMPY) ----
def write_png(path, a):
    a = np.ascontiguousarray(a.astype(np.uint8))
    h, w, c = a.shape
    sub = a.copy()
    sub[:, 1:] = a[:, 1:] - a[:, :-1]
    raw = np.concatenate([np.full((h, 1), 1, np.uint8), sub.reshape(h, w * c)], axis=1).tobytes()
    def ch(t, d):
        return struct.pack('>I', len(d)) + t + d + struct.pack('>I', zlib.crc32(t + d) & 0xffffffff)
    open(path, 'wb').write(
        b'\x89PNG\r\n\x1a\n'
        + ch(b'IHDR', struct.pack('>IIBBBBB', w, h, 8, 2, 0, 0, 0))
        + ch(b'IDAT', zlib.compress(raw, 9))
        + ch(b'IEND', b'')
    )

def fbm(h, w, beta, seed, kmin=0.0):
    rng = np.random.default_rng(seed)
    F = np.fft.fft2(rng.standard_normal((h, w)))
    ky = np.fft.fftfreq(h)[:, None] * h
    kx = np.fft.fftfreq(w)[None, :] * w
    k = np.sqrt(kx * kx + ky * ky)
    k[0, 0] = 1
    F = F / k ** beta
    F[k < kmin] = 0
    F[0, 0] = 0
    out = np.real(np.fft.ifft2(F))
    return (out - out.mean()) / (out.std() + 1e-9)

def normal_from(hgt, strength):
    dx = (np.roll(hgt, -1, 1) - np.roll(hgt, 1, 1)) * 0.5 * strength
    dy = (np.roll(hgt, -1, 0) - np.roll(hgt, 1, 0)) * 0.5 * strength
    n = np.stack([-dx, dy, np.ones_like(hgt)], -1)
    n /= np.linalg.norm(n, axis=-1, keepdims=True)
    return np.clip((n * 0.5 + 0.5) * 255 + 0.5, 0, 255)

def rgb(col, shade):
    return np.clip(np.array(col, float)[None, None, :] * shade[..., None], 0, 255)

def orm(o, r, m):
    return np.clip(np.stack([o, r, m], -1) * 255 + 0.5, 0, 255)

def star_mask(h, w, cx, cy, R, rot=0.0):
    yy, xx = np.mgrid[0:h, 0:w]
    dx, dy = xx - cx, -(yy - cy)
    r = np.hypot(dx, dy)
    th = (np.arctan2(dy, dx) - math.pi / 2 - rot) % (2 * math.pi / 5)
    phi = np.abs(th - math.pi / 5)
    phi = math.pi / 5 - phi
    rin = R * 0.42
    edge = R * rin * math.sin(math.pi / 5) / (R * np.sin(phi) + rin * np.sin(math.pi / 5 - phi) + 1e-9)
    return np.clip(edge - r + 0.5, 0, 1)

def lerp(a, b, t):
    return a * (1 - t[..., None]) + b * t[..., None]

MAPS = {}
def put(name, alb, hgt, strength, o, r, m):
    MAPS[name] = {}
    for kind, arr in (('albedo', alb), ('normal', normal_from(hgt, strength)), ('orm', orm(o, r, m))):
        fn = f'burial_{name}_{kind}.png'
        write_png(os.path.join(OUT, fn), arr)
        MAPS[name][kind] = fn

one = lambda h, w: np.ones((h, w))

# Gold sheet: luminous brushed hammered gold with gentle undulations and subtle vertical seams
S = 1024
yy, xx = np.mgrid[0:S, 0:S]
edge = np.minimum(np.minimum(xx, S - 1 - xx), np.minimum(yy, S - 1 - yy)).astype(float)
seam = np.clip(1 - edge / 3.5, 0, 1)
pillow = np.clip(edge / 110.0, 0, 1) ** 0.45
broad = fbm(S, S, 2.7, 11, 2)
dents = fbm(S, S, 2.2, 14, 7)
fine = fbm(S, S, 1.3, 12, 36)
soot = np.clip(fbm(S, S, 2.3, 15, 2) * 0.20 + 0.18, 0, 1)
hg_gold = broad * 1.2 + dents * 0.55 + fine * 0.14 + pillow * 2.2 - seam * 3.8
gold_shade = (1.04 + broad * 0.05 - soot * 0.12) * (1.0 - seam * 0.42)
put('gold',
    rgb((244, 196, 98), gold_shade),
    hg_gold, 0.40,
    one(S, S) - seam * 0.28,
    np.clip(0.24 + soot * 0.12 + broad * 0.04 + fine * 0.03 + seam * 0.30, 0.18, 0.78),
    np.clip(0.96 - soot * 0.08 - seam * 0.18, 0.72, 1.0))

# Sandstone: deeper weathered desert limestone with broad contact mottling & organic joints
jx = np.minimum((xx + (yy // 512) * 256) % 512, 511 - (xx + (yy // 512) * 256) % 512)
jy = np.minimum(yy % 512, 511 - yy % 512)
joint = np.clip(1 - np.minimum(jx, jy) / 4.0, 0, 1)
grain = fbm(S, S, 1.5, 21, 4)
blot = fbm(S, S, 2.5, 22, 1)
grit_patch = np.clip(fbm(S, S, 2.1, 23, 3) * 0.5 + 0.25, 0, 1)
stone_shade = (0.90 + blot * 0.12 + grain * 0.05 - grit_patch * 0.22) * (1 - joint * 0.55)
put('stone',
    rgb((126, 102, 74), stone_shade),
    grain * 1.1 + blot * 1.6 - joint * 6.5, 0.88,
    1.0 - joint * 0.55 - grit_patch * 0.18,
    np.clip(0.87 + grain * 0.05 + grit_patch * 0.06, 0.74, 1.0),
    np.zeros((S, S)))

# Black speckled granite: monolithic dark obsidian-granite with crisp mineral flecks (no white splatter!)
G = 512
rngg = np.random.default_rng(31)
fl = rngg.random((G, G))
fleck = (fl > 0.982).astype(float) * rngg.random((G, G))
gb = fbm(G, G, 1.8, 32)
chalk = np.clip((fbm(G, G, 2.4, 33, 2) - 0.85) * 1.2, 0, 1)
gran_alb = np.clip(rgb((24, 23, 26), 1 + gb * 0.08) + fleck[..., None] * 62 + chalk[..., None] * np.array([14, 13, 12]), 0, 255)
put('granite',
    gran_alb,
    gb * 0.65 + fleck * 0.45, 0.42,
    one(G, G),
    np.clip(0.34 + gb * 0.05 + fleck * 0.08 + chalk * 0.18, 0.24, 0.72),
    np.zeros((G, G)))

# Deep midnight-blue vaulted star ceiling (rich indigo so firelight doesn't turn it brown)
rs = np.random.default_rng(41)
sm = np.zeros((S, S))
placed = []
while len(placed) < 42:
    cx_s, cy_s = rs.uniform(36, S - 36), rs.uniform(36, S - 36)
    if all(math.hypot(cx_s - a, cy_s - b) > 92 for a, b in placed):
        placed.append((cx_s, cy_s))
        sm = np.maximum(sm, star_mask(S, S, cx_s, cy_s, rs.uniform(13, 20), rs.uniform(0, 1.2)))
pb = fbm(S, S, 2.1, 42)
put('star',
    lerp(rgb((24, 42, 92), 1 + pb * 0.14), rgb((232, 190, 96), one(S, S)), sm),
    sm * 2.8 + pb * 0.4, 0.70,
    one(S, S),
    0.84 - sm * 0.46,
    sm * 0.92)

# Trims: top half blue star frieze with gold borders; bottom half bold crisp gold double-chevron zigzag on dark granite
TW, TH = 512, 256
ty, tx = np.mgrid[0:TH, 0:TW]
g = np.zeros((TH, TW))
top = ty < 128
yb = ty % 128
g = np.maximum(g, ((yb < 11) | (yb > 116)).astype(float))
for cxs in (128, 384):
    g = np.maximum(g, star_mask(TH, TW, cxs, 64, 38) * top)
# Bold double-chevron zigzag matching S10
tri = np.abs(((tx % 64) / 64.0) * 2 - 1)
for off in (0, 20):
    g = np.maximum(g, (np.clip(1 - np.abs((yb - 24 - off) - tri * 58) / 4.2, 0, 1)) * (~top))
ground = np.where(top[..., None], rgb((18, 32, 68), one(TH, TW)), rgb((24, 23, 25), one(TH, TW)))
tn = fbm(TH, TW, 1.6, 51)
put('trim',
    lerp(ground, rgb((236, 188, 86), 1 + tn * 0.04), g),
    g * 3.2 + tn * 0.4, 0.85,
    one(TH, TW),
    np.where(top, 0.84, 0.38) * (1 - g) + g * 0.30,
    g * 0.94)

# Dark patinated bronze
Bz = 256
bb = fbm(Bz, Bz, 1.8, 61)
put('bronze',
    rgb((70, 52, 34), 1 + bb * 0.10),
    bb, 0.65,
    one(Bz, Bz),
    np.clip(0.56 + bb * 0.07, 0.3, 0.9),
    one(Bz, Bz) * 0.85)

# ---- 10. LIGHTMAP UV & CYCLES FIRELIGHT BAKE ----
for o in list(bpy.data.objects):
    bpy.data.objects.remove(o, do_unlink=True)
me = bpy.data.meshes.new('burial_all')
bm.to_mesh(me)
ob = bpy.data.objects.new('burial_all', me)
bpy.context.scene.collection.objects.link(ob)

BAKE_COL = {
    'gold': (0.76, 0.52, 0.18),
    'stone': (0.24, 0.17, 0.11),
    'granite': (0.022, 0.021, 0.022),
    'star': (0.03, 0.05, 0.12),
    'trim': (0.28, 0.21, 0.10),
    'bronze': (0.07, 0.045, 0.025),
}
LM = 1024
lm_img = bpy.data.images.new('burial_light', LM, LM, alpha=False, float_buffer=True)
mats = {}
for m in MATS:
    mt = bpy.data.materials.new('burial_' + m)
    mt.use_nodes = True
    nt = mt.node_tree
    nt.nodes.clear()
    out_n = nt.nodes.new('ShaderNodeOutputMaterial')
    d = nt.nodes.new('ShaderNodeBsdfDiffuse')
    d.inputs['Color'].default_value = (*BAKE_COL[m], 1)
    nt.links.new(d.outputs[0], out_n.inputs[0])
    t = nt.nodes.new('ShaderNodeTexImage')
    t.image = lm_img
    t.name = 'LM'
    nt.nodes.active = t
    t.select = True
    me.materials.append(mt)
    mats[m] = mt

bpy.context.view_layer.objects.active = ob
ob.select_set(True)
me.uv_layers['Lightmap'].active = True
me.uv_layers['UVMap'].active_render = True
bpy.ops.object.mode_set(mode='EDIT')
bpy.ops.mesh.select_all(action='SELECT')
bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=0.016, area_weight=0.0, correct_aspect=True, scale_to_bounds=False)
bpy.ops.object.mode_set(mode='OBJECT')

# Bake-only golden fire sheets: strong back wall fire + sloped raked front trough fire sheets
def make_em(name, col, strength):
    em = bpy.data.materials.new(name)
    em.use_nodes = True
    e = em.node_tree.nodes.new('ShaderNodeEmission')
    e.inputs['Color'].default_value = (*col, 1)
    e.inputs['Strength'].default_value = strength
    em.node_tree.links.new(e.outputs[0], em.node_tree.nodes['Material Output'].inputs[0])
    return em

em_back = make_em('burial_fire_back_bake', (1.0, 0.64, 0.24), 13.5)
em_front = make_em('burial_fire_front_bake', (1.0, 0.56, 0.18), 5.4)
em_vault_cool = make_em('burial_vault_cool_bake', (0.36, 0.54, 0.92), 1.4)

def add_flame_sheet(name, c, s, mat, rot_x_rad=0.0):
    bpy.ops.mesh.primitive_cube_add(size=1, location=P(*c))
    o = bpy.context.active_object
    o.name = name
    o.scale = (s[0], s[2], s[1])
    o.rotation_euler = (rot_x_rad, 0.0, 0.0)
    o.data.materials.append(mat)
    return o

ch_top = hi('Fire channel along the back wall')[1]
ch_c = SOL['Fire channel along the back wall']['centre']
add_flame_sheet('fire_back', (0, ch_top + 0.18, ch_c[2]), (XMAX - XMIN - 0.25, 0.52, 0.06), em_back)

# Raked front flame sheets pitched along the shortened ramp (z=-106.60 -> -107.50, y=-3.410 -> -2.975)
slope_rad = math.atan2(-2.975 - (-3.410), 0.90)
for nm in ('Short fire trough, left of the steps', 'Short fire trough, right of the steps'):
    c = SOL[nm]['centre']
    add_flame_sheet('fire_' + nm.split(',')[1].split()[0],
                    (c[0], (-3.410 + -2.975) * 0.5 + 0.10, (-106.60 + -107.50) * 0.5),
                    (0.05, 0.24, 0.78), em_front, rot_x_rad=slope_rad)

# Soft cool slate-blue zenith sky glow inside the barrel vault (bake-only) to match S10's blue starry vault mist
add_flame_sheet('vault_cool_zenith', (0.0, 0.36, -109.2), (2.4, 0.03, 4.2), em_vault_cool)

sc = bpy.context.scene
sc.render.engine = 'CYCLES'
sc.cycles.device = 'CPU'
sc.cycles.samples = 96
sc.cycles.max_bounces = 4
sc.world = bpy.data.worlds.new('black')
sc.world.use_nodes = True
sc.world.node_tree.nodes['Background'].inputs[1].default_value = 0.0

bpy.ops.object.select_all(action='DESELECT')
ob.select_set(True)
bpy.context.view_layer.objects.active = ob
bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'}, margin=6, uv_layer='Lightmap')

px = np.array(lm_img.pixels[:], dtype=np.float32).reshape(LM, LM, 4)[::-1, :, :3]
lum = px.max(-1)
LIGHT_SCALE = float(np.percentile(lum[lum > 1e-4], 99.5))
enc = np.clip(px / LIGHT_SCALE, 0, 1)
enc = np.where(enc <= 0.0031308, enc * 12.92, 1.055 * enc ** (1 / 2.4) - 0.055)
write_png(os.path.join(OUT, 'burial_light_fires.png'), np.clip(enc * 255 + 0.5, 0, 255))
print('LIGHT_SCALE', LIGHT_SCALE, 'mean', float(lum.mean()))

# ---- 11. PBR MATERIALS & EXPORT THREE GLBs ----
for m in MATS:
    nt = mats[m].node_tree
    nt.nodes.clear()
    out_n = nt.nodes.new('ShaderNodeOutputMaterial')
    p = nt.nodes.new('ShaderNodeBsdfPrincipled')
    nt.links.new(p.outputs[0], out_n.inputs[0])
    def tex(kind, cs):
        t = nt.nodes.new('ShaderNodeTexImage')
        t.image = bpy.data.images.load(os.path.join(OUT, MAPS[m][kind]))
        t.image.colorspace_settings.name = cs
        return t
    a = tex('albedo', 'sRGB')
    nt.links.new(a.outputs[0], p.inputs['Base Color'])
    o = tex('orm', 'Non-Color')
    sep = nt.nodes.new('ShaderNodeSeparateColor')
    nt.links.new(o.outputs[0], sep.inputs[0])
    nt.links.new(sep.outputs[1], p.inputs['Roughness'])
    nt.links.new(sep.outputs[2], p.inputs['Metallic'])
    n = tex('normal', 'Non-Color')
    nm = nt.nodes.new('ShaderNodeNormalMap')
    nm.uv_map = 'UVMap'
    nt.links.new(n.outputs[0], nm.inputs['Color'])
    nt.links.new(nm.outputs[0], p.inputs['Normal'])
    p.inputs['Emission Strength'].default_value = 0.0

bpy.ops.wm.save_as_mainfile(filepath=os.path.join(WORK, 'burial_r1.blend'))

bm2 = bmesh.new()
bm2.from_mesh(me)
pl = bm2.faces.layers.int['part']
FILES = {0: 'burial_chamber.glb', 1: 'burial_sarcophagus_base.glb', 2: 'burial_sarcophagus_lid.glb'}
NAMES = {0: 'burial_chamber', 1: 'burial_sarcophagus_base', 2: 'burial_sarcophagus_lid'}
ob.hide_set(True)

for p in (0, 1, 2):
    b = bm2.copy()
    l = b.faces.layers.int['part']
    bmesh.ops.delete(b, geom=[f for f in b.faces if f[l] != p], context='FACES')
    if p == 2:
        bmesh.ops.translate(b, verts=b.verts, vec=-P(*LID_REST))
    m2 = bpy.data.meshes.new(NAMES[p])
    b.to_mesh(m2)
    b.free()
    for m in MATS:
        m2.materials.append(mats[m])
    o2 = bpy.data.objects.new(NAMES[p], m2)
    sc.collection.objects.link(o2)
    bpy.ops.object.select_all(action='DESELECT')
    o2.select_set(True)
    bpy.context.view_layer.objects.active = o2
    bpy.ops.export_scene.gltf(
        filepath=os.path.join(OUT, FILES[p]),
        export_format='GLB',
        use_selection=True,
        export_apply=True,
        export_yup=True,
        export_image_format='NONE',
        export_materials='EXPORT',
        export_texcoords=True,
        export_normals=True,
        export_tangents=False,
        export_extras=False,
    )
    bpy.data.objects.remove(o2, do_unlink=True)

# ---- 12. MANIFEST ----
def entry(fn, kind, **kw):
    d = open(os.path.join(OUT, fn), 'rb').read()
    return {'path': 'public/assets/burial/chamber/' + fn, 'kind': kind, 'bytes': len(d), 'sha256': hashlib.sha256(d).hexdigest(), **kw}

files = [entry(FILES[p], 'model', mesh=NAMES[p], triangles=TRIS[p]) for p in (0, 1, 2)]
for m in MATS:
    for kind in ('albedo', 'normal', 'orm'):
        files.append(entry(MAPS[m][kind], kind, material='burial_' + m))
files.append(entry('burial_light_fires.png', 'lightmap'))
total_bytes = sum(f['bytes'] for f in files)
manifest = {
    'unit': 'burial',
    'areaId': '8',
    'lightGroup': 'fires',
    'textureFormatNote': 'PNG; albedo sRGB, normal (y up) and orm linear; orm = occlusion, roughness, metal in R, G, B; map sets are drawn by code and wrap on the first UV set; the sheet of baked firelight lies on the second UV set, sRGB-coded, linear value = decoded value x light.scale.',
    'meshes': {NAMES[p]: {'glb': FILES[p], 'triangles': TRIS[p], 'moves': p == 2} for p in (0, 1, 2)},
    'materials': {'burial_' + m: {**MAPS[m], 'emissive': [0, 0, 0]} for m in MATS},
    'light': {
        'file': 'burial_light_fires.png',
        'uvSet': 1,
        'scale': round(LIGHT_SCALE, 5),
        'width': LM,
        'height': LM,
        'fires': [f['name'] for f in AREA['fires']],
        'bakedWith': 'Cycles diffuse, direct and bounced, 96 samples',
    },
    'lid': {'mesh': 'burial_sarcophagus_lid', 'restCentre': LID_REST, 'origin': 'rest centre', 'slides': '+x'},
    'budget': {'trianglesMax': 40000, 'bytesMax': 15 * 1024 * 1024},
    'totals': {'triangles': sum(TRIS.values()), 'bytes': total_bytes, 'megabytes': round(total_bytes / 1048576, 3)},
    'files': files,
}
json.dump(manifest, open(os.path.join(OUT, 'manifest.json'), 'w'), indent=2)
open(os.path.join(OUT, 'manifest.json'), 'a').write('\n')
print('TOTALS', manifest['totals'])
open(os.path.join(WORK, 'build.done'), 'w').write('ok\n')
