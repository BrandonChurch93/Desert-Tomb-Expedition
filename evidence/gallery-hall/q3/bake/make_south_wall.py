"""Writes the hall's near end wall (round the door from the key room) as a glb in the form of end_wall.glb.

  python3 out/work/q3/bake/make_south_wall.py OUT.glb

Local axes as end_wall.glb: x across (-4.4..4.4), y up from the floor (0..6.5), the painted face at z = 0 looking
along +z; the door's reveal runs back to z = -DEPTH. Placed with turnYDeg 180 at z = -70.32 the face looks up the hall.
It wears end_wall's own maps (mapsOf end_wall). Those maps hold the burial door's frame (2.2 x 2.6 m); this door is
1.0 x 2.0 m, so the first UV set takes the gold frame's own texels for a frame round this door and paints the
field round it from the same wall 1.4 to 2.8 m off the middle (mirrored at x = +-1.4, so the paint runs on unbroken).
"""
import sys, json, struct
import numpy as np

W, H = 4.4, 6.5
DOOR_HW, DOOR_H = 0.5, 2.0
FRAME = 0.22
DEPTH = 0.12          # the face stands 0.12 m before the key room's far wall (z -70.2): it hides the raised door slab (to z -70.30)
SOFFIT = 0.02         # the slab's own underside is the soffit behind this
MIRROR = 1.4
FIELD_TOP = 4.45      # the blue field's top (dims.py WALL_FRIEZE): over it the frieze of blocks, taken as it lies
XS = [-W, -MIRROR, -(DOOR_HW + FRAME), -DOOR_HW, 0.0, DOOR_HW, DOOR_HW + FRAME, MIRROR, W]
YS = [0.0, DOOR_H, DOOR_H + FRAME, FIELD_TOP, 5.5, H]
# end_wall_albedo.png, 1024 x 768 over 8.8 x 6.5 m: the gold frame's left post lies on columns 358..383, its right
# post on 640..665, its head on rows 434..460 (measured)
POST_L = (-1.315, -1.108); POST_R = (1.108, 1.315); HEAD = (2.615, 2.820)
STONE_U = (0.415, 0.585); STONE_V = (0.72, 0.945)          # the sandstone panel (the burial door's sill wears it)


def uv0(x, y):
    return [(x + W) / (2 * W), 1.0 - y / H]


def uv1(x, y):
    return [0.003 + 0.994 * (x + W) / (2 * W), 0.003 + 0.994 * (1.0 - y / H)]


def lerp(a, b, t):
    return a + (b - a) * t


pos, nor, t0, t1, idx = [], [], [], [], []


def quad(pts, n, uvs0, uvs1):
    b = len(pos)
    pos.extend(pts); nor.extend([n] * 4); t0.extend(uvs0); t1.extend(uvs1)
    idx.extend([b, b + 1, b + 2, b, b + 2, b + 3])


for i in range(len(XS) - 1):
    for j in range(len(YS) - 1):
        x0, x1, y0, y1 = XS[i], XS[i + 1], YS[j], YS[j + 1]
        cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
        if abs(cx) < DOOR_HW and cy < DOOR_H:
            continue                                            # the doorway
        corners = [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]
        if cy > FIELD_TOP or abs(cx) > MIRROR:
            src = corners                                       # as the wall's map lies
        elif DOOR_HW < abs(cx) < DOOR_HW + FRAME and cy < DOOR_H:
            a, b = (POST_L if cx < 0 else POST_R)               # a post of the frame
            src = [(lerp(a, b, (x - x0) / (x1 - x0)), y) for x, y in corners]
        elif abs(cx) < DOOR_HW + FRAME and DOOR_H < cy < DOOR_H + FRAME:
            src = [(x, lerp(HEAD[0], HEAD[1], (y - y0) / (y1 - y0))) for x, y in corners]      # the frame's head
        else:
            s = 1.0 if cx > 0 else -1.0
            src = [(s * 2 * MIRROR - x, y) for x, y in corners]   # the field beside and over the frame
        quad([(x, y, 0.0) for x, y in corners], (0.0, 0.0, 1.0), [uv0(x, y) for x, y in src], [uv1(x, y) for x, y in corners])

