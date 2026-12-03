"""King 3: the face measured on the mesh by code, against the sheet's rows (sheet_table.json, face_check.json).

Rays run from the front (-y) onto the form. On the middle line the profile gives the brow's ridge (the foremost point above
the eyes), the nose's tip, the nose's lower edge (the deepest point between tip and upper lip), the mouth's line (the deepest
point between the lips) and the chin's boss. Rows across give the eyes' openings (the EYES part as seen), the nose's width
at its wings, the mouth's width (the crease between the lips) and the face's width between the cheek pieces.

Run:  blender -b out/work/king3/king3_form.blend --python pipeline/blender/gallery/kings/king3/measure_face_mesh.py
Writes face_mesh.json beside this file. No picture is opened and none is drawn on.
"""
import json
import os

import bpy
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

HERE = os.path.dirname(os.path.abspath(__file__))
H = 3.5
BODY, HELMET, EYES = 0, 4, 8
S = json.load(open(os.path.join(HERE, "sheet_table.json")))
FC = json.load(open(os.path.join(HERE, "face_check.json"))).get("sheet", {}) if os.path.exists(os.path.join(HERE, "face_check.json")) else {}
ob = next(o for o in bpy.data.objects if o.type == "MESH" and o.name.startswith("king3"))
me = ob.data
part = [d.value for d in me.attributes["part"].data]
bvh = BVHTree.FromPolygons([v.co.copy() for v in me.vertices], [tuple(p.vertices) for p in me.polygons])


def hit(x, z):
    loc, nor, fi, d = bvh.ray_cast(Vector((x * H, -2.0, z * H)), Vector((0, 1, 0)))
    return (None, None) if loc is None else (loc.y / H, part[fi])


STEP = 0.0005
zs = np.arange(0.715, 0.835, STEP)
prof = np.array([hit(0.0, z)[0] for z in zs])
eyes_z = S["eyes_y"]
i_eye = int(np.argmin(abs(zs - eyes_z)))
i_tip = int(np.argmin(np.where(zs < eyes_z, prof, 9)))                 # the nose's tip: foremost below the eyes
lo = int(np.argmin(abs(zs - (zs[i_tip] - 0.030))))
below = prof[lo:i_tip]
# going down from the tip: the first deepest point is the nose's lower edge, then the upper lip stands out, then the mouth's line
d = np.diff(prof[:i_tip + 1])
turn = [i for i in range(1, len(d)) if (d[i - 1] > 0) != (d[i] > 0)]       # the profile's turning points, from the chin up
tp = [(round(float(zs[i]), 4), round(float(prof[i]), 4), "back" if d[i - 1] > 0 else "fore") for i in turn]
backs = [t for t in tp if t[2] == "back" and t[0] < zs[i_tip]]
fores = [t for t in tp if t[2] == "fore" and t[0] < zs[i_tip]]
nose_bottom = backs[-1] if backs else None
mouth = backs[-2] if len(backs) > 1 else None
skin = np.array([hit(0.0, z)[1] == BODY for z in zs])
brow_i = i_eye + int(np.argmin(np.where(skin[i_eye:], prof[i_eye:], 9)))       # the skin's foremost point above the eyes, below the helmet's edge
out = {"profile_turning_points(z, y, kind) from the chin up": tp,
       "nose_tip_y": round(float(zs[i_tip]), 4), "nose_tip_out(before the eyes' balls' front)": None,
       "nose_bottom_y": nose_bottom[0] if nose_bottom else None, "mouth_y": mouth[0] if mouth else None,
       "brow_ridge_y(middle line)": round(float(zs[brow_i]), 4)}
if nose_bottom and mouth:
    out["nose_to_mouth"] = round(nose_bottom[0] - mouth[0], 4)
    lips = [t for t in fores if t[0] < mouth[0]]
    out["lower_lip_y"] = lips[-1][0] if lips else None
    chin = [t for t in fores if t[0] < mouth[0] - 0.006]
    out["chin_boss_y"] = chin[-1][0] if chin else None

xs = np.arange(-0.075, 0.0751, STEP)
# the eyes: the EYES part as the front sees it
eye_rows = {}
for z in np.arange(eyes_z - 0.012, eyes_z + 0.0121, STEP):
    for x in xs:
        y, p = hit(x, z)
        if p == EYES:
            eye_rows.setdefault("right" if x > 0 else "left", []).append((x, z))
for side, pts in eye_rows.items():
    a = np.array(pts)
    out["eye_w(viewer_%s)" % side] = round(float(a[:, 0].max() - a[:, 0].min() + STEP), 4)
    out["eye_h(viewer_%s)" % side] = round(float(a[:, 1].max() - a[:, 1].min() + STEP), 4)
    out["eye_middle_x(viewer_%s)" % side] = round(float(0.5 * (a[:, 0].max() + a[:, 0].min())), 4)
    out["eye_y(viewer_%s)" % side] = round(float(0.5 * (a[:, 1].max() + a[:, 1].min())), 4)
