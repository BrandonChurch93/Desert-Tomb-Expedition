# Burial chamber (area 8): hall shell, door piers, raised floor, fire troughs, sun reliefs, braziers,
# sarcophagus base with plinth and its separate lid. Built by script from world/layout.json.
# Run: blender --background --python pipeline/blender/burial/build_burial.py
# Writes public/assets/burial/chamber/ (three .glb, map sets, one sheet of baked firelight, manifest.json)
# and a working .blend under out/work/burial/ (never committed).
import bpy, bmesh, os, json, math, zlib, struct, hashlib
import numpy as np
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, '..', '..', '..'))
OUT = os.path.join(REPO, 'public', 'assets', 'burial', 'chamber')
WORK = os.path.join(REPO, 'out', 'work', 'burial')
os.makedirs(OUT, exist_ok=True); os.makedirs(WORK, exist_ok=True)

LAYOUT = json.load(open(os.path.join(REPO, 'world', 'layout.json')))
AREA = next(a for a in LAYOUT['areas'] if a.get('unit') == 'burial')
SOL = {s['name']: s for s in AREA['solids']}
def lo(name): s = SOL[name]; return [s['centre'][i] - s['size'][i] / 2 for i in range(3)]
def hi(name): s = SOL[name]; return [s['centre'][i] + s['size'][i] / 2 for i in range(3)]

XMIN, XMAX = AREA['bounds']['min'][0], AREA['bounds']['max'][0]
ZFAR, ZNEAR = AREA['bounds']['min'][2], AREA['bounds']['max'][2]
FLOOR, CEIL = AREA['bounds']['min'][1], AREA['bounds']['max'][1]
BAND_Y0, BAND_Y1 = lo('Star band round the wall top (back wall part)')[1], hi('Star band round the wall top (back wall part)')[1]
DOOR = AREA['openings'][0]
DOOR_HW = DOOR['width'] / 2; DOOR_TOP = DOOR['centre'][1] + DOOR['height'] / 2
BOX, LID = SOL['Sarcophagus box'], SOL['Sarcophagus lid']
LID_REST = LID['centre']
# CHOSEN (src/world/burial/spec.ts): sun discs, braziers, the walker's torch holder, wall and floor thickness of the box.
SUNS = [((0.0, -1.72, ZFAR), (0, 0, 1), (1, 0, 0)), ((XMIN, -1.68, -108.55), (1, 0, 0), (0, 0, 1)), ((XMAX, -1.68, -108.55), (-1, 0, 0), (0, 0, -1))]
BRAZIERS = [(-2.24, FLOOR, -106.15), (2.24, FLOOR, -106.15), (-2.35, FLOOR, -109.25), (2.35, FLOOR, -109.25)]
TORCH_HOLDER = (-1.42, -2.05, -105.08)
BOX_WALL, BOX_BOTTOM = 0.16, 0.14

MATS = ['gold', 'stone', 'granite', 'star', 'trim', 'bronze']
MI = {m: i for i, m in enumerate(MATS)}
TILE = {'stone': 2.5, 'granite': 1.5, 'star': 2.5, 'bronze': 0.5}
PANEL_H = (BAND_Y0 - FLOOR) / 2; PANEL_X = (XMAX - XMIN) / 3; PANEL_Z = (ZNEAR - ZFAR) / 4
ZIG_H = 0.14; ZIG_Y0 = hi('Sarcophagus box')[1] - 0.24

def P(x, y, z): return Vector((x, -z, y))          # layout (y up, -z in) -> Blender (z up)
def lay(v): return (v.x, v.z, -v.y)

bm = bmesh.new()
uv0 = bm.loops.layers.uv.new('UVMap'); uv1 = bm.loops.layers.uv.new('Lightmap')
partL = bm.faces.layers.int.new('part'); tagL = bm.faces.layers.int.new('tag')

def add_face(pts, mat, part, want, tag=0, smooth=False):
    f = bm.faces.new([bm.verts.new(P(*p)) for p in pts]); f.normal_update()
    n = lay(f.normal)
    if n[0] * want[0] + n[1] * want[1] + n[2] * want[2] < 0: f.normal_flip()
    f.material_index = MI[mat]; f[partL] = part; f[tagL] = tag; f.smooth = smooth
    return f

def loft(cx, cz, secs, mat, part, cap_last=None, cap_first=None, cap_mat=None, ch=0.0):
    # secs: (half x, half z, y[, hint, material, tag]); ch chamfers the four upright corners (eight sides)
    def corners(hx, hz, y):
        if ch <= 0: return [(cx - hx, y, cz - hz), (cx + hx, y, cz - hz), (cx + hx, y, cz + hz), (cx - hx, y, cz + hz)]
        return [(cx - hx + ch, y, cz - hz), (cx + hx - ch, y, cz - hz), (cx + hx, y, cz - hz + ch), (cx + hx, y, cz + hz - ch),
                (cx + hx - ch, y, cz + hz), (cx - hx + ch, y, cz + hz), (cx - hx, y, cz + hz - ch), (cx - hx, y, cz - hz + ch)]
    for a, b in zip(secs[:-1], secs[1:]):
        ca, cb = corners(*a[:3]), corners(*b[:3]); n = len(ca)
        hint = (b[3] if len(b) > 3 and b[3] else None) or ('up' if abs(a[2] - b[2]) < 1e-9 else 'out')
        m = (b[4] if len(b) > 4 and b[4] else None) or mat
        tg = b[5] if len(b) > 5 else 0
        for i in range(n):
            j = (i + 1) % n
            if hint == 'up': want = (0, 1, 0)
            elif hint == 'down': want = (0, -1, 0)
            else:
                d = ((ca[i][0] + ca[j][0]) / 2 - cx, 0, (ca[i][2] + ca[j][2]) / 2 - cz)
                want = d if hint == 'out' else (-d[0], 0, -d[2])
            add_face([ca[i], ca[j], cb[j], cb[i]], m, part, want, tg)
    if cap_last: add_face(corners(*secs[-1][:3]), cap_mat or mat, part, (0, 1 if cap_last == 'up' else -1, 0))
    if cap_first: add_face(corners(*secs[0][:3]), cap_mat or mat, part, (0, 1 if cap_first == 'up' else -1, 0))

