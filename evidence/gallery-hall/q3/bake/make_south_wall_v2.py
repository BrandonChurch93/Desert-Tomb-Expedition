"""Writes the hall's near end wall (round the door from the key room) as a glb in the form of end_wall.glb, second cut.

  python3 out/work/q3/bake/make_south_wall_v2.py OUT.glb     (also writes OUT.glb.surfaces.json: the surface of each triangle)

Local axes as end_wall.glb: x across (-4.4..4.4), y up from the floor (0..6.5), the painted face at z = 0 looking along
+z (placed with turnYDeg 180 at z = -70.32 it looks up the hall; local z = -(world z + 70.32)).

What stands where (MEASURED in the page, Dec 11): the key room's shell ends at world z -70.0; the DRAWN door slab
(hero_door_keyroom_exit, mechanismLoader.ts) is a box 1.02 x 2.0 x 0.264 m from world z -70.362 to -70.098, so its
gallery face stands 0.042 m BEFORE this wall's face, and when raised it fills y local 2.0..4.0. The walker's eye
cannot come nearer the wall than z -70.40 (body radius 0.2 against the layout's wall at -70.2), the camera's near
plane is 0.05: nothing at eye height may stand proud of the face.

So: the face (door opening 1.0 x 2.005: 5 mm over the slab's underside, so no two faces lie in one plane); a HOOD over
the door (x +-0.75, y 2.005..4.15, 0.075 proud: the slab hangs inside it when raised, as a dropping stone door does);
the reveals run back 0.32 m to the key room's shell; a head over the passage; a sill between the two floors.
It wears end_wall's own maps (mapsOf end_wall): the field as that wall's paint lies (mirrored at x = +-1.4 round the
door), the door's band, the hood, reveals, head and sill in the SANDSTONE panel's texels (the gold frame's texels are
metal in the map and draw black here), and the block frieze as a band on the hood.
"""
import sys, json, struct
import numpy as np

W, H = 4.4, 6.5
HW, DH = 0.5, 2.005
FRAME = 0.22
HOODX, HOODTOP, PROUD = 0.75, 4.15, 0.075
BACK = 0.32           # the reveals run back to the key room's shell (world z -70.0)
MIRROR = 1.4
FIELD_TOP = 4.45
YMID = DH / 2
# end_wall_albedo.png over 8.8 x 6.5 m, in the wall's own metres: the sandstone panel lies on x -0.748..0.748,
# y 0.3575..1.82 (u 0.415..0.585, v 0.72..0.945); taken 2 cm inside its edge
SX, SY0, SY1 = 0.73, 0.38, 1.80
# the frieze of blocks with its bands: rows 132..246 of 768
FR0, FR1 = 6.5 * (1 - 246 / 768), 6.5 * (1 - 132 / 768)

# the light's chart, in texels of the rectangle [0.55, 0.25, 0.30, 0.19168] of a 1024 sheet: 307.2 x 196.28
TW, TH = 0.30 * 1024, 0.19168 * 1024
S = (TH - 1.2) / H    # texels a metre on the face


def uv0(x, y):        # a point of end_wall's paint, in the wall's metres
    return [(x + W) / (2 * W), 1.0 - y / H]


def t1(u, v):         # texels of the chart -> 0..1
    return [u / TW, v / TH]


def face1(x, y):
    return t1(0.6 + (x + W) * S, 0.6 + (H - y) * S)


pos, nor, a0, a1, idx, surf = [], [], [], [], [], []


def quad(pts, n, uvs0, uvs1, s):
    b = len(pos)
    pos.extend(pts); nor.extend([n] * 4); a0.extend(uvs0); a1.extend(uvs1)
    idx.extend([b, b + 1, b + 2, b, b + 2, b + 3]); surf.extend([s, s])


def lerp(a, b, t):
    return a + (b - a) * t


def stone_y(y):       # the door's band and reveals: the panel's 1.0 m up, then mirrored back down
    return SY0 + (y if y <= YMID else DH - y)


# 1. the face
XS = [-W, -MIRROR, -HOODX, -(HW + FRAME), -HW, 0.0, HW, HW + FRAME, HOODX, MIRROR, W]
YS = [0.0, YMID, DH, HOODTOP, FIELD_TOP, 5.5, H]
for i in range(len(XS) - 1):
    for j in range(len(YS) - 1):
        x0, x1, y0, y1 = XS[i], XS[i + 1], YS[j], YS[j + 1]
        cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
        if abs(cx) < HW and cy < DH:
            continue                                            # the doorway
        if abs(cx) < HOODX and DH < cy < HOODTOP:
            continue                                            # behind the hood
        c = [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]
        if cy > FIELD_TOP or abs(cx) > MIRROR:
            src = [uv0(x, y) for x, y in c]                     # as the wall's paint lies
        elif HW < abs(cx) < HW + FRAME and cy < DH:
            s = 1.0 if cx > 0 else -1.0                         # the door's band, in sandstone
            src = [uv0(s * (abs(x) + 0.01), stone_y(y)) for x, y in c]
        else:
            s = 1.0 if cx > 0 else -1.0
            src = [uv0(s * 2 * MIRROR - x, y) for x, y in c]    # the field beside and over the door
        quad([(x, y, 0.0) for x, y in c], (0.0, 0.0, 1.0), src, [face1(x, y) for x, y in c], 'face')