if len(eye_rows) == 2:
    out["eyes_apart(middle to middle)"] = round(out["eye_middle_x(viewer_right)"] - out["eye_middle_x(viewer_left)"], 4)


def row(z):
    return np.array([hit(x, z)[0] if hit(x, z)[1] == BODY else np.nan for x in xs])


# the nose's width at its wings: just above its lower edge, where the surface stands before the cheeks' line
if nose_bottom:
    r = row(nose_bottom[0] + 0.004)
    base = np.nanmedian(r[(abs(xs) > 0.022) & (abs(xs) < 0.032)])
    w = xs[np.where(r < base - 0.0025)[0]]
    out["nose_w(wings)"] = round(float(w.max() - w.min() + STEP), 4) if len(w) else None
    out["nose_out(tip before the cheeks beside it)"] = round(float(base - prof[i_tip]), 4)
# the mouth's width: where the mouth's row lies deeper than the lips above and below it
if mouth:
    r0, ra, rb = row(mouth[0]), row(mouth[0] + 0.0035), row(mouth[0] - 0.0035)
    crease = (r0 - np.minimum(ra, rb)) > 0.0006
    w = xs[np.where(crease)[0]]
    w = w[abs(w) < 0.045]
    out["mouth_w(crease)"] = round(float(w.max() - w.min() + STEP), 4) if len(w) else None
    # the corners against the middle: below zero is a mouth turned down
    def crease_z(x):
        col = np.array([hit(x, z)[0] for z in np.arange(mouth[0] - 0.008, mouth[0] + 0.0081, STEP)])
        return float(np.arange(mouth[0] - 0.008, mouth[0] + 0.0081, STEP)[int(np.nanargmax(col))])
    if len(w):
        out["mouth_corner_drop(corner's row less the middle's)"] = round(crease_z(0.8 * w.max()) - mouth[0], 4)
# Round 19: the mouth's breadth along its own line. The reading above takes one level row, so it ends early on a mouth whose
# corners turn down (0.0325 in round 18) and runs on over the folds beside a level mouth (0.0765 in round 19). Here the slot
# between the lips is followed outward from the middle, step by step (its row may move 0.001 H a step), and ends where the
# slot no longer lies 0.0004 H deeper than BOTH the lip 0.003 H above it and the lip 0.003 H below it.
if mouth:
    def slot_end(sign):
        zc, x, last = mouth[0], 0.0, 0.0
        while abs(x) < 0.06:
            x += sign * STEP
            cand = np.arange(zc - 0.001, zc + 0.00101, STEP)
            col = np.array([hit(x, z)[0] if hit(x, z)[0] is not None else -9 for z in cand])
            zc = float(cand[int(np.argmax(col))])
            yc, ya, yb = hit(x, zc)[0], hit(x, zc + 0.003)[0], hit(x, zc - 0.003)[0]
            if yc is None or ya is None or yb is None or yc - max(ya, yb) < 0.0004:
                break
            last = x
        return last, zc
    (xl, zl), (xr, zr) = slot_end(-1.0), slot_end(1.0)
    out["mouth_w(along the lips' slot)"] = round(float(xr - xl + STEP), 4)
    out["mouth_slot_ends_row_less_the_middle's(viewer left, right)"] = [round(zl - mouth[0], 4), round(zr - mouth[0], 4)]
# the face between the cheek pieces
for label, z in (("under the eyes, 0.790 H", 0.790), ("at the nose's lower edge, 0.768 H", 0.768), ("at the mouth, 0.753 H", 0.753),
                 ("at the jowls, 0.740 H", 0.740), ("above the chin, 0.732 H", 0.732)):
    xw = np.arange(-0.09, 0.0901, STEP)
    k = [x for x in xw if hit(x, z)[1] == BODY]
    # the skin's run that holds the middle line
    k = np.array(k)
    out["face_w(%s)" % label] = round(float(k.max() - k.min() + STEP), 4) if len(k) else None

sheet = {"nose_bottom_y": S.get("nose_bottom_y"), "mouth_y": S.get("mouth_y"), "nose_to_mouth": round(S["nose_bottom_y"] - S["mouth_y"], 4),
         "brow_ridge_y(middle line)": S.get("brow_ridge_y(bright row between helmet edge and eyes)"), "chin_boss_y": FC.get("chin_boss_y(brightest below the mouth)")}
for k in list(out):
    if k.startswith("face_w") and k in FC:
        sheet[k] = FC[k]
json.dump({"sheet": sheet, "mesh": out}, open(os.path.join(HERE, "face_mesh.json"), "w"), indent=1)
print("| row | sheet | mesh | diff |")
for k, v in out.items():
    if isinstance(v, list):
        continue
    s = sheet.get(k)
    print("| %s | %s | %s | %s |" % (k, "-" if s is None else s, v, "" if s is None or v is None else "%+.4f" % (v - s)))
print("turning points:", tp)
