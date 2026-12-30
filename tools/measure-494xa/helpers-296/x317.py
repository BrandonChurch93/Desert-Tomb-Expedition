import json, sys, gzip, base64, statistics
# Order 317: extra read of the one call (walk 1 top level, walk 2 under "more"): frames over 200 ms, time lost in long frames, and
# every frame over 150 ms from the first pillars_mirrors_aligned sample to the end, with seconds before the last frame. Usage: x317.py <result.json>
D = json.load(open(sys.argv[1]))
def one(no, d):
    S = d['summary']
    rows = [json.loads(x) for x in gzip.decompress(base64.b64decode(d['frames_gz_b64'])).decode().split('\n') if x.strip()]
    t0 = [m['t'] for m in S['marks'] if m['label'] == 'session_start'][0]
    sm = [x for x in S['samples'] if x.get('a') is not None and 't' in x]
    r = [x for x in rows if x[0] > t0]; end = r[-1][0]
    al = [x['t'] for x in sm if x.get('s') == 'pillars_mirrors_aligned']
    a5 = [x['t'] for x in sm if str(x.get('a')) == '5']
    print('walk', no, '| frames', len(r), '| over200', sum(x[1] > 200 for x in r), '| over150', sum(x[1] > 150 for x in r), '| ms above 100 in frames over 100:', round(sum(x[1] - 100 for x in r if x[1] > 100)), '| sum of frames over 100 ms:', round(sum(x[1] for x in r if x[1] > 100)), '| p95', sorted(x[1] for x in r)[int(len(r) * .95)], '| p99', sorted(x[1] for x in r)[int(len(r) * .99)], '| mean', round(statistics.mean(x[1] for x in r), 2), '| work mean', round(statistics.mean(x[3] for x in r), 2))
    print('   marks:', [(m['label'], round(m['t'] / 1000, 1)) for m in S['marks']][-6:], '| first mirrors_aligned sample', al[0] / 1000 if al else None, '| first area-5 sample', a5[0] / 1000 if a5 else None, '| last frame', end / 1000, '| row len', len(r[0]))
    for x in r:
        if al and x[0] >= al[0] and x[1] > 150: print('   ', x[1], 'ms | work', x[3], '| at', round(x[0] / 1000, 2), 's |', round((end - x[0]) / 1000, 2), 's before the last frame | rest of row', x[2], x[4:])
one(1, D)
for m in D.get('more') or []: one(m.get('walk_no'), m)
