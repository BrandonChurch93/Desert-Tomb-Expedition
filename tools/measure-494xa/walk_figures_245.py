# Job 494xa: one line of figures per run of a walk result (first, then, third) + frames over 250 ms by room. Usage: fig245.py <json> [then.json]
import json, gzip, base64, sys, collections
d = json.load(open(sys.argv[1]))
if len(sys.argv) > 2: d = dict(d); d['then'] = json.load(open(sys.argv[2]))
ROOM = {'1': 'Camp', '2': 'Tomb Front', '3': 'Ramp', '4': 'Pillars', '5': 'Bridge', '6': 'Key Room', '7': 'Gallery', '8': 'Burial'}
for nm, o in (('run1', d), ('run2', d.get('then')), ('third', d.get('third'))):
    if not o or not isinstance(o.get('summary'), dict): print(nm, 'absent'); continue
    s = o['summary']; ss = next(m['t'] for m in s['marks'] if m['label'] == 'session_start')
    rows = [json.loads(l) for l in gzip.decompress(base64.b64decode(o['frames_gz_b64'])).decode().splitlines() if l.strip()]
    sm = s['samples']; pres = [r for r in rows if sm[r[2]].get('p')]
    ms = sorted(r[1] for r in pres); med = ms[len(ms) // 2]
    by = collections.Counter()
    last = pres[-1]
    for r in pres:
        if r[1] > 250:
            x = sm[r[2]]; a = str(x.get('area', x.get('a', '?'))); st = str(x.get('state', x.get('s', '')))
            k = 'last tick' if r is last else (('escape ' if st.startswith('escape') else '') + ROOM.get(a, a))
            by[k] += 1
    tb = s.get('texBytes') or {}; pk = tb.get('peak') or {}
    g = o.get('gpu_util') or []
    tree = o.get('tree') or {}
    print(nm, '| tree', json.dumps(tree)[:160] if nm != 'run2' else '', '| in session', round((pres[-1][0] - ss) / 1000, 1), '| session_start', ss, '| worst', round(max(ms)), '| median', round(med, 1),
          '| over 100/250/1000:', sum(1 for v in ms if v > 100), sum(1 for v in ms if v > 250), sum(1 for v in ms if v > 1000), 'of', len(ms),
          '| sum>250 ms', round(sum(v for v in ms if v > 250)), '| tex peak', pk.get('alive'), pk.get('MiB'), '| gpu MiB peak', max((r[3] for r in g), default=None),
          '| programs entry/end', pres[0][6], pres[-1][6], '| by room', dict(by))
    print('   sample keys', list(sm[pres[0][2]].keys())[:14])
