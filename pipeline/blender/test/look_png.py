"""Turns one baked sheet into an ordinary 8-bit PNG for a look. No marks are drawn on it.

Run:  blender -b --factory-startup --python look_png.py -- <sheet.exr> <out.png> [white_percentile]
The sheet is scaled so the given percentile of its lit points is white, then given the sRGB curve.
"""
import os
import sys

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import common as C  # noqa: E402
import encode  # noqa: E402

args = C.script_args()
src, dst = args[0], args[1]
pct = float(args[2]) if len(args) > 2 else 99.0
rgb = encode._read(src, "float")[..., :3].astype(np.float64)
lit = rgb.max(axis=2)
white = np.percentile(lit[lit > 0], pct)
x = np.clip(rgb / white, 0.0, 1.0)
srgb = np.where(x <= 0.0031308, x * 12.92, 1.055 * np.power(x, 1 / 2.4) - 0.055)
encode._write(dst, np.rint(srgb * 255).astype(np.uint8), "uint8", {"png:compressionLevel": 9})
print("LOOK", dst, os.path.getsize(dst), "white =", white)
