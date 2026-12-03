"""King 3: how dark his eyes read in the world close still, against his face, by code. Nothing is drawn on the still.

Run:  python3 pipeline/blender/gallery/kings/king3/measure_eyes_seen.py name=out/work/stills/<world close still>.png [name=...]
      (a still made before round 13: add `@0.0077` to its path, the metres by which the balls then lay further back)

Each eye ball's centre and radius are the build's (built_table.json, `_eyes_brought_forward`, the model's frame). They are
placed in the world as the figure stands (lean_check.json's layout box, lean_contact.json's tilt and offset) and put through
the camera of the view `gallery.king3.close` (src/core/engine.ts). Measured on the still's sRGB values (0 to 1), luminance
0.2126 R + 0.7152 G + 0.0722 B:
  - the ball: the disc of 0.8 of the ball's radius round its centre;
  - the rim: the ring from 1.0 to 1.6 radii (lids and the slot between lid and ball);
  - the face: the gold pixels of the face's hull (measure_world_face.py), as the reference.
An eye reads as a dark hole when ball and rim lie far below the face's median. Writes eyes_seen.json beside this file.
"""
import json
import math
import os
import sys

import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import measure_world_face as mwf  # noqa: E402

LUM = np.array([0.2126, 0.7152, 0.0722])


def eyes_world(back_m=0.0):
    eyes = json.load(open(os.path.join(HERE, "built_table.json")))
    eyes = eyes.get("built", eyes).get("_eyes_brought_forward") or eyes.get("_eyes_brought_forward")
    lay = json.load(open(os.path.join(HERE, "lean_check.json")))["layout"]
    con = json.load(open(os.path.join(HERE, "lean_contact.json")))["contact"]
    f, t = math.pi / 2, math.radians(con["tilt_z_deg"])
    ry = np.array([[math.cos(f), 0, math.sin(f)], [0, 1, 0], [-math.sin(f), 0, math.cos(f)]])
    rz = np.array([[math.cos(t), -math.sin(t), 0], [math.sin(t), math.cos(t), 0], [0, 0, 1]])
    base = np.array([lay["centre"][0], lay["centre"][1] - lay["size"][1] / 2, lay["centre"][2]]) + np.array(con["offset_m"])
    out = []
    for e in eyes:
        c = np.array(e["centre_model(x his left, y up, z front)_m"]) - np.array([0.0, 0.0, back_m])
        out.append(((ry @ rz) @ c + base, e["radius_m"]))
    return out


def measure(path, back_m=0.0):
    im = np.asarray(Image.open(path).convert("RGB")).astype(np.float64) / 255.0
    hh, ww = im.shape[:2]
    lum = im @ LUM
    p, t, vfov = mwf.camera_of_view()
    f = (t - p) / np.linalg.norm(t - p)
    r = np.cross(f, [0.0, 1.0, 0.0]); r /= np.linalg.norm(r)
    u = np.cross(r, f)
    th = math.tan(math.radians(vfov) / 2)
    face = mwf.main(path) if False else None
    yy, xx = np.mgrid[0:hh, 0:ww]
    res = []
    for c, rad in eyes_world(back_m):
        d = c - p
        z = d @ f
        px = (d @ r / (z * th * ww / hh) + 1) / 2 * ww
        py = (1 - d @ u / (z * th)) / 2 * hh
        rp = rad / (z * th) * hh / 2
        dist = np.hypot(xx - px, yy - py)
        ball, rim = lum[dist < 0.8 * rp], lum[(dist >= 1.0 * rp) & (dist < 1.6 * rp)]
        res.append({"centre_px": [round(float(px), 1), round(float(py), 1)], "radius_px": round(float(rp), 2), "ball_pixels": int(ball.size),
                    "ball_median": round(float(np.median(ball)), 4), "ball_p10": round(float(np.percentile(ball, 10)), 4),
                    "rim_median": round(float(np.median(rim)), 4), "rim_p10": round(float(np.percentile(rim, 10)), 4)})
    return res


if __name__ == "__main__":
    out = {}
    for a in sys.argv[1:]:
        name, path = a.split("=", 1)
        back = 0.0
        if "@" in path:
            path, b = path.rsplit("@", 1)
            back = float(b)
        import contextlib, io
        with contextlib.redirect_stdout(io.StringIO()):
            face = mwf.main(path)
        eyes = measure(path, back)
        fm = face["median"]
        out[name] = {"still": os.path.relpath(path, mwf.REPO), "balls_set_back_m": back, "face_gold_median": fm, "eyes": eyes,
                     "ball_median_over_face_median": round(float(np.mean([e["ball_median"] for e in eyes])) / fm, 3),
                     "rim_p10_over_face_median": round(float(np.mean([e["rim_p10"] for e in eyes])) / fm, 3),
                     "ball_p10_over_face_median": round(float(np.mean([e["ball_p10"] for e in eyes])) / fm, 3)}
    json.dump(out, open(os.path.join(HERE, "eyes_seen.json"), "w"), indent=1)
    print(json.dumps({k: {q: v[q] for q in v if q != "eyes"} for k, v in out.items()}, indent=1))
