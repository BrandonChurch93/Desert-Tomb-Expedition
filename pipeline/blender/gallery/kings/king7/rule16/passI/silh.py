"""The figure's outline, read by code, no marks: breadth of the silhouette on each row of T-E's crop and of a clay still in T-E's frame
(730 x 1530, soles on row 1350, 1210 px a height H). Prints breadths over H at stated heights and the outline's own landmarks.
usage: silh.py [clay_a.png ...]"""
import sys, numpy as np
from PIL import Image
from scipy import ndimage as ndi
TE = '/home/user/workspace/dte/out/work/king7_goon/te_k7.png'
SOLE, PXH = 1350, 1210.0
def mask_te(p):
    a = np.asarray(Image.open(p).convert('RGB')).astype(float) / 255
    mx, mn = a.max(2), a.min(2); sat = (mx - mn) / np.maximum(mx, 1e-3); lum = a @ np.array([0.2126, 0.7152, 0.0722])
    # the wall behind him is a grey of low saturation and middling light; he is gold (saturated) or black (darker than the wall)
    bg = np.median(np.concatenate([lum[:, :50], lum[:, -50:]], 1), 1)[:, None]
    m = (sat > 0.33) | (lum < 0.55 * bg) | (lum > 1.9 * bg)
    return m
def mask_clay(p):
    a = np.asarray(Image.open(p).convert('RGB')).astype(float) / 255
    return a.max(2) > 0.06
def profile(m, mid):
    m = ndi.binary_opening(ndi.binary_closing(m, structure=np.ones((5, 5))), structure=np.ones((3, 3)))
    lab, k = ndi.label(m)
    # the piece that holds most of the middle column
    col = lab[:, mid - 3:mid + 4]; ids, cnt = np.unique(col[col > 0], return_counts=True); fig = lab == ids[np.argmax(cnt)]
    L = np.full(m.shape[0], np.nan); R = np.full(m.shape[0], np.nan)
    for r in range(m.shape[0]):
        xs = np.nonzero(fig[r])[0]
        if len(xs): L[r], R[r] = xs[0], xs[-1]
    return L, R
def at(L, R, h):   # breadth over H at height h (share of H above the soles), median over 5 rows
    r = int(round(SOLE - h * PXH)); w = (R - L + 1)[r - 2:r + 3]
    return float(np.nanmedian(w)) / PXH if np.isfinite(w).any() else float('nan')
def report(name, L, R, mid):
    W = (R - L + 1) / PXH; rows = np.arange(len(W)); hgt = (SOLE - rows) / PXH
    top = hgt[np.isfinite(W)].max()
    def rng(a, b): return (hgt >= a) & (hgt <= b) & np.isfinite(W)
    out = {'top of the figure, H': round(float(top), 4)}
    k = rng(0.76, 0.84); neck_w = W[k].min(); neck_h = hgt[k][np.argmin(W[k])]
    out['neck: narrowest breadth'] = round(float(neck_w), 4); out['  at height'] = round(float(neck_h), 4)
    k = rng(0.60, 0.80); out['shoulders and arms: widest breadth'] = round(float(W[k].max()), 4); out['  at height '] = round(float(hgt[k][np.argmax(W[k])]), 4)
    # the shoulder's top: the highest row under the neck where the breadth passes 2.2 neck breadths
    k = rng(0.62, neck_h); kk = np.nonzero(k)[0]; sh = [r for r in kk if W[r] > 2.2 * neck_w]
    out["shoulder line (breadth passes 2.2 necks), height"] = round(float(hgt[min(sh)]), 4) if sh else None
    for h in (0.76, 0.74, 0.72, 0.70, 0.66, 0.62, 0.58, 0.54, 0.50, 0.45, 0.40, 0.35, 0.30, 0.25, 0.20, 0.15, 0.12, 0.08, 0.04):
        out['breadth at %.2f H' % h] = round(at(L, R, h), 4)
    k = rng(0.84, 0.99); out['head: widest breadth'] = round(float(W[k].max()), 4); out['  at height  '] = round(float(hgt[k][np.argmax(W[k])]), 4)
    k = rng(0.12, 0.56); out['robe under the arms: widest breadth'] = round(float(W[k].max()), 4); out['  at height   '] = round(float(hgt[k][np.argmax(W[k])]), 4)
    k = rng(0.09, 0.30); out['robe near the hem: narrowest breadth'] = round(float(W[k].min()), 4); out['  at height    '] = round(float(hgt[k][np.argmin(W[k])]), 4)
    out['middle of the outline at 0.40 H, column'] = round(float(np.nanmedian(((L + R) / 2)[int(SOLE - 0.40 * PXH) - 2:int(SOLE - 0.40 * PXH) + 3])), 1)
    print(name); [print('   %-52s %s' % (k_, v)) for k_, v in out.items()]
    return W, hgt
if __name__ == '__main__':
    L, R = profile(mask_te(TE), 367); report('T-E', L, R, 367)
    for p in sys.argv[1:]:
        L, R = profile(mask_clay(p), 364); report(p.split('/')[-1], L, R, 364)

def profile_verts(npz, D=14.0):
    """The same outline from the mesh's own vertices, seen from clay a's camera (T-E's frame): no picture read."""
    v = np.load(npz)['v'].astype(float); z0, z1 = v[:, 2].min(), v[:, 2].max(); H = z1 - z0
    low = v[v[:, 2] < z0 + 0.3 * H]; cx, cy = np.median(low[:, 0]), np.median(low[:, 1])
    zc = z0 + H * (1350 - 765) / 1210.0; f = D * 1210.0 / H
    depth = v[:, 0] - (cx - D)
    col = 365.0 + f * (v[:, 1] - cy) / depth; row = 765.0 - f * (v[:, 2] - zc) / depth
    L = np.full(1530, np.nan); R = np.full(1530, np.nan); ri = np.round(row).astype(int)
    for d in range(-3, 4):
        r = np.clip(ri + d, 0, 1529)
        l2 = np.full(1530, np.inf); r2 = np.full(1530, -np.inf)
        np.minimum.at(l2, r, col); np.maximum.at(r2, r, col)
        L = np.fmin(L, np.where(np.isfinite(l2), l2, np.nan)); R = np.fmax(R, np.where(np.isfinite(r2), r2, np.nan))
    return L, R
if __name__ == '__main__' and len(sys.argv) > 1 and sys.argv[1].endswith('.npz'):
    pass
