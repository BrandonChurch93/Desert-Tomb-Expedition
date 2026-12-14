"""Compares a fresh bake's scalar sheets (raw/*.npy, row 0 at the top) with the packs on disk, rectangle by rectangle."""
import sys, json, numpy as np
from PIL import Image
A = 'public/assets/gallery/architecture/'
raw = sys.argv[1]; ids = sys.argv[2].split(',')
lm = json.load(open(A + 'lightmaps/lightmaps.json')); pl = json.load(open(A + 'placement.json'))
packs = {}
names = ['Gallery left wall', 'Gallery right wall', 'Gallery floor', 'Star ceiling between the beams', 'Beam along the left side',
         'Gallery end wall round the doorway to the burial chamber', 'Painted gilded pillar, left 1', 'Painted gilded pillar, right 1', 'Plinth, right 1',
         'Sand in drifts along both sides and the cone under the crack']
for lid in ids:
    L = [l for l in lm['layers'] if l['id'] == lid][0]
    if L['file'] not in packs:
        packs[L['file']] = np.asarray(Image.open(A + 'lightmaps/' + L['file'])).astype(np.float64)
    old = L['range'] * (packs[L['file']][..., L['channel']] / 255.0) ** 4
    new = np.load(f'{raw}/{lid}.npy').astype(np.float64); res = new.shape[0]
    if res != 1024:
        f = 1024 // res; old = old.reshape(res, f, res, f).mean((1, 3))
    print(lid, 'whole sheet mean old %.5f new %.5f' % (old.mean(), new.mean()))
    for nme in names:
        it = [q for q in pl['placements'] if q['id'] == nme][0]; x, y, w, h = it['lightmapRect']
        X0, X1 = int(np.ceil(x * res)) + 1, int((x + w) * res) - 1; Y0, Y1 = int(np.ceil((1 - y - h) * res)) + 1, int((1 - y) * res) - 1
        o, n = old[Y0:Y1, X0:X1], new[Y0:Y1, X0:X1]
        m = (o > 0.002) & (n > 0.002)
        med = np.median(n[m] / o[m]) if m.sum() > 20 else float('nan')
        print('   %-34s old mean %.4f new mean %.4f ratio of means %.2f median ratio %.2f (texels %d)' % (nme[:34], o.mean(), n.mean(), n.mean() / max(o.mean(), 1e-9), med, m.sum()))
