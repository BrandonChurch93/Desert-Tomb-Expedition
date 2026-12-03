"""King 3: brow and mouth of the face from the front, on the sheet and on the face still of this scene, by one reading (the
lead's mail of Dec 3, 2026, 14:43 MST, point 6). The lids' opening is measured apart (sheet_lids.json; eye_lids.json).

  cd pipeline/blender/gallery/kings/king3 && python3 measure_face_front.py <face still of render_king3.py, mode face> [...]

No line is drawn. Both pictures are brought to the sheet's scale (1309 px to H) first. The face's middle line and the eyes'
row are given: on the sheet from sheet_lids.json (the eyes' middles), on the still from the camera (0.795 H at the picture's
middle row, 0.21 H to its height) and the mesh (the eyes at 0.7958 H, the middle line at the mesh's).
  brow: over both eyes (two strips 0.016 H broad about the eyes' middles, taken together) the row of least luminance
        between 0.010 and 0.022 H above the eyes' row (under the cap's rim): the shadow under the brow. Given as its height over the eyes' row, and
        its luminance over that of the cheeks 0.012 to 0.020 H under the eyes (how heavy the brow reads).
  mouth: the row of least luminance in the middle strip (0.012 H broad) between 0.034 and 0.046 H below the eyes' row; along
        that row (the darkest of nine rows per column, since the corners hang) the run about the middle line that is darker than MOUTH_DARK of the
        skin 0.010 to 0.016 H above and below it. Given as the row under the eyes and the run's breadth.
Writes face_front.json beside this file.
"""
import json, os, sys
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, "..", "..", "..", "..", ".."))
SHEET = os.path.join(REPO, "references", "approved", "Desert Tomb Expedition - DS K1 - 2720x1530.png")
PX = 1309.0
MOUTH_DARK = 0.86


def lum_of(im):
    a = np.asarray(im.convert("RGB"), np.float64) / 255.0
    return ndi.gaussian_filter(a @ np.array([0.2126, 0.7152, 0.0722]), 0.8)


def read(L, mid_x, eye_row, eyes_dx):
    out = {}
    hb = int(round(0.008 * PX))
    r0, r1 = int(round(eye_row - 0.022 * PX)), int(round(eye_row - 0.010 * PX))
    prof = sum(L[r0:r1, int(round(mid_x + dx * PX)) - hb:int(round(mid_x + dx * PX)) + hb].mean(axis=1) for dx in eyes_dx) / 2.0
    out["brow_shadow_over_eyes_row_H"] = round((eye_row - (r0 + int(np.argmin(prof)))) / PX, 4)
    lit = L[int(round(eye_row + 0.012 * PX)):int(round(eye_row + 0.020 * PX)), int(round(mid_x + eyes_dx[0] * PX)) - hb:int(round(mid_x + eyes_dx[1] * PX)) + hb].mean()
    out["brow_shadow_luminance_over_the_cheeks_under_the_eyes"] = round(float(prof.min() / lit), 3)
    hm = int(round(0.006 * PX))
    r0, r1 = int(round(eye_row + 0.034 * PX)), int(round(eye_row + 0.046 * PX))
    prof = L[r0:r1, int(mid_x) - hm:int(mid_x) + hm].mean(axis=1)
    mr = r0 + int(np.argmin(prof))
    out["mouth_row_under_eyes_row_H"] = round((mr - eye_row) / PX, 4)
    x0, x1 = int(round(mid_x - 0.05 * PX)), int(round(mid_x + 0.05 * PX))
    line = L[mr - 4:mr + 5, x0:x1].min(axis=0)
    a0, a1, b0, b1 = (int(round(v * PX)) for v in (0.016, 0.010, 0.010, 0.016))
    skin = 0.5 * (L[mr - a0:mr - a1, x0:x1].mean(axis=0) + L[mr + b0:mr + b1, x0:x1].mean(axis=0))
    dark = line < MOUTH_DARK * skin
    c = int(round(mid_x)) - x0
    if not dark[c - 6:c + 7].any():
        out["mouth_breadth_H"] = None
        return out
    c = c - 6 + int(np.argmax(dark[c - 6:c + 7]))
    lo = hi = c
    gap = 0
    i = c
    while i > 0 and gap <= 3:
        i -= 1
        if dark[i]:
            lo, gap = i, 0
        else:
            gap += 1
    gap, i = 0, c
    while i < len(dark) - 1 and gap <= 3:
        i += 1
        if dark[i]:
            hi, gap = i, 0
        else:
            gap += 1
    out["mouth_breadth_H"] = round((hi - lo + 1) / PX, 4)
    out["mouth_middle_off_the_middle_line_H"] = round((0.5 * (lo + hi) + x0 - mid_x) / PX, 4)
    return out


if __name__ == "__main__":
    sl = json.load(open(os.path.join(HERE, "sheet_lids.json")))["eyes"]
    e = [v["middle_px"] for v in sl.values()]
    mid = 0.5 * (e[0][0] + e[1][0]); row = 0.5 * (e[0][1] + e[1][1])
    out = {"sheet": read(lum_of(Image.open(SHEET)), mid, row, [(e[0][0] - mid) / PX, (e[1][0] - mid) / PX])}
    out["sheet"]["eyes_apart_H"] = round(abs(e[1][0] - e[0][0]) / PX, 4)
    fm = json.load(open(os.path.join(HERE, "face_mesh.json")))["mesh"]
    for p in sys.argv[1:]:
        im = Image.open(p)
        px_still = im.size[1] / 0.21
        k = PX / px_still
        im2 = im.resize((int(round(im.size[0] * k)), int(round(im.size[1] * k))), Image.LANCZOS)
        mid_s = (0.5 * im.size[0] + float(os.environ.get("KING3_FACE_MID_H", "0.0")) * px_still) * k
        row_s = (0.5 * im.size[1] - (fm["eye_y(viewer_left)"] - 0.795) * px_still) * k
        out[os.path.basename(p)] = read(lum_of(im2), mid_s, row_s, [fm["eye_middle_x(viewer_left)"], fm["eye_middle_x(viewer_right)"]])
        out[os.path.basename(p)]["eyes_apart_H"] = fm["eyes_apart(middle to middle)"]
    json.dump(out, open(os.path.join(HERE, "face_front.json"), "w"), indent=1)
    for k_, v_ in out.items():
        print(k_, v_)