# 2. the hood's front: two courses of sandstone (the second mirrored), the frieze as a band, a cap
k = SX / HOODX
T1, BAND0, BAND1 = DH + 1.0725, 3.75, 4.05
fs = (FR1 - FR0) / (BAND1 - BAND0)
for (y0, y1, f) in ((DH, T1, lambda x, y: uv0(x * k, SY0 + (y - DH))),
                    (T1, BAND0, lambda x, y: uv0(x * k, SY0 + 1.0725 - (y - T1))),
                    (BAND0, BAND1, lambda x, y: uv0(x * fs, FR0 + (y - BAND0) * fs)),
                    (BAND1, HOODTOP, lambda x, y: uv0(x * k, SY1 - 0.10 + (y - BAND1)))):
    c = [(-HOODX, y0), (HOODX, y0), (HOODX, y1), (-HOODX, y1)]
    quad([(x, y, PROUD) for x, y in c], (0.0, 0.0, 1.0), [f(x, y) for x, y in c], [face1(x, y) for x, y in c], 'hood')

# 3. the thin faces: islands of the chart's side strip (from texel 270), at least 4 texels from each other
def strip(u0, v0, du, dv):
    return [(u0, v0 + dv), (u0 + du, v0 + dv), (u0 + du, v0), (u0, v0)]   # corners: low-left, low-right, up-right, up-left (v runs down)


# reveals (x = -+0.5, normal toward the middle), 0.32 x 2.005, two halves in y
for sgn, u0, name in ((-1.0, 270.0, 'reveal_l'), (1.0, 283.6, 'reveal_r')):
    for (y0, y1) in ((0.0, YMID), (YMID, DH)):
        if sgn < 0:   # left reveal looks along +x: seen from the hall, its near edge (z 0) is on the left
            pts = [(-HW, y0, 0.0), (-HW, y0, -BACK), (-HW, y1, -BACK), (-HW, y1, 0.0)]
        else:
            pts = [(HW, y0, -BACK), (HW, y0, 0.0), (HW, y1, 0.0), (HW, y1, -BACK)]
        zs = [p[2] for p in pts]
        src = [uv0(sgn * (0.20 + (-z)), stone_y(p[1])) for p, z in zip(pts, zs)]
        l1 = [t1(u0 + (-z if sgn < 0 else BACK + z) * S, 2.0 + (DH - p[1]) * S) for p, z in zip(pts, zs)]
        quad(pts, (-sgn, 0.0, 0.0), src, l1, name)
# hood sides (x = -+0.75, looking outward), 0.075 x 2.145; twice as wide in the chart
for sgn, u0, name in ((-1.0, 270.0, 'hood_side_l'), (1.0, 278.5, 'hood_side_r')):
    if sgn < 0:
        pts = [(-HOODX, DH, 0.0), (-HOODX, DH, PROUD), (-HOODX, HOODTOP, PROUD), (-HOODX, HOODTOP, 0.0)]
    else:
        pts = [(HOODX, DH, PROUD), (HOODX, DH, 0.0), (HOODX, HOODTOP, 0.0), (HOODX, HOODTOP, PROUD)]
    src = [uv0(sgn * (0.60 + p[2]), lerp(SY0, SY1, (p[1] - DH) / (HOODTOP - DH))) for p in pts]
    l1 = [t1(u0 + (p[2] if sgn < 0 else PROUD - p[2]) * 2 * S, 70.0 + (HOODTOP - p[1]) * S) for p in pts]
    quad(pts, (sgn, 0.0, 0.0), src, l1, name)
# the head over the passage and under the hood's front (y = DH, looking down), 1.0 x 0.395
pts = [(-HW, DH, PROUD), (-HW, DH, -BACK), (HW, DH, -BACK), (HW, DH, PROUD)]
quad(pts, (0.0, -1.0, 0.0), [uv0(p[0], 0.40 + (PROUD - p[2])) for p in pts], [t1(270.0 + (p[0] + HW) * S, 140.0 + (PROUD - p[2]) * S) for p in pts], 'head')
# the hood's underside beside the door (y = DH, looking down), 0.25 x 0.075 each; twice as deep in the chart
for sgn, u0, name in ((-1.0, 270.0, 'hood_under_l'), (1.0, 281.5, 'hood_under_r')):
    xa, xb = (-HOODX, -HW) if sgn < 0 else (HW, HOODX)
    pts = [(xa, DH, PROUD), (xa, DH, 0.0), (xb, DH, 0.0), (xb, DH, PROUD)]
    quad(pts, (0.0, -1.0, 0.0), [uv0(p[0] * 0.95, 0.72 + (PROUD - p[2])) for p in pts], [t1(u0 + (p[0] - xa) * S, 156.0 + (PROUD - p[2]) * 2 * S) for p in pts], name)