def box(name, mat, part, bottom=False):
    a, b = lo(name), hi(name)
    cx, cz = (a[0] + b[0]) / 2, (a[2] + b[2]) / 2; hx, hz = (b[0] - a[0]) / 2, (b[2] - a[2]) / 2
    loft(cx, cz, [(hx, hz, a[1]), (hx, hz, b[1])], mat, part, cap_last='up', cap_first='down' if bottom else None)

def lathe(c, prof, n, mat, part):
    for (r0, h0), (r1, h1) in zip(prof[:-1], prof[1:]):
        dr, dh = r1 - r0, h1 - h0
        for i in range(n):
            a0, a1 = 2 * math.pi * i / n, 2 * math.pi * (i + 1) / n; am = (a0 + a1) / 2
            def pt(r, h, a): return (c[0] + r * math.cos(a), c[1] + h, c[2] + r * math.sin(a))
            pts = [pt(r0, h0, a0), pt(r1, h1, a0), pt(r1, h1, a1), pt(r0, h0, a1)]
            if r0 < 1e-9: pts = pts[:3]
            elif r1 < 1e-9: pts = [pts[0], pts[1], pts[3]]
            add_face(pts, mat, part, (dh * math.cos(am), -dr, dh * math.sin(am)), smooth=True)

# ---- hall shell (part 0) -------------------------------------------------------------------------------
add_face([(XMIN, FLOOR, ZNEAR), (XMAX, FLOOR, ZNEAR), (XMAX, FLOOR, ZFAR), (XMIN, FLOOR, ZFAR)], 'stone', 0, (0, 1, 0))
add_face([(XMIN, CEIL, ZNEAR), (XMAX, CEIL, ZNEAR), (XMAX, CEIL, ZFAR), (XMIN, CEIL, ZFAR)], 'star', 0, (0, -1, 0))
BAND_OUT = 0.025
PANEL_OUT, PANEL_BEVEL = 0.014, 0.035
def wall(p0, p1, nrm, y_from=FLOOR):
    def q(a, b, y0, y1, off, mat, tag=0):
        o = (nrm[0] * off, 0, nrm[2] * off)
        add_face([(a[0] + o[0], y0, a[1] + o[2]), (b[0] + o[0], y0, b[1] + o[2]), (b[0] + o[0], y1, b[1] + o[2]), (a[0] + o[0], y1, a[1] + o[2])], mat, 0, nrm, tag)
    # hammered gold sheets in relief: each panel stands PANEL_OUT proud inside a bevelled border, seams on the wall plane
    length = math.hypot(p1[0] - p0[0], p1[1] - p0[1]); ncol = max(1, round(length / 2.0))
    dx, dz = (p1[0] - p0[0]) / ncol, (p1[1] - p0[1]) / ncol; ux, uz = dx / (length / ncol), dz / (length / ncol)
    for i in range(ncol):
        for jrow in range(2):
            a = (p0[0] + dx * i, p0[1] + dz * i); b = (p0[0] + dx * (i + 1), p0[1] + dz * (i + 1))
            ya, yb = y_from + PANEL_H * jrow, y_from + PANEL_H * (jrow + 1); e = PANEL_BEVEL; o = (nrm[0] * PANEL_OUT, nrm[2] * PANEL_OUT)
            outer = [(a[0], ya, a[1]), (b[0], ya, b[1]), (b[0], yb, b[1]), (a[0], yb, a[1])]
            inner = [(a[0] + ux * e + o[0], ya + e, a[1] + uz * e + o[1]), (b[0] - ux * e + o[0], ya + e, b[1] - uz * e + o[1]),
                     (b[0] - ux * e + o[0], yb - e, b[1] - uz * e + o[1]), (a[0] + ux * e + o[0], yb - e, a[1] + uz * e + o[1])]
            add_face(inner, 'gold', 0, nrm)
            for k in range(4): add_face([outer[k], outer[(k + 1) % 4], inner[(k + 1) % 4], inner[k]], 'gold', 0, nrm)
    if y_from == FLOOR:
        q(p0, p1, BAND_Y0, BAND_Y1, BAND_OUT, 'trim', 1)
        for y, want in ((BAND_Y0, (0, -1, 0)), (BAND_Y1, (0, 1, 0))):
            add_face([(p0[0], y, p0[1]), (p1[0], y, p1[1]), (p1[0] + nrm[0] * BAND_OUT, y, p1[1] + nrm[2] * BAND_OUT), (p0[0] + nrm[0] * BAND_OUT, y, p0[1] + nrm[2] * BAND_OUT)], 'trim', 0, want, 1)
        q(p0, p1, BAND_Y1, CEIL, 0, 'star')
wall((XMIN, ZFAR), (XMAX, ZFAR), (0, 0, 1))
wall((XMIN, ZNEAR), (XMIN, ZFAR), (1, 0, 0))
wall((XMAX, ZNEAR), (XMAX, ZFAR), (-1, 0, 0))
NEAR_T = 0.02; ZIN = ZNEAR - NEAR_T
# near wall with the doorway (layout: 2.2 wide, 2.6 high): band and star strip run across, gold in three pieces
def near_piece(x0, x1, y0):
    add_face([(x0, y0, ZIN), (x1, y0, ZIN), (x1, BAND_Y0, ZIN), (x0, BAND_Y0, ZIN)], 'gold', 0, (0, 0, -1))
