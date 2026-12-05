"""Mid-column luminance down the face: T-E's crop and a clay still (a) in the same frame (730x1530; soles row 1350, 1210 px a H). By code, no marks.
Prints the rows (as fractions of H) of: the mouth's line (darkest row between nose and chin), the chin's edge (steepest fall of light below the mouth),
the nose's base (steepest fall below the eyes), and the eye line (darkest row at the eye's column)."""
import sys, numpy as np
from PIL import Image
def prof(path, c0, c1):
    im = np.asarray(Image.open(path).convert("RGB")).astype(float)
    lum = 0.2126 * im[..., 0] + 0.7152 * im[..., 1] + 0.0722 * im[..., 2]
    p = lum[:, c0:c1].mean(1)
    k = np.ones(3) / 3
    return np.convolve(p, k, mode="same")
def H_(y): return (1350 - y) / 1210.0
def feats(path, mid):
    p = prof(path, mid - 6, mid + 7)
    pe = prof(path, mid + 22, mid + 40)   # the eye's column (the viewer's right eye)
    r = {}
    y_eye = 270 + int(np.argmin(pe[270:310])); r["eye line"] = H_(y_eye)
    g = np.gradient(p)
    y_nb = y_eye + 20 + int(np.argmin(g[y_eye + 20:y_eye + 55])); r["nose base (steepest fall)"] = H_(y_nb)
    y_m = y_nb + 8 + int(np.argmin(p[y_nb + 8:y_nb + 40])); r["mouth line (darkest)"] = H_(y_m)
    y_c = y_m + 12 + int(np.argmin(g[y_m + 12:y_m + 60])); r["chin edge (steepest fall)"] = H_(y_c)
    r["mouth to chin"] = r["mouth line (darkest)"] - r["chin edge (steepest fall)"]
    r["eye to chin"] = r["eye line"] - r["chin edge (steepest fall)"]
    r["eye to mouth"] = r["eye line"] - r["mouth line (darkest)"]
    r["eye to nose base"] = r["eye line"] - r["nose base (steepest fall)"]
    return r, p
te, pt = feats("/home/user/workspace/dte/out/work/king7_goon/te_k7.png", 368)
print("T-E ", {k: round(v, 4) for k, v in te.items()})
for a in sys.argv[1:]:
    cl, pc = feats(a, 365)
    print(a.split("/")[-1], {k: round(v, 4) for k, v in cl.items()})
    if "-v" in sys.argv: break
if "-p" in sys.argv:
    for y in range(300, 400, 3): print(y, round(H_(y), 4), int(pt[y]), int(pc[y]))
