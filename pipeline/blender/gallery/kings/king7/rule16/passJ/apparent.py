"""Head height, neck length and shoulder breadth as each view shows them (shares of the figure's height in that view), by code:
points of the mesh at T-E's own heights (chin 0.8025 H, cap's crown, shoulder line) carried through each camera. No picture.
usage: apparent.py <verts.npz> ..."""
import sys, numpy as np
for a in sys.argv[1:]:
    d = np.load(a); v = d['v'].astype(float); z0 = v[:, 2].min(); H = v[:, 2].max() - z0; hh = (v[:, 2] - z0) / H
    low = v[hh < 0.3]; cx, cy = np.median(low[:, 0]), np.median(low[:, 1])
    front = -1.0  # the figure faces -x
    def frontmost(h, half=0.012, tol=0.003):
        s = v[(np.abs(hh - h) < tol) & (np.abs(v[:, 1] - cy) < half * H)]; return s[np.argmin(s[:, 0])]
    def side(h, sgn, tol=0.004, centre=None):
        s = v[np.abs(hh - h) < tol]
        if centre is not None: s = s[np.abs(s[:, 1] - cy) < centre * H]
        return s[np.argmax(sgn * (s[:, 1] - cy))]
    chin = frontmost(0.8025); crown = v[(hh > 0.945) & (hh < 0.955)]; crown = crown[np.argmin(np.abs(crown[:, 1] - cy) + np.abs(crown[:, 0] - np.median(crown[:, 0])))]
    sole = np.array([cx, cy, z0]); top = v[np.argmax(v[:, 2])]
    shl, shr = side(0.755, -1), side(0.755, +1); nl, nr = side(0.80, -1, centre=0.06), side(0.80, +1, centre=0.06)
    neckbase = frontmost(0.768, half=0.02)
    views = {"T-E's frame": ((cx - 14.0, cy, z0 + H * (1350 - 765) / 1210.0), (cx, cy, z0 + H * (1350 - 765) / 1210.0)),
             'close view': ((-0.90, 74.50, -1.75), (3.65, 75.40, -0.95)), 'look view': ((0.047, 70.048, -1.911), (-0.011, 80.006, -1.001))}
    print(a.split('/')[-1])
    for name, (loc, tgt) in views.items():
        loc, tgt = np.array(loc, float), np.array(tgt, float); fw = tgt - loc; fw /= np.linalg.norm(fw); rt = np.cross(fw, [0, 0, 1.0]); rt /= np.linalg.norm(rt); up = np.cross(rt, fw)
        def pr(p): q = p - loc; return np.array([q @ rt, q @ up]) / (q @ fw)
        hp = pr(top)[1] - pr(sole)[1]
        print('   %-12s head (chin to the cap\'s crown) %.4f ; neck (chin to the collar\'s front at 0.768 H) %.4f ; shoulders at 0.755 H across %.4f ; neck at 0.80 H across %.4f ; eye to his middle %.2f m, eye %.2f m over the soles'
              % (name, (pr(crown)[1] - pr(chin)[1]) / hp, (pr(chin)[1] - pr(neckbase)[1]) / hp, abs(pr(shr)[0] - pr(shl)[0]) / hp, abs(pr(nr)[0] - pr(nl)[0]) / hp, np.linalg.norm(loc - np.array([cx, cy, z0 + 0.5 * H])), loc[2] - z0))
