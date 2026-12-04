"""King 7, round 19: the dark line where the lids meet the skin, in a world close still, by code. No line is drawn.

python3 measure_lid_crease.py <points.json> <still.png> [<still.png> ...]   (stills of gallery.king7.close, 16:9)

points.json is measure_eye_close.py's (K7_EYE_DUMP): where the close camera's rays strike each eye's ball. Its pixels' box is the
ball's place in the still; every still is read at the same places (the head does not move). For each eye, down each pixel column
of the ball's middle three fifths:
  over:   the darkest light between the ball's upper edge (a quarter of its height inside it) and one ball's height above it:
          the line over the upper lid;
  under:  the same below the ball's lower edge: the line under the lower lid;
  brow, cheek: the mean light of the skin further out (1.2 to 2 ball's heights above and below); ball: the ball's middle half.
Given are the columns' medians, and each line's light over the lighter and over the darker of its two sides (ball and brow, ball
and cheek): at 1 over the darker side no line stands between them; the smaller, the darker the line. Light is Rec. 709 on the
sRGB values, 0..1.
"""
import json
import os
import sys

import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import measure_world_face as mw  # noqa: E402
from measure_eye_close_still import px, W709  # noqa: E402

if __name__ == "__main__":
    pts = json.load(open(sys.argv[1]))
    g = mw.glb_positions(os.path.join(mw.ROOT, "public/assets/gallery/kings/king7/king7.glb"))
    b0, b1 = np.array(pts["box"][0]), np.array(pts["box"][1])
    g0, g1 = g.min(axis=0), g.max(axis=0)
    fit = lambda q: g0 + (np.asarray(q) - b0) / (b1 - b0) * (g1 - g0)
    for path in sys.argv[2:]:
        im = np.asarray(Image.open(path).convert("RGB")).astype(float) / 255.0 @ W709
        h, w = im.shape
        out = {"still": os.path.basename(path)}
        for name, d in sorted((k, v) for k, v in pts.items() if k != "box"):
            bx, by = px(fit(d["ball"]), w, h)
            x0, x1, y0, y1 = int(bx.min()), int(bx.max()), int(by.min()), int(by.max())
            hb, wb = y1 - y0, x1 - x0
            cols = range(x0 + wb // 5, x1 - wb // 5 + 1)
            q = max(1, hb // 4)
            over = np.array([im[y0 - hb:y0 + q + 1, c].min() for c in cols])
            under = np.array([im[y1 - q:y1 + hb + 1, c].min() for c in cols])
            brow = np.array([im[y0 - 2 * hb:y0 - int(1.2 * hb), c].mean() for c in cols])
            cheek = np.array([im[y1 + int(1.2 * hb):y1 + 2 * hb, c].mean() for c in cols])
            ball = np.array([im[y0 + q:y1 - q + 1, c].mean() for c in cols])
            m = lambda a: round(float(np.median(a)), 3)
            out[name] = {"ball_px": [x0, y0, x1, y1], "ball": m(ball), "brow": m(brow), "cheek": m(cheek), "over": m(over), "under": m(under),
                         "over_line_over_skin": m(over / np.maximum(ball, brow)), "under_line_over_skin": m(under / np.maximum(ball, cheek)),
                         "over_line_over_darker_side": m(over / np.minimum(ball, brow)), "under_line_over_darker_side": m(under / np.minimum(ball, cheek))}
        print(json.dumps(out))
