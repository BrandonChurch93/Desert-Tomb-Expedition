"""Makes what browser_check.sh needs, from one kept baked sheet: the RGBM 8-bit PNG, a 16-bit
square-root PNG of the same sheet, and the bytes each should decode to.

Run:  blender -b --factory-startup --python browser_prep.py -- <sheet.halfzip.exr>
Writes into out/work/bake/browser/ (git-ignored).
"""
import json
import os
import sys

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import common as C  # noqa: E402
import encode  # noqa: E402

src = C.script_args()[0]
d = os.path.join(C.OUT, "browser")
os.makedirs(d, exist_ok=True)
rgb = encode._read(src, "float")[..., :3].astype(np.float32)
res = encode.encode_all(rgb, os.path.join(d, "sheet"), keep=("png_rgbm8", "png_sqrt16"))
back8 = encode._read(os.path.join(d, "sheet.rgbm8.png"), "uint8", unassociated=True)
back8.tofile(os.path.join(d, "expected_rgbm8.rgba"))
back16 = encode._read(os.path.join(d, "sheet.sqrt16.png"), "uint16")
back16.astype("<u2").tofile(os.path.join(d, "expected_sqrt16.rgb16"))
h, w = rgb.shape[:2]
with open(os.path.join(d, "info.json"), "w") as f:
    json.dump({"width": w, "height": h, "range": res["range"], "power": res["png_rgbm8_power"],
               "source": os.path.basename(src)}, f)
print("PREP", d, w, h)
