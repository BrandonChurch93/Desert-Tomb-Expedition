"""The robe's gold rims in the same two scale fields as shares.py: how much gold, in how many pieces, how thick (upright runs
of gold in each column), and how even its light is. No marks: read by code only.
usage: beads.py <close still 2720x1530> ..."""
import sys, numpy as np, io, contextlib
argv, sys.argv = sys.argv[1:], sys.argv[:1]
sys.path.insert(0, '/home/user/workspace/dte/out/work/king7_G')
with contextlib.redirect_stdout(io.StringIO()):
    import shares as S
from PIL import Image
from scipy import ndimage as ndi
def runs(mask):
    out = []
    for c in mask.T:
        d = np.diff(np.concatenate(([0], c.astype(np.int8), [0])))
        out += list(np.where(d == -1)[0] - np.where(d == 1)[0])
    return out
def beads(path, boxes, px_h):
    im = np.asarray(Image.open(path).convert("RGB")); areas = []; gold_px = 0; tot = 0; rl = []; gl = []
    for (x0, y0, x1, y1) in boxes:
        red, gold, dark, other, lum = S.classify(im[y0:y1, x0:x1])
        lab, k = ndi.label(gold, structure=np.ones((3, 3)))
        areas += list(ndi.sum(gold, lab, range(1, k + 1))); gold_px += gold.sum(); tot += gold.size
        rl += runs(gold); gl.append(lum[gold])
    a = np.array(areas); rl = np.array(rl); gl = np.concatenate(gl)
    return {"gold share": round(float(gold_px / tot), 3), "pieces": len(a), "share of the gold in pieces over 400 px": round(float(a[a > 400].sum() / a.sum()), 3),
            "upright run of gold, mean px": round(float(rl.mean()), 2), "as mm on a 3.5 m king": round(float(rl.mean()) / px_h * 3500, 1),
            "gold's light, mean": round(float(gl.mean()), 3), "spread / mean": round(float(gl.std() / gl.mean()), 3)}
print("T-E", beads(S.TE, S.te_boxes, 1210.0))
PXH = 1313.0  # close still, px a H: STATED (from the fields' boxes, 510 against 470 px at T-E's 1210)
for p in argv:
    print(p.split("/")[-1], beads(p, S.cl_boxes, PXH))
