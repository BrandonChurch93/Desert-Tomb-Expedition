"""King 7, in work: the mean luminance of the gold pixels of the face in a world close still, by code.

No line is drawn and no picture is changed. The face's place in the frame is found from the model itself:
the vertices of king7.glb between chin and ring, at the front of the head, are projected through the
camera of the view `gallery.king7.close` (src/core/engine.ts); the pixels inside their box, drawn in by a
sixth on each side, are read. Gold pixels: warm (R > G > B). Luminance: Rec. 709 weights, on the sRGB
values (0..1) and on linear light.

Run:  python3 pipeline/blender/gallery/kings/king7/measure_world_face.py <still.png> [<still.png> ...]
"""
import json
import os
import struct
import sys

import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, "..", "..", "..", "..", ".."))
CAM_POS = np.array([-0.55, -1.85, -73.95])
CAM_AT = np.array([3.85, -0.92, -75.4])
FOV_DEG = 50.0
H_M, SOLES_Y, AXIS_Z = 3.5, -2.8, -75.4
TH = json.load(open(os.path.join(HERE, "sheet_measure.json")))["heights_frac_H"]


def glb_positions(path):
    buf = open(path, "rb").read()
    jl = struct.unpack_from("<I", buf, 12)[0]
    js = json.loads(buf[20:20 + jl])
    bin0 = 20 + jl + 8
    acc = js["accessors"][js["meshes"][0]["primitives"][0]["attributes"]["POSITION"]]
    bv = js["bufferViews"][acc["bufferView"]]
    off = bin0 + bv.get("byteOffset", 0) + acc.get("byteOffset", 0)
    stride = bv.get("byteStride", 12)
    raw = np.frombuffer(buf, dtype=np.uint8, count=acc["count"] * stride, offset=off).reshape(acc["count"], stride)
    return raw[:, :12].copy().view("<f4").reshape(-1, 3).astype(np.float64)


def face_box(w, h):
    p = glb_positions(os.path.join(ROOT, "public/assets/gallery/kings/king7/king7.glb"))
    y0 = SOLES_Y + 0.815 * H_M   # just over the chin
    y1 = SOLES_Y + 0.885 * H_M   # just under the ring
    band = p[(p[:, 1] > y0) & (p[:, 1] < y1) & (np.abs(p[:, 2] - AXIS_Z) < 0.035 * H_M)]
    front = band[band[:, 0] < band[:, 0].min() + 0.10]   # the face looks toward -X
    f = (CAM_AT - CAM_POS) / np.linalg.norm(CAM_AT - CAM_POS)
    r = np.cross(f, [0.0, 1.0, 0.0]); r /= np.linalg.norm(r)
    u = np.cross(r, f)
    d = front - CAM_POS
    z = d @ f
    t = np.tan(np.radians(FOV_DEG) / 2)
    px = (0.5 + 0.5 * (d @ r) / (z * t * w / h)) * w
    py = (0.5 - 0.5 * (d @ u) / (z * t)) * h
    x0, x1, yy0, yy1 = px.min(), px.max(), py.min(), py.max()
    ix, iy = (x1 - x0) / 6, (yy1 - yy0) / 6
    return int(x0 + ix), int(yy0 + iy), int(x1 - ix), int(yy1 - iy), len(front)


def main():
    out = []
    for path in sys.argv[1:]:
        im = np.asarray(Image.open(path).convert("RGB")).astype(np.float64) / 255.0
        h, w = im.shape[:2]
        x0, y0, x1, y1, n = face_box(w, h)
        c = im[y0:y1, x0:x1].reshape(-1, 3)
        gold = c[(c[:, 0] > c[:, 1]) & (c[:, 1] > c[:, 2])]
        lin = np.where(gold <= 0.04045, gold / 12.92, ((gold + 0.055) / 1.055) ** 2.4)
        wts = np.array([0.2126, 0.7152, 0.0722])
        row = {"still": os.path.basename(path), "box_px": [x0, y0, x1, y1], "face_vertices": n, "pixels": int(len(c)), "gold_pixels": int(len(gold)),
               "mean_luminance_srgb": round(float((gold @ wts).mean()), 4) if len(gold) else None,
               "mean_luminance_linear": round(float((lin @ wts).mean()), 4) if len(gold) else None,
               "mean_srgb_255": [int(round(x * 255)) for x in gold.mean(axis=0)] if len(gold) else None}
        out.append(row)
        print(json.dumps(row))
    return out


if __name__ == "__main__":
    main()
