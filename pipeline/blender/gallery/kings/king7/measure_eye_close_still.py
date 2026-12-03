"""King 7, round 16: the eye's ball in a world close still, by code. No line is drawn.

python3 measure_eye_close_still.py <points.json> <still.png> [<still.png> ...]   (stills of gallery.king7.close, 16:9)

points.json comes from measure_eye_close.py with K7_EYE_DUMP=<points.json>: where the close camera's rays through each eye's
window strike the ball and the skin round it, in the world's frame. The points are put through the view's camera
(measure_world_face.py's numbers) and the still's light (Rec. 709 on the sRGB values, 0..1) is read at them. Given, for each eye:
  ball:  the mean light where the ball lies;
  skin:  the mean light of the skin round the almond;
  ball_over_skin: the one over the other (under 1: the eye reads darker than the face round it; the sheet's ball, read from the
                  front, has 0.82 and 0.72 of its window's light);
  ball_darkest_tenth: the mean of the ball's darkest tenth over the skin's mean (a black rim or a hollow shows here).
An older still is read at the same places (the head did not move): what lay where the ball lies now.
"""
import json
import os
import sys

import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import measure_world_face as mw  # noqa: E402

W709 = np.array([0.2126, 0.7152, 0.0722])


def px(points, w, h):
    f = (mw.CAM_AT - mw.CAM_POS) / np.linalg.norm(mw.CAM_AT - mw.CAM_POS)
    r = np.cross(f, [0.0, 1.0, 0.0]); r /= np.linalg.norm(r)
    u = np.cross(r, f)
    d = np.asarray(points) - mw.CAM_POS
    z = d @ f
    t = np.tan(np.radians(mw.FOV_DEG) / 2)
    return np.clip(np.round((0.5 + 0.5 * (d @ r) / (z * t * w / h)) * w).astype(int), 0, w - 1), np.clip(np.round((0.5 - 0.5 * (d @ u) / (z * t)) * h).astype(int), 0, h - 1)


if __name__ == "__main__":
    pts = json.load(open(sys.argv[1]))
    # the points' frame is laid on the model's own box (king7.glb holds the world's coordinates), each axis by itself
    g = mw.glb_positions(os.path.join(mw.ROOT, "public/assets/gallery/kings/king7/king7.glb"))
    b0, b1 = np.array(pts["box"][0]), np.array(pts["box"][1])
    g0, g1 = g.min(axis=0), g.max(axis=0)
    fit = lambda q: g0 + (np.asarray(q) - b0) / (b1 - b0) * (g1 - g0)
    print(json.dumps({"points_box": [b0.round(3).tolist(), b1.round(3).tolist()], "model_box": [g0.round(3).tolist(), g1.round(3).tolist()]}))
    for path in sys.argv[2:]:
        im = np.asarray(Image.open(path).convert("RGB")).astype(float) / 255.0 @ W709
        h, w = im.shape
        out = {"still": os.path.basename(path)}
        for name, d in sorted((k, v) for k, v in pts.items() if k != "box"):
            bx, by = px(fit(d["ball"]), w, h)
            sx, sy = px(fit(d["skin"]), w, h)
            b, s = im[by, bx], im[sy, sx]
            out[name] = {"ball_px": [int(bx.min()), int(by.min()), int(bx.max()), int(by.max())], "ball": round(float(b.mean()), 3), "skin": round(float(s.mean()), 3),
                         "ball_over_skin": round(float(b.mean() / s.mean()), 3),
                         "ball_darkest_tenth": round(float(np.sort(b)[:max(1, len(b) // 10)].mean() / s.mean()), 3)}
        print(json.dumps(out))