near_piece(XMIN, -DOOR_HW, FLOOR); near_piece(DOOR_HW, XMAX, FLOOR); near_piece(-DOOR_HW, DOOR_HW, DOOR_TOP)
add_face([(XMIN, BAND_Y0, ZIN - BAND_OUT), (XMAX, BAND_Y0, ZIN - BAND_OUT), (XMAX, BAND_Y1, ZIN - BAND_OUT), (XMIN, BAND_Y1, ZIN - BAND_OUT)], 'trim', 0, (0, 0, -1), 1)
add_face([(XMIN, BAND_Y1, ZIN), (XMAX, BAND_Y1, ZIN), (XMAX, CEIL, ZIN), (XMIN, CEIL, ZIN)], 'star', 0, (0, 0, -1))
# door piers and lintel (stone courses), inside the near wall. CHOSEN 0.22 wide, 0.30 deep (clear of the torch holder).
PIER_W, PIER_D = 0.22, 0.30
COURSES = 5; course = (DOOR_TOP - FLOOR) / COURSES
for sx in (-1, 1):
    secs = [(PIER_W / 2, PIER_D / 2, FLOOR)]
    for k in range(COURSES):
        ya = FLOOR + course * k
        secs += [(PIER_W / 2, PIER_D / 2, ya + course - 0.012), (PIER_W / 2 - 0.012, PIER_D / 2 - 0.012, ya + course - 0.012, 'up'),
                 (PIER_W / 2 - 0.012, PIER_D / 2 - 0.012, ya + course), (PIER_W / 2, PIER_D / 2, ya + course, 'down')]
    loft(sx * (DOOR_HW + PIER_W / 2), ZIN - PIER_D / 2, secs[:-1], 'stone', 0)
loft(0, ZIN - PIER_D / 2, [(DOOR_HW + PIER_W, PIER_D / 2, DOOR_TOP), (DOOR_HW + PIER_W, PIER_D / 2, DOOR_TOP + 0.3)], 'stone', 0, cap_last='up', cap_first='down')
# the near wall's outer face with its returns beside the piers and over the lintel: nothing stands open from the passage.
# It stands on the layout's bound; the wall's inner faces and the piers stand NEAR_T inside it (CHOSEN 0.02), so no
# two faces share a plane.
for (x0, x1, ya) in ((XMIN, -DOOR_HW, FLOOR), (DOOR_HW, XMAX, FLOOR), (-DOOR_HW, DOOR_HW, DOOR_TOP)):
    add_face([(x0, ya, ZNEAR), (x1, ya, ZNEAR), (x1, CEIL, ZNEAR), (x0, CEIL, ZNEAR)], 'stone', 0, (0, 0, 1))
for sx in (-1, 1):   # return jambs: the reveal from the outer face back to the piers
    add_face([(sx * DOOR_HW, FLOOR, ZNEAR), (sx * DOOR_HW, FLOOR, ZIN), (sx * DOOR_HW, DOOR_TOP, ZIN), (sx * DOOR_HW, DOOR_TOP, ZNEAR)], 'stone', 0, (-sx, 0, 0))
add_face([(-DOOR_HW, DOOR_TOP, ZNEAR), (DOOR_HW, DOOR_TOP, ZNEAR), (DOOR_HW, DOOR_TOP, ZIN), (-DOOR_HW, DOOR_TOP, ZIN)], 'stone', 0, (0, -1, 0))
# raised floor and its step (layout boxes)
def eased_box(name, ease=0.03):
    a, b = lo(name), hi(name); cx, cz = (a[0] + b[0]) / 2, (a[2] + b[2]) / 2; ex, ez = (b[0] - a[0]) / 2, (b[2] - a[2]) / 2
    loft(cx, cz, [(ex, ez, a[1]), (ex, ez, b[1] - ease), (ex - ease, ez - ease, b[1])], 'stone', 0, cap_last='up')
eased_box('Raised floor: platform'); eased_box('Raised floor: lower step')
# fire troughs: stone rim, dark bed
def trough(name, rim_x, rim_z, depth=0.1):
    a, b = lo(name), hi(name)
    cx, cz = (a[0] + b[0]) / 2, (a[2] + b[2]) / 2; hx, hz = (b[0] - a[0]) / 2, (b[2] - a[2]) / 2
    loft(cx, cz, [(hx, hz, a[1]), (hx, hz, b[1]), (hx - rim_x, hz - rim_z, b[1]), (hx - rim_x, hz - rim_z, b[1] - depth, 'in')], 'stone', 0, cap_last='up', cap_mat='granite')
trough('Fire channel along the back wall', 0.02, 0.09)
trough('Short fire trough, left of the steps', 0.09, 0.09); trough('Short fire trough, right of the steps', 0.09, 0.09)
# sun reliefs: domed disc and 24 rays, proud of the gold
def sun(idx):
    c, nrm, t = SUNS[idx]
    def pt(r, ang, h): return tuple(c[k] + t[k] * r * math.cos(ang) + (r * math.sin(ang) if k == 1 else 0) + nrm[k] * (h + PANEL_OUT) for k in range(3))
    rings = [(0.0, 0.055), (0.10, 0.05), (0.19, 0.035), (0.25, 0.016), (0.275, 0.016), (0.29, 0.003)]
    N = 24
    for (r0, h0), (r1, h1) in zip(rings[:-1], rings[1:]):
        for i in range(N):
            a0, a1 = 2 * math.pi * i / N, 2 * math.pi * (i + 1) / N
            pts = [pt(0, 0, h0), pt(r1, a0, h1), pt(r1, a1, h1)] if r0 == 0 else [pt(r0, a0, h0), pt(r1, a0, h1), pt(r1, a1, h1), pt(r0, a1, h0)]
            add_face(pts, 'gold', 0, nrm, 3 + idx, True)
    for i in range(24):
        a = 2 * math.pi * (i + 0.5) / 24; long = i % 2 == 0
        r0, r1, w = 0.34, (0.76 if long else 0.56), math.radians(4.2 if long else 3.2)
        bl, br, rb, tip = pt(r0, a - w, 0.003), pt(r0, a + w, 0.003), pt(r0, a, 0.026), pt(r1, a, 0.004)
        add_face([bl, rb, tip], 'gold', 0, nrm, 3 + idx); add_face([rb, br, tip], 'gold', 0, nrm, 3 + idx)
        add_face([bl, br, rb], 'gold', 0, tuple(c[k] - rb[k] for k in range(3)), 3 + idx)
