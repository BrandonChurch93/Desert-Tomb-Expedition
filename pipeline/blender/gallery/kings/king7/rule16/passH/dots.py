"""The red dots in the same two scale fields as shares.py: size and roundness of each whole dot (pieces that touch the box's edge
are left out). fill = area / (ellipse in the piece's own box): 1.0 a clean round or oval dot, lower a ragged one. No marks.
usage: dots.py <close still 2720x1530> ..."""
import sys, numpy as np, io, contextlib
argv, sys.argv = sys.argv[1:], sys.argv[:1]
sys.path.insert(0, '/home/user/workspace/dte/out/work/king7_G')
with contextlib.redirect_stdout(io.StringIO()):
    import shares as S
from PIL import Image
from scipy import ndimage as ndi
def dots(path, boxes, px_h):
    im = np.asarray(Image.open(path).convert("RGB")); out = []
    for (x0, y0, x1, y1) in boxes:
        red = S.classify(im[y0:y1, x0:x1])[0]
        red = ndi.binary_closing(red, structure=np.ones((3, 3)))
        lab, k = ndi.label(red)
        for i, sl in enumerate(ndi.find_objects(lab)):
            h, w = sl[0].stop - sl[0].start, sl[1].stop - sl[1].start
            a = int((lab[sl] == i + 1).sum())
            if a < 12 or sl[0].start == 0 or sl[1].start == 0 or sl[0].stop == red.shape[0] or sl[1].stop == red.shape[1]:
                continue
            out.append((a, w, h, a / (np.pi / 4 * w * h)))
    o = np.array(out)
    d = 2 * np.sqrt(o[:, 0] / np.pi)
    return {"whole dots": len(o), "diameter (same area), median px": round(float(np.median(d)), 2), "as mm on a 3.5 m king": round(float(np.median(d)) / px_h * 3500, 1),
            "breadth / height, median": round(float(np.median(o[:, 1] / o[:, 2])), 2), "fill, median": round(float(np.median(o[:, 3])), 3), "fill, lowest tenth": round(float(np.percentile(o[:, 3], 10)), 3)}
print("T-E", dots(S.TE, S.te_boxes, 1210.0))
for p in argv:
    print(p.split("/")[-1], dots(p, S.cl_boxes, 1313.0))
