"""King 3 on the broken plinth at left 3: do both soles and the spear's butt meet stone? By code, from the two files.

  mkdir -p out/work/arch/k3 && git show origin/agent/king3-mpfb:public/assets/gallery/kings/king3/king3.glb > out/work/arch/k3/king3.glb
  python3 pipeline/blender/gallery/architecture/measure_king3_contact.py [--out pipeline/blender/gallery/architecture/king3_contact.md]

The king is placed as his own loader places him (agent/king3-mpfb, src/world/gallery/kings/king3.ts): soles at the
layout's (-3.85, -2.80, -82.4), turned to face the aisle, tilted 18 degrees about his forward axis, then moved by
(0, 0.0821, -0.2678) m (lean_contact.json). He is not moved here. The stone is plinth_broken.glb at the layout's place.
For every vertex of a sole and of the butt's end a ray goes straight down to the stone: the gap is its length. A vertex
is inside the stone when a face that looks up lies straight over it before any other face.
"""
import json, math, os, struct, sys
import numpy as np

REPO = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', '..'))
KING = os.path.join(REPO, 'out', 'work', 'arch', 'k3', 'king3.glb')
STONE = os.environ.get('ARCH_STONE') or os.path.join(REPO, 'public', 'assets', 'gallery', 'architecture', 'plinth_broken.glb')
PLACE = np.array([-3.45, -3.15, -82.4])
BASE = np.array([-3.85, -2.80, -82.4]); OFFSET = np.array([0.0, 0.0821, -0.2678]); TILT = 18.0


def glb_mesh(path):
    d = open(path, 'rb').read(); jl = struct.unpack('<I', d[12:16])[0]; j = json.loads(d[20:20 + jl]); b = d[20 + jl + 8:]
    V = []; T = []; n0 = 0
    for m in j['meshes']:
        for pr in m['primitives']:
            a = j['accessors'][pr['attributes']['POSITION']]; bv = j['bufferViews'][a['bufferView']]
            off = bv.get('byteOffset', 0) + a.get('byteOffset', 0); st = bv.get('byteStride', 12)
            v = np.frombuffer(b[off:off + st * a['count']], dtype=np.float32).reshape(a['count'], -1)[:, :3]
            ia = j['accessors'][pr['indices']]; ib = j['bufferViews'][ia['bufferView']]
            dt = {5123: np.uint16, 5125: np.uint32, 5121: np.uint8}[ia['componentType']]
            io = ib.get('byteOffset', 0) + ia.get('byteOffset', 0)
            t = np.frombuffer(b[io:io + ia['count'] * np.dtype(dt).itemsize], dtype=dt).reshape(-1, 3).astype(np.int64)
            V.append(v.astype(np.float64)); T.append(t + n0); n0 += len(v)
    return np.concatenate(V), np.concatenate(T)


