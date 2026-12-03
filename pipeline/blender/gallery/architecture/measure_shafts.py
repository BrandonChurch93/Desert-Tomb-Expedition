"""The first pillars' shafts at heights, and the floor's colour: LOOK against a still at `gallery.look` (follow-up 4).

  python3 pipeline/blender/gallery/architecture/measure_shafts.py <still.png> [--out shaft_table.md]

Points of the hall set through the layout's camera by code, as in measure_patches.py (no mark is drawn on a picture).
A pillar's point lies on its drum 45 degrees round from the aisle toward the camera, clear of the torch and its flame.
Read: mean luminance (linear, Rec. 709) and mean colour (sRGB 0..255) of a small square, LOOK and the still; for each
pillar the luminance also as a share of its own value beside the flame, so that the fall of the light up and down the
shaft is compared and not one gain. In LOOK a king, dust or glare can lie over a point.
"""
import json, math, os, sys
import numpy as np
from PIL import Image
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import measure_patches_lib as M

S = math.sqrt(0.5) * 0.45
HEIGHTS = [('low shaft, over the base band', -2.15), ('beside the flame', -1.0), ('mid upper shaft', -0.45),
           ('under the capital', -0.05), ('top band', 0.5), ('painted bell', 1.25)]
PILLARS = [('left 2', -3.95 + S, -77.35 + S), ('right 2', 3.95 - S, -77.35 + S), ('left 3', -3.95 + S, -80.85 + S), ('right 3', 3.95 - S, -80.85 + S)]
# by a ray from the camera (bake_lightmaps.py, probe) the two points once named 'sand at the wall' lie behind the first
# plinths: what the patches read is each plinth's face to the camera, at about (-2.91, -3.03, -74.8)
FLOOR = [('floor slab near the camera', (0.0, -3.5, -74.5)), ('floor slab, a little left', (-0.9, -3.5, -75.5)),
         ('floor slab mid-hall', (0.0, -3.5, -81.0)), ('plinth left 1, face to the camera (until follow-up 5 named: sand at the left wall)', (-3.9, -3.4, -76.4)),
         ('sand beside plinth left 1, aisle side', (-2.35, -3.45, -75.4)), ('plinth right 1, face to the camera (until follow-up 5 named: sand at the right wall)', (3.9, -3.4, -76.4))]


def main():
    still = sys.argv[1]; out = sys.argv[sys.argv.index('--out') + 1] if '--out' in sys.argv else None
    a, la = M.read(M.look_path()); b, lb = M.read(still)
    L = ['# Shafts at heights and the floor\'s colour: LOOK against the still', '',
         '| pillar | height (y, m) | LOOK lum | still lum | LOOK / its flame height | still / its flame height | LOOK sRGB | still sRGB |', '|---|---|---|---|---|---|---|---|']
    for pn, x, z in PILLARS:
        rows = [(hn, y, M.patch(a, la, M.project((x, y, z), 16 / 9), 0.006), M.patch(b, lb, M.project((x, y, z), 16 / 9), 0.006)) for hn, y in HEIGHTS]
        f0, f1 = rows[1][2][0], rows[1][3][0]
        for hn, y, (l0, c0), (l1, c1) in rows:
            L.append(f'| {pn} | {hn} ({y:+.2f}) | {l0:.4f} | {l1:.4f} | {l0 / f0:.2f} | {l1 / f1:.2f} | {c0} | {c1} |')
    L += ['', '| floor | LOOK lum | still lum | LOOK sRGB | still sRGB | LOOK r/g, b/g | still r/g, b/g |', '|---|---|---|---|---|---|---|']
    for n, pt in FLOOR:
        (l0, c0), (l1, c1) = M.patch(a, la, M.project(pt, 16 / 9), 0.010), M.patch(b, lb, M.project(pt, 16 / 9), 0.010)
        L.append(f'| {n} | {l0:.4f} | {l1:.4f} | {c0} | {c1} | {c0[0] / max(1, c0[1]):.2f}, {c0[2] / max(1, c0[1]):.2f} | {c1[0] / max(1, c1[1]):.2f}, {c1[2] / max(1, c1[1]):.2f} |')
    text = '\n'.join(L); print(text)
    if out:
        open(out, 'w').write(text + '\n')


main()