for i in range(3): sun(i)
# braziers (unlit: the layout gives them no fire) and the walker's torch holder
BRAZ = [(0.0, 0.0), (0.17, 0.0), (0.17, 0.03), (0.06, 0.07), (0.03, 0.11), (0.03, 0.50), (0.045, 0.53), (0.03, 0.56), (0.03, 0.86), (0.06, 0.91),
        (0.14, 0.95), (0.22, 1.02), (0.25, 1.10), (0.225, 1.10), (0.19, 1.03), (0.0, 0.99)]
for b in BRAZIERS: lathe(b, BRAZ, 14, 'bronze', 0)
th = TORCH_HOLDER
lathe((th[0], th[1] - 0.08, th[2]), [(0.0, 0.0), (0.035, 0.0), (0.05, 0.14), (0.062, 0.16), (0.047, 0.16), (0.032, 0.04), (0.0, 0.04)], 12, 'bronze', 0)
loft(th[0], (th[2] + ZNEAR) / 2, [(0.015, (ZNEAR - th[2]) / 2, th[1] - 0.04), (0.015, (ZNEAR - th[2]) / 2, th[1])], 'bronze', 0, cap_last='up', cap_first='down')

# ---- sarcophagus base with plinth (part 1) and lid (part 2) ---------------------------------------------
bx, bz = BOX['centre'][0], BOX['centre'][2]; hx, hz = BOX['size'][0] / 2, BOX['size'][2] / 2
y0, y1 = lo('Sarcophagus box')[1], hi('Sarcophagus box')[1]
CH = 0.035
loft(bx, bz, [
    (hx + 0.07, hz + 0.07, y0), (hx + 0.07, hz + 0.07, y0 + 0.09), (hx, hz, y0 + 0.13),      # plinth course and its chamfer
    (hx, hz, ZIG_Y0), (hx + 0.008, hz + 0.008, ZIG_Y0, 'down'),
    (hx + 0.008, hz + 0.008, ZIG_Y0 + ZIG_H, None, 'trim', 2), (hx, hz, ZIG_Y0 + ZIG_H, 'up'),   # inlaid zigzag band
    (hx, hz, y1 - 0.05), (hx + 0.03, hz + 0.03, y1 - 0.02), (hx + 0.03, hz + 0.03, y1),          # cornice
    (hx - BOX_WALL, hz - BOX_WALL, y1, 'up'), (hx - BOX_WALL, hz - BOX_WALL, y0 + BOX_BOTTOM, 'in'),
], 'granite', 1, cap_last='up', ch=CH)
# carved frames: upright ribs and rails proud of the sides leave sunk panels between them; a gold fillet lines each panel
RIB, PY0, PY1 = 0.012, y0 + 0.17, ZIG_Y0 - 0.035
def frame(side_axis, sign, span0, span1, npanel):
    # side_axis 'x': the long sides at x = bx +/- hx, running along z; 'z': the ends at z = bz +/- hz, running along x
    def slab(s0, s1, ya, yb, out, mat):
        c = (s0 + s1) / 2; h = (s1 - s0) / 2
        if side_axis == 'x': loft(bx + sign * (hx + out / 2), c, [(out / 2, h, ya), (out / 2, h, yb)], mat, 1, cap_last='up', cap_first='down')
        else: loft(c, bz + sign * (hz + out / 2), [(h, out / 2, ya), (h, out / 2, yb)], mat, 1, cap_last='up', cap_first='down')
    w = 0.055; step = (span1 - span0 - w) / npanel
    slab(span0, span1, PY0, PY0 + w, RIB, 'granite'); slab(span0, span1, PY1 - w, PY1, RIB, 'granite')
    for i in range(npanel + 1): slab(span0 + step * i, span0 + step * i + w, PY0 + w, PY1 - w, RIB, 'granite')
    for i in range(npanel):
        a, b = span0 + step * i + w + 0.03, span0 + step * (i + 1) - 0.03; g = 0.012
        slab(a, b, PY0 + w + 0.03, PY0 + w + 0.03 + g, 0.004, 'gold'); slab(a, b, PY1 - w - 0.03 - g, PY1 - w - 0.03, 0.004, 'gold')
        slab(a, a + g, PY0 + w + 0.03 + g, PY1 - w - 0.03 - g, 0.004, 'gold'); slab(b - g, b, PY0 + w + 0.03 + g, PY1 - w - 0.03 - g, 0.004, 'gold')
for sign in (-1, 1):
    frame('x', sign, bz - hz + CH + 0.02, bz + hz - CH - 0.02, 4)
for sign in (-1, 1): frame('z', sign, bx - hx + CH + 0.02, bx + hx - CH - 0.02, 2)   # the lock sits on the foot end's middle rib
ly0, ly1 = lo('Sarcophagus lid')[1], hi('Sarcophagus lid')[1]
LID_RELIEF = 0.014; LT = ly1 - LID_RELIEF   # the lid's top field lies this far under the layout box's top; the carving rises to that top, not past it
loft(LID['centre'][0], LID['centre'][2], [
    (hx + 0.03, hz + 0.03, ly0), (hx + 0.03, hz + 0.03, ly0 + 0.09), (hx, hz, ly0 + 0.12),
    (hx - 0.08, hz - 0.08, ly0 + 0.135), (hx - 0.10, hz - 0.10, ly0 + 0.22), (hx - 0.16, hz - 0.16, LT),
], 'granite', 2, cap_last='up', cap_first='down', ch=CH)
# gold fillet let into the lid's edge, all round
loft(LID['centre'][0], LID['centre'][2], [(hx + 0.03, hz + 0.03, ly0 + 0.035), (hx + 0.034, hz + 0.034, ly0 + 0.035, 'down'), (hx + 0.034, hz + 0.034, ly0 + 0.055), (hx + 0.03, hz + 0.03, ly0 + 0.055, 'up')], 'gold', 2, ch=CH)

