"""King 6: dark specks along the beard's upper edge on the cheeks, the sheet beside front stills of the maps (the
lead's follow-up 13 of Dec 3, 1:56 PM MT, item 4: "found by measure, then mended"). Nothing is drawn on a picture.

    python3 pipeline/blender/gallery/kings/king6/measure_beard_edge.py [<front still with maps> ...] [hall:<view>:<hall still> ...]
        -> beard_edge_table.json

In a hall still (close or face view) the band's pixels are those under the figure's surface points that lie in the band
and face the front, carried through the view's camera as measure_hall_colours.py does.

The band: on each cheek from 0.022 to 0.046 H from the middle line, from 0.006 H under the beard's upper edge to
0.0015 H over it; the edge by the distance from the middle line as build_king6.py holds it (FIELD_TOP: 0.781 H at
0.021, 0.786 at 0.035, 0.797 at 0.045, 0.803 at 0.050). A pixel is a speck's where its brightness is under half of the
band's median. Given: the share of such pixels, the number of specks (touching dark pixels counted as one), and the
darkest hundredth of the band over its median.
"""
import json, os, sys
import numpy as np
from PIL import Image
from measure_beard import SHEET, TOP, SOLE, CX

HERE = os.path.dirname(os.path.abspath(__file__))
FIELD_TOP = ((0.0, 0.7800), (0.012, 0.7800), (0.021, 0.7810), (0.035, 0.7860), (0.045, 0.7970), (0.050, 0.8030))


def edge(path=SHEET, top=TOP, sole=SOLE, cx=CX):
    lum = np.asarray(Image.open(path).convert("RGB")).astype(np.float64) @ np.array([0.2126, 0.7152, 0.0722])
    Hh = float(sole - top)
    mask = np.zeros(lum.shape, dtype=bool)
    xs_, zs_ = [a for a, _ in FIELD_TOP], [b for _, b in FIELD_TOP]
    for s in (-1, 1):
        for c in range(int(round(cx + s * 0.022 * Hh)), int(round(cx + s * 0.046 * Hh)), s):
            zt = float(np.interp(abs(c - cx) / Hh, xs_, zs_))
            mask[int(round(sole - (zt + 0.0015) * Hh)):int(round(sole - (zt - 0.006) * Hh)), c] = True
    v = lum[mask]
    med = float(np.median(v))
    dark = mask & (lum < 0.5 * med)
    # touching dark pixels counted as one speck (four neighbours), by a small flood
    seen, n = np.zeros(lum.shape, dtype=bool), 0
    for r, c in zip(*np.nonzero(dark)):
        if seen[r, c]:
            continue
        n += 1
        stack = [(r, c)]
        seen[r, c] = True
        while stack:
            a, b = stack.pop()
            for a2, b2 in ((a + 1, b), (a - 1, b), (a, b + 1), (a, b - 1)):
                if 0 <= a2 < lum.shape[0] and 0 <= b2 < lum.shape[1] and dark[a2, b2] and not seen[a2, b2]:
                    seen[a2, b2] = True
                    stack.append((a2, b2))
    return {"pixels_to_one_H": round(Hh, 1), "band_pixels": int(mask.sum()), "band_median": round(med, 1), "share_under_half_the_median": round(float(dark.sum()) / mask.sum(), 4),
            "specks": n, "specks_to_0.01_H_of_edge": round(n / (2 * 0.024 / 0.01), 2), "darkest_hundredth_over_median": round(float(np.percentile(v, 1)) / med, 3)}


def hall(still, view):
    import measure_hall_colours as mh
    img = np.asarray(Image.open(still).convert("RGB")).astype(np.float64)
    hh, ww = img.shape[:2]
    lum = img @ np.array([0.2126, 0.7152, 0.0722])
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
    seen = inside & (zc < zmin[cell] + 0.04) & ((nrm * d).sum(axis=1) < 0)
    zf = (p[:, 1] - mh.SOLES) / mh.H
    xa = np.abs(p[:, 2] - mh.KZ) / mh.H
    zt = np.interp(xa, [a for a, _ in FIELD_TOP], [b for _, b in FIELD_TOP])
    sel = seen & (xa > 0.022) & (xa < 0.046) & (zf > zt - 0.006) & (zf < zt + 0.0015)
    mask = np.zeros((hh, ww), dtype=bool)
    mask[iy[sel], ix[sel]] = True
    v = lum[mask]
    med = float(np.median(v))
    dark = mask & (lum < 0.5 * med)
    seen2, n = np.zeros(lum.shape, dtype=bool), 0
    for r, c in zip(*np.nonzero(dark)):
        if seen2[r, c]:
            continue
        n += 1
        stack = [(r, c)]
        seen2[r, c] = True
        while stack:
            a, b = stack.pop()
            for a2, b2 in ((a + 1, b), (a - 1, b), (a, b + 1), (a, b - 1)):
                if 0 <= a2 < hh and 0 <= b2 < ww and dark[a2, b2] and not seen2[a2, b2]:
                    seen2[a2, b2] = True
                    stack.append((a2, b2))
    px_h = mh.H * hh / (2.0 * float(np.median(zc[sel])) * t)
    return {"pixels_to_one_H": round(px_h, 1), "band_pixels": int(mask.sum()), "band_median": round(med, 1), "share_under_half_the_median": round(float(dark.sum()) / mask.sum(), 4),
            "specks": n, "specks_to_0.01_H_of_edge": round(n / (2 * 0.024 / 0.01), 2), "darkest_hundredth_over_median": round(float(np.percentile(v, 1)) / med, 3),
            "share_under_a_quarter_of_the_median": round(float((v < 0.25 * med).mean()), 4)}


if __name__ == "__main__":
    res = {"sheet": edge()}
    from measure_sheet_4 import figures
    for pth in sys.argv[1:]:
        if pth.startswith("hall:"):
            _, view, hp = pth.split(":", 2)
            res[os.path.basename(hp) + " (hall, %s)" % view] = hall(hp, view)
            continue
        st = np.asarray(Image.open(pth).convert("RGB")).astype(np.float64)
        x0, x1, top, sole = figures(st)[1][0]
        res[os.path.basename(pth)] = edge(pth, top, sole, 0.5 * (x0 + x1))
    json.dump(res, open(os.path.join(HERE, "beard_edge_table.json"), "w"), indent=1)
    for n_, d_ in res.items():
        print(n_, json.dumps(d_))
