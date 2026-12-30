import json, sys, gzip, base64, os, statistics
# Order 313: (1) split a one-call pair result (first walk at top level, second under "third") into two files of the usual
# shape, so s305.py reads each; (2) per walk: host memory, median page work per frame, frames over 100 ms (session frames).
# Usage: x313.py split <pair.json> <outA.json> <outB.json> | x313.py fig <result.json>...
def fig(f):
    d = json.load(open(f)); S = d['summary']
    rows = [json.loads(x) for x in gzip.decompress(base64.b64decode(d['frames_gz_b64'])).decode().split('\n') if x.strip()]
    t0 = [m['t'] for m in S['marks'] if m['label'] == 'session_start'][0]
    r = [x for x in rows if x[0] > t0]
    mem = [l for l in d['machine']['cpu'].split('\n') if 'MemTotal' in l]
    kb = int(mem[0].split()[1]) if mem else 0
    w = [x[3] for x in r if isinstance(x[3], (int, float))]
    dt = sorted(x[1] for x in r)
    print(f"{d['label']} | host {kb/1048576:.0f} GiB ({kb} kB) | {d['machine']['cpu'].splitlines()[1].split(':')[-1].strip() if len(d['machine']['cpu'].splitlines())>1 else ''} | session frames {len(r)} | median frame {statistics.median(dt):.1f} | median page work {statistics.median(w):.1f} ms | over100 {sum(v>100 for v in dt)} over250 {sum(v>250 for v in dt)} over500 {sum(v>500 for v in dt)} over1000 {sum(v>1000 for v in dt)} | worst {dt[-1]} | p95 {dt[int(len(dt)*.95)]} | host line: {d['machine'].get('host','')[:120]!r} | wall_s {d.get('wall_s')} exit {d.get('exit')}")
if sys.argv[1] == 'split':
    D = json.load(open(sys.argv[2])); T = D.get('third') or {}
    print('call exit', D.get('exit'), 'wall', D.get('wall_s'), '| third keys', sorted(T.keys()), '| third exit', T.get('exit'), 'wall', T.get('wall_s'), '| error', T.get('error'), '| skipped', T.get('skipped'), '| walls_before', T.get('walls_before'))
    A = {k: v for k, v in D.items() if k != 'third'}; A['label'] = D['label'] + ':A-first'
    json.dump(A, open(sys.argv[3], 'w'))
    if isinstance(T.get('summary'), dict):
        B = dict(T); B['label'] = D['label'] + ':B-second'; B['machine'] = D['machine']; B.setdefault('pictures_b64', {})
        json.dump(B, open(sys.argv[4], 'w'))
        print('B tree', T['tree'].get('name'), T['tree'].get('identical'), '/', T['tree'].get('files_in_checkout'), 'different', T['tree'].get('different'), 'missing', T['tree'].get('missing'), '| page', T.get('page_code'), '| stamp', T.get('stamp'), '| tool_json', list((T.get('tool_json') or {}).keys()), '| pics', list((T.get('pictures_b64') or {}).keys()))
    else:
        print('NO SECOND WALK SUMMARY:', str(T.get('summary'))[:300]); print((T.get('log') or '')[-1500:])
    for name, o in (('A', A), ('B', T)):
        pd = sys.argv[3 if name == 'A' else 4][:-5] + '-pics'; os.makedirs(pd, exist_ok=True)
        for k, v in (o.get('pictures_b64') or {}).items(): open(os.path.join(pd, k), 'wb').write(base64.b64decode(v))
else:
    for f in sys.argv[2:]: fig(f)
