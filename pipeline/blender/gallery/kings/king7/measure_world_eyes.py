"""King 7, round 11: how strongly the eyes read from the aisle, measured in a world close still by code. No line is drawn.

python3 measure_world_eyes.py <still.png> [<still.png> ...]   (stills of the view gallery.king7.close, any size of 16:9)

The eye band's place in the frame is found from the model itself, as measure_world_face.py finds the face: the vertices of
king7.glb between 0.864 and 0.898 H at the front of the head, within 0.040 H of the axis, are projected through the view's
camera. Inside their box the light (Rec. 709 on the sRGB values) is read:
  swing:    (brightest row - darkest row) / the median row, rows being the box's pixel rows (the crease and the lid line run
            across, so they show as dark rows);
  contrast: the pixels' standard deviation over their mean.
The box is found from the model as it stands now, also for an older still (the head did not move between the rounds).
"""
import json
import os
import sys

import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import measure_world_face as mw  # noqa: E402


def eye_box(w, h):
    p = mw.glb_positions(os.path.join(mw.ROOT, "public/assets/gallery/kings/king7/king7.glb"))
    y0, y1 = mw.SOLES_Y + 0.864 * mw.H_M, mw.SOLES_Y + 0.898 * mw.H_M
    band = p[(p[:, 1] > y0) & (p[:, 1] < y1) & (np.abs(p[:, 2] - mw.AXIS_Z) < 0.040 * mw.H_M)]
    front = band[band[:, 0] < band[:, 0].min() + 0.10]
    f = (mw.CAM_AT - mw.CAM_POS) / np.linalg.norm(mw.CAM_AT - mw.CAM_POS)
    r = np.cross(f, [0.0, 1.0, 0.0]); r /= np.linalg.norm(r)
    u = np.cross(r, f)
    d = front - mw.CAM_POS
    z = d @ f
    t = np.tan(np.radians(mw.FOV_DEG) / 2)
    px = (0.5 + 0.5 * (d @ r) / (z * t * w / h)) * w
    py = (0.5 - 0.5 * (d @ u) / (z * t)) * h
    return int(px.min()), int(py.min()), int(px.max()) + 1, int(py.max()) + 1, len(front)


if __name__ == "__main__":
    for path in sys.argv[1:]:
        im = np.asarray(Image.open(path).convert("RGB")).astype(np.float64) / 255.0
        h, w = im.shape[:2]
        x0, y0, x1, y1, n = eye_box(w, h)
        lum = im[y0:y1, x0:x1] @ np.array([0.2126, 0.7152, 0.0722])
        rows = lum.mean(axis=1)
        print(json.dumps({"still": os.path.basename(path), "box_px": [x0, y0, x1, y1], "vertices": n,
                          "swing": round(float((rows.max() - rows.min()) / np.median(rows)), 3),
                          "contrast": round(float(lum.std() / lum.mean()), 3), "mean_light": round(float(lum.mean()), 4)}))
