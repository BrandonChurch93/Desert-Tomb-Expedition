"""tab34.py [state ...]: round 34's table from r34_fist.json (made by meas34.py): per state and view the far fist's L* median (seen pixels), the far forearm's, their difference, the near fist's."""
import sys, json
d = json.load(open('/home/user/workspace/dte/out/work/king1/r34_fist.json')); sts = sys.argv[1:] or list(d)
print('%-8s' % 'state' + ''.join('  %-22s' % v for v in ('p1', 'p2', 't1', 't2')) + '   (far fist L50 / fist - forearm / near fist L50)')
for s in sts:
    if s not in d: continue
    row = '%-8s' % s
    for v in ('p1', 'p2', 't1', 't2'):
        r = d[s].get(v)
        if not r or not r.get('fist z-'): row += '  %-22s' % '-'; continue
        f = r['fist z-']['L50']; w = r['wrist z-']['L50'] if r.get('wrist z-') else float('nan'); n = r['fist z+']['L50'] if r.get('fist z+') else float('nan')
        row += '  %5.1f / %+5.1f / %5.1f ' % (f, f - w, n)
    print(row)
