"""make_seed_chance_table.py IN.json OUT.npz : packs what read_seed_chance.mjs read into the table make_cobweb_drapes.py hangs the webs by.
grid[y - y0, x - x0] and values are the hash in 65535ths."""
import json
import sys

import numpy as np

d = json.load(open(sys.argv[1]))
grid = np.asarray(d['grid'], dtype=np.uint16).reshape(d['h'], d['w'])
np.savez_compressed(sys.argv[2], grid=grid, origin=np.asarray([d['x0'], d['y0']], dtype=np.int32),
                    points=np.asarray(d['points'], dtype=np.float64), values=np.asarray(d['pointValues'], dtype=np.uint16))
print('table', grid.shape, 'points', len(d['points']), 'renderer', d['renderer'])
