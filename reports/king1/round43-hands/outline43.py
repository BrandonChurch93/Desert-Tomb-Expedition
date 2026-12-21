#!/usr/bin/env python3
"""outline43.py (King 1, round 43): how far the figure's outline moves between the installed model and a trial copy, from each standing eye.
Numbers only: nothing is drawn, opened or saved as a picture.

  python3 outline43.py <installed model.glb> <trial copy.glb> <rodgrip43.json> <out.json>

For each eye the nearest surface along each sight line of a window round the fists is found for both models (the judged still's scale, 70 degrees
over 2720 px). A pixel of the outline "changes" when it is covered in one model and open in the other. For each changed pixel the distance to the
installed model's own outline is taken (in pixels of the still, and in millimetres at the fists' distance); the largest and the median are given,
apart for pixels newly covered (the figure grows there) and pixels newly open (a moved face left them and nothing lies behind: the figure shrinks or
a see-through place widens there; these can lie far inside the installed outline).
"""
import sys, os, json, math, numpy as np
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib43 import load, raster
from scipy.ndimage import distance_transform_edt

a_path, b_path, grip_path, out_json = sys.argv[1:5]
sa, na, pa = load(a_path); sb, nb, pb = load(b_path); G = json.load(open(grip_path)); assert G['model']['sha256'] == sa
V0 = []; V1 = []; tid = []
for p, q in zip(pa, pb):
    assert (p['I'] == q['I']).all(); t0 = p['P'][p['I']]; t1 = q['P'][q['I']]; V0.append(t0); V1.append(t1)
    tid.append(np.where(np.abs(t0 - t1).max((1, 2)) > 0, 2, 1).astype(np.int8))          # 2: a face with a moved corner
V0 = np.concatenate(V0); V1 = np.concatenate(V1); tid = np.concatenate(tid)
centre = np.mean([v['lowerEnd'] for v in G['rods'].values()], axis=0) + np.array([0, 0.03, 0])
keep = np.linalg.norm(V0.mean(1) - centre, axis=1) < 0.9; V0 = V0[keep]; V1 = V1[keep]; tid = tid[keep]
fp = (G['scene']['stillWidthPx'] / 2) / math.tan(math.radians(G['scene']['captureFovDegreesHorizontal'] / 2)); rows = {}
for en, eye in G['scene']['eyes'].items():
    eye = np.array(eye, float); dist = float(np.linalg.norm(centre - eye)); half = int(0.45 / dist * fp) + 4; mm_per_px = dist / fp * 1000
    d0, n0 = raster(V0, tid, eye, centre, fp, half); d1, n1 = raster(V1, tid, eye, centre, fp, half)
    c0 = n0 > 0; c1 = n1 > 0; gained = c1 & ~c0; lost = c0 & ~c1
    to_cover = distance_transform_edt(~c0); to_open = distance_transform_edt(c0)          # px to the installed figure, px to the installed open ground
    row = dict(distanceToTheFistsM=round(dist, 3), pxPerMmAtTheFists=round(1 / mm_per_px, 3), windowPx=2 * half + 1, figurePixelsInstalled=int(c0.sum()),
               pixelsNewlyCovered=int(gained.sum()), pixelsNewlyOpen=int(lost.sum()),
               newlyCoveredByAMovedFace=int((n1[gained] == 2).sum()), newlyOpenWhereAMovedFaceWas=int((n0[lost] == 2).sum()))
    for key, mask, dt in (('newlyCovered', gained, to_cover), ('newlyOpen', lost, to_open)):
        if not mask.any(): continue
        sh = dt[mask]; ys, xs = np.nonzero(mask)
        row[key] = dict(fromTheInstalledOutlinePx=dict(largest=round(float(sh.max()), 1), median=round(float(np.median(sh)), 1)),
                        fromTheInstalledOutlineMmAtTheFists=dict(largest=round(float(sh.max()) * mm_per_px, 1), median=round(float(np.median(sh)) * mm_per_px, 1)),
                        boxPx=[int(xs.max() - xs.min() + 1), int(ys.max() - ys.min() + 1)], boxCentreFromWindowCentrePx=[round(float(xs.mean() - half), 1), round(float(ys.mean() - half), 1)],
                        pixelsOver2PxFromTheInstalledOutline=int((sh > 2).sum()))
    rows[en] = row; print(en[:40], row, flush=True)
res = dict(what="King 1, round 43: how far the figure's outline moves between the installed model and a trial copy, from each standing eye. Pixels of the judged still; millimetres at the fists. Nothing drawn.",
           installed=dict(sha256=sa, bytes=na), trialCopy=dict(sha256=sb, bytes=nb), eyes=rows)
json.dump(res, open(out_json, 'w'), indent=1); print('written', os.path.basename(out_json))
