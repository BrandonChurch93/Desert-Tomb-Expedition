"""King 6: the tower's front beside the cap's front in a world still, by code (the lead, Dec 3, 9:52 AM MT: the tower
read as brown brick, not gold). Nothing is drawn on a picture.

    python3 pipeline/blender/gallery/kings/king6/measure_world_parts.py <still.png> [<still.png> ...]

The model's points of each part's front are carried through the close view's camera onto the still, as in
measure_world_still.py, and the pixels round them are read: mean colour (sRGB, 0 to 255) and mean linear luminance.
"""
import json
import sys

import numpy as np
from PIL import Image

from measure_world_still import H, KZ, SOLES, camera, positions

PARTS = {  # name: (height from, to, half width, depth behind the foremost point), in H and metres
    "tower_front": (0.905, 0.985, 0.030, 0.05),
    "cap_front": (0.855, 0.893, 0.040, 0.10),
    "chest_front": (0.640, 0.700, 0.050, 0.10),
}


def main(path):
    img = np.asarray(Image.open(path).convert("RGB")).astype(np.float64) / 255.0
    hh, ww = img.shape[:2]
    eye, tgt, fov = camera()
    f = tgt - eye
    f /= np.linalg.norm(f)
    r = np.cross(f, [0.0, 1.0, 0.0])
    r /= np.linalg.norm(r)
    u = np.cross(r, f)
    p = positions()
    t = np.tan(np.radians(fov) / 2)
    lin = np.where(img <= 0.04045, img / 12.92, ((img + 0.055) / 1.055) ** 2.4)
    out = {"still": str(path)}
    for name, (z0, z1, hw, depth) in PARTS.items():
        sel = (p[:, 1] > SOLES + z0 * H) & (p[:, 1] < SOLES + z1 * H) & (np.abs(p[:, 2] - KZ) < hw * H)
        pts = p[sel & (p[:, 0] > p[sel, 0].max() - depth)]
        d = pts - eye
        zc = d @ f
        px = (0.5 + 0.5 * (d @ r) / (zc * t * ww / hh)) * ww
        py = (0.5 - 0.5 * (d @ u) / (zc * t)) * hh
        x0, x1, y0, y1 = int(px.min()) + 2, int(px.max()) - 2, int(py.min()) + 2, int(py.max()) - 2
        box = img[y0:y1, x0:x1].reshape(-1, 3)
        out[name] = {"points": int(len(pts)), "box_px": [x0, y0, x1, y1],
                     "mean_srgb_255": [round(float(v) * 255, 1) for v in box.mean(axis=0)],
                     "mean_linear_luminance": round(float((lin[y0:y1, x0:x1].reshape(-1, 3) @ np.array([0.2126, 0.7152, 0.0722])).mean()), 4)}
    return out


if __name__ == "__main__":
    for a in sys.argv[1:]:
        print(json.dumps(main(a)))
