"""hide33.py <plain glb> [views]: which pieces hide the far (z-) fist from the unforced eye, piece by piece, and the hand's sizes across its own forearm (nothing drawn)."""
import sys, json, numpy as np
sys.dont_write_bytecode = True
import seen33 as S
from k1lib import load_glb, weld, components
from fistgold_king1 import fist_pieces
glb = sys.argv[1]; j, pr = load_glb(glb); P, I = pr[0]['POSITION'].astype(np.float64), pr[0]['I']; first, wid = weld(P); nw = int(wid.max()) + 1; lab = components(wid[I], nw)[wid]
labs, cnt = np.unique(lab, return_counts=True); cen = {l: P[lab == l].mean(0) for l in labs}; big = labs[np.argmax(cnt)]; size = dict(zip(labs.tolist(), cnt.tolist()))
mid, a, core, root, rodl = fist_pieces(P, lab, labs, cnt, cen, -1); mid2, a2, core2, root2, rodl2 = fist_pieces(P, lab, labs, cnt, cen, +1)
# classes: every piece its own id (compact), so the hider is named
ids = {int(l): i + 1 for i, l in enumerate(labs)}; cls = np.array([ids[int(l)] for l in lab], np.int32); name = {}
for l in labs:
    l = int(l); n = 'piece of %d points at (%.2f, %.2f, %.2f)' % (size[l], *cen[l])
    if l == big: n = 'skin'
    if l in [int(x) for x in core]: n = 'far fist: ' + n
    if l in [int(x) for x in core2]: n = 'near fist: ' + n
    if l in [int(x) for x in np.atleast_1d(root)]: n = 'far wrist piece: ' + n
    if l in [int(x) for x in np.atleast_1d(root2)]: n = 'near wrist piece: ' + n
    if l == int(rodl): n = 'far rod'
    if l == int(rodl2): n = 'near rod'
    name[ids[l]] = n
far = np.isin(lab, core); c2 = np.where(far, 2, np.where(np.isin(lab, core2), 1, 6)).astype(np.uint8)
for v in (sys.argv[2] if len(sys.argv) > 2 else 'p1,p2,t1,t2').split(','):
    kind, z = S.VIEWS[v]; eye, fw = S.eye_fw(kind, z)
    # raster with piece ids: reuse S.raster by passing cls as ids but its window needs classes 1/2 -> patch: temporary class array where own fists keep 1/2 for the window
    rt = np.cross(fw, [0, 1, 0]); rt /= np.linalg.norm(rt)
    cbA, zbA, org, _ = S.raster(P, I, c2, eye, fw); fb, zf, _, _ = S.raster(P, I, c2, eye, fw, only=2); free = fb == 2; hid = free & (cbA != 2)
    # which piece is in front at hidden samples: raster each candidate piece alone is costly; instead raster with ids via a second pass using a float trick
    S2 = np.zeros(len(P), np.uint8) + 6; out = {}
    for l in labs:
        if np.isin(l, core): continue
        m = lab == l
        if l == big:
            # split the skin by which side of the hand's own wrist it lies on: forearm of the far hand (within 0.30 m of the fist middle) or the rest
            pass
        t = np.where(m, 3, np.where(far, 2, 6)).astype(np.uint8); cb, zb, _, _ = S.raster(P, I, t, eye, fw, only=3, own=(c2 == 1) | (c2 == 2))
        if cb.shape != free.shape: continue
        k = hid & (cb == 3) & (zb <= zbA + 1e-9)
        if k.sum() > 0: out[name[ids[int(l)]]] = round(float(k.sum() / S.SS ** 2), 1)
    print(v, 'far fist free %.1f px, hidden %.1f px:' % (free.sum() / S.SS ** 2, hid.sum() / S.SS ** 2), json.dumps(out))
