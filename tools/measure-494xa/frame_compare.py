# Job 494xa, job 495ai: compares two lossless frames of the same tick, pixel by pixel, all three colour channels.
#   python3 tools/measure-494xa/frame_compare.py <a.png> <b.png> [<difference picture out.png> [gain]]
# Prints: pixels that differ at all (count, share), share that differ by more than 8 of 255 in any channel, the
# largest difference, the mean absolute difference (over all pixels and channels), and the smallest centred box
# (x, y, width, height) that holds at least 95 percent of the changed pixels: 1.25 percent of them are left out on
# each side (left, right, top, bottom) by their column and row counts, and the share inside the box is printed. The difference picture is |a - b| times the gain,
# cut off at 255, with nothing drawn on it.
import sys

import numpy as np
from PIL import Image


def load(p):
    im = Image.open(p)
    a = np.asarray(im.convert("RGBA"), dtype=np.int16)
    return a, im.mode


def compare(pa, pb, out=None, gain=4):
    a, ma = load(pa)
    b, mb = load(pb)
    r = {"size_a": [a.shape[1], a.shape[0]], "size_b": [b.shape[1], b.shape[0]], "mode_a": ma, "mode_b": mb}
    if a.shape != b.shape:
        r["error"] = "sizes differ"
        return r
    r["alpha_differs"] = int((a[..., 3] != b[..., 3]).sum())
    d = np.abs(a[..., :3] - b[..., :3])
    worst = d.max(axis=2)
    changed = worst > 0
    n = int(changed.sum())
    total = worst.size
    r.update({"pixels": total, "differ": n, "differ_share": n / total, "over8": int((worst > 8).sum()), "over8_share": float((worst > 8).sum()) / total,
              "largest": int(d.max()), "mean_abs": float(d.mean()), "mean_abs_of_changed": float(d[changed].mean()) if n else 0.0})
    if n:
        cols = changed.sum(axis=0).cumsum()
        rows = changed.sum(axis=1).cumsum()
        lo, hi = 0.0125 * n, 0.9875 * n
        x0 = int(np.searchsorted(cols, lo, side="right"))
        x1 = int(np.searchsorted(cols, hi, side="left"))
        y0 = int(np.searchsorted(rows, lo, side="right"))
        y1 = int(np.searchsorted(rows, hi, side="left"))
        r["box95"] = [x0, y0, x1 - x0 + 1, y1 - y0 + 1]
        r["inside_box_share_of_changed"] = float(changed[y0:y1 + 1, x0:x1 + 1].sum()) / n
        ys, xs = np.nonzero(changed)
        r["box_all"] = [int(xs.min()), int(ys.min()), int(xs.max() - xs.min() + 1), int(ys.max() - ys.min() + 1)]
    else:
        r["box95"] = None
    if out:
        Image.fromarray(np.clip(d * gain, 0, 255).astype(np.uint8), "RGB").save(out)
        r["difference_picture"] = out
        r["gain"] = gain
    return r


if __name__ == "__main__":
    res = compare(sys.argv[1], sys.argv[2], sys.argv[3] if len(sys.argv) > 3 else None, int(sys.argv[4]) if len(sys.argv) > 4 else 4)
    for k, v in res.items():
        print(f"{k}: {v}")
