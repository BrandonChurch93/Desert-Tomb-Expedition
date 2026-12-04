#!/usr/bin/env python3
"""Addendum 012: the alligator's own pixels the fallen branch covers at the judged tick, with the build's own skin.
Usage: skin_cover_012.py <repo> <base commit> <skin_012.json> <out.json>

skin_012.json is written by zz_skin012.test.ts.txt: every point of the build's skin (the model file the build names), posed
and placed by the build's own code at the judged tick of the config, and the two cameras of the layout.
This file's own: the triangles of that model file (read from the file at the base commit) are drawn through those points
by straight sight lines through the middles of the pixels, 1280x720, with the layout's solids that the build's own test
takes as able to hide the water (every solid that does not move, has a size and stands over the water line; a solid that
is no box is taken as upright and round, as that test takes it), and the branch three ways: not there, as the layout at
the base commit has it, as addendum 012 lays it. A pixel is the alligator's own where its skin is the first thing met; it
is "over" where that skin lies over the water line and "under" where it lies under it, the water drawn clear.
It is not the build's drawing."""
import json, math, struct, subprocess, sys
import numpy as np
sys.path.insert(0, __file__.rsplit('/', 1)[0])
repo, base, skin_json, out_path = sys.argv[1:5]
def show(rel, text=True):
    r = subprocess.run(['git', '-C', repo, 'show', f'{base}:{rel}'], capture_output=True)
    if r.returncode != 0: sys.exit('STOP (skin_cover_012): git show failed: ' + r.stderr.decode())
    return r.stdout.decode('utf-8') if text else r.stdout
S = json.load(open(skin_json))
L = json.loads(show('world/layout.json'))
WATER = S['waterY']
NAME = 'Fallen branch across the planks'
P = np.array(S['pointsAtJudged'], float)

# the triangles of the model file, in the order the build's readSkin takes the points
glb = show(S['model'], text=False)
assert glb[:4] == b'glTF'
jlen = struct.unpack('<I', glb[12:16])[0]; doc = json.loads(glb[20:20 + jlen]); bin_at = 20 + jlen + 8
def acc(i):
    a = doc['accessors'][i]; v = doc['bufferViews'][a['bufferView']]
    fmt, n = {5121: ('B', 1), 5123: ('H', 2), 5125: ('I', 4), 5126: ('f', 4)}[a['componentType']]
    wide = {'SCALAR': 1, 'VEC3': 3, 'VEC4': 4}[a['type']]
    at = bin_at + v.get('byteOffset', 0) + a.get('byteOffset', 0); stride = v.get('byteStride', n * wide)
    return np.array([struct.unpack_from('<%d%s' % (wide, fmt), glb, at + i * stride) for i in range(a['count'])])
tris = []; off = 0
for mesh in doc['meshes']:
    for prim in mesh['primitives']:
        assert prim.get('mode', 4) == 4, 'a part of the mesh is not triangles'
        count = doc['accessors'][prim['attributes']['POSITION']]['count']
        idx = acc(prim['indices']).ravel() if 'indices' in prim else np.arange(count)
        tris.append(idx.reshape(-1, 3) + off); off += count
tris = np.concatenate(tris)
if off != len(P): sys.exit('STOP (skin_cover_012): the model file has %d points and the build posed %d' % (off, len(P)))

# what can hide the water, as the build's test lists it, without the branch
others = []; laid = []
for a in L['areas']:
    for s in a['solids']:
        if s.get('moves') or 'size' not in s or s['size'] is None or s['centre'][1] + s['size'][1] / 2 <= WATER: continue
        (laid if s['name'] == NAME else others).append(s)
assert len(laid) == 1 and len(others) == len(S['hides']), (len(laid), len(others), len(S['hides']))
LAID = laid[0]; NEW = dict(LAID, **S['new'])
from cover_lib_012 import hit_box, hit_cyl
def hit_solid(o, D, s):
    return hit_box(o, D, s['centre'], s['size'], s.get('turn_y_deg')) if s['shape'] == 'box' else hit_cyl(o, D, s['centre'], s['size'])

