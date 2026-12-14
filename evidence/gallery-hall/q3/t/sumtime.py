# sumtime.py <log>: per view, medians per leg and percent against the mean of the base medians
import sys, re, json
rows = [json.loads(l[l.index('{'):]) for l in open(sys.argv[1]) if l.startswith('W1 ') and '"median"' in l]
for v in sorted({r['view'] for r in rows}):
    rs = [r for r in rows if r['view'] == v]; base = [r['median'] for r in rs if r['mode'] == 'base']; bm = sum(base) / len(base)
    print(v, 'base mean', round(bm, 2), 'spread %.2f%%' % (100 * (max(base) - min(base)) / bm))
    for r in rs: print('  %-6s median %.1f least %.1f greatest %.1f calls %d tris %d  %+.2f%%' % (r['mode'], r['median'], r['least'], r['greatest'], r['drawCalls'], r['triangles'], 100 * (r['median'] / bm - 1)))
    for m in sorted({r['mode'] for r in rs} - {'base'}):
        md = [r['median'] for r in rs if r['mode'] == m]; print('  => %s mean of medians %.2f  %+.2f%% vs base mean' % (m, sum(md) / len(md), 100 * (sum(md) / len(md) / bm - 1)))
