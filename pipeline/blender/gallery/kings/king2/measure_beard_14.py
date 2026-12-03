"""Follow-up 14, item 4: the beard's middle, by measure (no picture is opened to the eye, nothing is drawn).

Two runs:
  blender --background out/work/k2/king2_baked.blend --python measure_beard_14.py
      writes, for the beard's front faces (its middle: within 0.02 H of the middle line, 0.755 to 0.820 H high; its
      sides: 0.03 to 0.05 H out, the same heights) and for the gold cheeks, their places in both UV sets to
      out/work/k2/beard_uv_14.json.
  python3 measure_beard_14.py <maps still, front> <walker's view under white light> <hall face still>
      the baked albedo and the two fire sheets at those places (median sRGB, lit ridges: the upper quarter by
      lightness; the fire's mean light there); the same two boxes on the sheet T-D and on the front maps still (framed as the sheet), and the beard's box of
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
    import os, json
    ob = next(o for o in bpy.data.objects if "k2_H" in o.keys())
    H = float(ob["k2_H"]); me = ob.data
    part = me.attributes["k2_part"].data      # the build's parts: body 1, eyes 2, headdress 3, beard 4 (the baked mesh has one material)
    uv, uv2 = me.uv_layers["UVMap"].data, me.uv_layers["UVLightmap"].data
    out = {"middle": [], "sides": [], "cheeks": []}
    for p in me.polygons:
        if p.normal.y > -0.3:
            continue
        c = p.center; pid = part[p.index].value; key = None
        if pid == 4 and 0.755 * H < c.z < 0.820 * H:
            key = "middle" if abs(c.x) < 0.02 * H else ("sides" if 0.03 * H < abs(c.x) < 0.05 * H else None)
        elif pid == 1 and 0.862 * H < c.z < 0.890 * H and 0.02 * H < abs(c.x) < 0.045 * H:
            key = "cheeks"      # the gold cheeks, for the light's share beside the beard
        if key is None:
            continue
        n = len(p.loop_indices)
        out[key].append([sum(uv[li].uv[0] for li in p.loop_indices) / n, sum(uv[li].uv[1] for li in p.loop_indices) / n,
                         sum(uv2[li].uv[0] for li in p.loop_indices) / n, sum(uv2[li].uv[1] for li in p.loop_indices) / n])
    here = os.path.dirname(os.path.abspath(__file__))
    dst = os.path.normpath(os.path.join(here, "../../../../../out/work/k2/beard_uv_14.json"))
    json.dump(out, open(dst, "w"))
    print("K2 beard: the faces' places in both UV sets written to", dst, {k: len(v) for k, v in out.items()})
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
    A = "public/assets/gallery/kings/king2/"
    uvs = json.load(open("out/work/k2/beard_uv_14.json"))
    alb = np.asarray(Image.open(A + "king2_albedo.png").convert("RGB"))
    fires = []
    for nm in ("right2", "right3"):
        f = np.asarray(Image.open(A + "king2_fire_%s.png" % nm).convert("RGBA")).astype(float) / 255.0
        fires.append(f[..., :3] * (f[..., 3:4] ** 4) * float(json.load(open(A + "king2_fire_%s.json" % nm))["range"]))   # RGBM, power 4, as the loader reads it
    for k in ("middle", "sides", "cheeks"):
        q = np.array(uvs[k]); n = alb.shape[0]
        px = alb[np.clip(((1 - q[:, 1]) * n).astype(int), 0, n - 1), np.clip((q[:, 0] * n).astype(int), 0, n - 1)]
        m, r = stats(px)
        lum = []
        for f in fires:
            n2 = f.shape[0]
            v = f[np.clip(((1 - q[:, 3]) * n2).astype(int), 0, n2 - 1), np.clip((q[:, 2] * n2).astype(int), 0, n2 - 1)]
            lum.append(v.mean(axis=0))
        tot = lum[0] + lum[1]
        print("K2 %s (%d faces): albedo median sRGB %s, lit ridges %s; fire sheets right 2 + right 3, mean linear RGB %s"
              % (k, len(q), m, r, [round(float(x), 4) for x in tot]))
    for nm, path in (("the walker's view under white light", sys.argv[2]), ("the walker's view in the hall", sys.argv[3])):
        a = np.asarray(Image.open(path).convert("RGB"))
        if a.shape[1] != 2720:
            a = np.asarray(Image.open(path).convert("RGB").resize((2720, 1530)))
        box = a[720:920, 1200:1460]
        mid = box[:, 90:170]
        print("K2 beard in %s: box median %s, ridges %s; its middle third median %s, ridges %s" % ((nm,) + stats(box) + stats(mid)))
