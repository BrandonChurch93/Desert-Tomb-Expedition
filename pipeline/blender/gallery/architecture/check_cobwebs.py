"""Do the cobwebs cross a king's face, seen from the aisle? (follow-up 10)

  python3 pipeline/blender/gallery/architecture/check_cobwebs.py [--glb <cobweb.glb>] [--out cobweb_table.md]

The cobweb's triangles from `cobweb.glb`, set at every place `placement.json` names, against the faces of the sixteen
kings. A face is a rectangle toward the aisle: for an upright king at the aisle side of his layout box (x 3.45), from
y -0.55 to +0.15 (the layout's king is 3.5 m high on soles at -2.80; the crown stands over the face), 0.2 m to each side
along the hall; for King 3 the point his builder measured, the face 0.243 m behind [-3.2995, -0.1855, -81.824], with the
same half sizes. Eyes stand in the aisle at x -1.5, 0 and +1.5, y -1.85 (the walker's eye), every 0.5 m along the hall
within 9 m of the king. A sight line from an eye to one of nine points of a face that meets a web triangle before the
face counts as a crossing. The web's cards count whole, though most of a card is clear: the check errs to the safe side.
No king's mesh is read: the heads are the layout's boxes and that one measured point.
"""
import json, math, os, struct, sys
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); REPO = os.path.abspath(os.path.join(HERE, '..', '..', '..', '..'))
ASSETS = os.path.join(REPO, 'public', 'assets', 'gallery', 'architecture')


def glb_triangles(path):
    b = open(path, 'rb').read(); n = struct.unpack_from('<I', b, 12)[0]
    j = json.loads(b[20:20 + n]); bin0 = 20 + n + 8
    def acc(i, cols):
        a = j['accessors'][i]; v = j['bufferViews'][a['bufferView']]
        dt = {5126: np.float32, 5123: np.uint16, 5125: np.uint32, 5121: np.uint8}[a['componentType']]
        arr = np.frombuffer(b, dt, a['count'] * cols, bin0 + v.get('byteOffset', 0) + a.get('byteOffset', 0))
        return arr.reshape(-1, cols) if cols > 1 else arr
    T = []
    for m in j['meshes']:
        for pr in m['primitives']:
            P = acc(pr['attributes']['POSITION'], 3).astype(np.float64); I = acc(pr['indices'], 1).astype(int).reshape(-1, 3)
            T.append(P[I])
    return np.concatenate(T)


def hits(o, d, tri):
    """Does the segment o -> o + d meet a triangle of tri (n, 3, 3)? Moller and Trumbore."""
    e1 = tri[:, 1] - tri[:, 0]; e2 = tri[:, 2] - tri[:, 0]
    h = np.cross(d[None, :], e2); a = (e1 * h).sum(1)
    ok = np.abs(a) > 1e-12; f = np.where(ok, 1.0 / np.where(ok, a, 1.0), 0.0)
    s = o[None, :] - tri[:, 0]; u = f * (s * h).sum(1); q = np.cross(s, e1); v = f * (q * d[None, :]).sum(1); t = f * (e2 * q).sum(1)
    return bool((ok & (u >= 0) & (v >= 0) & (u + v <= 1) & (t > 1e-6) & (t < 1 - 1e-6)).any())


def main():
    glb = sys.argv[sys.argv.index('--glb') + 1] if '--glb' in sys.argv else os.path.join(ASSETS, 'cobweb.glb')
    out = sys.argv[sys.argv.index('--out') + 1] if '--out' in sys.argv else None
    tri = glb_triangles(glb)
    place = [p for p in json.load(open(os.path.join(ASSETS, 'placement.json')))['placements'] if p['part'] == 'cobweb']
    webs = []
    for p in place:
        a = math.radians(p.get('turnYDeg', 0)); c, s = math.cos(a), math.sin(a)
        R = np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]]); webs.append((p['id'], tri @ R.T + np.array(p['position'])))
    kings = []
    def walk(o):
        if isinstance(o, dict):
            if str(o.get('name', '')).startswith('Gold king') and 'centre' in o: kings.append((o['name'].split(':')[0].replace('Gold king, ', ''), o['centre'], o['size']))
            for v in o.values(): walk(v)
        elif isinstance(o, list):
            for v in o: walk(v)
    walk(json.load(open(os.path.join(REPO, 'world', 'layout.json'))))
    L = ['# The cobwebs against the kings\' faces, seen from the aisle', '', 'Made by `check_cobwebs.py`; see its head. Web: `%s`, %d triangles, at %d pillars.' % (os.path.relpath(glb, REPO), len(tri), len(webs)), '',
         '| king | face centre (x, y, z) | sight lines tried | crossed by a web | which web | lowest web point within 2.2 m along the hall, y | face top, y |', '|---|---|---|---|---|---|---|']
    total = 0
    for name, c, sz in kings:
        sx = 1.0 if c[0] > 0 else -1.0
        fc = np.array([sx * (abs(c[0]) - sz[0] / 2), -0.20, c[2]])
        if name == 'left 3': fc = np.array([-3.2995 - 0.243, -0.1855, -81.824])
        pts = [fc + np.array([0, dy, dz]) for dy in (-0.35, 0.0, 0.35) for dz in (-0.2, 0.0, 0.2)]
        near = [(i, w) for i, w in webs if abs(w[:, :, 2].mean() - fc[2]) < 4.0 and (w[:, :, 0].mean() > 0) == (sx > 0)]
        tried = crossed = 0; who = set()
        for ex in (-1.5, 0.0, 1.5):
            for ez in np.arange(max(-104.0, fc[2] - 9), min(-70.7, fc[2] + 9) + 1e-6, 0.5):
                o = np.array([ex, -1.85, ez])
                for q in pts:
                    tried += 1
                    for i, w in near:
                        if hits(o, q - o, w): crossed += 1; who.add(i.replace('Cobwebs at pillar, ', '')); break
        low = min([float(w[:, :, 1][np.abs(w[:, :, 2] - fc[2]) < 2.2].min()) for i, w in near if (np.abs(w[:, :, 2] - fc[2]) < 2.2).any()] or [float('nan')])
        total += crossed
        L.append(f'| {name} | ({fc[0]:.3f}, {fc[1]:.3f}, {fc[2]:.3f}) | {tried} | {crossed} | {", ".join(sorted(who)) or "none"} | {low:+.3f} | {fc[1] + 0.35:+.3f} |')
    L += ['', f'Crossings over all kings: {total}.']
    text = '\n'.join(L); print(text)
    if out: open(out, 'w').write(text + '\n')


main()
