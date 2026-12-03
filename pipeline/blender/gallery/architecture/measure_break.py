"""What makes the broken plinth's sides read blotched (follow-up 11): four measures, by code, no picture drawn on.

  python3 pipeline/blender/gallery/architecture/measure_break.py [--raw out/work/arch/bake_raw] [--out <table.md>]

1. the second coordinates: how many triangles of other bearing (normals more than 30 degrees apart) share a texel of
   the light's sheet, on the broken plinth and on a whole plinth;
2. the light's sheet: the six LOOK torches' sum at the texels of the break against a whole plinth's faces
   (p5, median, p95, and p95 over p5);
3. the maps: the albedo's spread and the normal map's mean tilt in the break's square against the hewn faces;
4. the break's own normals: the angle between each triangle and the face it belongs to.
"""
import json, os, struct, sys
import numpy as np
from PIL import Image
sys.dont_write_bytecode = True
HERE = os.path.dirname(os.path.abspath(__file__)); REPO = os.path.abspath(os.path.join(HERE, '..', '..', '..', '..'))
P = os.path.join(REPO, 'public', 'assets', 'gallery', 'architecture')


def glb(path):
    b = open(path, 'rb').read(); jl = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + jl]); bin0 = b[20 + jl + 8:]
    def acc(i):
        a = j['accessors'][i]; bv = j['bufferViews'][a['bufferView']]; off = bv.get('byteOffset', 0) + a.get('byteOffset', 0)
        n = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}[a['type']]; dt = {5126: '<f4', 5123: '<u2', 5125: '<u4', 5121: 'u1'}[a['componentType']]
        return np.frombuffer(bin0, dt, a['count'] * n, off).reshape(a['count'], n)
    pr = j['meshes'][0]['primitives'][0]; at = {k: np.array(acc(v), np.float64) for k, v in pr['attributes'].items()}
    for k in ('TEXCOORD_0', 'TEXCOORD_1'):
        at[k][:, 1] = 1 - at[k][:, 1]                 # glTF's v runs down: back to the chart's own (v up)
    return at, acc(pr['indices']).ravel().reshape(-1, 3)


def cover(at, tri, rect, W):
    """For each texel of the placing's rect: the face normals of the triangles that cover its centre."""
    uv = at['TEXCOORD_1'].astype(np.float64); pos = at['POSITION'].astype(np.float64)
    x0, y0, w, h = rect
    px = (x0 + uv[:, 0] * w) * W; py = (y0 + uv[:, 1] * h) * W
    cells = {}
    for t in tri:
        a, b, c = pos[t]; n = np.cross(b - a, c - a); l = np.linalg.norm(n)
        if l < 1e-12:
            continue
        n /= l
        X = px[t]; Y = py[t]
        for i in range(int(np.floor(X.min())), int(np.floor(X.max())) + 1):
            for j in range(int(np.floor(Y.min())), int(np.floor(Y.max())) + 1):
                cx, cy = i + 0.5, j + 0.5
                d = (Y[1] - Y[2]) * (X[0] - X[2]) + (X[2] - X[1]) * (Y[0] - Y[2])
                if abs(d) < 1e-12:
                    continue
                l0 = ((Y[1] - Y[2]) * (cx - X[2]) + (X[2] - X[1]) * (cy - Y[2])) / d
                l1 = ((Y[2] - Y[0]) * (cx - X[2]) + (X[0] - X[2]) * (cy - Y[2])) / d
                if l0 >= -1e-9 and l1 >= -1e-9 and l0 + l1 <= 1 + 1e-9:
                    cells.setdefault((i, j), []).append(n)
    return cells


def spread(cells):
    n = len(cells); multi = 0; other = 0; most = 0
    for ns in cells.values():
        if len(ns) > 1:
            multi += 1; most = max(most, len(ns))
            A = np.array(ns); dots = A @ A.T
            if dots.min() < np.cos(np.radians(30)):
                other += 1
    return n, multi, other, most


def stats(v):
    v = np.asarray(v, np.float64)
    if v.size == 0:
        return 'none'
    p5, p50, p95 = np.percentile(v, [5, 50, 95])
    return f'{p5:.4f} / {p50:.4f} / {p95:.4f} ({p95 / max(p5, 1e-6):.1f})'


