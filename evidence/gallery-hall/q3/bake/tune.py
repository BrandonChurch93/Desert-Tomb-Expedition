import sys, numpy as np, importlib.util, json
from PIL import Image
sys.argv = ['x', 'out/work/q3/bake/raw_wall', '', '', '0.6,0.3,0.12975,0.095838', 'out/work/q3/bake/end_wall_south.glb']
src = open('out/work/q3/bake/apply_south.py').read().split("lab = islands()")[0]
exec(src)
lab = islands()
tiles = []
for lid in ('torch_left_2', 'torch_left_3', 'torch_left_5', 'torch_left_8'):
    v = np.load(f'out/work/q3/bake/raw_wall/{lid}.npy')[Y0:Y1, X0:X1].astype(np.float64)
    c, filled = clean(v, lab, 1.5 if lid.endswith('_2') else 4.0)
    m = lab == 1
    print(lid, 'face: baked mean %.5f median %.5f zero share %.2f p99 %.4f | cleaned mean %.5f' % (v[m].mean(), np.median(v[m]), (v[m] == 0).mean(), np.percentile(v[m], 99), c[m].mean()),
          '| reveals baked', v[lab == 2].mean().round(4), v[lab == 3].mean().round(4), 'cleaned', c[lab == 2].mean().round(4), c[lab == 3].mean().round(4), 'soffit', v[lab == 4].mean().round(4), c[lab == 4].mean().round(4))
    s = np.percentile(c[m], 99.8) * 1.15
    row = [np.asarray(Image.fromarray((np.clip((a / s) ** (1 / 2.2), 0, 1) * 255).astype(np.uint8)).resize((a.shape[1] * 3, a.shape[0] * 3), Image.NEAREST)) for a in (v, c)]
    tiles.append(np.concatenate(row, 1))
Image.fromarray(np.concatenate(tiles, 0)).save('out/work/q3/look/south_clean_tiles.png')
