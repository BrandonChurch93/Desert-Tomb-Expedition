"""Follow-up 14, item 4: the beard's middle, by measure (no picture is opened to the eye, nothing is drawn).

Two runs:
  blender --background out/work/k2/king2_baked.blend --python measure_beard_14.py
      samples the baked albedo (public/assets/gallery/kings/king2/king2_albedo.png) at the UVs of the beard's
      front faces: its middle (within 0.02 H of the middle line, 0.755 to 0.820 H high) and its sides (0.03 to
      0.05 H out, the same heights); prints the median sRGB of each and of its lit ridges (upper quarter by lightness).
  python3 measure_beard_14.py <maps still, front> <walker's view under white light> <hall face still>
      the same two boxes on the sheet T-D and on the front maps still (framed as the sheet), and the beard's box of
      the walker's view (as measure_hall_11.py has it) under Blender's white light and in the hall.
"""
import sys

def stats(px):
    import numpy as np
    a = np.asarray(px, dtype=float).reshape(-1, 3)
    l = a.sum(1)
    q = a[l >= np.quantile(l, 0.75)]
    return [int(x) for x in np.median(a, axis=0)], [int(x) for x in np.median(q, axis=0)]

try:
    import bpy
except ImportError:
    bpy = None

if bpy is not None:
    import os
    import numpy as np
    ob = next(o for o in bpy.data.objects if "k2_H" in o.keys())
    H = float(ob["k2_H"]); me = ob.data
    here = os.path.dirname(os.path.abspath(__file__))
    img = bpy.data.images.load(os.path.normpath(os.path.join(here, "../../../../../public/assets/gallery/kings/king2/king2_albedo.png")))
    w, h = img.size
    px = np.array(img.pixels[:], dtype=np.float32).reshape(h, w, 4)[..., :3]
    px = px * 255.0      # a picture of 8 bits: Blender hands its values as the file has them
    uv = me.uv_layers["UVMap"].data
    part = me.attributes["k2_part"].data      # the build's parts: body 1, eyes 2, headdress 3, beard 4 (the baked mesh has one material)
    out = {"middle": [], "sides": []}
    for p in me.polygons:
        if part[p.index].value != 4 or p.normal.y > -0.3:
            continue
        c = p.center
        if not (0.755 * H < c.z < 0.820 * H):
            continue
        key = "middle" if abs(c.x) < 0.02 * H else ("sides" if 0.03 * H < abs(c.x) < 0.05 * H else None)
        if key is None:
            continue
        us = [uv[li].uv for li in p.loop_indices]
        u, v = sum(q[0] for q in us) / len(us), sum(q[1] for q in us) / len(us)
        out[key].append(px[min(h - 1, int(v * h)), min(w - 1, int(u * w))])
    for k, v in out.items():
        m, r = stats(v)
        print("K2 beard albedo, %s: %d faces, median sRGB %s, lit ridges %s" % (k, len(v), m, r))
else:
    import json
    import numpy as np
    from PIL import Image
    Hpx, CX, SOLE = 1164, 1062, 1365
    cfg = json.load(open("config/showcase.json"))
    sheet = cfg["keys"]["T-D"]["file"]
    def boxes(path):
        a = np.asarray(Image.open(path).convert("RGB"))
        y0, y1 = int(SOLE - 0.820 * Hpx), int(SOLE - 0.755 * Hpx)
        mid = a[y0:y1, CX - int(0.02 * Hpx):CX + int(0.02 * Hpx)]
        side = np.concatenate([a[y0:y1, CX - int(0.05 * Hpx):CX - int(0.03 * Hpx)].reshape(-1, 3), a[y0:y1, CX + int(0.03 * Hpx):CX + int(0.05 * Hpx)].reshape(-1, 3)])
        return stats(mid), stats(side)
    for nm, path in (("the sheet", sheet), ("the maps still (front, white light)", sys.argv[1])):
        (m, mr), (s, sr) = boxes(path)
        print("K2 beard on %s: middle median %s, ridges %s; sides median %s, ridges %s" % (nm, m, mr, s, sr))
    for nm, path in (("the walker's view under white light", sys.argv[2]), ("the walker's view in the hall", sys.argv[3])):
        a = np.asarray(Image.open(path).convert("RGB"))
        if a.shape[1] != 2720:
            a = np.asarray(Image.open(path).convert("RGB").resize((2720, 1530)))
        box = a[720:920, 1200:1460]
        mid = box[:, 90:170]
        print("K2 beard in %s: box median %s, ridges %s; its middle third median %s, ridges %s" % ((nm,) + stats(box) + stats(mid)))
