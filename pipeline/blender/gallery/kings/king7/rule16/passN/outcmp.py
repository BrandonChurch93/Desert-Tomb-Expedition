"""pass N: the whole outline, T-E's (sheet_measure.json, outline_frac_H: row, left, right off the axis) beside ours (mesh's
triangles cut by a level plane, rows.py of pass M), as shares of the height. argv: npz [step]"""
import sys, json, numpy as np
sys.path.insert(0, '/home/user/workspace/dte/out/work/king7_M')
npz = sys.argv[1]; step = float(sys.argv[2]) if len(sys.argv) > 2 else 0.02
sys.argv = ['x', npz]
import rows as R
S = json.load(open('/home/user/workspace/dte/out/work/king7_r16/pipe/pipeline/blender/gallery/kings/king7/sheet_measure.json'))
O = {round(r, 3): (l, rr) for r, l, rr in S['outline_frac_H']}
H = 3.5
print('row    T-E left right width | ours left right width | ours - T-E')
r = 0.98
while r > 0.004:
    k = round(r, 3)
    if k in O:
        l, rr = O[k]; x, y = R.cut(r); a, b = (y.min() - 75.4) / H, (y.max() - 75.4) / H
        # ours' lateral sign: the higher blade tip lies at -0.1235 in the mesh, at +0.1235 on the sheet: mirrored
        ol, orr = -b, -a
        print('%.3f  %+.4f %+.4f %.4f | %+.4f %+.4f %.4f | %+.4f' % (r, l, rr, rr - l, ol, orr, orr - ol, (orr - ol) - (rr - l)))
    r -= step
