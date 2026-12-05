"""pass T, point 3: the foot block's underside against the plinth's top, from world/layout.json and the glb (by code, no picture).
Prints the plinth's top, the glb's lowest y, how many vertices lie within 1 mm of it, and the normals of the wall's lowest 12 mm.
usage: blockcheck.py [glb]"""
import sys, json, numpy as np
sys.path.insert(0, "/home/user/workspace/dte/out/work/king7_r16")
import glbio
g = sys.argv[1] if len(sys.argv) > 1 else "public/assets/gallery/kings/king7/king7.glb"
lay = json.load(open("world/layout.json"))
def walk(o):
    if isinstance(o, dict):
        if str(o.get("name", o.get("label", ""))).lower().startswith("plinth, right 1"):
            yield o
        for v in o.values():
            yield from walk(v)
    elif isinstance(o, list):
        for v in o:
            yield from walk(v)
top = None
for p in walk(lay):
    print("layout:", {k: p[k] for k in p if k in ("name", "label", "position", "pos", "center", "centre", "size", "y")})
    c = p.get("position") or p.get("pos") or p.get("center") or p.get("centre"); s = p.get("size")
    try:
        cy = c[1] if isinstance(c, list) else c["y"]; sy = s[1] if isinstance(s, list) else (s["y"] if isinstance(s, dict) else s)
        top = cy + sy / 2; print("plinth's top y = %.4f" % top)
    except Exception as e:
        print("could not read", e)
j, a = glbio.load(g); pr = j["meshes"][0]["primitives"][0]
P = a[pr["attributes"]["POSITION"]].astype(float); N = a[pr["attributes"]["NORMAL"]].astype(float)
lo = P[:, 1].min(); print("glb lowest y = %.4f; vertices within 1 mm of it: %d" % (lo, int((P[:, 1] < lo + 0.001).sum())))
if top is not None:
    print("gap (glb lowest y - plinth's top) = %.1f mm" % ((lo - top) * 1000))
m = (P[:, 1] < lo + 0.012)
side = m & (N[:, 1] > -0.9)
print("lowest 12 mm: vertices %d; of them not facing straight down %d; their normal y: min %.2f median %.2f max %.2f" % (int(m.sum()), int(side.sum()), N[side, 1].min(), np.median(N[side, 1]), N[side, 1].max()))
print("  share of those wall normals turned down more than 10 degrees (normal y < -0.17): %.1f %%" % (100 * (N[side, 1] < -0.17).mean()))
wall = m & (np.abs(N[:, 1]) < 0.6)
print("  the wall alone (normal y between -0.6 and 0.6) in the lowest 12 mm: %d vertices; normal y median %.2f; turned down more than 10 degrees: %.1f %%; more than 20 degrees: %.1f %%" % (int(wall.sum()), np.median(N[wall, 1]), 100 * (N[wall, 1] < -0.17).mean(), 100 * (N[wall, 1] < -0.34).mean()))