# carved lid top: a gold border line, and a raised cartouche (a rounded ring with its tie bar) holding five glyph bosses
def ring(cx, cz, ax, az, r, w, ya, yb, mat, part, n=6):
    def outline(ax, az, r):
        pts = []
        for (sx, sz, a0) in ((1, 1, 0), (-1, 1, 90), (-1, -1, 180), (1, -1, 270)):
            for k in range(n + 1):
                a = math.radians(a0 + 90 * k / n)
                pts.append((cx + sx * (ax - r) + r * math.cos(a), cz + sz * (az - r) + r * math.sin(a)))
        return pts
    o, i = outline(ax, az, r), outline(ax - w, az - w, max(r - w, 0.004)); m = len(o)
    for k in range(m):
        j = (k + 1) % m
        if math.hypot(o[k][0] - o[j][0], o[k][1] - o[j][1]) < 1e-6: continue
        mx, mz = (o[k][0] + o[j][0]) / 2 - cx, (o[k][1] + o[j][1]) / 2 - cz
        add_face([(o[k][0], ya, o[k][1]), (o[j][0], ya, o[j][1]), (o[j][0], yb, o[j][1]), (o[k][0], yb, o[k][1])], mat, part, (mx, 0, mz))
        add_face([(o[k][0], yb, o[k][1]), (o[j][0], yb, o[j][1]), (i[j][0], yb, i[j][1]), (i[k][0], yb, i[k][1])], mat, part, (0, 1, 0))
        add_face([(i[k][0], ya, i[k][1]), (i[j][0], ya, i[j][1]), (i[j][0], yb, i[j][1]), (i[k][0], yb, i[k][1])], mat, part, (-mx, 0, -mz))
lcx, lcz = LID['centre'][0], LID['centre'][2]; tx, tz = hx - 0.16, hz - 0.16
ring(lcx, lcz, tx - 0.05, tz - 0.05, 0.05, 0.014, LT, LT + 0.004, 'gold', 2, n=3)                 # border line
CAX, CAZ = 0.24, 0.72
ring(lcx, lcz - 0.03, CAX, CAZ, CAX, 0.036, LT, ly1, 'granite', 2)                           # the cartouche's rope ring
ring(lcx, lcz - 0.03, CAX - 0.05, CAZ - 0.05, CAX - 0.05, 0.010, LT, LT + 0.004, 'gold', 2)         # gold line inside it
loft(lcx, lcz - 0.03 + CAZ + 0.03, [(CAX + 0.06, 0.022, LT), (CAX + 0.06, 0.022, ly1)], 'granite', 2, cap_last='up')   # tie bar, foot end
gz = lcz - 0.03 - CAZ + 0.22
ring(lcx, gz, 0.075, 0.075, 0.075, 0.022, LT, LT + 0.007, 'gold', 2); gz += 0.19                    # sun ring
for _ in range(2):
    loft(lcx, gz, [(0.11, 0.016, LT), (0.11, 0.016, LT + 0.007)], 'gold', 2, cap_last='up'); gz += 0.075   # two water bars
gz += 0.085
loft(lcx, gz, [(0.045, 0.085, LT), (0.045, 0.085, LT + 0.007)], 'gold', 2, cap_last='up'); gz += 0.21        # reed upright
ring(lcx, gz, 0.11, 0.07, 0.035, 0.02, LT, LT + 0.007, 'gold', 2, n=3); gz += 0.17                  # mouth
loft(lcx, gz, [(0.06, 0.06, LT), (0.06, 0.06, LT + 0.007)], 'gold', 2, cap_last='up')               # seat

# ---- first UV set: wrapped map sets -----------------------------------------------------------------------
for f in bm.faces:
    f.normal_update(); n = lay(f.normal); ax = max(range(3), key=lambda i: abs(n[i]))
    m = MATS[f.material_index]; tag = f[tagL]
    for lp in f.loops:
        x, y, z = lay(lp.vert.co)
        if tag >= 3:
            c, _, t = SUNS[tag - 3]
            u = 0.5 + ((x - c[0]) * t[0] + (z - c[2]) * t[2]) / 3.0; v = 0.5 + (y - c[1]) / 3.0
        elif m == 'gold':
            if ax == 0: u, v = (z - ZFAR) / PANEL_Z, (y - FLOOR) / PANEL_H
            elif ax == 2: u, v = (x - XMIN) / PANEL_X, (y - FLOOR) / PANEL_H
            else: u, v = x / 2, z / 2
        elif m == 'trim':
            yb, h, v0 = (BAND_Y0, BAND_Y1 - BAND_Y0, 0.5) if tag == 1 else (ZIG_Y0, ZIG_H, 0.0)
            u = (z if ax == 0 else x) / 0.5; v = v0 + 0.02 + 0.46 * min(max((y - yb) / h, 0.0), 1.0)
        else:
            T = TILE[m]
            if ax == 0: u, v = z / T, y / T
            elif ax == 1: u, v = x / T, z / T
            else: u, v = x / T, y / T
        lp[uv0].uv = (u, v)
bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6)
TRIS = {p: sum(len(f.verts) - 2 for f in bm.faces if f[partL] == p) for p in (0, 1, 2)}
print('TRIS', TRIS, sum(TRIS.values()))

