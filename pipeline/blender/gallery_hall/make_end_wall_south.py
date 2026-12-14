"""Writes the hall's near end wall (round the door from the key room) as a glb in the form of wall_side.glb.

  python3 pipeline/blender/gallery_hall/make_end_wall_south.py OUT.glb --hood
      (also writes OUT.glb.surfaces.json: the surface of each triangle, read by write_end_wall_south_light.py)
  --hood   the panel over the door stands 0.075 m before the jambs (quality3/hall trial 2, 54 triangles: the file as
           committed). Without it the panel is flush with the jambs (trial 1, 50 triangles).
  --sill   adds a sill in the doorway (never kept: the doorway has its own drawn threshold).

Needs numpy only. Recipe: reports/gallery/q3-end-wall-south-RECIPE.md.

Local axes as end_wall.glb: x across (-4.4..4.4), y up from the floor (0..6.5), looking along +z (placed with
turnYDeg 180 at z = -70.32 it looks up the hall; local z = -(world z + 70.32)).

What stands where (MEASURED in the page, Dec 11): the key room's shell ends at world z -70.0; the DRAWN door slab
(hero_door_keyroom_exit, mechanismLoader.ts) is a box 1.02 x 2.0 x 0.264 m from world z -70.362 to -70.098; raised it
fills y local 2.0..4.0. The walker's eye cannot come nearer than z -70.40 (body radius 0.2 against the layout's wall at
-70.2), the camera's near plane is 0.05: nothing at eye height may stand before local z = 0.

So the door stands in a PIER: jambs 0.4 m wide whose fronts lie at z = 0, a hood over the door (x +-0.9, y 2.005..4.15)
0.075 before the jambs (the slab hangs inside it when raised, as a dropping stone door does), and the painted wall
itself lies 0.07 m BEHIND the jambs' fronts (world z -70.25), so the pier stands in relief without anything coming
toward the eye. Door opening 1.0 x 2.005 (5 mm over the slab's underside: no two faces in one plane). The reveals run
back 0.32 m to the key room's shell; a head over the passage; a sill between the two floors.

It wears the SIDE WALLS' paint (mapsOf wall_side, a tile 3.5 x 5.5 m that repeats): one whole tile each side of the
pier at the side walls' own scale (cartouche column, two figures facing, cartouche column), the tile running on over
the hood to a seam at x = 0 that falls between two blocks of the frieze; above 5.5 m (seen only between the beams)
the frieze mirrored. The jambs wear the tile's two cartouche columns at their own scale; the hood wears the tile's
painted field with its frieze at 0.62 of the scale (a small register of two figures over the door); reveals and head
wear the dado's dark plaster; the pier's thin sides, the hood's top and underside and the sill wear the tile's pale
sandstone stripe. No metal anywhere in that map (MEASURED: wall_side_orm blue channel 0 everywhere).
"""
import sys, json, struct
import numpy as np

W, H = 4.4, 6.5
HW, DH = 0.5, 2.005
PX, HOODTOP = 0.9, 4.15          # the pier's half width, the hood's top
HOOD = '--hood' in sys.argv     # trial 2: the panel over the door stands 0.075 before the jambs and houses the raised slab
SET, BACK = 0.07, 0.32
PROUD = 0.075 if HOOD else 0.0
YMID = DH / 2
TILE_W, TILE_H = 3.5, 5.5
ST0, ST1 = 0.6985, 0.7148        # the pale sandstone stripe (rows 1430..1464 of 2048)
HV0, HV1 = 0.7395, 0.112         # the hood's register: from the foot of the blue stripe up to the frieze's upper line
HK = (HOODTOP - DH) / ((HV0 - HV1) * TILE_H)   # its scale (0.62)

# the light's chart, in texels of the rectangle [0.55, 0.25, 0.30, 0.19168] of a 1024 sheet: 307.2 x 196.28
TW, TH = 0.30 * 1024, 0.19168 * 1024
S = (TH - 1.2) / H    # texels a metre on the face


def t1(u, v):         # texels of the chart -> 0..1
    return [u / TW, v / TH]


def face1(x, y):
    return t1(0.6 + (x + W) * S, 0.6 + (H - y) * S)


def wall_v(y):
    return 1.0 - y / TILE_H if y <= TILE_H else (y - TILE_H) / TILE_H


pos, nor, a0, a1, idx, surf = [], [], [], [], [], []


def quad(pts, n, uvs0, uvs1, s):
    b = len(pos)
    pos.extend(pts); nor.extend([n] * 4); a0.extend(uvs0); a1.extend(uvs1)
    idx.extend([b, b + 1, b + 2, b, b + 2, b + 3]); surf.extend([s, s])