def main():
    a = sys.argv[1:]
    raw = a[a.index('--raw') + 1] if '--raw' in a else os.path.join(REPO, 'out', 'work', 'arch', 'bake_raw')
    pl = json.load(open(os.path.join(P, 'placement.json')))
    rows = {r['id']: r for r in pl['placements']}
    L = []
    tot = None
    for t in ['left_2', 'left_3', 'left_4', 'right_2', 'right_3', 'right_4']:
        f = os.path.join(raw, f'torch_{t}.npy')
        if os.path.exists(f):
            s = np.load(f); tot = s if tot is None else tot + s
    W = tot.shape[0] if tot is not None else 1024
    L.append('| measure | broken plinth (left 3) | whole plinth (left 2) |'); L.append('|---|---|---|')
    out = {}
    for name in ('Plinth, left 3', 'Plinth, left 2'):
        r = rows[name]; at, tri = glb(os.path.join(P, r['part'] + '.glb'))
        cells = cover(at, tri, r['lightmapRect'], W)
        n, multi, other, most = spread(cells)
        pos = at['POSITION'].astype(np.float64); uv = at['TEXCOORD_0'].astype(np.float64)
        area = sum(np.linalg.norm(np.cross(pos[t[1]] - pos[t[0]], pos[t[2]] - pos[t[0]])) / 2 for t in tri)
        vals = []
        if tot is not None:
            for (i, j) in cells:
                if 0 <= i < W and 0 <= j < W:
                    vals.append(tot[W - 1 - j, i])
        # the break's faces alone: triangles whose first coordinates lie in the fresh square (u 1.66..2.86 m, v 0.02..1.22 m of 2.9)
        fr = [t for t in tri if (uv[t, 0] > 1.64 / 2.9).all() and (uv[t, 1] < 1.24 / 2.9).all()] if r['part'] == 'plinth_broken' else []
        out[name] = dict(n=n, multi=multi, other=other, most=most, tris=len(tri), area=area, vals=vals, fresh=len(fr),
                         fresh_area=sum(np.linalg.norm(np.cross(pos[t[1]] - pos[t[0]], pos[t[2]] - pos[t[0]])) / 2 for t in fr),
                         texel=1.0 / (pl['lightmapScaleUnitsPerM'] * W))
    b, w = out['Plinth, left 3'], out['Plinth, left 2']
    L.append(f"| triangles; area of stone, m2 | {b['tris']}; {b['area']:.2f} | {w['tris']}; {w['area']:.2f} |")
    L.append(f"| triangles of the break; their area, m2; the square they share in the chart, m2 | {b['fresh']}; {b['fresh_area']:.2f}; 1.44 | none |")
    L.append(f"| one texel of the light's sheet, mm of the chart | {b['texel'] * 1000:.0f} | {w['texel'] * 1000:.0f} |")
    L.append(f"| texels of the sheet under the part | {b['n']} | {w['n']} |")
    L.append(f"| of these, under more than one triangle | {b['multi']} | {w['multi']} |")
    L.append(f"| of these, under triangles more than 30 degrees apart | {b['other']} ({b['other'] / max(1, b['n']):.2f}) | {w['other']} ({w['other'] / max(1, w['n']):.2f}) |")
    L.append(f"| most triangles under one texel | {b['most']} | {w['most']} |")
    L.append(f"| the sheet's light there, six LOOK torches: p5 / median / p95 (p95 over p5) | {stats(b['vals'])} | {stats(w['vals'])} |")
    # 3. the maps
    alb = np.asarray(Image.open(os.path.join(P, 'maps', 'plinth_albedo.png')).convert('RGB'), np.float64) / 255
    nrm = np.asarray(Image.open(os.path.join(P, 'maps', 'plinth_normal.png')).convert('RGB'), np.float64) / 255 * 2 - 1
    Wp = alb.shape[0]; m = lambda u0, u1, v0, v1: (slice(int((1 - v1 / 2.9) * Wp), int((1 - v0 / 2.9) * Wp)), slice(int(u0 / 2.9 * Wp), int(u1 / 2.9 * Wp)))
    reg = {'break': m(1.70, 2.82, 0.06, 1.18), 'hewn side': m(0.10, 1.54, 1.40, 1.90), 'top': m(0.10, 1.54, 0.10, 1.14)}
    L.append(''); L.append('| the maps (353 px to the metre) | the break\'s square | a hewn side | the top |'); L.append('|---|---|---|---|')
    lum = lambda x: (x ** 2.2) @ np.array([0.2126, 0.7152, 0.0722])
    def tilt(x):
        nz = np.clip(x[..., 2] / np.maximum(1e-6, np.linalg.norm(x, axis=-1)), -1, 1); return np.degrees(np.arccos(nz))
    L.append('| albedo, linear: p5 / median / p95 (p95 over p5) | ' + ' | '.join(stats(lum(alb[reg[k]]).ravel()) for k in reg) + ' |')
    L.append('| normal map, tilt from the face, degrees: median / p95 | ' + ' | '.join('%.1f / %.1f' % tuple(np.percentile(tilt(nrm[reg[k]]), [50, 95])) for k in reg) + ' |')
    # 4. the break's own normals
    r = rows['Plinth, left 3']; at, tri = glb(os.path.join(P, 'plinth_broken.glb')); pos = at['POSITION'].astype(np.float64); uv = at['TEXCOORD_0'].astype(np.float64)
    ang = []
    for t in tri:
        if not ((uv[t, 0] > 1.64 / 2.9).all() and (uv[t, 1] < 1.24 / 2.9).all()):
            continue
        n = np.cross(pos[t[1]] - pos[t[0]], pos[t[2]] - pos[t[0]]); l = np.linalg.norm(n)
        if l < 1e-12:
            continue
        n /= l; ax = np.zeros(3); k = int(np.argmax(np.abs(n))); ax[k] = np.sign(n[k])
        ang.append(np.degrees(np.arccos(np.clip(n @ ax, -1, 1))))
    L.append(''); L.append("The break's own triangles against the nearest axis: median %.1f, p95 %.1f degrees (%d triangles)." % (np.percentile(ang, 50), np.percentile(ang, 95), len(ang)))
    # 5. the tops' stripes (follow-up 11, item 3): the share of the normal map's energy (its x and y, the mean taken off) on the
    #    top's cut that lies within 4 cycles a metre of the strokes' own wave (pitch 39 mm, slant 28.5 degrees: 25.4 cycles a metre)
    def stripe_share(path):
        n = np.asarray(Image.open(path).convert('RGB'), np.float64) / 255 * 2 - 1
        c = n[reg['top']]; hh, ww = c.shape[:2]; ppm = n.shape[0] / 2.9
        E = sum(np.abs(np.fft.fft2(c[..., k] - c[..., k].mean())) ** 2 for k in (0, 1))
        fy = np.fft.fftfreq(hh)[:, None] * ppm; fx = np.fft.fftfreq(ww)[None, :] * ppm
        f0 = np.array([0.55, 1.0]) / 0.045                       # cycles a metre along u and along v (v runs up, rows run down)
        near = (np.hypot(fx - f0[0], fy + f0[1]) < 4) | (np.hypot(fx + f0[0], fy - f0[1]) < 4)
        return float(E[near].sum() / E.sum())
    L.append(''); L.append("| the top's cut of `plinth_normal.png` | before (`dcc68fe`) | now |"); L.append('|---|---|---|')
    bn = a[a.index('--before-normal') + 1] if '--before-normal' in a else os.path.join(REPO, 'out', 'work', 'arch', 'r12', 'before_maps', 'plinth_normal.png')
    nowp = os.path.join(P, 'maps', 'plinth_normal.png')
    def med_tilt(path):
        n = np.asarray(Image.open(path).convert('RGB'), np.float64) / 255 * 2 - 1
        return '%.1f / %.1f' % tuple(np.percentile(tilt(n[reg['top']]), [50, 95]))
    L.append("| share of the energy at the strokes' wave (pitch 39 mm, slant 28.5 degrees) | %s | %.4f |" % (('%.4f' % stripe_share(bn)) if os.path.exists(bn) else 'not at hand', stripe_share(nowp)))
    L.append("| tilt from the face, degrees: median / p95 | %s | %s |" % (med_tilt(bn) if os.path.exists(bn) else 'not at hand', med_tilt(nowp)))
    txt = '\n'.join(L) + '\n'
    print(txt)
    if '--out' in a:
        open(a[a.index('--out') + 1], 'w').write('# The broken plinth: what makes its sides blotched (measure_break.py)\n\n' + txt)


main()
