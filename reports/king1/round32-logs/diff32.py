"""diff32.py <cam: eye|front|pass:<frame>> <glb for the masks> <untreated png> <treated png>: where two stills of the same camera differ, by code (nothing drawn).
Hidden masks from the model's own triangles through the still's camera (fistlum29): each fist's own pieces; the forearm skin next to each wrist.
Printed: inside each fist the L* spread before and after, the mean change, the share of its pixels more than 3 and 8 L* darker or lighter;
in the wrists and in the rest of the frame (fists widened by 4 px left out) the mean and largest change and the share of pixels changed by more than 1 L*."""
import sys, json, numpy as np
from PIL import Image
from scipy.ndimage import binary_dilation
sys.dont_write_bytecode = True
sys.path.insert(0, '/home/user/workspace/dte/out/work/king1')
import fist30, fistlum29
_c = fistlum29.cam_of
def _cam(c):
    if c.startswith('pass:'): return [0.0, -1.85, -74.0 - 1.3 * 5 / 60 * int(c.split(':')[1])], [-3.55, -1.0, -75.4], 61.84   # walk32.mjs --z0 -74.0 --y -1.85
    return _c(c)
fistlum29.cam_of = _cam
from fistdist29 import lab
cam, glb, p0, p1 = sys.argv[1:5]
A0 = np.asarray(Image.open(p0).convert('RGB')).astype(np.float64); A1 = np.asarray(Image.open(p1).convert('RGB')).astype(np.float64); H, W = A0.shape[:2]
M = fistlum29.labels(glb, cam, W, H); L0 = lab(A0)[0]; L1 = lab(A1)[0]; D = L1 - L0; out = {'untreated': p0.split('/')[-1], 'treated': p1.split('/')[-1], 'frame': [W, H]}
for nm, m in (('fist z+', M[1]), ('fist z-', M[2])):
    if m.sum() < 20: out[nm] = None; continue
    q0, q1 = np.percentile(L0[m], [10, 50, 90]), np.percentile(L1[m], [10, 50, 90])
    out[nm] = {'px': int(m.sum()), 'L10_50_90_untreated': [round(float(x), 1) for x in q0], 'L10_50_90_treated': [round(float(x), 1) for x in q1], 'mean_change_L': round(float(D[m].mean()), 2),
               'pct_darker_by_3': round(100 * float((D[m] < -3).mean()), 1), 'pct_darker_by_8': round(100 * float((D[m] < -8).mean()), 1), 'pct_lighter_by_3': round(100 * float((D[m] > 3).mean()), 1),
               'pct_under_L25_untreated_treated': [round(100 * float((L0[m] < 25).mean()), 1), round(100 * float((L1[m] < 25).mean()), 1)]}
for nm, m in (('wrist z+', M[3]), ('wrist z-', M[4])):
    out[nm] = {'px': int(m.sum()), 'mean_abs_change_L': round(float(np.abs(D[m]).mean()), 3), 'max_abs_change_L': round(float(np.abs(D[m]).max()), 2), 'pct_changed_over_1': round(100 * float((np.abs(D[m]) > 1).mean()), 2)} if m.sum() else None
rest = ~binary_dilation(M[1] | M[2], iterations=4)
out['rest of frame'] = {'px': int(rest.sum()), 'mean_abs_change_L': round(float(np.abs(D[rest]).mean()), 4), 'max_abs_change_L': round(float(np.abs(D[rest]).max()), 2), 'pct_changed_over_1': round(100 * float((np.abs(D[rest]) > 1).mean()), 3),
                       'pixels_changed_over_3': int((np.abs(D[rest]) > 3).sum())}
print(json.dumps(out, indent=1))
