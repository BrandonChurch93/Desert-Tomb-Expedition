"""King 6: does the gold of the face and of the crown read hammered or polished, the sheet beside the hall (the lead's
follow-up 13 of Dec 3, 1:56 PM MT, item 5). Nothing is drawn on a picture; nothing is saved but numbers.

    python3 pipeline/blender/gallery/kings/king6/measure_hall_hammer.py <hall still> <close|face|look> [<front still with maps> ...]
        -> hammer_table.json

Three windows on the figure, in fractions of H from the soles and from the middle line, the same on every picture:
  cheeks    0.787 to 0.800 H, 0.012 to 0.030 H to each side (the smooth cheek under the eyes);
  forehead  0.833 to 0.842 H, to 0.030 H each side;
  crown     0.860 to 0.898 H, 0.014 to 0.040 H to each side (the cap's front beside the cobra).
On the sheet and on a front still the windows are cut by the figure's own rows and columns. In a hall still the
figure's surface points (measure_hall_colours.py: spread by area, carried through the view's camera) that lie in a
window and face the front mark its pixels; the window is then brought to the sheet's scale (the sheet's pixels to one
H) so that one step from pixel to pixel is the same length on the figure in both.
Per window, on the sRGB brightness:
  grain     the median step of the brightness from pixel to pixel (across plus down) over the median brightness: the
            beaten surface's fine light and dark;
  spread    (the 90th minus the 10th hundredth) over the median: how far the surface breaks the light up;
  mirror    the 99.5th hundredth over the median, and the share of pixels at 250 or more: a polished face shows a
            small burnt-out highlight on a calm ground, a beaten one neither.
"""
import json, os, sys
import numpy as np
from PIL import Image, ImageFilter
from measure_beard import SHEET, TOP, SOLE, CX
import measure_hall_colours as mh

HERE = os.path.dirname(os.path.abspath(__file__))
WIN = {"cheeks": (0.787, 0.800, 0.012, 0.030), "forehead": (0.833, 0.842, 0.0, 0.030), "crown": (0.860, 0.898, 0.014, 0.040)}
LW = np.array([0.2126, 0.7152, 0.0722])


def stats(lum, mask):
    gx = np.abs(np.diff(lum, axis=1))[:-1, :]
    gy = np.abs(np.diff(lum, axis=0))[:, :-1]
    m = mask[:-1, :-1] & mask[1:, :-1] & mask[:-1, 1:]
    if m.sum() < 30:
        return {"pixels": int(m.sum())}
    v = lum[:-1, :-1][m]
    med = max(1e-6, float(np.median(v)))
    return {"pixels": int(m.sum()), "brightness_median": round(med, 1), "grain": round(float(np.median((gx + gy)[m])) / med, 4),
            "spread": round(float(np.percentile(v, 90) - np.percentile(v, 10)) / med, 3),
            "mirror_p995_over_median": round(float(np.percentile(v, 99.5)) / med, 3), "share_at_250_or_more": round(float((v >= 250).mean()), 4)}


def front(path=SHEET, top=TOP, sole=SOLE, cx=CX):
    im = np.asarray(Image.open(path).convert("RGB")).astype(np.float64)
    lum = im @ LW
    Hh = float(sole - top)
    out = {"pixels_to_one_H": round(Hh, 1)}
    for name, (z0, z1, x0, x1) in WIN.items():
        mask = np.zeros(lum.shape, dtype=bool)
        r0, r1 = int(round(sole - z1 * Hh)), int(round(sole - z0 * Hh))
        for s in (-1, 1):
            a, b = sorted((int(round(cx + s * x0 * Hh)), int(round(cx + s * x1 * Hh))))
            mask[r0:r1, a:b] = True
        out[name] = stats(lum, mask)
    return out


def hall(still, view):
    img = Image.open(still).convert("RGB")
    ww, hh = img.size
    p, q, nrm = mh.surface(mh.REPO / mh.FIG["king6"][0])
    eye, tgt, fov = mh.camera(view)
    f = tgt - eye
    f /= np.linalg.norm(f)
    rt = np.cross(f, [0.0, 1.0, 0.0])
    rt /= np.linalg.norm(rt)
    up = np.cross(rt, f)
    d = p - eye
    zc = d @ f
    t = np.tan(np.radians(fov) / 2)
    px = (0.5 + 0.5 * (d @ rt) / (zc * t * ww / hh)) * ww
    py = (0.5 - 0.5 * (d @ up) / (zc * t)) * hh
    inside = (zc > 0.1) & (px >= 0) & (px < ww - 1) & (py >= 0) & (py < hh - 1)
    ix, iy = np.clip(np.rint(px).astype(int), 0, ww - 1), np.clip(np.rint(py).astype(int), 0, hh - 1)
    cell = (iy // 3) * (ww // 3 + 1) + ix // 3
    zmin = np.full((hh // 3 + 1) * (ww // 3 + 1), np.inf)
    np.minimum.at(zmin, cell[inside], zc[inside])
    seen = inside & (zc < zmin[cell] + 0.04) & ((nrm * d).sum(axis=1) < 0) & (nrm[:, 0] > 0.3)
    zf = (p[:, 1] - mh.SOLES) / mh.H
    xa = np.abs(p[:, 2] - mh.KZ) / mh.H
    sheet_px = float(SOLE - TOP)
    out = {}
    for name, (z0, z1, x0, x1) in WIN.items():
        sel = seen & (zf > z0) & (zf < z1) & (xa > x0) & (xa < x1)
        if sel.sum() < 200:
            out[name] = {"pixels": 0}
            continue
        px_h = mh.H * hh / (2.0 * float(np.median(zc[sel])) * t)             # the still's pixels to one H at this window
        k = sheet_px / px_h
        mask = np.zeros((hh, ww), dtype=np.uint8)
        mask[iy[sel], ix[sel]] = 255
        x_0, x_1, y_0, y_1 = ix[sel].min(), ix[sel].max() + 1, iy[sel].min(), iy[sel].max() + 1
        size = (max(4, int(round((x_1 - x_0) * k))), max(4, int(round((y_1 - y_0) * k))))
        lum = np.asarray(img.crop((x_0, y_0, x_1, y_1)).resize(size, Image.BOX)).astype(np.float64) @ LW
        mk = np.asarray(Image.fromarray(mask[y_0:y_1, x_0:x_1]).filter(ImageFilter.MaxFilter(5)).resize(size, Image.BOX)) > 128
        out[name] = dict(stats(lum, mk), still_pixels_to_one_H=round(px_h, 1))
    return out


if __name__ == "__main__":
    res = {"sheet": front(), os.path.basename(sys.argv[1]) + " (hall, %s)" % sys.argv[2]: hall(sys.argv[1], sys.argv[2])}
    from measure_sheet_4 import figures
    for pth in sys.argv[3:]:
        st = np.asarray(Image.open(pth).convert("RGB")).astype(np.float64)
        x0, x1, top, sole = figures(st)[1][0]
        res[os.path.basename(pth) + " (front, maps)"] = front(pth, top, sole, 0.5 * (x0 + x1))
    json.dump(res, open(os.path.join(HERE, "hammer_table.json"), "w"), indent=1)
    for n_, d_ in res.items():
        for k_, v_ in d_.items():
            print(n_, k_, json.dumps(v_))
