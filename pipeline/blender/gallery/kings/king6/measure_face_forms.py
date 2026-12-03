"""King 6: the face's large forms and the beard's field, the sheet beside front stills of the maps (the lead's
follow-up 12 of Dec 3, 1:10 PM MT, items 2 and 3). No line is drawn on any picture; nothing is saved but numbers.

  python3 pipeline/blender/gallery/kings/king6/measure_face_forms.py [<front still with maps> ...]  -> face_forms_table.json

In fractions of H (soles to the crown's top), from the figure's middle line:
  cheeks   the breadth of the gold from outline to outline at six heights from under the ears to the jaw;
  brow, mouth, nose   as measure_face.py reads them (the brow's upper edge and darkest row over each eye; the dark
           line between the lips and how far it runs to each side; the lower lip's lower edge; the nose's underside);
  beard    its grain (the mean step of the brightness from pixel to pixel, as measure_beard.py) in three windows:
           under the mouth, on the two cheeks, and on the smooth cheek under the eyes for comparison; and the
           distance from one curl to the next across and down under the mouth (first peak of the autocorrelation).
"""
import json, os, sys
import numpy as np
from PIL import Image
from measure_beard import SHEET, TOP, SOLE, CX, box
from measure_face import measure as face_rows

HERE = os.path.dirname(os.path.abspath(__file__))


def period(win):
    """Distance in pixels from one curl to the next along the rows of `win`: the first peak after the first trough."""
    b_ = box(win, 6)
    w = win[: b_.shape[0], : b_.shape[1]] - b_
    w = w - w.mean(axis=1, keepdims=True)
    n = w.shape[1]
    ac = np.array([float((w[:, : n - k] * w[:, k:]).mean()) for k in range(0, min(n // 2, 30))])
    if ac[0] <= 0:
        return None
    ac = ac / ac[0]
    k = 1
    while k < len(ac) - 1 and ac[k] > ac[k + 1]:
        k += 1
    while k < len(ac) - 1 and ac[k] < ac[k + 1]:
        k += 1
    return (k, round(float(ac[k]), 3)) if k < len(ac) - 1 else None


def forms(path=SHEET, top=TOP, sole=SOLE, cx=CX):
    im = np.asarray(Image.open(path).convert("RGB")).astype(np.float64)
    H = float(sole - top)
    lum = im @ np.array([0.2126, 0.7152, 0.0722])
    r, g, b = im[..., 0], im[..., 1], im[..., 2]
    gold = (r > g) & (g > b) & (r - b > 60)
    row = lambda zf: int(round(sole - zf * H))
    col = lambda xf: int(round(cx + xf * H))
    out = {"cheeks_breadth": []}
    # the figure against the picture's ground: a pixel is the figure's where its colour stands more than 40 away
    # from the ground's (the row's median at 0.085 to 0.095 H to both sides); from the middle line outward to the
    # first four ground pixels in a row. At 0.800 to 0.790 H the ears stand in the outline; from 0.785 H down it is
    # the cheeks' and the jaw's own.
    for zf in (0.800, 0.795, 0.790, 0.785, 0.780, 0.775, 0.770, 0.765):
        rows = im[row(zf) - 1:row(zf) + 2]
        ground = np.median(np.concatenate([rows[:, col(-0.095):col(-0.085)], rows[:, col(0.085):col(0.095)]], axis=1).reshape(-1, 3), axis=0)
        fig = (np.abs(rows - ground).sum(axis=2) > 40).sum(axis=0) >= 2
        c = int(round(cx))
        l_ = c
        while l_ > 4 and fig[l_ - 4:l_].any():
            l_ -= 1
        r_ = c
        while r_ < len(fig) - 5 and fig[r_ + 1:r_ + 5].any():
            r_ += 1
        out["cheeks_breadth"].append({"z": zf, "breadth": round((r_ - l_) / H, 4), "left": round((c - l_) / H, 4), "right": round((r_ - c) / H, 4)})
    fr = face_rows(path, top, sole, cx)
    for k in ("eye_left", "eye_right", "nose_underside", "lip_line", "under_the_lower_lip", "middle_line_dark_runs_z"):
        if k in fr:
            out[k] = fr[k]
    gx = np.abs(np.diff(lum, axis=1))[:-1, :]
    gy = np.abs(np.diff(lum, axis=0))[:, :-1]
    grain = gx + gy
    win = lambda x0, x1, z0, z1, a=grain: a[row(z1):row(z0), col(x0):col(x1)]
    mid = lambda a: float(np.median(a)) / max(1e-6, float(np.median(lum[row(0.80):row(0.72), col(-0.03):col(0.03)])))
    under = win(-0.018, 0.018, 0.715, 0.750)
    out["beard_grain_over_brightness"] = {
        "under_the_mouth": round(mid(under), 4),
        "cheek_left": round(mid(win(-0.040, -0.026, 0.770, 0.786)), 4),
        "cheek_right": round(mid(win(0.026, 0.040, 0.770, 0.786)), 4),
        "smooth_cheek_under_the_eyes": round(0.5 * (mid(win(-0.030, -0.014, 0.793, 0.803)) + mid(win(0.014, 0.030, 0.793, 0.803))), 4),
    }
    lw = win(-0.018, 0.018, 0.715, 0.750, lum)
    pa, pd = period(lw), period(lw.T)
    out["curl_to_curl_under_the_mouth"] = {"across": None if pa is None else round(pa[0] / H, 4), "across_peak": None if pa is None else pa[1],
                                           "down": None if pd is None else round(pd[0] / H, 4), "down_peak": None if pd is None else pd[1]}
    lw = np.concatenate([win(-0.040, -0.026, 0.768, 0.790, lum), win(0.026, 0.040, 0.768, 0.790, lum)], axis=1)
    pd = period(lw.T)
    out["curl_to_curl_on_the_cheeks_down"] = None if pd is None else {"down": round(pd[0] / H, 4), "peak": pd[1]}
    return out


if __name__ == "__main__":
    res = {"sheet": forms()}
    from measure_sheet_4 import figures
    for p in sys.argv[1:]:
        st = np.asarray(Image.open(p).convert("RGB")).astype(np.float64)
        x0, x1, top, sole = figures(st)[1][0]
        res[os.path.basename(p)] = forms(p, top, sole, 0.5 * (x0 + x1))
    json.dump(res, open(os.path.join(HERE, "face_forms_table.json"), "w"), indent=1)
    for name, d in res.items():
        for k, v in d.items():
            print(name, k, json.dumps(v))
