"""sil31.py <glb> ...: each fist's outline and gaps as a walker's eye gets them, measured from the scene by code (no picture is written or marked).

For each eye (the walk still's eye, four eyes of the passing view at walking height, the close and the front still's) the whole model is drawn by depth
into a window about each fist at 8 cells to a pixel of a 1360 x 765 frame (the walk still and the pass frames are that size; the close and front stills are 2720 x 1530, so
in their own pixels the areas are four times the px printed here), through the stills' own lenses, every cell keeping the nearest piece. Printed per hand:
  px      the fist's seen area in pixels of a 1360 x 765 frame (all eight pieces), and its width and height in those pixels
  solid   seen area over the area of its convex outline (1 = a plain lump; lower = an outline with steps and notches)
  holes   cells inside the fist's outline where something farther shows through (a gap between its pieces), in those pixels
  share   which part of the seen fist is the back, the four fingers (first to little), the thumb, the palm block, the wrist block (per cent)
  fingers how many fingers show more than 2 % of the fist each
  rod     of the rod's own cells in the fist's window: seen, hidden behind a finger, behind the thumb, behind the back/palm/wrist blocks (per cent)
"""
import sys, numpy as np
from scipy.ndimage import binary_fill_holes
from scipy.spatial import ConvexHull
sys.dont_write_bytecode = True
sys.path.insert(0, '/home/user/workspace/dte/pipeline/kings/king1')
from k1lib import load_glb, weld, components
from fistgold_king1 import fist_pieces
L = np.array([-3.55, -1.0, -75.40]); Pp = np.array([0, -1.85, -71.277]); dx, dz = Pp[0] - L[0], Pp[2] - L[2]; dl = np.hypot(dx, dz); SS = 8
EYES = [('walk still', Pp, L, 61.84)] + [('pass frame %02d' % i, np.array([0, -1.85, -74.0 - 1.3 * 5 / 60 * i]), L, 61.84) for i in (0, 6, 12, 17)] + \
       [('close still', np.array([L[0] + 1.5 * dx / dl, -1.85, L[2] + 1.5 * dz / dl]), L, 61.84), ('front still', np.array([1.50, -1.035, -75.40]), np.array([-3.85, -1.035, -75.40]), 42.3)]
NAMES = ['index', 'middle', 'ring', 'little', 'thumb', 'wrist block', 'back block', 'palm block']


def draw(P, F, code, eye, look, fov, win):
    fw = look - eye; fw /= np.linalg.norm(fw); rt = np.cross(fw, [0, 1, 0]); rt /= np.linalg.norm(rt); up = np.cross(rt, fw); f = (765 / 2) / np.tan(np.radians(fov) / 2) * SS
    Q = P - eye; z = Q @ fw; sx = f * (Q @ rt) / np.maximum(z, 1e-6); sy = -f * (Q @ up) / np.maximum(z, 1e-6)
    x0, y0, x1, y1 = win(sx, sy); Wd, Ht = int(np.ceil(x1 - x0)), int(np.ceil(y1 - y0)); Z = np.full((Ht, Wd), np.inf); C = np.full((Ht, Wd), -1, np.int32)
    tx, ty, tz = sx[F] - x0, sy[F] - y0, z[F]; ok = (tz > 0.1).all(1) & (tx.max(1) >= 0) & (tx.min(1) < Wd) & (ty.max(1) >= 0) & (ty.min(1) < Ht)
    for (ax, bx, cx), (ay, by, cy), (az, bz, cz), cd in zip(tx[ok], ty[ok], tz[ok], code[ok]):
        u0, u1, v0, v1 = max(int(np.floor(min(ax, bx, cx))), 0), min(int(np.ceil(max(ax, bx, cx))) + 1, Wd), max(int(np.floor(min(ay, by, cy))), 0), min(int(np.ceil(max(ay, by, cy))) + 1, Ht)
        if u1 <= u0 or v1 <= v0: continue
        den = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy)
        if abs(den) < 1e-12: continue
        X, Y = np.meshgrid(np.arange(u0, u1) + 0.5, np.arange(v0, v1) + 0.5); w0 = ((by - cy) * (X - cx) + (cx - bx) * (Y - cy)) / den; w1 = ((cy - ay) * (X - cx) + (ax - cx) * (Y - cy)) / den; w2 = 1 - w0 - w1
        m = (w0 >= 0) & (w1 >= 0) & (w2 >= 0)
        if not m.any(): continue
        zz = 1.0 / (w0 / az + w1 / bz + w2 / cz); sub = Z[v0:v1, u0:u1]; cs = C[v0:v1, u0:u1]; m &= zz < sub; sub[m] = zz[m]; cs[m] = cd
    return Z, C


