"""King 1 as built: the same ratios measure_td.py reads off T-D, taken from the model's own points (nothing is drawn).

  python3 pipeline/kings/king1/measure_king1.py public/assets/gallery/bay1/king_left1.glb out/work/king1/build/geom.npz
"""
import sys
import numpy as np
from k1lib import load_glb

j, prims = load_glb(sys.argv[1])
g = np.load(sys.argv[2])
cz, bt, n_gold = float(g['cz']), float(g['band_top']), int(g['n_gold'])
G, I = prims[0]['POSITION'].astype(np.float64), prims[0]['I']
allP = np.concatenate([p['POSITION'][np.unique(p['I'])] for p in prims]).astype(np.float64)
top, sole = allP[:, 1].max(), allP[:, 1].min()
H = top - sole
body = np.zeros(len(G), bool)
body[np.unique(I[(I < n_gold).all(1)])] = True                      # the gold figure without the leaves and the added parts (discs, fists)
# the chin: down the face's middle line the profile falls back from the chin's front toward the neck; the chin's edge is the first row
# under the chin's front where the profile has fallen back by 3 cm (measure_td.py takes the fall of the light under T-D's chin, halfway)
mid = body & (np.abs(G[:, 2] - cz) < 0.02)
ys = np.arange(bt - 0.22, bt - 0.58, -0.005)
front = np.array([G[mid & (np.abs(G[:, 1] - y) < 0.006), 0].max() if (mid & (np.abs(G[:, 1] - y) < 0.006)).any() else np.nan for y in ys])
ok = ~np.isnan(front)
front = np.interp(-ys, -ys[ok], front[ok])
chin_front = float(np.median(front[(ys < bt - 0.33) & (ys > bt - 0.38)]))
chin = float(ys[(ys < bt - 0.36) & (front < chin_front - 0.03)][0])
crown = top - bt
print('height %.3f m; crown (the band\'s top to the tips) %.3f m, over height %.3f' % (H, crown, crown / H))
print('head, the band\'s top to the chin %.3f m, over height %.3f; crown over head %.2f' % (bt - chin, (bt - chin) / H, crown / (bt - chin)))
head = body & (G[:, 1] < bt - 0.03) & (G[:, 1] > bt - 0.7 * (bt - chin)) & (np.abs(G[:, 2] - cz) < 0.30)    # the rows of the ears and cheeks, above the wig's fall beside the neck
head_w = float(np.ptp(G[head, 2]))
LP, Lid = g['LP'].astype(np.float64), g['Lid']
for k in (20, 22):                                                   # the discs among the added parts (shape_king1.py's own numbering)
    D = LP[(Lid == k) | (Lid == k + 1)]
    if len(D):
        w = max(np.ptp(D[:, 1]), np.ptp(D[:, 2]))
        print('disc %d: %.3f m across, over height %.3f, over the head with the ears %.2f; its middle %.3f of the height down, %.3f of the height out' % (k, w, w / H, w / head_w, (top - D[:, 1].mean()) / H, abs(D[:, 2].mean() - cz) / H))
print('head with the ears %.3f m, over height %.3f' % (head_w, head_w / H))
rows = [(top - f * H) for f in np.arange(0.32, 0.401, 0.01)]
sw = [float(np.ptp(G[body & (np.abs(G[:, 1] - y) < 0.02), 2])) for y in rows]
print('shoulders and upper arms, 0.32 to 0.40 of the height down: %.3f to %.3f m across, over height %.3f to %.3f (half: %.3f to %.3f)' % (min(sw), max(sw), min(sw) / H, max(sw) / H, min(sw) / H / 2, max(sw) / H / 2))
robe = prims[1]['POSITION'][np.unique(prims[1]['I'])]
print('hem over the soles %.3f m, over height %.3f' % (robe[:, 1].min() - sole, (robe[:, 1].min() - sole) / H))
print('triangles %d in %d primitives (one draw call each: the loader makes one mesh of each)' % (sum(len(p['I']) for p in prims), len(prims)))