# ---- map sets drawn by code (numpy), wrapped ----------------------------------------------------------------
def write_png(path, a):
    a = np.ascontiguousarray(a.astype(np.uint8)); h, w, c = a.shape
    sub = a.copy(); sub[:, 1:] = a[:, 1:] - a[:, :-1]
    raw = np.concatenate([np.full((h, 1), 1, np.uint8), sub.reshape(h, w * c)], axis=1).tobytes()
    def ch(t, d): return struct.pack('>I', len(d)) + t + d + struct.pack('>I', zlib.crc32(t + d) & 0xffffffff)
    open(path, 'wb').write(b'\x89PNG\r\n\x1a\n' + ch(b'IHDR', struct.pack('>IIBBBBB', w, h, 8, 2, 0, 0, 0)) + ch(b'IDAT', zlib.compress(raw, 9)) + ch(b'IEND', b''))
def fbm(h, w, beta, seed, kmin=0.0):
    rng = np.random.default_rng(seed); F = np.fft.fft2(rng.standard_normal((h, w)))
    ky = np.fft.fftfreq(h)[:, None] * h; kx = np.fft.fftfreq(w)[None, :] * w; k = np.sqrt(kx * kx + ky * ky); k[0, 0] = 1
    F = F / k ** beta; F[k < kmin] = 0; F[0, 0] = 0
    out = np.real(np.fft.ifft2(F)); return (out - out.mean()) / (out.std() + 1e-9)
def normal_from(hgt, strength):
    dx = (np.roll(hgt, -1, 1) - np.roll(hgt, 1, 1)) * 0.5 * strength; dy = (np.roll(hgt, -1, 0) - np.roll(hgt, 1, 0)) * 0.5 * strength
    n = np.stack([-dx, dy, np.ones_like(hgt)], -1); n /= np.linalg.norm(n, axis=-1, keepdims=True)
    return np.clip((n * 0.5 + 0.5) * 255 + 0.5, 0, 255)
def rgb(col, shade): return np.clip(np.array(col, float)[None, None, :] * shade[..., None], 0, 255)
def orm(o, r, m): return np.clip(np.stack([o, r, m], -1) * 255 + 0.5, 0, 255)
def star_mask(h, w, cx, cy, R, rot=0.0):
    yy, xx = np.mgrid[0:h, 0:w]; dx, dy = xx - cx, -(yy - cy); r = np.hypot(dx, dy)
    th = (np.arctan2(dy, dx) - math.pi / 2 - rot) % (2 * math.pi / 5); phi = np.abs(th - math.pi / 5); phi = math.pi / 5 - phi
    rin = R * 0.42; edge = R * rin * math.sin(math.pi / 5) / (R * np.sin(phi) + rin * np.sin(math.pi / 5 - phi) + 1e-9)
    return np.clip(edge - r + 0.5, 0, 1)
def lerp(a, b, t): return a * (1 - t[..., None]) + b * t[..., None]
MAPS = {}
def put(name, alb, hgt, strength, o, r, m):
    MAPS[name] = {}
    for kind, arr in (('albedo', alb), ('normal', normal_from(hgt, strength)), ('orm', orm(o, r, m))):
        fn = f'burial_{name}_{kind}.png'; write_png(os.path.join(OUT, fn), arr); MAPS[name][kind] = fn