W, H = 1280, 720
out = {'judgedTick': S['judgedTick'], 'model': S['model'], 'points': len(P), 'triangles': len(tris), 'size': [W, H], 'waterY': WATER, 'cams': {}}
for c in S['cameras']:
    o = np.array(c['p'], float); f = np.array(c['look_at'], float) - o; f /= np.linalg.norm(f)
    r = np.cross(f, [0, 1, 0]); r /= np.linalg.norm(r); u = np.cross(r, f); th = math.tan(math.radians(c['vfov_deg']) / 2)
    assert abs(c['picture_size'][0] / c['picture_size'][1] - W / H) < 0.01, c['picture_size']
    PX, PY = np.meshgrid(np.arange(W), np.arange(H))
    x = ((PX + 0.5) / W * 2 - 1) * th * W / H; y = (1 - (PY + 0.5) / H * 2) * th
    D = f[None, None, :] + x[..., None] * r[None, None, :] + y[..., None] * u[None, None, :]
    D /= np.linalg.norm(D, axis=2)[..., None]
    tskin = np.full((H, W), np.inf); yskin = np.full((H, W), np.nan)
    d = P - o; z = d @ f
    sx = ((d @ r) / (z * th * W / H) + 1) / 2 * W; sy = (1 - (d @ u) / (z * th)) / 2 * H
    for a, b, cc in tris:
        if z[a] <= 0.05 or z[b] <= 0.05 or z[cc] <= 0.05: continue
        x0 = max(0, int(math.floor(min(sx[a], sx[b], sx[cc]))) - 1); x1 = min(W, int(math.ceil(max(sx[a], sx[b], sx[cc]))) + 1)
        y0 = max(0, int(math.floor(min(sy[a], sy[b], sy[cc]))) - 1); y1 = min(H, int(math.ceil(max(sy[a], sy[b], sy[cc]))) + 1)
        if x0 >= x1 or y0 >= y1: continue
        Ds = D[y0:y1, x0:x1].reshape(-1, 3)
        e1 = P[b] - P[a]; e2 = P[cc] - P[a]
        pv = np.cross(Ds, e2); det = pv @ e1
        with np.errstate(divide='ignore', invalid='ignore'):
            inv = 1.0 / det; tv = o - P[a]; uu = (pv @ tv) * inv
            qv = np.cross(tv, e1); vv = (Ds @ qv) * inv; t = (e2 @ qv) * inv
        ok = (np.abs(det) > 1e-14) & (uu >= 0) & (vv >= 0) & (uu + vv <= 1) & (t > 0)
        sub_t = tskin[y0:y1, x0:x1].reshape(-1); sub_y = yskin[y0:y1, x0:x1].reshape(-1)
        better = ok & (t < sub_t)
        if better.any():
            sub_t = np.where(better, t, sub_t); sub_y = np.where(better, o[1] + t * Ds[:, 1], sub_y)
            tskin[y0:y1, x0:x1] = sub_t.reshape(y1 - y0, x1 - x0); yskin[y0:y1, x0:x1] = sub_y.reshape(y1 - y0, x1 - x0)
    Df = D.reshape(-1, 3); ts = tskin.ravel(); ys = yskin.ravel()
    t_other = np.full(len(Df), np.inf)
    for s in others: t_other = np.minimum(t_other, hit_solid(o, Df, s))
    t_laid = hit_solid(o, Df, LAID); t_new = hit_solid(o, Df, NEW)
    own = np.isfinite(ts) & (ts < t_other)
    row = {}
    for part, sel in (('over', own & (ys > WATER)), ('under', own & (ys <= WATER))):
        row[part] = [int(sel.sum()), int((sel & (t_laid < ts)).sum()), int((sel & (t_new < ts)).sum())]
    row['skinInFrame'] = int(np.isfinite(ts).sum()); row['hiddenByOtherSolids'] = int((np.isfinite(ts) & ~own).sum())
    out['cams'][c['key']] = row
    print(c['key'], row, '   each: [the alligator\'s own, of them the old branch covers, of them the new branch covers]')
json.dump(out, open(out_path, 'w'), indent=1)
