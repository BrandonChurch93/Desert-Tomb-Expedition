"""King 6: the mean luminance of the gold pixels of his face in a world still, by code. No picture is opened by eye
and nothing is drawn on one.

The face's points are taken from the model (world coordinates), carried through the close view's camera
(`gallery.king6.close` in src/core/engine.ts: eye, target, vertical field of view) onto the still, and the still's
pixels round those points are read. Gold pixels: warm (red over blue) and not black.

    python3 pipeline/blender/gallery/kings/king6/measure_world_still.py <still.png>
"""
import json
import re
import struct
import sys
from pathlib import Path

import numpy as np
from PIL import Image

REPO = Path(__file__).resolve().parents[5]
GLB = REPO / "public/assets/gallery/kings/king6/king6.glb"
H = 3.5
SOLES = -2.80
KZ = -78.9


def camera():
    src = (REPO / "src/core/engine.ts").read_text()
    m = re.search(r"gallery\.king6\.close'\) \{.*?setCamera\(\[([^\]]+)\], \[([^\]]+)\], ([0-9.]+)\)", src, re.S)
    eye = np.array([float(v) for v in m.group(1).split(",")])
    tgt = np.array([float(v) for v in m.group(2).split(",")])
    return eye, tgt, float(m.group(3))


def positions():
    data = GLB.read_bytes()
    n = struct.unpack_from("<I", data, 12)[0]
    doc = json.loads(data[20:20 + n].decode("utf8"))
    bin0 = 20 + n + 8
    acc = doc["accessors"][doc["meshes"][0]["primitives"][0]["attributes"]["POSITION"]]
    bv = doc["bufferViews"][acc["bufferView"]]
    off = bin0 + bv.get("byteOffset", 0) + acc.get("byteOffset", 0)
    stride = bv.get("byteStride", 12)
    raw = np.frombuffer(data, dtype=np.uint8, count=stride * acc["count"], offset=off).reshape(acc["count"], stride)
    return raw[:, :12].copy().view("<f4").reshape(-1, 3).astype(np.float64)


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
    # the face: from under the brow band down to the mouth, the middle of the head's width, its front
    y0, y1 = SOLES + 0.775 * H, SOLES + 0.826 * H
    sel = (p[:, 1] > y0) & (p[:, 1] < y1) & (np.abs(p[:, 2] - KZ) < 0.035 * H)
    xf = p[sel, 0].max()
    face = p[sel & (p[:, 0] > xf - 0.10)]
    d = face - eye
    zc = d @ f
    t = np.tan(np.radians(fov) / 2)
    px = (0.5 + 0.5 * (d @ r) / (zc * t * ww / hh)) * ww
    py = (0.5 - 0.5 * (d @ u) / (zc * t)) * hh
    mask = np.zeros((hh, ww), dtype=bool)
    rad = 3
    for x, y in zip(np.rint(px).astype(int), np.rint(py).astype(int)):
        if 0 <= x < ww and 0 <= y < hh:
            mask[max(0, y - rad):y + rad + 1, max(0, x - rad):x + rad + 1] = True
    lum = img @ np.array([0.2126, 0.7152, 0.0722])
    gold = mask & (img[..., 0] > img[..., 2] * 1.25) & (lum > 0.02)
    lin = np.where(img <= 0.04045, img / 12.92, ((img + 0.055) / 1.055) ** 2.4) @ np.array([0.2126, 0.7152, 0.0722])
    out = {
        "still": str(path),
        "face_points": int(len(face)),
        "face_box_px": [int(px.min()), int(py.min()), int(px.max()), int(py.max())],
        "face_pixels": int(mask.sum()),
        "gold_pixels": int(gold.sum()),
        "mean_luminance_srgb_values": round(float(lum[gold].mean()), 4) if gold.any() else None,
        "mean_luminance_linear": round(float(lin[gold].mean()), 4) if gold.any() else None,
        "mean_rgb_srgb_255": [round(float(v) * 255, 1) for v in img[gold].mean(axis=0)] if gold.any() else None,
        "all_face_pixels_mean_luminance_srgb_values": round(float(lum[mask].mean()), 4),
    }
    print(json.dumps(out, indent=2))


if __name__ == "__main__":
    main(sys.argv[1])
