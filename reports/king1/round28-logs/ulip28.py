"""ulip28.py <view> <still A>@<glb A> <still B>@<glb B> [place]: round 28, two stills of one camera compared by numbers only (nothing drawn, no picture written).
place = upper (the upper lip: from the parting line -0.1155 m up to -0.099 m, within 36 mm of the middle line), lower (round 27's place under the parting), mouth (both).
Inside the place (each state's own triangles laid through the camera, both masks joined, grown by 2 pixels): pixels; how many differ by more than 1, 2, 4, 12 levels of 255
(largest channel); the largest and mean difference; each still's L* (median, 99th, max) and strongest L* step per pixel. Outside the place: pixels over 4 and over 12, the largest.
view = look (the engine's gallery camera), head (the still's own json camera), walk:<i> (frame i of walk28.mjs; A and B are the walks' prefixes)."""
import sys, json, numpy as np
from scipy import ndimage
from PIL import Image, ImageDraw
_a = sys.argv; sys.argv = ['x', 'none']
exec(open('/home/user/workspace/dte/out/work/king1/lip27.py').read().split("view = sys.argv[1]")[0])
PLACES = {'upper': (-0.1155, -0.099), 'lower': (-0.160, -0.1155), 'mouth': (-0.160, -0.099)}


def run(view, A, B, pl):
    global Y0, Y1
    Y0, Y1 = PLACES[pl]; _cache.clear()
    (SA, _, GA), (SB, _, GB) = A.partition('@'), B.partition('@')
    if view.startswith('walk:'):
        i = int(view[5:]); cam = json.load(open(S + SA + '.json'))['frames'][i]['camera']; SA, SB = '%s_%02d' % (SA, i), '%s_%02d' % (SB, i)
    else:
        cam = LOOK if view == 'look' else json.load(open(S + SB + '.json'))['camera']
    cam = {'pos': cam['pos'], 'lookAt': cam['lookAt'], 'vfovDeg': cam['vfovDeg']}
    a = np.asarray(Image.open(S + SA + '.png').convert('RGB')).astype(int); b = np.asarray(Image.open(S + SB + '.png').convert('RGB')).astype(int); D = np.abs(a - b).max(-1); H, W = D.shape
    m = Image.new('1', (W, H), 0); dr = ImageDraw.Draw(m)
    for g in (GA or INST, GB or INST):
        P, F = place(g); c, r, zc, f = project(P, cam, W, H)
        fn = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]); cen = P[F].mean(1); F = F[(fn * (np.array(cam['pos']) - cen)).sum(1) > 0]
        for t in F: dr.polygon([(c[t[0]], r[t[0]]), (c[t[1]], r[t[1]]), (c[t[2]], r[t[2]])], fill=1)
    raw = np.asarray(m); mm = float(np.median(zc[F.ravel()]) / f * 1000)
    m = ndimage.binary_dilation(raw, iterations=2)
    LA, LB = lstar(S + SA + '.png'), lstar(S + SB + '.png'); dL = np.abs(LA - LB)
    st = lambda L: float(np.abs(np.diff(L, axis=0))[m[1:] & m[:-1]].max()) if (m[1:] & m[:-1]).any() else 0.0
    o = {'view': view, 'place': pl, 'A': SA, 'B': SB, 'mm_per_px': round(mm, 2), 'place_pixels_raw': int(raw.sum()), 'place_pixels': int(m.sum()),
         'over1': int((D[m] > 1).sum()), 'over2': int((D[m] > 2).sum()), 'over4': int((D[m] > 4).sum()), 'over12': int((D[m] > 12).sum()), 'max': int(D[m].max()), 'mean': round(float(D[m].mean()), 3),
         'dL_max': round(float(dL[m].max()), 2), 'dL_mean': round(float(dL[m].mean()), 3),
         'L_A': [round(float(np.median(LA[m])), 1), round(float(np.percentile(LA[m], 99)), 1), round(float(LA[m].max()), 1)], 'L_B': [round(float(np.median(LB[m])), 1), round(float(np.percentile(LB[m], 99)), 1), round(float(LB[m].max()), 1)],
         'row_step_max': [round(st(LA), 2), round(st(LB), 2)],
         'outside_over4': int((D[~m] > 4).sum()), 'outside_over12': int((D[~m] > 12).sum()), 'outside_max': int(D[~m].max())}
    return o


if __name__ == '__main__':
    o = run(_a[1], _a[2], _a[3], _a[4] if len(_a) > 4 else 'upper')
    print(json.dumps(o)); open('/home/user/workspace/dte/out/work/king1/r24/ulip28.jsonl', 'a').write(json.dumps(o) + '\n')
