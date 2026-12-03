"""King 7, round 11: the gash in the foot block, read the same way on the sheet and on a front still. No line is drawn on any picture.

python3 measure_gash_render.py [still.png ...]   (stills made by render_king7.py with the framing "sheet", 2720x1530)

The sheet's king stands with its soles on row 1359, its axis on column 1695, 1223 px high (measure_sheet.py); a still framed
"sheet" stands the same. In the window right of the middle between 0.006 and 0.066 H (measure_foot_faces.py's own window):
  - the dark pixels (under 74 % of the face's light round them, the median of 31 px; dashes within 4 px joined), their largest
    run, a line fitted through it: its ends, length, angle, breadth across (the median run of dark pixels across the line);
  - steps: along the line, in slices 2 px long, the middle of the dark run across the line; the root mean square of those
    middles about the fitted line, in px and in mm on the figure (a drawn stair shows here, a straight groove reads near 0);
  - the section across the line, averaged along its middle 60 %: the light over the face's light at each px across; its lowest
    value, its full breadth at half that depth, and how far the light takes on each side to rise from 10 % to 90 % of the way
    back to the face's light (a soft rim is broad, a drawn line's edge is 1 px).
A flat picture gives no depth.
"""
import json
import math
import os
import sys

import numpy as np
from PIL import Image
from scipy import ndimage

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import contextlib
import io
HPX, BOT, AXIS, H = 1223.0, 1359, 1695, 3.5


def measure(lum, mask, HPX=HPX, BOT=BOT, AXIS=AXIS, f_low=0.006):
    row = lambda f: int(round(BOT - f * HPX))
    col = lambda a: int(round(AXIS + a * HPX))
    x0, x1, y0, y1 = col(0.015), col(0.098), row(0.066), row(f_low)
    sub = lum[y0:y1, x0:x1].astype(float)
    msk = mask[y0:y1, x0:x1]
    local = ndimage.median_filter(sub, size=31)
    dark = (sub < 0.74 * local) & msk & ndimage.binary_erosion(msk, iterations=4)
    lab, n = ndimage.label(ndimage.binary_dilation(dark, iterations=4))
    lab = lab * dark
    if not n or not dark.any():
        return {"found": False}
    sizes = ndimage.sum(dark, lab, range(1, n + 1))
    spans = [np.ptp(np.where(lab == i)[1]) + np.ptp(np.where(lab == i)[0]) if sizes[i - 1] > 0 else 0 for i in range(1, n + 1)]
    k = int(np.argmax(spans)) + 1
    ys, xs = np.where(lab == k)
    pts = np.stack([xs, -ys], axis=1).astype(float)
    c = pts.mean(axis=0)
    _, _, vt = np.linalg.svd(pts - c, full_matrices=False)
    d = vt[0] if vt[0][0] > 0 else -vt[0]
    nrm = np.array([-d[1], d[0]])
    t = (pts - c) @ d
    n_ = (pts - c) @ nrm
    t0, t1 = np.percentile(t, 1), np.percentile(t, 99)
    runs, mids = [], []
    for tb in np.arange(np.percentile(t, 5), np.percentile(t, 95), 2.0):
        sel = n_[(t >= tb) & (t < tb + 2.0)]
        if len(sel):
            runs.append(sel.max() - sel.min() + 1)
            mids.append(0.5 * (sel.max() + sel.min()))
    mids = np.array(mids)
    # the section across the line: every pixel of the window by its place along and across the fitted line
    yy, xx = np.mgrid[0:sub.shape[0], 0:sub.shape[1]]
    P = np.stack([xx.ravel(), -yy.ravel()], axis=1).astype(float) - c
    T, N = P @ d, P @ nrm
    rel = (sub / np.maximum(local, 1e-6)).ravel()
    mid = (T > t0 + 0.2 * (t1 - t0)) & (T < t0 + 0.8 * (t1 - t0))
    prof = []
    for nb in range(-14, 15):
        s = mid & (N >= nb - 0.5) & (N < nb + 0.5)
        prof.append(float(rel[s].mean()) if s.any() else float("nan"))
    prof = np.array(prof)
    face = float(np.nanmedian(np.concatenate([prof[:4], prof[-4:]])))
    low = float(np.nanmin(prof))
    i_low = int(np.nanargmin(prof))
    half = low + 0.5 * (face - low)
    fine = np.interp(np.linspace(0, len(prof) - 1, 561), np.arange(len(prof)), prof)
    fwhm = float((fine < half).sum() / 20.0)

    def rise(side):
        seq = prof[i_low::side] if side == 1 else prof[i_low::-1]
        f_ = np.interp(np.linspace(0, len(seq) - 1, (len(seq) - 1) * 20 + 1), np.arange(len(seq)), seq)
        a = np.argmax(f_ >= low + 0.1 * (face - low))
        b = np.argmax(f_ >= low + 0.9 * (face - low))
        return float((b - a) / 20.0) if b > a else float("nan")

    to_f = lambda p: [round((x0 + p[0] - AXIS) / HPX, 4), round((BOT - (y0 - p[1])) / HPX, 4)]
    mm = H * 1000.0 / HPX
    return {"found": True, "pixels": int(sizes[k - 1]), "lower_end": to_f(c + d * t0), "upper_end": to_f(c + d * t1),
            "length_H": round(float(t1 - t0) / HPX, 4), "angle_deg": round(math.degrees(math.atan2(d[1], d[0])), 1),
            "breadth_H": round(float(np.median(runs)) / HPX, 4), "breadth_px": round(float(np.median(runs)), 2),
            "steps_rms_px": round(float(mids.std()), 3), "steps_rms_mm": round(float(mids.std()) * mm, 2),
            "light_lowest_over_face": round(low / face, 3), "breadth_at_half_depth_px": round(fwhm, 2), "breadth_at_half_depth_H": round(fwhm / HPX, 4),
            "rim_rise_px": [round(rise(-1), 2), round(rise(1), 2)], "px_mm": round(mm, 3)}


if __name__ == "__main__":
    with contextlib.redirect_stdout(io.StringIO()):
        import measure_sheet as ms
    out = {"sheet": measure(ms.sub_lum.astype(float), ms.mask, float(ms.Hpx), ms.bot, ms.axis)}  # the sheet's own frame (its cut-out)
    for p in sys.argv[1:]:
        im = np.asarray(Image.open(p).convert("RGB"), dtype=float) / 255.0
        lum = 0.2126 * im[..., 0] + 0.7152 * im[..., 1] + 0.0722 * im[..., 2]
        # a still's lens stands level: the block's front face, nearer the lens than the soles, falls a little lower than on the sheet
        out[os.path.basename(p)] = measure(lum, np.ones(lum.shape, dtype=bool), f_low=0.0)
    print(json.dumps(out, indent=1))