one = lambda h, w: np.ones((h, w))
# gold sheet: one tile is one hammered panel with its seam
S = 1024; yy, xx = np.mgrid[0:S, 0:S]
edge = np.minimum(np.minimum(xx, S - 1 - xx), np.minimum(yy, S - 1 - yy)).astype(float)
seam = np.clip(1 - edge / 5.0, 0, 1); pillow = np.clip(edge / 90.0, 0, 1) ** 0.5
dents = fbm(S, S, 2.2, 11, 6); fine = fbm(S, S, 1.2, 12, 40); tone = fbm(S, S, 2.6, 13)
hg = dents * 1.6 + fine * 0.35 + pillow * 5.0 - seam * 6.0
put('gold', rgb((222, 172, 82), (1 + tone * 0.05) * (1 - seam * 0.45)), hg, 0.9, one(S, S), np.clip(0.36 + tone * 0.07 + fine * 0.04 + seam * 0.3, 0.2, 0.9), 1 - seam * 0.15)
# sandstone: four slabs to a tile, the second row set off by half
jx = np.minimum((xx + (yy // 512) * 256) % 512, 511 - (xx + (yy // 512) * 256) % 512); jy = np.minimum(yy % 512, 511 - yy % 512)
joint = np.clip(1 - np.minimum(jx, jy) / 3.5, 0, 1); grain = fbm(S, S, 1.4, 21, 3); blot = fbm(S, S, 2.4, 22)
put('stone', rgb((150, 119, 84), (1 + blot * 0.08 + grain * 0.04) * (1 - joint * 0.5)), grain * 1.2 + blot * 1.5 - joint * 7.0, 0.9, 1 - joint * 0.5, np.clip(0.88 + grain * 0.04, 0.7, 1.0), np.zeros((S, S)))
# black granite, polished, with pale flecks
G = 512; rngg = np.random.default_rng(31); fl = rngg.random((G, G)); fleck = (fl > 0.985).astype(float) * rngg.random((G, G)); gb = fbm(G, G, 1.8, 32)
put('granite', rgb((40, 38, 37), 1 + gb * 0.10) + fleck[..., None] * 70, gb * 0.8 + fleck * 0.6, 0.5, one(G, G), np.clip(0.38 + gb * 0.05 + fleck * 0.1, 0.25, 0.7), np.zeros((G, G)))
# night-blue paint with gold stars
rs = np.random.default_rng(41); sm = np.zeros((S, S)); placed = []
while len(placed) < 34:
    cx, cy = rs.uniform(40, S - 40), rs.uniform(40, S - 40)
    if all(math.hypot(cx - a, cy - b) > 110 for a, b in placed): placed.append((cx, cy)); sm = np.maximum(sm, star_mask(S, S, cx, cy, rs.uniform(15, 24), rs.uniform(0, 1.2)))
pb = fbm(S, S, 2.0, 42)
put('star', lerp(rgb((20, 28, 56), 1 + pb * 0.10), rgb((214, 170, 80), one(S, S)), sm), sm * 3.0 + pb * 0.6, 0.8, one(S, S), 0.85 - sm * 0.45, sm)
# trims: top half the star band, bottom half the inlaid zigzag band
TW, TH = 512, 256; ty, tx = np.mgrid[0:TH, 0:TW]; g = np.zeros((TH, TW)); dark = np.zeros((TH, TW))
top = ty < 128; yb = ty % 128
g = np.maximum(g, ((yb < 12) | (yb > 115)).astype(float))
for cxs in (128, 384): g = np.maximum(g, star_mask(TH, TW, cxs, 64, 36) * top)
tri = np.abs(((tx % 64) / 64.0) * 2 - 1)
for off in (0, 22): g = np.maximum(g, (np.clip(1 - np.abs((yb - 26 - off) - tri * 54) / 3.5, 0, 1)) * (~top))
ground = np.where(top[..., None], rgb((20, 28, 56), one(TH, TW)), rgb((34, 32, 32), one(TH, TW)))
tn = fbm(TH, TW, 1.6, 51)
put('trim', lerp(ground, rgb((218, 170, 80), 1 + tn * 0.04), g), g * 3.0 + tn * 0.4, 0.8, one(TH, TW), np.where(top, 0.85, 0.42) * (1 - g) + g * 0.36, g)
# dark bronze
Bz = 256; bb = fbm(Bz, Bz, 1.8, 61)
put('bronze', rgb((74, 55, 36), 1 + bb * 0.10), bb, 0.7, one(Bz, Bz), np.clip(0.58 + bb * 0.07, 0.3, 0.9), one(Bz, Bz))

# ---- one object for the second UV set and the bake -----------------------------------------------------------
for o in list(bpy.data.objects): bpy.data.objects.remove(o, do_unlink=True)
me = bpy.data.meshes.new('burial_all'); bm.to_mesh(me)
ob = bpy.data.objects.new('burial_all', me); bpy.context.scene.collection.objects.link(ob)
BAKE_COL = {'gold': (0.72, 0.47, 0.16), 'stone': (0.30, 0.20, 0.12), 'granite': (0.025, 0.024, 0.023), 'star': (0.02, 0.03, 0.07), 'trim': (0.25, 0.18, 0.08), 'bronze': (0.07, 0.045, 0.025)}
LM = 1024
lm_img = bpy.data.images.new('burial_light', LM, LM, alpha=False, float_buffer=True)
mats = {}
for m in MATS:
    mt = bpy.data.materials.new('burial_' + m); mt.use_nodes = True; nt = mt.node_tree; nt.nodes.clear()
    out = nt.nodes.new('ShaderNodeOutputMaterial'); d = nt.nodes.new('ShaderNodeBsdfDiffuse'); d.inputs['Color'].default_value = (*BAKE_COL[m], 1)
    nt.links.new(d.outputs[0], out.inputs[0])
    t = nt.nodes.new('ShaderNodeTexImage'); t.image = lm_img; t.name = 'LM'; nt.nodes.active = t; t.select = True
    me.materials.append(mt); mats[m] = mt
bpy.context.view_layer.objects.active = ob; ob.select_set(True)
me.uv_layers['Lightmap'].active = True; me.uv_layers['UVMap'].active_render = True
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=0.004, area_weight=0.0, correct_aspect=True, scale_to_bounds=False)
bpy.ops.object.mode_set(mode='OBJECT')
# fire for the bake only: thin sheets of flame over the back channel and the two short troughs (layout fires)
em = bpy.data.materials.new('burial_fire_bake_only'); em.use_nodes = True; e = em.node_tree.nodes.new('ShaderNodeEmission')
e.inputs['Color'].default_value = (1.0, 0.42, 0.10, 1); e.inputs['Strength'].default_value = 9.0
em.node_tree.links.new(e.outputs[0], em.node_tree.nodes['Material Output'].inputs[0])
def flame(name, c, s):
    bpy.ops.mesh.primitive_cube_add(size=1, location=P(*c)); o = bpy.context.active_object; o.name = name
    o.scale = (s[0], s[2], s[1]); o.data.materials.append(em); return o
ch_top = hi('Fire channel along the back wall')[1]; ch_c = SOL['Fire channel along the back wall']['centre']
fires = [flame('fire_back', (0, ch_top + 0.12, ch_c[2]), (XMAX - XMIN - 0.3, 0.40, 0.05))]
for nm in ('Short fire trough, left of the steps', 'Short fire trough, right of the steps'):
    c = SOL[nm]['centre']; fires.append(flame('fire_' + nm.split(',')[1].split()[0], (c[0], hi(nm)[1] + 0.08, c[2]), (0.05, 0.32, SOL[nm]['size'][2] - 0.3)))
sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = 96; sc.cycles.max_bounces = 4
sc.world = bpy.data.worlds.new('black'); sc.world.use_nodes = True; sc.world.node_tree.nodes['Background'].inputs[1].default_value = 0.0
bpy.ops.object.select_all(action='DESELECT'); ob.select_set(True); bpy.context.view_layer.objects.active = ob
bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'}, margin=6, uv_layer='Lightmap')
px = np.array(lm_img.pixels[:], dtype=np.float32).reshape(LM, LM, 4)[::-1, :, :3]
for _ in range(2):   # soften the grain of the bake
    px = (px + np.roll(px, 1, 0) + np.roll(px, -1, 0) + np.roll(px, 1, 1) + np.roll(px, -1, 1)) / 5.0
lum = px.max(-1); LIGHT_SCALE = float(np.percentile(lum[lum > 1e-4], 99.5))
enc = np.clip(px / LIGHT_SCALE, 0, 1); enc = np.where(enc <= 0.0031308, enc * 12.92, 1.055 * enc ** (1 / 2.4) - 0.055)
write_png(os.path.join(OUT, 'burial_light_fires.png'), np.clip(enc * 255 + 0.5, 0, 255))
print('LIGHT_SCALE', LIGHT_SCALE, 'mean', float(lum.mean()))

# ---- PBR materials (for the stills; the .glb carries names and UV sets, the maps lie beside it) -------------
for m in MATS:
    nt = mats[m].node_tree; nt.nodes.clear()
    out = nt.nodes.new('ShaderNodeOutputMaterial'); p = nt.nodes.new('ShaderNodeBsdfPrincipled'); nt.links.new(p.outputs[0], out.inputs[0])
    def tex(kind, cs):
        t = nt.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(os.path.join(OUT, MAPS[m][kind])); t.image.colorspace_settings.name = cs; return t
    a = tex('albedo', 'sRGB'); nt.links.new(a.outputs[0], p.inputs['Base Color'])
    o = tex('orm', 'Non-Color'); sep = nt.nodes.new('ShaderNodeSeparateColor'); nt.links.new(o.outputs[0], sep.inputs[0])
    nt.links.new(sep.outputs[1], p.inputs['Roughness']); nt.links.new(sep.outputs[2], p.inputs['Metallic'])
    n = tex('normal', 'Non-Color'); nm = nt.nodes.new('ShaderNodeNormalMap'); nm.uv_map = 'UVMap'; nt.links.new(n.outputs[0], nm.inputs['Color']); nt.links.new(nm.outputs[0], p.inputs['Normal'])
    p.inputs['Emission Strength'].default_value = 0.0
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(WORK, 'burial.blend'))

# ---- split into the three meshes and export -------------------------------------------------------------------
bm2 = bmesh.new(); bm2.from_mesh(me); pl = bm2.faces.layers.int['part']
FILES = {0: 'burial_chamber.glb', 1: 'burial_sarcophagus_base.glb', 2: 'burial_sarcophagus_lid.glb'}
NAMES = {0: 'burial_chamber', 1: 'burial_sarcophagus_base', 2: 'burial_sarcophagus_lid'}
ob.hide_set(True)
for p in (0, 1, 2):
    b = bm2.copy(); l = b.faces.layers.int['part']
    bmesh.ops.delete(b, geom=[f for f in b.faces if f[l] != p], context='FACES')
    if p == 2: bmesh.ops.translate(b, verts=b.verts, vec=-P(*LID_REST))
    m2 = bpy.data.meshes.new(NAMES[p]); b.to_mesh(m2); b.free()
    for m in MATS: m2.materials.append(mats[m])
    o2 = bpy.data.objects.new(NAMES[p], m2); sc.collection.objects.link(o2)
    bpy.ops.object.select_all(action='DESELECT'); o2.select_set(True); bpy.context.view_layer.objects.active = o2
    bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, FILES[p]), export_format='GLB', use_selection=True, export_apply=True, export_yup=True,
                              export_image_format='NONE', export_materials='EXPORT', export_texcoords=True, export_normals=True, export_tangents=False, export_extras=False)
    bpy.data.objects.remove(o2, do_unlink=True)

