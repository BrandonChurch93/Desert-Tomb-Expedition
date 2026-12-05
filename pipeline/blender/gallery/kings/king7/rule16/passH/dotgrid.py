"""Spacing of the red dots' centres in the scale fields (no marks): level spacing to the nearest neighbour in the same row and
upright spacing between rows, in mm on a 3.5 m king; against the pattern's own 92.7 mm (level) and 82.9 mm (row pitch).
If the level spacing in the still is under 92.7 mm by the same share as the dots' breadth / height, the dots are narrowed by the
robe turning away from the camera (view), not by the drawing.
usage: dotgrid.py <close still 2720x1530> ..."""
import sys, numpy as np, io, contextlib
argv, sys.argv = sys.argv[1:], sys.argv[:1]
sys.path.insert(0, '/home/user/workspace/dte/out/work/king7_G')
with contextlib.redirect_stdout(io.StringIO()):
    import shares as S
from PIL import Image
from scipy import ndimage as ndi
def grid(path, boxes, px_h):
    im = np.asarray(Image.open(path).convert("RGB")); lev = []; upr = []; per_box = []
    for (x0, y0, x1, y1) in boxes:
        red = ndi.binary_closing(S.classify(im[y0:y1, x0:x1])[0], structure=np.ones((3, 3)))
        lab, k = ndi.label(red)
        c = np.array([cm for cm, a in zip(ndi.center_of_mass(red, lab, range(1, k + 1)), ndi.sum(red, lab, range(1, k + 1))) if a >= 12])
        l = []
        for i, (y, x) in enumerate(c):
            same = [abs(x2 - x) for j, (y2, x2) in enumerate(c) if j != i and abs(y2 - y) < 6]
            if same: l.append(min(same))
            below = [y2 - y for j, (y2, x2) in enumerate(c) if j != i and y2 - y > 10 and abs(x2 - x) < 8]
            if below: upr.append(min(below) / 2.0)   # the same column comes again two rows on
        lev += l; per_box.append(round(float(np.median(l)) / px_h * 3500, 1) if l else None)
    return {"level spacing, median mm": round(float(np.median(lev)) / px_h * 3500, 1), "by field": per_box, "row pitch, median mm": round(float(np.median(upr)) / px_h * 3500, 1) if upr else None}
print("T-E", grid(S.TE, S.te_boxes, 1210.0))
for p in argv:
    print(p.split("/")[-1], grid(p, S.cl_boxes, 1313.0))
