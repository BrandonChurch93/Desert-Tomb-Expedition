"""intact26.py name=still ... : candidate stills against the original still of the same camera.
Counts pixels that differ inside the head box (band foot to under the chin, by the camera record) and outside it
(crown, armour, stripes, hands, hall). No picture is written or marked."""
import sys, json, numpy as np
from PIL import Image
S = '/home/user/workspace/dte/out/work/stills/'
BOX = {'front': (300, 475, 1270, 1450), 'head': (779, 1290, 1060, 1660), 'head34': None}
def run(view, orig, cands):
    A = np.asarray(Image.open(S + orig + '.png').convert('RGB')).astype(int)
    for name, st in cands:
        B = np.asarray(Image.open(S + st + '.png').convert('RGB')).astype(int); D = np.abs(A - B).max(-1)
        b = BOX.get(view)
        if b is None:
            print('%s %s: differing pixels %d of %d, largest %d (no box for this camera)' % (view, name, (D > 0).sum(), D.size, D.max())); continue
        M = np.zeros(D.shape, bool); M[b[0]:b[1], b[2]:b[3]] = True; o = D[~M]
        print('%s %s: inside the head box (rows %d-%d, cols %d-%d) %d pixels differ, largest %d levels; outside it %d of %d differ, largest %d, over 2 levels: %d'
              % (view, name, b[0], b[1], b[2], b[3], (D[M] > 0).sum(), D[M].max(), (o > 0).sum(), o.size, o.max(), (o > 2).sum()))
if __name__ == '__main__':
    view, orig = sys.argv[1], sys.argv[2]
    run(view, orig, [a.split('=') for a in sys.argv[3:]])