# the hood's top (y = HOODTOP, looking up), 1.5 x 0.075; three quarters as long and twice as deep in the chart
pts = [(-HOODX, HOODTOP, 0.0), (-HOODX, HOODTOP, PROUD), (HOODX, HOODTOP, PROUD), (HOODX, HOODTOP, 0.0)]
quad(pts, (0.0, 1.0, 0.0), [uv0(p[0] * k, 1.70 + p[2]) for p in pts], [t1(270.0 + (p[0] + HOODX) * 0.75 * S, 164.5 + p[2] * 2 * S) for p in pts], 'hood_top')
# the sill between the hall's floor (ends at world z -70.2) and the key room's (ends at -70.0), 2 mm up
pts = [(-HW, 0.002, -0.12), (HW, 0.002, -0.12), (HW, 0.002, -BACK), (-HW, 0.002, -BACK)]
quad(pts, (0.0, 1.0, 0.0), [uv0(p[0], 1.50 + (-p[2] - 0.12)) for p in pts], [t1(270.0 + (p[0] + HW) * S, 173.0 + (-p[2] - 0.12) * S) for p in pts], 'sill')

P = np.array(pos, '<f4'); N = np.array(nor, '<f4'); A = np.array(a0, '<f4'); B = np.array(a1, '<f4'); I = np.array(idx, '<u2')
for q in range(0, len(I), 3):   # every triangle's winding must agree with its normal
    a, b, c = P[I[q]], P[I[q + 1]], P[I[q + 2]]
    assert np.dot(np.cross(b - a, c - a), N[I[q]]) > 0, (q, surf[q // 3])
assert B.min() >= 0 and B.max() <= 1 and A.min() >= 0 and A.max() <= 1, (A.min(), A.max(), B.min(), B.max())
blob = b''; views = []
for arr, target in ((P, 34962), (N, 34962), (A, 34962), (B, 34962), (I, 34963)):
    raw = arr.tobytes(); raw += b'\0' * (-len(raw) % 4)
    views.append({'buffer': 0, 'byteOffset': len(blob), 'byteLength': arr.nbytes, 'target': target}); blob += raw
n = len(P)
doc = {'asset': {'version': '2.0', 'generator': 'q3 make_south_wall_v2.py'}, 'scene': 0, 'scenes': [{'nodes': [0]}],
       'nodes': [{'mesh': 0, 'name': 'end_wall_south'}],
       'materials': [{'name': 'end_wall_south_mat', 'pbrMetallicRoughness': {'metallicFactor': 0.0, 'roughnessFactor': 0.88}}],
       'meshes': [{'name': 'end_wall_south', 'primitives': [{'attributes': {'POSITION': 0, 'NORMAL': 1, 'TEXCOORD_0': 2, 'TEXCOORD_1': 3}, 'indices': 4, 'material': 0}]}],
       'buffers': [{'byteLength': len(blob)}], 'bufferViews': views,
       'accessors': [{'bufferView': 0, 'componentType': 5126, 'count': n, 'type': 'VEC3', 'min': [float(v) for v in P.min(0)], 'max': [float(v) for v in P.max(0)]},
                     {'bufferView': 1, 'componentType': 5126, 'count': n, 'type': 'VEC3'},
                     {'bufferView': 2, 'componentType': 5126, 'count': n, 'type': 'VEC2'},
                     {'bufferView': 3, 'componentType': 5126, 'count': n, 'type': 'VEC2'},
                     {'bufferView': 4, 'componentType': 5123, 'count': len(I), 'type': 'SCALAR'}]}
js = json.dumps(doc, separators=(',', ':')).encode(); js += b' ' * (-len(js) % 4)
out = sys.argv[1]
with open(out, 'wb') as f:
    f.write(struct.pack('<4sII', b'glTF', 2, 12 + 8 + len(js) + 8 + len(blob)))
    f.write(struct.pack('<I4s', len(js), b'JSON')); f.write(js)
    f.write(struct.pack('<I4s', len(blob), b'BIN\0')); f.write(blob)
json.dump(surf, open(out + '.surfaces.json', 'w'))
print('wrote', out, 'vertices', n, 'triangles', len(I) // 3, 'bytes', 12 + 8 + len(js) + 8 + len(blob), 'surfaces', sorted(set(surf)))
