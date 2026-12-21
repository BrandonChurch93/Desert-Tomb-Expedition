"""walkan28.py <n frames> <name=prefix@glb> ...: round 28, the walk under the engine's own flicker by numbers only (nothing drawn, no picture written).
For every frame and each pair of states in the order given (first = the reference): in the upper lip's place and in the whole mouth's place, the pixels that differ,
the largest difference, each state's brightest L*; then per state how the place's brightest L* changes from frame to frame (the flicker and the walk together)."""
import sys, json, numpy as np
_b = sys.argv; sys.argv = ['x', 'none']
exec(open('/home/user/workspace/dte/out/work/king1/ulip28.py').read().split("if __name__ == '__main__':")[0])
n = int(_b[1]); st = [(a.split('=')[0], a.split('=')[1]) for a in _b[2:]]
out = {'frames': n, 'states': [s[0] for s in st], 'pairs': {}, 'per_state': {}}
for pl in ('upper', 'mouth'):
    for k in range(1, len(st)):
        for ref in ([0] if k == 1 else [0, k - 1]):
            key = '%s_vs_%s_%s' % (st[ref][0], st[k][0], pl); rows = []
            for i in range(n):
                o = run('walk:%d' % i, st[ref][1], st[k][1], pl)
                rows.append({'i': i, 'mm_per_px': o['mm_per_px'], 'px': o['place_pixels_raw'], 'over4': o['over4'], 'over12': o['over12'], 'max': o['max'], 'dL_max': o['dL_max'], 'dL_mean': o['dL_mean'], 'Lmax': [o['L_A'][2], o['L_B'][2]], 'L99': [o['L_A'][1], o['L_B'][1]], 'step': o['row_step_max'], 'out4': o['outside_over4'], 'out12': o['outside_over12']})
                out['per_state'].setdefault(pl, {}).setdefault(st[ref][0], {})[i] = (o['L_A'][2], o['row_step_max'][0]); out['per_state'][pl].setdefault(st[k][0], {})[i] = (o['L_B'][2], o['row_step_max'][1])
            out['pairs'][key] = rows
            a = lambda f: np.array([r[f] for r in rows], float)
            print('%-22s px %d..%d  mm/px %.1f..%.1f  over4: mean %.1f max %d  over12: mean %.1f max %d  largest %d  dL* max: mean %.2f max %.2f  outside over12: max %d' % (
                key, a('px').min(), a('px').max(), a('mm_per_px').max(), a('mm_per_px').min(), a('over4').mean(), a('over4').max(), a('over12').mean(), a('over12').max(), a('max').max(), a('dL_max').mean(), a('dL_max').max(), a('out12').max()))
for pl, d in out['per_state'].items():
    for s, v in d.items():
        L = np.array([v[i][0] for i in range(n)]); G = np.array([v[i][1] for i in range(n)]); dd = np.abs(np.diff(L))
        out.setdefault('flicker', {})['%s_%s' % (s, pl)] = {'Lmax_min': float(L.min()), 'Lmax_max': float(L.max()), 'frame_to_frame_mean': float(dd.mean()), 'frame_to_frame_max': float(dd.max()), 'step_mean': float(G.mean()), 'step_max': float(G.max())}
        print('%-8s %-6s brightest L*: %.1f..%.1f, frame to frame: mean %.2f, largest %.2f; strongest row step: mean %.1f, largest %.1f' % (s, pl, L.min(), L.max(), dd.mean(), dd.max(), G.mean(), G.max()))
json.dump(out, open('/home/user/workspace/dte/out/work/king1/r24/walkan28_%s.json' % '_'.join(s[0] for s in st), 'w'), indent=1)
