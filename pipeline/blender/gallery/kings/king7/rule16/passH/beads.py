"""Are the robe's gold rims whole lines or beads? In the same two scale fields as shares.py: the gold pixels' connected pieces.
A whole rim is few long pieces; a beaded rim is many small ones. No marks: read by code only.
usage: beads.py <close still 2720x1530> ..."""
import sys, numpy as np
sys.argv, argv = sys.argv[:1], sys.argv[1:]
sys.path.insert(0, '/home/user/workspace/dte/out/work/king7_G')
import io, contextlib
with contextlib.redirect_stdout(io.StringIO()):
    import shares as S
from PIL import Image
from scipy import ndimage as ndi
def beads(path, boxes):
    im = np.asarray(Image.open(path).convert("RGB")); n = 0; areas = []; gold_px = 0; tot = 0
    for (x0, y0, x1, y1) in boxes:
        red, gold, dark, other, lum = S.classify(im[y0:y1, x0:x1])
        lab, k = ndi.label(gold, structure=np.ones((3, 3)))
        a = ndi.sum(gold, lab, range(1, k + 1)); areas += list(a); gold_px += gold.sum(); tot += gold.size
    a = np.array(areas)
    return {"gold share": round(gold_px / tot, 3), "gold pieces": len(a), "pieces per 10000 px": round(len(a) / tot * 1e4, 1), "median piece px": float(np.median(a)),
            "share of the gold in pieces under 60 px": round(a[a < 60].sum() / a.sum(), 3), "share in pieces over 400 px": round(a[a > 400].sum() / a.sum(), 3)}
print("T-E", beads(S.TE, S.te_boxes))
for p in argv:
    print(p.split("/")[-1], beads(p, S.cl_boxes))
