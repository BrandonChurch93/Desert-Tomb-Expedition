"""pass T: the cap by code: outline width by row above the brow, and the dome's top edge by column (height of the first figure
pixel from above at distances beside the mid line), T-E's crop against clay views G. usage: caprows.py <tags>"""
import sys, numpy as np
from PIL import Image
te = np.asarray(Image.open('out/work/king7_goon/te_k7.png').convert('RGB')).astype(float)
bg = np.median(te[200:400, 20:120].reshape(-1, 3), axis=0)
mt = (np.abs(te - bg).sum(-1) > 60)
gs = [np.asarray(Image.open(f'out/work/king7_J/{t}_G.png').convert('L')).astype(float) > 60 for t in sys.argv[1:]]
def width(m, r):
    xs = np.where(m[r])[0]
    return (xs.max() - xs.min()) if len(xs) else 0
print('row H   T-E full width |', ' | '.join(sys.argv[1:]))
for hf in np.arange(0.960, 0.884, -0.005):
    r = round(1350 - hf * 1210)
    s = f'{hf:.3f}  {width(mt[:, 250:480], r) / 1210:.3f}'
    for m in gs: s += f' | {width(m, round((r - 190) * 4)) / 4 / 1210:.3f}'
    print(s)
print("dome's top edge (height, share of H) at distances beside the mid line (mean of both sides):")
for d in (0.020, 0.030, 0.040, 0.045, 0.050, 0.055):
    def top(m, col, scale, r0):
        ys = np.where(m[:, col])[0]
        return 1350 - (ys.min() / scale + r0) if len(ys) else float('nan')
    t = np.mean([top(mt[190:, :], round(367 + s * d * 1210), 1, 190) for s in (-1, 1)]) / 1210
    s_ = f'  {d:.3f}: T-E {t:.4f}'
    for m in gs: s_ += ' | %.4f' % (np.mean([top(m, round((105 + s * d * 1210) * 4), 4, 190) for s in (-1, 1)]) / 1210)
    print(s_)
