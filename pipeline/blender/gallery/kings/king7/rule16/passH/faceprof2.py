"""Rows of the face's marks on the mid column by light, T-E and clay stills (a) in one frame (730x1530; soles row 1350, 1210 px a H). By code, no marks.
nose base: darkest row 0.840-0.860; mouth line: darkest row 0.824-0.840; chin: brightest row 0.806-0.822, the steepest fall under it, and where the fall ends."""
import sys, numpy as np
from PIL import Image
def P(path, m):
    im = np.asarray(Image.open(path).convert("RGB")).astype(float); l = 0.2126 * im[..., 0] + 0.7152 * im[..., 1] + 0.0722 * im[..., 2]
    return np.convolve(l[:, m - 5:m + 6].mean(1), np.ones(3) / 3, mode="same")
R = lambda f: int(round(1350 - f * 1210)); Hf = lambda y: (1350 - y) / 1210.0
def marks(p):
    nb = R(0.860) + int(np.argmin(p[R(0.860):R(0.840)])); mo = R(0.840) + int(np.argmin(p[R(0.840):R(0.824)]))
    cb = R(0.822) + int(np.argmax(p[R(0.822):R(0.806)])); g = np.gradient(p)
    cf = cb + int(np.argmin(g[cb:cb + 16])); ce = cf + int(np.argmin(p[cf:cf + 12]))
    return {"nose base": Hf(nb), "mouth line": Hf(mo), "chin's light": Hf(cb), "chin's fall (steepest)": Hf(cf), "fall ends": Hf(ce)}
print("T-E ", {k: round(v, 4) for k, v in marks(P("/home/user/workspace/dte/out/work/king7_goon/te_k7.png", 367)).items()})
for a in sys.argv[1:]:
    print(a.split("/")[-1], {k: round(v, 4) for k, v in marks(P(a, 364)).items()})