# 1. the painted wall, 0.07 behind the jambs
XS = [-W, -PX, 0.0, PX, W]
YS = [0.0, DH, HOODTOP, TILE_H, H]
for i in range(len(XS) - 1):
    for j in range(len(YS) - 1):
        x0, x1, y0, y1 = XS[i], XS[i + 1], YS[j], YS[j + 1]
        cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
        if abs(cx) < PX and cy < HOODTOP:
            continue                                            # the pier
        c = [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]
        fu = (lambda x: (x + W) / TILE_W) if cx < 0 else (lambda x: (x - PX) / TILE_W)
        quad([(x, y, -SET) for x, y in c], (0.0, 0.0, 1.0), [[fu(x), wall_v(y)] for x, y in c], [face1(x, y) for x, y in c], 'face')

# 2. the jambs' fronts: the tile's cartouche columns at their own scale, from the foot of the painted field up
for sgn, u0, name in ((-1.0, 0.0, 'jamb_l'), (1.0, 1.0 - (PX - HW) / TILE_W, 'jamb_r')):
    xa, xb = (-PX, -HW) if sgn < 0 else (HW, PX)
    c = [(xa, 0.0), (xb, 0.0), (xb, DH), (xa, DH)]
    quad([(x, y, 0.0) for x, y in c], (0.0, 0.0, 1.0), [[u0 + (x - xa) / TILE_W, 0.681 - y / TILE_H] for x, y in c], [face1(x, y) for x, y in c], name)

# 3. the hood's front: the painted field and its frieze as a small register
c = [(-PX, DH), (PX, DH), (PX, HOODTOP), (-PX, HOODTOP)]
quad([(x, y, PROUD) for x, y in c], (0.0, 0.0, 1.0), [[0.5 + x / (TILE_W * HK), HV0 - (y - DH) / (TILE_H * HK)] for x, y in c],
     [face1(x, y) for x, y in c], 'hood')


def stripe(along, across, u0):   # the pale stripe: its length along the face's long side
    return [u0 + along / TILE_W, ST0 + (ST1 - ST0) * across]


def dado(a, y):
    return [a, 0.995 - (y if y <= YMID else DH - y) / TILE_H]


# 4. the thin faces: islands of the chart's side strip (from texel 270), at least 4 texels from each other
for sgn, u0, name in ((-1.0, 270.0, 'reveal_l'), (1.0, 283.6, 'reveal_r')):          # 0.32 x 2.005, two halves in y
    for (y0, y1) in ((0.0, YMID), (YMID, DH)):
        if sgn < 0:
            pts = [(-HW, y0, 0.0), (-HW, y0, -BACK), (-HW, y1, -BACK), (-HW, y1, 0.0)]
        else:
            pts = [(HW, y0, -BACK), (HW, y0, 0.0), (HW, y1, 0.0), (HW, y1, -BACK)]
        quad(pts, (-sgn, 0.0, 0.0), [dado((0.20 if sgn < 0 else 0.60) + (-p[2]) / TILE_W, p[1]) for p in pts],
             [t1(u0 + (-p[2] if sgn < 0 else BACK + p[2]) * S, 2.0 + (DH - p[1]) * S) for p in pts], name)
for sgn, u0, v0, name in ((-1.0, 297.5, 2.0, 'jamb_side_l'), (1.0, 296.0, 68.0, 'jamb_side_r')):   # 0.07 x 2.005, looking outward; three times as wide in the chart
    if sgn < 0:
        pts = [(-PX, 0.0, -SET), (-PX, 0.0, 0.0), (-PX, DH, 0.0), (-PX, DH, -SET)]
    else:
        pts = [(PX, 0.0, 0.0), (PX, 0.0, -SET), (PX, DH, -SET), (PX, DH, 0.0)]
    quad(pts, (sgn, 0.0, 0.0), [stripe(p[1], (p[2] + SET) / SET, 0.05 if sgn < 0 else 0.35) for p in pts],
         [t1(u0 + ((p[2] + SET) if sgn < 0 else -p[2]) * 3 * S, v0 + (DH - p[1]) * S) for p in pts], name)
for sgn, u0, name in ((-1.0, 270.0, 'hood_side_l'), (1.0, 283.0, 'hood_side_r')):     # 0.145 x 2.145, looking outward; twice as wide in the chart
    if sgn < 0:
        pts = [(-PX, DH, -SET), (-PX, DH, PROUD), (-PX, HOODTOP, PROUD), (-PX, HOODTOP, -SET)]
    else:
        pts = [(PX, DH, PROUD), (PX, DH, -SET), (PX, HOODTOP, -SET), (PX, HOODTOP, PROUD)]
    quad(pts, (sgn, 0.0, 0.0), [stripe(p[1] - DH, (p[2] + SET) / (SET + PROUD), 0.02 if sgn < 0 else 0.33) for p in pts],
         [t1(u0 + ((p[2] + SET) if sgn < 0 else PROUD - p[2]) * 2 * S, 68.0 + (HOODTOP - p[1]) * S) for p in pts], name)