# ---- manifest ----------------------------------------------------------------------------------------------------
def entry(fn, kind, **kw):
    d = open(os.path.join(OUT, fn), 'rb').read()
    return {'path': 'public/assets/burial/chamber/' + fn, 'kind': kind, 'bytes': len(d), 'sha256': hashlib.sha256(d).hexdigest(), **kw}
files = [entry(FILES[p], 'model', mesh=NAMES[p], triangles=TRIS[p]) for p in (0, 1, 2)]
for m in MATS:
    for kind in ('albedo', 'normal', 'orm'): files.append(entry(MAPS[m][kind], kind, material='burial_' + m))
files.append(entry('burial_light_fires.png', 'lightmap'))
total_bytes = sum(f['bytes'] for f in files)
manifest = {
    'unit': 'burial', 'areaId': '8', 'lightGroup': 'fires',
    'textureFormatNote': 'PNG; albedo sRGB, normal (y up) and orm linear; orm = occlusion, roughness, metal in R, G, B; map sets are drawn by code and wrap on the first UV set; the sheet of baked firelight lies on the second UV set, sRGB-coded, linear value = decoded value x light.scale.',
    'meshes': {NAMES[p]: {'glb': FILES[p], 'triangles': TRIS[p], 'moves': p == 2} for p in (0, 1, 2)},
    'materials': {'burial_' + m: {**MAPS[m], 'emissive': [0, 0, 0]} for m in MATS},
    'light': {'file': 'burial_light_fires.png', 'uvSet': 1, 'scale': round(LIGHT_SCALE, 5), 'width': LM, 'height': LM,
              'fires': [f['name'] for f in AREA['fires']], 'bakedWith': 'Cycles diffuse, direct and bounced, 96 samples'},
    'lid': {'mesh': 'burial_sarcophagus_lid', 'restCentre': LID_REST, 'origin': 'rest centre', 'slides': '+x'},
    'budget': {'trianglesMax': 40000, 'bytesMax': 15 * 1024 * 1024},
    'totals': {'triangles': sum(TRIS.values()), 'bytes': total_bytes, 'megabytes': round(total_bytes / 1048576, 3)},
    'files': files,
}
json.dump(manifest, open(os.path.join(OUT, 'manifest.json'), 'w'), indent=2); open(os.path.join(OUT, 'manifest.json'), 'a').write('\n')
print('TOTALS', manifest['totals'])
open(os.path.join(WORK, 'build.done'), 'w').write('ok\n')
