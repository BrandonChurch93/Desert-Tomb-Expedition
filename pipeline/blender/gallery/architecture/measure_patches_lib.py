"""The camera of `gallery.look` and the reading of a square, shared by the measuring scripts (no picture is drawn on)."""
import json, math, os
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__)); REPO = os.path.abspath(os.path.join(HERE, '..', '..', '..', '..'))
CAM_P = np.array([0.047, -1.911, -70.048]); CAM_AT = np.array([-0.011, -1.001, -80.006]); VFOV = 56.35   # world/layout.json, gallery.look


def look_path():
    keys = json.load(open(os.path.join(REPO, 'config', 'showcase.json')))['keys']
    return next(os.path.join(REPO, v['file'] if isinstance(v, dict) else v) for k, v in (keys.items() if isinstance(keys, dict) else [(e.get('id') or e.get('name'), e) for e in keys]) if k == 'LOOK')


def project(pt, aspect):
    f = CAM_AT - CAM_P; f = f / np.linalg.norm(f)
    r = np.cross(f, np.array([0.0, 1.0, 0.0])); r /= np.linalg.norm(r); u = np.cross(r, f)
    d = np.array(pt) - CAM_P; z = d @ f
    t = math.tan(math.radians(VFOV) / 2)
    return 0.5 + (d @ r) / (z * t * aspect) / 2, 0.5 - (d @ u) / (z * t) / 2


def read(path):
    im = np.asarray(Image.open(path).convert('RGB')).astype(np.float32) / 255
    lin = np.where(im <= 0.04045, im / 12.92, ((im + 0.055) / 1.055) ** 2.4)
    return im, lin @ np.array([0.2126, 0.7152, 0.0722], np.float32)


def patch(im, lum, uv, frac=0.012):
    h, w = lum.shape; r = max(4, int(frac * w)); x, y = int(uv[0] * w), int(uv[1] * h)
    x0, x1, y0, y1 = max(0, x - r), min(w, x + r + 1), max(0, y - r), min(h, y + r + 1)
    return float(lum[y0:y1, x0:x1].mean()), (im[y0:y1, x0:x1].reshape(-1, 3).mean(0) * 255).round().astype(int).tolist()
