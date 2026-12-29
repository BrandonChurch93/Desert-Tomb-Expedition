import json, sys, gzip, base64
# Order 301: frames of the session split into way in and escape, counted over several lines. Usage: h301.py <result.json>...
for f in sys.argv[1:]:
    d = json.load(open(f)); S = d['summary']
    rows = [json.loads(x) for x in gzip.decompress(base64.b64decode(d['frames_gz_b64'])).decode().split('\n') if x.strip()]
    t0 = [m['t'] for m in S['marks'] if m['label'] == 'session_start'][0]
    sm = [x for x in S['samples'] if x.get('esc')]
    te = sm[0]['t'] if sm else 1e12
    tend = max(x['t'] for x in S['samples'])
    def c(lo, hi):
        r = [x for x in rows if lo <= x[0] <= hi]
        v = sorted(x[1] for x in r)
        return {'frames': len(r), 'median': v[len(v) // 2], 'p95': v[int(len(v) * .95)], 'p99': v[int(len(v) * .99)], 'over200': sum(x > 200 for x in v), 'over250': sum(x > 250 for x in v), 'over300': sum(x > 300 for x in v), 'over500': sum(x > 500 for x in v), 'over1000': sum(x > 1000 for x in v), 'worst': v[-1], 'sum_over250_ms': round(sum(x for x in v if x > 250))}
    a = S['presenting']['all']
    print(d['label'], '| presenting all', a['frames'], 'median', a['medianMs'], 'p95', a['p95Ms'], 'p99', a['p99Ms'], 'over250', a['over250'], 'worst', a['worstMs'])
    print('   way in ', c(t0, te)); print('   escape ', c(te, 1e12), '| escape s', round((tend - te) / 1000, 1))