def main():
    out = sys.argv[sys.argv.index('--out') + 1] if '--out' in sys.argv else None
    loc, _ = glb_mesh(KING)
    f, t = math.pi / 2, math.radians(TILT)
    ry = np.array([[math.cos(f), 0, math.sin(f)], [0, 1, 0], [-math.sin(f), 0, math.cos(f)]])
    rz = np.array([[math.cos(t), -math.sin(t), 0], [math.sin(t), math.cos(t), 0], [0, 0, 1]])
    W = loc @ (ry @ rz).T + BASE + OFFSET
    sv, st = glb_mesh(STONE); sv = sv + PLACE
    A, B, C = sv[st[:, 0]], sv[st[:, 1]], sv[st[:, 2]]
    ny = np.cross(B - A, C - A)[:, 1]

    def column(P):
        """For each point: heights of every stone face straight under or over it (nan where none), and the faces' ny."""
        x = P[:, 0][:, None]; z = P[:, 2][:, None]
        d = (B[:, 2] - C[:, 2]) * (A[:, 0] - C[:, 0]) + (C[:, 0] - B[:, 0]) * (A[:, 2] - C[:, 2])
        ok = np.abs(d) > 1e-12; dd = np.where(ok, d, 1.0)
        l1 = ((B[:, 2] - C[:, 2]) * (x - C[:, 0]) + (C[:, 0] - B[:, 0]) * (z - C[:, 2])) / dd
        l2 = ((C[:, 2] - A[:, 2]) * (x - C[:, 0]) + (A[:, 0] - C[:, 0]) * (z - C[:, 2])) / dd
        l3 = 1 - l1 - l2
        hit = ok & (l1 >= -1e-9) & (l2 >= -1e-9) & (l3 >= -1e-9)
        y = l1 * A[:, 1] + l2 * B[:, 1] + l3 * C[:, 1]
        return np.where(hit, y, np.nan)

    def gaps(P):
        Y = column(P); below = np.where(Y <= P[:, 1][:, None] + 0.02, Y, np.nan)          # the stone under the point (2 cm grace for a point inside)
        top = np.nanmax(np.where(np.isnan(below), -1e9, below), axis=1); none = top < -1e8
        return np.where(none, np.nan, P[:, 1] - top)

    def inside(P):
        Y = column(P); over = np.where(Y > P[:, 1][:, None], Y, np.nan)
        first = np.nanargmin(np.where(np.isnan(over), 1e9, over), axis=1); has = ~np.all(np.isnan(over), axis=1)
        depth = over[np.arange(len(P)), first] - P[:, 1]
        return np.where(has & (ny[first] > 0), depth, 0.0)

    sole = loc[:, 1] < 0.004 * 3.5
    groups = [("sole on the pillar's side (+z)", sole & (loc[:, 0] < 0)), ('sole away from the pillar (-z)', sole & (loc[:, 0] >= 0))]
    butt = (loc[:, 2] > 0.44) & (loc[:, 1] < 0.6)
    lowest = W[butt][np.argmin(W[butt][:, 1])]
    bsel = butt & (W[:, 1] < lowest[1] + 0.012)
    groups.append(("spear's butt, its lowest 12 mm", bsel))
    md = ['# King 3 on the broken plinth at left 3: soles and spear against the stone', '',
          'Made by `measure_king3_contact.py` from `king3.glb` (agent/king3-mpfb) as his loader places him, and `plinth_broken.glb`.',
          'Gap: straight down from each vertex to the stone, in metres; a negative gap is a vertex inside the stone.', '',
          '| part | vertices | with stone under them | smallest gap | median gap | largest gap | lowest point (x, y, z) |', '|---|---|---|---|---|---|---|']
    for name, sel in groups:
        P = W[sel]; g = gaps(P); has = ~np.isnan(g); lo = P[np.argmin(P[:, 1])]
        md.append(f'| {name} | {int(sel.sum())} | {int(has.sum())} | {np.nanmin(g):.4f} | {np.nanmedian(g):.4f} | {np.nanmax(g):.4f} | ({lo[0]:.3f}, {lo[1]:.3f}, {lo[2]:.3f}) |')
    near = (W[:, 1] < sv[:, 1].max() + 0.05)
    dep = inside(W[near])
    md += ['', f'Vertices of the king lower than the stone\'s highest point plus 0.05 m: {int(near.sum())}. Inside the stone: {int((dep > 0.0005).sum())} deeper than 0.5 mm, '
           f'{int((dep > 0.005).sum())} deeper than 5 mm; deepest {dep.max():.4f} m.',
           f'The stone: bounds x {sv[:, 0].min():.3f}..{sv[:, 0].max():.3f}, y {sv[:, 1].min():.3f}..{sv[:, 1].max():.3f}, z {sv[:, 2].min():.3f}..{sv[:, 2].max():.3f}; {len(st)} triangles.',
           f'The king: {len(loc)} vertices in the file; placing tilt {TILT} degrees, offset {OFFSET.tolist()} m.']
    print('\n'.join(md))
    if out:
        open(out, 'w').write('\n'.join(md) + '\n')


if __name__ == '__main__':
    main()
