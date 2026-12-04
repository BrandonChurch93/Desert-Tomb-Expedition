"""Gallery kings: measure each standing king's base against its plinth top, by code.

Reads the king GLBs (positions, node transforms), places them as src/world/gallery/kings/loader.ts
does, takes every vertex within 6 cm of the lowest one (the soles / base), and compares its x/z
bounds with the plinth box from world/layout.json. No Blender, no picture.

Run:  python3 pipeline/kings/measure_plinth_fit.py
"""
import json
import math
import struct

import numpy as np

ROOT = 'public/assets/gallery'
KING_X, KING_Y = 3.85, -1.05
KING_Z = [-75.4, -78.9, -82.4, -85.9, -89.4, -92.9, -96.4, -99.9]
# name, glb, plinth name, local placement (base x, z, turnYDeg) or None when the GLB is in world coords
KINGS = [
    ('king1', f'{ROOT}/bay1/king_left1.glb', 'Plinth, left 1', None),
    ('king6', f'{ROOT}/kings/king6/king6.glb', 'Plinth, left 2', None),
    ('king4', f'{ROOT}/kings/king4/king4.glb', 'Plinth, left 4', (-KING_X, KING_Z[3], 90)),
    ('king7', f'{ROOT}/kings/king7/king7.glb', 'Plinth, right 1', None),
    ('king2', f'{ROOT}/kings/king2/king2.glb', 'Plinth, right 2', None),
    ('king8', f'{ROOT}/kings/king8/king8.glb', 'Plinth, right 3', None),
    ('king5', f'{ROOT}/kings/king5/king5.glb', 'Plinth, right 4', (KING_X, KING_Z[3], -90)),
]
CT = {5120: 'b', 5121: 'B', 5122: 'h', 5123: 'H', 5125: 'I', 5126: 'f'}


def load_glb(path):
    data = open(path, 'rb').read()
    jlen = struct.unpack_from('<I', data, 12)[0]
    gltf = json.loads(data[20:20 + jlen])
    bin0 = data[20 + jlen + 8:]
    return gltf, bin0


def node_matrix(n):
    if 'matrix' in n:
        return np.array(n['matrix'], dtype=np.float64).reshape(4, 4).T
    t = np.array(n.get('translation', [0, 0, 0]), dtype=np.float64)
    x, y, z, w = n.get('rotation', [0, 0, 0, 1])
    s = np.array(n.get('scale', [1, 1, 1]), dtype=np.float64)
    r = np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)],
                  [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)],
                  [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]])
    m = np.eye(4)
    m[:3, :3] = r * s
    m[:3, 3] = t
    return m


def world_vertices(path):
    gltf, bin0 = load_glb(path)
    out = []

    def visit(i, parent):
        n = gltf['nodes'][i]
        m = parent @ node_matrix(n)
        if 'mesh' in n:
            for prim in gltf['meshes'][n['mesh']]['primitives']:
                acc = gltf['accessors'][prim['attributes']['POSITION']]
                bv = gltf['bufferViews'][acc['bufferView']]
                off = bv.get('byteOffset', 0) + acc.get('byteOffset', 0)
                stride = bv.get('byteStride', 12)
                raw = np.frombuffer(bin0, dtype=np.uint8, count=(acc['count'] - 1) * stride + 12, offset=off)
                idx = np.arange(acc['count'])[:, None] * stride + np.arange(12)[None, :]
                v = raw[idx].copy().view('<f4').reshape(-1, 3).astype(np.float64)
                out.append(v @ m[:3, :3].T + m[:3, 3])
        for c in n.get('children', []):
            visit(c, m)

    for r in gltf['scenes'][gltf.get('scene', 0)]['nodes']:
        visit(r, np.eye(4))
    return np.concatenate(out)


def main():
    layout = json.load(open('world/layout.json'))
    plinths = {s['name']: s for a in layout['areas'] for s in a.get('solids', []) if s.get('kind') == 'plinth'}
    worst = 0.0
    for name, glb, pname, place in KINGS:
        v = world_vertices(glb)
        if place:
            bx, bz, turn = place
            a = math.radians(turn)
            x = v[:, 0] * math.cos(a) + v[:, 2] * math.sin(a) + bx
            z = -v[:, 0] * math.sin(a) + v[:, 2] * math.cos(a) + bz
            y = v[:, 1] + KING_Y - 1.75
            v = np.stack([x, y, z], 1)
        p = plinths[pname]
        cx, cy, cz = p['centre']
        sx, sy, sz = p['size']
        top = cy + sy / 2
        low = v[:, 1].min()
        base = v[v[:, 1] < low + 0.06]
        over = max(base[:, 0].max() - (cx + sx / 2), (cx - sx / 2) - base[:, 0].min(),
                   base[:, 2].max() - (cz + sz / 2), (cz - sz / 2) - base[:, 2].min())
        worst = max(worst, over)
        print(f'{name} on "{pname}": base x {base[:, 0].min():.3f}..{base[:, 0].max():.3f} '
              f'(plinth {cx - sx / 2:.3f}..{cx + sx / 2:.3f}), z {base[:, 2].min():.3f}..{base[:, 2].max():.3f} '
              f'(plinth {cz - sz / 2:.3f}..{cz + sz / 2:.3f}); overhang {max(over, 0) * 1000:.0f} mm '
              f'(margin {-over * 1000:.0f} mm); lowest point {(low - top) * 1000:+.0f} mm from plinth top')
    print('worst overhang (mm):', round(max(worst, 0) * 1000))
    print('king3 (left 3) leans on a pillar with a broken plinth by design; not measured here.')


if __name__ == '__main__':
    main()