# the reveals and the soffit's front strip; their light lies in the chart's own hole (the doorway)
uL, uR, vT = uv1(-DOOR_HW, 0)[0], uv1(DOOR_HW, 0)[0], uv1(0, DOOR_H)[1]
vB = uv1(0, 0)[1]
# Islands of their own, three texels clear of the face and of each other, so no texel of the sheet is read by two
# surfaces: a texel of the chart is 1/132.9 across and 1/98.1 down (rectangle 0.12975 x 0.095838 of a 1024 sheet).
pu, pv = 1.0 / (0.12975 * 1024), 1.0 / (0.095838 * 1024)
g3, rw = 3 * pu, 2.5 * pu
du = (STONE_U[1] - STONE_U[0]) * DEPTH / 1.5
quad([(-DOOR_HW, 0, 0), (-DOOR_HW, 0, -DEPTH), (-DOOR_HW, DOOR_H, -DEPTH), (-DOOR_HW, DOOR_H, 0)], (1.0, 0.0, 0.0),
     [(STONE_U[0], STONE_V[1]), (STONE_U[0] + du, STONE_V[1]), (STONE_U[0] + du, STONE_V[0]), (STONE_U[0], STONE_V[0])],
     [(uL + g3, vB - 8 * pv), (uL + g3 + rw, vB - 8 * pv), (uL + g3 + rw, vT + 3 * pv), (uL + g3, vT + 3 * pv)])
quad([(DOOR_HW, 0, -DEPTH), (DOOR_HW, 0, 0), (DOOR_HW, DOOR_H, 0), (DOOR_HW, DOOR_H, -DEPTH)], (-1.0, 0.0, 0.0),
     [(STONE_U[1] - du, STONE_V[1]), (STONE_U[1], STONE_V[1]), (STONE_U[1], STONE_V[0]), (STONE_U[1] - du, STONE_V[0])],
     [(uR - g3 - rw, vB - 8 * pv), (uR - g3, vB - 8 * pv), (uR - g3, vT + 3 * pv), (uR - g3 - rw, vT + 3 * pv)])
dv = (STONE_V[1] - STONE_V[0]) * SOFFIT / 1.5
quad([(-DOOR_HW, DOOR_H, 0), (-DOOR_HW, DOOR_H, -SOFFIT), (DOOR_HW, DOOR_H, -SOFFIT), (DOOR_HW, DOOR_H, 0)], (0.0, -1.0, 0.0),
     [(0.45, STONE_V[0]), (0.45, STONE_V[0] + dv), (0.55, STONE_V[0] + dv), (0.55, STONE_V[0])],
     [(uL + 4 * pu, vB - 2.5 * pv), (uL + 4 * pu, vB - 5 * pv), (uR - 4 * pu, vB - 5 * pv), (uR - 4 * pu, vB - 2.5 * pv)])

P = np.array(pos, '<f4'); N = np.array(nor, '<f4'); A = np.array(t0, '<f4'); B = np.array(t1, '<f4'); I = np.array(idx, '<u2')
# every triangle's winding must agree with its normal
for k in range(0, len(I), 3):
    a, b, c = P[I[k]], P[I[k + 1]], P[I[k + 2]]
    assert np.dot(np.cross(b - a, c - a), N[I[k]]) > 0, k
blob = b''; views = []
for arr, target in ((P, 34962), (N, 34962), (A, 34962), (B, 34962), (I, 34963)):
    raw = arr.tobytes(); raw += b'\0' * (-len(raw) % 4)
    views.append({'buffer': 0, 'byteOffset': len(blob), 'byteLength': arr.nbytes, 'target': target}); blob += raw
n = len(P)
doc = {'asset': {'version': '2.0', 'generator': 'q3 make_south_wall.py'}, 'scene': 0, 'scenes': [{'nodes': [0]}],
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
print('wrote', out, 'vertices', n, 'triangles', len(I) // 3, 'uv0 u', float(A[:, 0].min()), float(A[:, 0].max()), 'v', float(A[:, 1].min()), float(A[:, 1].max()))