def main():
    for g in sys.argv[1:]:
        j, prims = load_glb(g); d = prims[0]; P0, I0 = d['POSITION'].astype(np.float64), d['I']
        first, wid = weld(P0); nw = int(wid.max()) + 1; lab = components(wid[I0], nw)[wid]; labs, cnt = np.unique(lab, return_counts=True); cen = {l: P0[lab == l].mean(0) for l in labs}; size = dict(zip(labs.tolist(), cnt.tolist()))
        pcode = np.full(len(P0), 0, np.int32); hands = {}
        for sgn in (1, -1):
            mid, a, core, root, rodl = fist_pieces(P0, lab, labs, cnt, cen, sgn)
            fing = sorted([l for l in core if size[int(l)] == 504], key=lambda l: -float((cen[l] - mid) @ a)); thumb = [l for l in core if size[int(l)] == 392][0]
            blocks = sorted([l for l in core if size[int(l)] == 260], key=lambda l: int(np.nonzero(lab == l)[0][0])); base = 10 if sgn > 0 else 30
            for k, l in enumerate(fing + [thumb] + blocks): pcode[lab == l] = base + k
            pcode[lab == rodl] = base + 9; hands[sgn] = (base, np.concatenate([np.nonzero(lab == l)[0] for l in core]))
        Ps, Fs, Cs, off = [P0], [I0], [pcode[I0[:, 0]]], len(P0)
        for q in prims[1:]:
            Ps.append(q['POSITION'].astype(np.float64)); Fs.append(q['I'] + off); Cs.append(np.zeros(len(q['I']), np.int32)); off += len(q['POSITION'])
        P, F, code = np.concatenate(Ps), np.concatenate(Fs), np.concatenate(Cs); print('==', g)
        for nm, eye, look, fov in EYES:
            for sgn in (1, -1):
                base, pts = hands[sgn]
                def win(sx, sy, pts=pts):
                    a0, a1, b0, b1 = sx[pts].min(), sx[pts].max(), sy[pts].min(), sy[pts].max(); p = 0.12 * max(a1 - a0, b1 - b0); return a0 - p, b0 - p, a1 + p, b1 + p
                Z, C = draw(P, F, code, eye, look, fov, win); fist = (C >= base) & (C <= base + 7); n = int(fist.sum()); px = SS * SS
                if n < 50: print('  %-13s hand %s: not seen' % (nm, 'z+' if sgn > 0 else 'z-')); continue
                ys, xs = np.nonzero(fist); hull = ConvexHull(np.stack([xs, ys], 1).astype(float)); solid = n / hull.volume
                holes = binary_fill_holes(fist) & ~fist; sh = [100.0 * (C == base + k).sum() / n for k in range(8)]
                # the rod's own cells in this window, alone, and what stands before them
                rodF = code == base + 9; Zr, Cr = draw(P, F[rodF], code[rodF], eye, look, fov, win); r = Cr >= 0; nr = max(int(r.sum()), 1); who = C[r]
                rs = [100.0 * (who == base + 9).sum() / nr, 100.0 * ((who >= base) & (who <= base + 3)).sum() / nr, 100.0 * (who == base + 4).sum() / nr, 100.0 * ((who >= base + 5) & (who <= base + 7)).sum() / nr]
                print('  %-13s hand %s: px %6.1f (%4.1f x %4.1f)  solid %.3f  holes %5.2f px  share back %4.1f | fingers %4.1f %4.1f %4.1f %4.1f | thumb %4.1f | palm %4.1f | wrist %4.1f  fingers seen %d  rod: seen %3.0f, behind fingers %3.0f, thumb %3.0f, blocks %3.0f, other %3.0f' % (
                    nm, 'z+' if sgn > 0 else 'z-', n / px, (xs.max() - xs.min() + 1) / SS, (ys.max() - ys.min() + 1) / SS, solid, holes.sum() / px, sh[6], sh[0], sh[1], sh[2], sh[3], sh[4], sh[7], sh[5],
                    sum(s > 2 for s in sh[:4]), rs[0], rs[1], rs[2], rs[3], 100 - sum(rs)))


if __name__ == '__main__':
    main()
