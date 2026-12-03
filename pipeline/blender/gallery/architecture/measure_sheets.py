"""The sheets' own values at the measured points, before the world's light code (follow-up 5).

  python3 pipeline/blender/gallery/architecture/measure_sheets.py <raw dir> [<raw dir> ...] [--torches left_2,left_3,...]

Reads the raw sheets a bake leaves (out/work/arch/bake_raw/torch_<side>_<n>.npy: one number a texel, the light as a
multiple of the flame's colour) at the places that bake_lightmaps.py's probe() found by rays from the layout's camera
(out/work/arch/probe_uv.json; ARCH_PROBE=1). Prints, for each point, the sum over the named torches (default: the six
LOOK has lit) in each raw folder, and for a shaft its share of the value beside the flame.
"""
import json, os, sys
import numpy as np
sys.dont_write_bytecode = True
HERE = os.path.dirname(os.path.abspath(__file__)); REPO = os.path.abspath(os.path.join(HERE, '..', '..', '..', '..'))


def main():
    a = sys.argv[1:]
    torches = a[a.index('--torches') + 1].split(',') if '--torches' in a else ['left_2', 'left_3', 'left_4', 'right_2', 'right_3', 'right_4']
    dirs = [d for i, d in enumerate(a) if not d.startswith('--') and (i == 0 or a[i - 1] != '--torches')]
    pr = json.load(open(os.path.join(REPO, 'out', 'work', 'arch', 'probe_uv.json')))
    cols = []
    for d in dirs:
        tot = None
        for t in torches:
            f = os.path.join(d, f'torch_{t}.npy')
            if os.path.exists(f):
                s = np.load(f); tot = s if tot is None else tot + s
        cols.append(tot)
    print('| point | ' + ' | '.join(os.path.basename(os.path.normpath(d)) for d in dirs) + ' |'); print('|---|' + '---|' * len(dirs))
    flame = {}
    for n, v in pr.items():
        if v is None:
            print(f'| {n} | no hit |'); continue
        cells = []
        for k, tot in enumerate(cols):
            h, w = tot.shape; x = min(w - 1, int(v['uv'][0] * w)); y = min(h - 1, int((1 - v['uv'][1]) * h))
            val = float(tot[max(0, y - 1):y + 2, max(0, x - 1):x + 2].mean())
            cell = f'{val:.4f}'
            if ', ' in n and n.split(', ')[0] in ('left 2', 'right 2', 'left 3', 'right 3'):
                pn, hn = n.split(', ')
                if hn == 'beside the flame':
                    flame[(pn, k)] = val
                if (pn, k) in flame and flame[(pn, k)] > 0:
                    cell += f' ({val / flame[(pn, k)]:.2f})'
            cells.append(cell)
        print(f'| {n} | ' + ' | '.join(cells) + ' |')


main()