# the head over the passage and under the hood's front (y = DH, looking down), 1.0 x 0.395
pts = [(-HW, DH, PROUD), (-HW, DH, -BACK), (HW, DH, -BACK), (HW, DH, PROUD)]
quad(pts, (0.0, -1.0, 0.0), [[0.30 + (p[0] + HW) / TILE_W, 0.80 + (PROUD - p[2]) / TILE_H] for p in pts], [t1(270.0 + (p[0] + HW) * S, 138.0 + (PROUD - p[2]) * S) for p in pts], 'head')
# the hood's underside over the jambs (y = DH, looking down), 0.4 x 0.075 each; twice as deep in the chart
for sgn, u0, name in (((-1.0, 270.0, 'hood_under_l'), (1.0, 287.0, 'hood_under_r')) if HOOD else ()):
    xa, xb = (-PX, -HW) if sgn < 0 else (HW, PX)
    pts = [(xa, DH, PROUD), (xa, DH, 0.0), (xb, DH, 0.0), (xb, DH, PROUD)]
    quad(pts, (0.0, -1.0, 0.0), [stripe(p[0] - xa, p[2] / PROUD, 0.70 if sgn < 0 else 0.85) for p in pts], [t1(u0 + (p[0] - xa) * S, 155.0 + (PROUD - p[2]) * 2 * S) for p in pts], name)
# the hood's top (y = HOODTOP, looking up), 1.8 x 0.145; two thirds as long and twice as deep in the chart
pts = [(-PX, HOODTOP, -SET), (-PX, HOODTOP, PROUD), (PX, HOODTOP, PROUD), (PX, HOODTOP, -SET)]
quad(pts, (0.0, 1.0, 0.0), [stripe(p[0] + PX, (p[2] + SET) / (SET + PROUD), 0.45) for p in pts], [t1(270.0 + (p[0] + PX) * (2.0 / 3.0) * S, 165.0 + (p[2] + SET) * 2 * S) for p in pts], 'hood_top')
# the sill between the hall's floor (ends at world z -70.2) and the key room's (ends at -70.0), 5 mm up (5 mm clear of the shut slab's underside)
pts = [(-HW, 0.005, -0.12), (HW, 0.005, -0.12), (HW, 0.005, -BACK), (-HW, 0.005, -BACK)]
if '--sill' in sys.argv:   # NOT in the trial: the doorway already has a drawn threshold (corridors_portals_minor, y -3.503/-3.516, z -70.18..-70.0); a sill over it showed dark from the key room
    quad(pts, (0.0, 1.0, 0.0), [stripe(p[0] + HW, (-p[2] - 0.12) / 0.20, 0.10) for p in pts], [t1(270.0 + (p[0] + HW) * S, 179.0 + (-p[2] - 0.12) * S) for p in pts], 'sill')

P = np.array(pos, '<f4'); N = np.array(nor, '<f4'); A = np.array(a0, '<f4'); B = np.array(a1, '<f4'); I = np.array(idx, '<u2')
for q in range(0, len(I), 3):   # every triangle's winding must agree with its normal
    a, b, c = P[I[q]], P[I[q + 1]], P[I[q + 2]]
    assert np.dot(np.cross(b - a, c - a), N[I[q]]) > 0, (q, surf[q // 3])
assert B.min() >= 0 and B.max() <= 1, (B.min(), B.max())
blob = b''; views = []
for arr, target in ((P, 34962), (N, 34962), (A, 34962), (B, 34962), (I, 34963)):
    raw = arr.tobytes(); raw += b'\0' * (-len(raw) % 4)
    views.append({'buffer': 0, 'byteOffset': len(blob), 'byteLength': arr.nbytes, 'target': target}); blob += raw
n = len(P)
doc = {'asset': {'version': '2.0', 'generator': 'q3 make_south_wall_v3.py'}, 'scene': 0, 'scenes': [{'nodes': [0]}],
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
out = [a for a in sys.argv[1:] if not a.startswith('--')][0]
with open(out, 'wb') as f:
    f.write(struct.pack('<4sII', b'glTF', 2, 12 + 8 + len(js) + 8 + len(blob)))
    f.write(struct.pack('<I4s', len(js), b'JSON')); f.write(js)
    f.write(struct.pack('<I4s', len(blob), b'BIN\0')); f.write(blob)
json.dump(surf, open(out + '.surfaces.json', 'w'))
print('wrote', out, 'vertices', n, 'triangles', len(I) // 3, 'bytes', 12 + 8 + len(js) + 8 + len(blob), 'surfaces', sorted(set(surf)))
