"""The outline by code, no marks: T-E's crop against the mesh itself, drawn as a filled shape in T-E's frame (never saved as a picture).
For each: the whole breadth of a row (outer) and the breadth of the run that holds the middle column (centre), over the height H.
usage: silh2.py <verts.npz> ..."""
import sys, io, contextlib, numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as ndi
sys.path.insert(0, '/home/user/workspace/dte/out/work/king7_I')
_a, sys.argv = sys.argv[1:], sys.argv[:1]
import silh
SOLE, PXH = 1350, 1210.0
def mesh_mask(npz, D=14.0):
    d = np.load(npz); v = d['v'].astype(float); f = d['f']; z0, z1 = v[:, 2].min(), v[:, 2].max(); H = z1 - z0
    low = v[v[:, 2] < z0 + 0.3 * H]; cx, cy = np.median(low[:, 0]), np.median(low[:, 1])
    zc = z0 + H * (1350 - 765) / 1210.0; fo = D * 1210.0 / H; depth = v[:, 0] - (cx - D)
    col = 365.0 + fo * (v[:, 1] - cy) / depth; row = 765.0 - fo * (v[:, 2] - zc) / depth
    S = 2; im = Image.new('L', (730 * S, 1530 * S), 0); dr = ImageDraw.Draw(im)
    P = np.stack([col, row], 1) * S
    for t in f:
        dr.polygon([tuple(P[t[0]]), tuple(P[t[1]]), tuple(P[t[2]])], fill=255)
    return np.asarray(im.resize((730, 1530), Image.BOX)) > 127
def runs(m, mid):
    m = ndi.binary_closing(m, structure=np.ones((3, 3)))
    lab, k = ndi.label(m); col = lab[:, mid - 3:mid + 4]; ids, cnt = np.unique(col[col > 0], return_counts=True); fig = lab == ids[np.argmax(cnt)]
    n = m.shape[0]; O = np.full(n, np.nan); C = np.full(n, np.nan); CL = np.full(n, np.nan); CR = np.full(n, np.nan); OL = np.full(n, np.nan); OR = np.full(n, np.nan)
    for r in range(n):
        xs = np.nonzero(fig[r])[0]
        if not len(xs): continue
        O[r] = xs[-1] - xs[0] + 1; OL[r], OR[r] = xs[0], xs[-1]
        row = fig[r]; c = mid
        if not row[c]:
            near = xs[np.argmin(np.abs(xs - mid))]
            if abs(near - mid) > 12: continue
            c = near
        a = c
        while a > 0 and row[a - 1]: a -= 1
        b = c
        while b < len(row) - 1 and row[b + 1]: b += 1
        C[r] = b - a + 1; CL[r], CR[r] = a, b
    hg = (SOLE - np.arange(n)) / PXH
    return dict(O=O / PXH, C=C / PXH, h=hg, OL=OL, OR=OR, CL=CL, CR=CR)
def landmarks(name, p):
    O, C, h = p['O'], p['C'], p['h']; ok = np.isfinite(C)
    def rng(a, b, X=C): return (h >= a) & (h <= b) & np.isfinite(X)
    out = {}
    k = rng(0.84, 0.97); headw = C[k].max(); out['head: widest breadth'] = (round(float(headw), 4), 'at %.4f H' % h[k][np.argmax(C[k])])
    k = rng(0.90, 1.02); top = h[k][C[k] >= 0.5 * headw].max(); out["cap's crown (highest row at least half the head's breadth)"] = round(float(top), 4)
    out['top of the whole figure (scorpion)'] = round(float(h[np.isfinite(O)].max()), 4)
    k = rng(0.74, 0.86); neckw = C[k].min(); neckh = h[k][np.argmin(C[k])]; out['neck: narrowest breadth'] = (round(float(neckw), 4), 'at %.4f H' % neckh)
    # the neck's span: rows about the narrowest where the centre run stays under 1.25 of it (the jaw above, the collar and shoulders below)
    r0 = np.argmin(np.abs(h - neckh)); a = r0
    while np.isfinite(C[a - 1]) and C[a - 1] < 1.25 * neckw: a -= 1
    b = r0
    while np.isfinite(C[b + 1]) and C[b + 1] < 1.25 * neckw: b += 1
    out["neck's span (centre run under 1.25 of its narrowest)"] = ('%.4f to %.4f H' % (h[b], h[a]), 'length %.4f' % (h[a] - h[b]))
    # shoulder: the highest row where the centre run passes 0.20 H; and its breadth 0.02 H under that
    k = np.nonzero(rng(0.60, neckh) & (C > 0.20))[0]
    if len(k):
        sh = h[k.min()]; out["shoulder line (centre run passes 0.20 H)"] = round(float(sh), 4)
        for dlt in (0.01, 0.02, 0.04):
            out['   breadth %.2f H under the shoulder line' % dlt] = round(float(np.nanmedian(C[k.min() + int(dlt * PXH) - 1:k.min() + int(dlt * PXH) + 2])), 4)
    k = rng(0.56, 0.80, O); out['arms: widest outer breadth'] = (round(float(O[k].max()), 4), 'at %.4f H' % h[k][np.argmax(O[k])])
    k = rng(0.30, 0.50, O); out['hips: widest breadth under the arms'] = (round(float(O[k].max()), 4), 'at %.4f H' % h[k][np.argmax(O[k])])
    k = rng(0.105, 0.14, O); out['hem: breadth at 0.105 to 0.14 H, median'] = round(float(np.median(O[k])), 4)
    k = rng(0.06, 0.30, O); out['narrowest above the foot block'] = (round(float(O[k].min()), 4), 'at %.4f H' % h[k][np.argmin(O[k])])
    k = rng(0.80, 1.01, O); out['blades: highest row where the outer breadth passes 1.3 heads'] = round(float(h[k][O[k] > 1.3 * headw].max()), 4) if (O[k] > 1.3 * headw).any() else None
    print(name); [print('   %-64s %s' % (k_, v)) for k_, v in out.items()]
def table(ps, hs):
    print('   rows (H): ' + ' '.join('%6.2f' % x for x in hs))
    for name, p in ps:
        for key, lab in (('O', 'outer '), ('C', 'centre')):
            print('   %-22s %s ' % (name[:22], lab) + ' '.join('%6.3f' % float(np.nanmedian(p[key][int(SOLE - x * PXH) - 2:int(SOLE - x * PXH) + 3])) for x in hs))
if __name__ == '__main__':
    te = runs(silh.mask_te(silh.TE), 367); landmarks('T-E', te); ps = [('T-E', te)]
    for a in _a:
        p = runs(mesh_mask(a), 365); landmarks(a.split('/')[-1], p); ps.append((a.split('/')[-1], p))
    table(ps, [0.86, 0.84, 0.82, 0.80, 0.79, 0.78, 0.77, 0.76, 0.75, 0.74, 0.73, 0.72, 0.71, 0.70, 0.68, 0.66, 0.64, 0.62, 0.60, 0.58, 0.56, 0.54, 0.52])
    table(ps, [0.50, 0.46, 0.42, 0.38, 0.34, 0.30, 0.26, 0.22, 0.18, 0.14, 0.11, 0.08, 0.05, 0.02])
